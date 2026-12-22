import {FieldGame,clamp} from './field-base.js';

const floor=437,H=40,W=38,rows=8;
const hp={glass:.3,wood:.68,brick:1.22,rock:1.85,steel:2.2,box:.8,tnt:.28};
const paint={glass:'#91e5f6',wood:'#c47437',brick:'#d96444',rock:'#9eaab7',steel:'#445d79',box:'#ffca34',tnt:'#ff4c46'};
const sq=x=>x*x;
const seeded=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
// Vetted blueprints with two charges and at least one nine-box route per map.
const plans=[0,23,29,38,40,41,43,44,45,59,69,70,78,99,101,115,134,148,153,156,162,164,169,175,176,177,180,183,184,196];
const roof=[[5,7,8,7,5],[8,8,7,6,4],[4,6,7,8,8],[7,5,6,8,7],[7,8,5,8,7],[6,6,8,6,6]];
function building(layout){
 const heights=roof[layout%roof.length],rng=seeded(367+layout*717);
 const pick=list=>list[Math.floor(rng()*list.length)];
 const cells=[];
 for(let col=0;col<heights.length;col++)for(let level=0;level<heights[col];level++){
  const kind=pick(level===0?['rock','steel','steel']:['glass','wood','brick','glass','glass','brick','wood','rock','steel']);
  cells.push({col,x:199+col*W,y:floor-H*level-H/2,level,kind,vy:0,drop:0,removed:false,hit:0});
 }
 // Every building has boxes at all depths. At least one easy first target.
 let n=0;
 const mark=c=>{c.kind='box';c.prize=++n;};
 mark(cells.find(c=>!c.col&&c.level===2));
 for(const col of [1,2,3,4,0,1,2,3]){
  const free=cells.filter(c=>c.col===col&&!c.prize);
  const separate=free.filter(c=>!cells.some(v=>v.prize&&v.col===col&&Math.abs(c.level-v.level)<2));
  mark(pick(separate.length?separate:free));
 }
 for(const col of [1,3]){
  const free=cells.filter(c=>c.col===col&&c.level>1&&!c.prize&&cells.some(v=>v.prize&&Math.hypot(v.col-col,v.level-c.level)<=1));
  const far=free.filter(c=>!cells.some(v=>v.kind==='tnt'&&Math.hypot(v.col-col,v.level-c.level)<=1));
  const t=pick(far.length?far:free);
  if(t)t.kind='tnt';
 }
 for(const c of cells)c.hp=hp[c.kind];
 return cells;
}

const flight=p=>.6*p+.4*p*p;
function arc(g,u){
 const t=flight(u),q=g.charge,back=2+48*clamp((377-g.y)/40,0,1);
 return {x:g.x-back*q+(110+(139+back)*q)*t,y:g.y-(16+15*q)*sq((t-.52)/.52)+16*(1-q)*(1-t)**5};
}
function collision(c,p,r){
 return sq(Math.max(0,Math.abs(c.x-p.x)-W/2+1))+sq(Math.max(0,Math.abs(c.y-p.y)-H/2+1))<=r*r;
}
export class Game extends FieldGame{
 constructor({onEvent,layout=Math.floor(Math.random()*plans.length)}={}){
  super(Infinity,onEvent);this.layout=layout;this.cells=building(plans[layout]??plans[0]);this.bankDt=0;
  this.shotsLeft=6;this.flashes=1;this.x=114;this.y=337;
  this.swing=null;this.charging=false;this.charge=0;this.power=false;
  this.dust=[];this.rings=[];this.shake=0;this.rest=0;
 }
 // Collisions and contact damage use the same simulation frequency on all displays.
 update(dt,input={}){
  if(this.ended||!Number.isFinite(dt)||dt<=0)return;
  this.bankDt+=dt;
  while(this.bankDt>=1/60-1e-9&&!this.ended){this.bankDt-=1/60;super.update(1/60,input);}
 }
 get statusText(){return this.power?'강화 철구':this.swing?'철거 중':'철구 '+Math.round(this.charge*100)+'%';}
 get radius(){return this.power?26:15;}
 get ready(){return !this.ended&&!this.swing&&this.shotsLeft>0;}
 get canMove(){return this.ready;}
 move(dt,input){
  if(!this.ready)return;
  let {x=0,y=0}=input;
  if(this.queuedMove){
   x=x||this.queuedMove.x;y=y||this.queuedMove.y;
   if((this.queuedMove.left-=dt)<=0)this.queuedMove=null;
  }
  this.x=clamp(this.x+dt*x*71,78,136);
  this.y=clamp(this.y+dt*y*136,floor-H*(rows-.5)-3,floor-this.radius);
  if(this.charging)this.charge=Math.min(1,this.charge+dt*.92);
 }
 action(i,down){
  if(i===0&&!down){this.charging=false;return false;}
  if(!this.ready||!down)return false;
  if(i===0){this.charging=true;this.charge=Math.max(.08,this.charge);return true;}
  if(i!==1)return false;
  if(this.charge<.04){this.say('철구를 먼저 당겨 주세요.',1);return false;}
  this.shotsLeft--;this.queuedMove=null;this.charging=false;
  this.swing={age:0,u:0,energy:(.48+1.86*this.charge)*(this.power?2.4:1),returnAt:0,from:null,touched:new Set()};
  return true;
 }
 cancelAction(){this.charging=false;}
 flash(){
  if(!this.ready||!this.flashes)return false;
  this.flashes--;this.power=true;this.y=Math.min(this.y,floor-this.radius);
  this.say('다음 한 번은 대형 철구!',1);return true;
 }
 get ball(){
  const s=this.swing;
  if(!s?.from)return arc(this,s?.u||0);
  const f=Math.min(1,(s.age-s.returnAt)/.45),k=f*f*(3-2*f);
  return {x:s.from.x+(this.x-s.from.x)*k,y:s.from.y+(this.y-s.from.y)*k+Math.sin(Math.PI*k)*4};
 }
 burst(c,big=false){
  const n=big?22:7;
  for(let i=0;i<n;i++){
   const a=Math.random()*Math.PI*2,v=(big?280:120)*(.3+Math.random());
   const color=big?(i%2?'#ff6230':'#ffdb45'):i%2?'#fff1c8':paint[c.kind];
   this.dust.push({x:c.x,y:c.y,vx:v*Math.cos(a),vy:v*Math.sin(a)-70,r:1+Math.random()*(big?6:4),a,age:0,color});
  }
  if(big||c.prize)this.rings.push({x:c.x,y:c.y,big,age:0});
 }
 damage(c,amount){
  if(!c||c.removed||this.ended)return;
  c.hit=.12;c.hp-=amount;
  if(c.hp>.001)return;
  c.removed=true;
  const big=c.kind==='tnt';
  this.burst(c,big);this.shake=Math.max(this.shake,big?.19:.075);
  if(c.prize)this.award(c.prize,c.x,c.y);
  if(big)for(const d of this.cells){
   if(d.removed)continue;
   const r=Math.hypot(c.x-d.x,c.y-d.y);
   if(r<=49)this.damage(d,3);
  }
 }
 stepBall(dt){
  const s=this.swing;
  s.age+=dt;
  if(s.from)return;
  // Sweep in 2-pixel increments, nearest faces first, one impact per block.
  const next=Math.min(1,s.u+dt/.54);
  while(s.u<next&&s.energy>0){
   s.u=Math.min(next,s.u+.004);
   const p=arc(this,s.u);
   for(const c of this.cells){
    if(c.removed||s.touched.has(c)||!collision(c,p,this.radius))continue;
    s.touched.add(c);
    const used=Math.min(c.hp,s.energy);
    s.energy-=used;this.damage(c,used);this.shake=Math.max(.075,this.shake);
    if(s.energy<.00001){s.energy=0;break;}
   }
  }
  if(s.u>=1||!s.energy){s.from=arc(this,s.u);s.returnAt=s.age;}
 }
 gravity(dt){
  let moving=false,top=null,col=-1;
  for(const c of this.cells){
   c.hit=Math.max(0,c.hit-dt);
   if(c.removed)continue;
   if(col!==c.col){col=c.col;top=null;}
   const target=top?top.y-H:floor-H/2;
   if(c.y<target-.001){
    c.vy+=1200*dt;
    const dy=Math.min(c.vy*dt,target-c.y);c.y+=dy;c.drop+=dy;
    if(c.y<target-.001){moving=true;top=c;continue;}
   }
   c.y=target;
   if(c.drop>H*1.8){
    const falls=Math.round(c.drop/H);
    if(top&&c.kind==='rock')this.damage(top,.85*falls);
    if(top&&top.kind==='tnt')this.damage(top,.5);
    // A free fall from two storeys crushes any prize. Glass and charges
    // also break, while steel can survive the whole collapse.
    if(c.kind!=='steel')this.damage(c,(c.prize?.40:.47)*falls);
    moving=true;
   }
   c.vy=0;c.drop=0;
   if(top?.removed)return true;
   if(!c.removed)top=c;
  }
  return moving;
 }
 tick(dt){
  this.shake=Math.max(0,this.shake-dt);
  for(const p of this.dust){p.age+=dt;p.x+=p.vx*dt;p.vy+=520*dt;p.y+=p.vy*dt;p.a+=p.vx*.07*dt;}
  this.dust=this.dust.filter(p=>p.age<.65&&p.y<floor+6);
  for(const p of this.rings)p.age+=dt;
  this.rings=this.rings.filter(p=>p.age<.36);
  if(!this.swing)return;
  this.stepBall(dt);
  const moving=this.gravity(dt);
  this.rest=moving?0:this.rest+dt;
  const s=this.swing;
  if(s.from&&s.age-s.returnAt>.52&&this.rest>.2){
   this.swing=null;this.charge=0;this.power=false;this.rest=0;
   if(!this.shotsLeft)this.finish(true);
  }
 }
}

// Construction yard. The crane and building share the same contact plane.
const ink='#334059',gold='#ffbc26',goldDark='#b76522',sun='#fff5b6';
const PI=Math.PI;
function rect(c,x,y,w,h,f,r=0,s=null,n=1.5){
 c.beginPath();if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fillStyle=f;c.fill();
 if(s){c.lineWidth=n;c.strokeStyle=s;c.stroke();}
}
function disk(c,x,y,r,f,s=null,n=1.5){
 c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=f;c.fill();
 if(s){c.lineWidth=n;c.strokeStyle=s;c.stroke();}
}
function path(c,points,f=null,s=null,n=1.5){
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 if(f){c.closePath();c.fillStyle=f;c.fill();}
 if(s){c.strokeStyle=s;c.lineWidth=n;c.stroke();}
}
function fade(c,y,h,...colors){
 const grad=c.createLinearGradient(0,y,0,y+h);
 colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));
 return grad;
}
function blink(c,x,y,r,f){
 path(c,[x,y-r,x+.21*r,y-.18*r,x+r*.84,y,x+.21*r,y+.18*r,x,y+r,x-.21*r,y+.18*r,x-r*.84,y,x-.21*r,y-.18*r],f);
}
function star(c,x,y,r){
 const p=[];
 for(let i=0;i<10;i++){
  let a=PI*(i*.2-.5),v=r*(i%2?.53:1);
  p.push(x+Math.cos(a)*v,y+Math.sin(a)*v);
 }
 path(c,p,'#ffdd39','#783c27',1.65);
 path(c,[x-r*.33,y-r*.27,x,y-r*.9,x-r*.07,y-r*.16],'#fffde1');
}
function braces(c,x,y,w,h,count,color,line){
 for(let i=0;i<count;i++){
  let a=x+i*w/count,b=a+w/count;
  path(c,[a,y+h,(a+b)/2,y,b,y+h],null,color,line);
 }
}
function yard(c,t){
 rect(c,-9,-9,408,518,fade(c,0,435,'#58bdf0','#a7e6fc','#ffefb5'));
 const glow=c.createRadialGradient(317,114,1,317,114,111);
 glow.addColorStop(0,'#fff5a9');glow.addColorStop(1,'#fffff400');rect(c,192,0,220,230,glow);
 disk(c,317,114,29,'#fffbd2');
 // Drifting banks of cloud behind the skyline.
 for(const [x,y,w] of [[22,124,1.1],[135,204,.58],[295,148,1],[2,271,1.3],[224,49,.76],[352,237,.66]]){
  c.save();c.translate(x+Math.sin(t*.07+x)*16,y);c.scale(w,w);
  rect(c,-48,-11,111,17,'#fffdf4',9);disk(c,-21,-13,13,'#fffdf4');disk(c,1,-20,22,'#fffdf4');disk(c,28,-11,15,'#fffdf4');
  rect(c,-23,9,61,4,'#fff8e8',3);rect(c,47,9,15,4,'#fff8e8',3);c.restore();
 }
 const rand=seeded(820);
 for(let i=0;i<2;i++){
  let x=-12;
  while(x<390){
   const y=Math.round(221+rand()*80+i*88),w=Math.ceil(rand()*23)+22,h=437-y,dark=i?'#6896ae':'#8abbce';
   rect(c,x+6,y-7,w-11,9,dark);
   rect(c,x,y,w,h,i?'#87b1bc':'#acd0d7');
   rect(c,x+w-7,y,7,h,dark);rect(c,x-1,y,w+2,3,'#d9edf1');
   for(let k=5;k<w-11;k+=7)for(let j=9;j<h-7;j+=13)rect(c,x+k,y+j,4,7,rand()<.15?'#fff7bf':dark);
   x+=w+2;
  }
 }
 // A distant tower and suspended hoist.
 const steel='#6385a1';
 path(c,[118,360,118,181,160,215,93,215,118,181,125,215,125,360],null,steel,2);
 rect(c,72,213,118,4,steel);braces(c,74,207,114,7,8,steel,1.2);
 rect(c,76,217,15,12,steel);rect(c,125,219,11,10,steel);
 path(c,[164,217,164,240,167,244,170,241],null,steel,1.4);
 rect(c,-6,379,402,55,fade(c,379,55,'#85b3c1','#46748d'));
 for(let i=0;i<32;i++)rect(c,i*13,379,2,55,'#b9d6d9');
 rect(c,-6,377,402,4,'#527386');
 rect(c,-9,430,406,79,fade(c,430,70,'#eeb87d','#db9865'));
 rect(c,-9,430,406,5,'#f6ddad');
 rect(c,167,437,220,9,'#855e4e',4);
 for(let k=0;k<98;k++){
  const x=rand()*390,y=441+rand()*58;
  rect(c,x,y,1+rand()*8,1+rand()*2,k%3?'#ffdfac':'#c87b4e',1.2);
 }
 for(const x of [12,349]){
  path(c,[x-11,489,x-2,459,x+2,459,x+11,489],'#f26235','#ae5533',1);
  path(c,[x-7,479,x-5,471,x+5,471,x+7,479],'#fff1cc');
  rect(c,x-15,488,30,5,'#865a56',2);
 }
 rect(c,52,480,274,22,'#845952',4);
 rect(c,53,481,272,5,'#fff0ca',2);
 for(let k=0;k<13;k++){
  const x=53+k*21;
  path(c,[x,499,x+10,485,x+21,485,x+11,499],k%2?'#f57d46':'#ff9e44');
  path(c,[x+11,499,x+21,485,x+30,485,x+21,499],'#ffeac4');
 }
}
function tile(c,v,t){
 const k=v.kind;
 c.save();c.translate(v.x,v.y);
 if(v.vy>0)c.rotate((v.col%2?1:-1)*Math.min(.15,v.vy*.0005));
 rect(c,-18,-18,37,38,ink,3);
 if(k==='box'){
  rect(c,-18,-19,36,36,'#f29127',4,'#733d32',1.6);
  rect(c,-16,-17,32,30,'#ffc02b',4,'#fff6b8',2);
  rect(c,-13,-13,26,25,'#df751b',5,'#994520',1);
  for(const x of [-14,14])for(const y of [-15,13])disk(c,x,y,1.4,'#7e4329');
  star(c,0,0,11.5);
  const p=Math.sin(t*3+v.prize*2);
  if(p>0)blink(c,12,-12,p*6.8,'#fffef0');
 }else if(k==='glass'){
  rect(c,-17,-18,34,35,fade(c,-18,35,'#3b8bc8','#8be5fa'),1,'#3f6178');
  path(c,[-15,-15,-4,-15,-15,5],'#b9f7ff');
  path(c,[1,-15,9,-15,-10,13,-15,13,-15,8],'#cdfcff8a');
  path(c,[-16,13,-16,-16,16,-16],null,'#bbf8ff',2.8);
  rect(c,-17,13,34,4,'#a7cdd6');rect(c,-1,-16,2.5,32,'#467497');
  rect(c,-16,-4,32,2,'#42779f');
 }else if(k==='tnt'){
  rect(c,-17,-18,34,35,'#c72b34',2,'#812d2c');
  for(let x=-14;x<15;x+=10){
   rect(c,x,-15,8,30,'#ff4e3e',3);rect(c,x+1,-13,3,26,'#ff9372',1);
  }
  for(let y of [-12,7])rect(c,-17,y,34,5,ink,1);
  path(c,[-12,0,0,-13,12,0,0,13],'#fff2e2','#a72a23',1.4);
  path(c,[-2,-8,5,-8,1,-2,6,-2,-4,9,-1,2,-6,2],'#e63432');
  disk(c,12,-14,4,'#9b232c');disk(c,12,-14,2.7,Math.sin(8*t+v.level)>0?'#fffba7':'#ff613c');
 }else if(k==='brick'){
  rect(c,-18,-18,36,36,'#d7af88');
  for(let i=0;i<4;i++){
   const y=-18+i*9;
   let x=-17;
   for(const w of (i%2?[8,16,8]:[17,16])){
    rect(c,x,y,w,7.5,i%3===1?'#c7543c':'#d96a42',1);
    rect(c,x,y,w,2,'#f18d60',1);
    x+=w+1;
   }
  }
 }else if(k==='wood'){
  rect(c,-18,-18,35,36,'#bd6533',2,'#7d4933');
  for(let x=-15;x<15;x+=10){
   rect(c,x,-17,8,32,'#ee9d4b',1);rect(c,x,-17,2,32,'#ffd483');
   rect(c,x+5,-12+(x+15)*.3,1,9,'#b8673b');
  }
  path(c,[-15,15,14,-14],null,'#8b4c31',9);
  path(c,[-15,15,14,-14],null,'#f9bc65',6);
  for(const y of [-16,12])rect(c,-18,y,35,5,'#9a512d',1.5);
 }else{
  const metal=k==='steel';
  rect(c,-17,-18,34,35,metal?'#4d627d':'#a7b1af',2,metal?'#7093b4':'#758692',2);
  if(metal){
   for(const y of [-14,10])rect(c,-17,y,34,5,'#2f435d');
   rect(c,-14,-10,28,20,'#6987a7',2);
   for(const x of [-15,-4,7])path(c,[x,3,x+5,-4,x+11,-4,x+6,3],gold);
   for(const x of [-13,13])for(const y of [-14,13])disk(c,x,y,1.8,'#d5e1e3');
  }else{
   rect(c,-16,-16,32,3,'#dce2d9');rect(c,-16,12,32,4,'#84919c');
   for(const x of [-10,10])for(const y of [-9,8]){
    disk(c,x,y,2.8,'#cad2ce');disk(c,x,y-1,2.3,'#7b8490');
   }
  }
 }
 if(v.hp<hp[k]-.01)path(c,[-18,-7,-10,-9,-6,-4,0,-8,-2,2,10,8,8,13,15,17],null,'#30314b',2);
 if(v.hit>0)rect(c,-18,-19,36,36,'#fff5cd80',2);
 c.restore();
}
function iron(c,x,y,r,big,spin=0){
 c.save();c.translate(x,y);c.rotate(spin);
 const steel=c.createRadialGradient(-r*.4,-r*.54,1,-r*.16,-r*.3,r*1.25);
 steel.addColorStop(0,big?'#fff5bd':'#ddecfa');steel.addColorStop(.4,big?'#ffbf4c':'#6882a4');steel.addColorStop(.8,big?'#c84528':'#36415a');steel.addColorStop(1,big?'#ffe348':'#617394');
 disk(c,0,0,r,steel,big?'#963b23':'#212d45',2);
 c.beginPath();c.arc(0,0,r*.73,-2.8,-1.72);c.lineWidth=2.3;c.strokeStyle='#fffde7';c.stroke();
 c.beginPath();c.arc(0,0,r*.72,.01,1.4);c.strokeStyle=big?'#942427':'#24263d';c.stroke();
 if(big)path(c,[-2,-11,6,-11,0,-1,7,-1,-6,12,-1,2,-7,2],'#fffcbf','#ae572b');
 c.restore();
}
function cab(c,x,y,art){
 c.save();c.translate(x,y);
 rect(c,-26,0,56,13,'#cd6b24',4,ink,2);
 rect(c,-24,-45,48,51,gold,6,ink,2);
 rect(c,-20,-40,40,38,'#406983',3,ink,1.5);
 rect(c,-18,-38,36,31,'#8dcbd9',3);
 art.head(0,-22,32);
 rect(c,-19,-7,38,6,'#487286',2,ink);
 rect(c,-26,-47,52,6,'#fff18c',3,ink,1.6);
 rect(c,9,-55,9,8,'#ff6550',3,ink);
 rect(c,-20,4,18,3,'#704547',2);disk(c,19,6,3,sun,ink,1);
 c.restore();
}
function tower(c,g,art){
 const x=g.x-52,y=g.ball.y;
 const mast=x+4;
 // Lattice tower on a tracked base.
 rect(c,mast-13,63,26,352,'#80583a');
 rect(c,mast-10,63,20,345,'#ffcf57');
 for(let i=0;i<10;i++){
  const j=72+i*32;
  path(c,[mast-10,j,mast+10,j+15,mast-10,j+31],'#bf7037');
  path(c,[mast+10,j,mast-10,j+15,mast+10,j+31],null,'#fcac2c',4);
  rect(c,mast-12,j-2,24,3,'#e88b22');
 }
 rect(c,mast-12,63,3,331,'#ffed84');rect(c,mast+8,63,3,331,'#bb6830');
 rect(c,x-36,406,76,17,gold,5,ink,2);
 rect(c,x-42,417,90,21,ink,11);
 for(let i=-31;i<=37;i+=13){disk(c,x+i,427,7.9,'#65778a',ink);disk(c,x+i,427,3.7,'#c8c6b7',ink);}
 rect(c,x-38,416,82,5,'#e88b23',2,ink);
 cab(c,x,393,art);
 const boom=275+(x-50)*.15;
 path(c,[x-41,57,mast,21,boom-24,55],null,ink,2);
 path(c,[mast-12,57,mast,19,mast+13,57],gold,goldDark,1.5);
 rect(c,mast-3,21,6,37,'#ffdc66',2);
 disk(c,mast,22,4,'#ff6347',ink);
 rect(c,x-49,51,boom-x+49,18,'#ffd04c',2,ink,2);
 rect(c,x-44,55,boom-x+38,10,'#93623a',1);
 braces(c,x-44,55,boom-x+38,10,15,'#ffc031',3);
 rect(c,x-43,68,22,23,'#697786',1,ink);rect(c,x-42,71,20,4,'#9fb3bd');
 rect(c,x-49,51,boom-x+49,3,'#fff0a2',2);
 const p=g.ball,span=p.x-g.x;
 const trolley=g.x+Math.max(0,span)*.54+g.charge*(16+33*clamp((g.y-337)/40,0,1));
 rect(c,trolley-13,66,26,10,gold,3,ink,1.6);
 disk(c,trolley-8,70,2.3,ink);disk(c,trolley+8,70,2.3,ink);
 const dx=p.x-trolley,dy=y-76,len=Math.hypot(dx,dy);
 c.save();c.translate(trolley,76);c.rotate(-Math.atan2(dx,dy));
 path(c,[0,0,0,len],null,'#263145',3.2);path(c,[-.5,0,-.5,len],null,'#99a8b6',1);
 rect(c,-4,len-g.radius-6,8,9,'#798da8',2,ink);
 c.restore();
 // The cabin's physical power gauge follows its carriage.
 rect(c,7,445,145,19,'#27374e',7,'#fff4c6',1.6);
 for(let i=0;i<12;i++){
  const active=g.charge*12>i;
  rect(c,12+i*11.4,449,9,11,active?(i<6?'#61e8d1':i<10?'#ffda46':'#ff8060'):'#536076',2);
 }
}
function trajectory(c,g){
 const p=arc(g,1);
 if(g.swing)return;
 let blocked=false;
 const end=p.x;
 // The first contact is a full crosshair; dots after it assume penetration.
 for(let i=1;i<=80;i++){
  const a=arc(g,i/80);
  if(!blocked&&g.cells.some(v=>!v.removed&&collision(v,a,g.radius))){
   blocked=true;
   c.save();c.translate(a.x,a.y);c.strokeStyle='#fff9d2';c.lineWidth=2;
   c.beginPath();c.arc(0,0,9,0,PI*2);c.stroke();
   for(let r=0;r<4;r++){c.rotate(PI/2);path(c,[0,4,0,12],null,'#e6472a',2.3);}
   c.restore();
  }
  if(i%4===0&&i<79&&a.x>g.ball.x+g.radius+3){
   disk(c,a.x,a.y,blocked?1.7:2.3,blocked?'#fff8d2bb':'#fff9ba','#5d474b99',1);
  }
 }
 if(!blocked)disk(c,end,p.y,3.4,'#fa6c44','#fff9d8');
}
export function draw(c,g,art){
 c.save();c.lineCap=c.lineJoin='round';
 if(g.shake>0)c.translate(g.shake*16*Math.cos(92*g.elapsed),g.shake*16*Math.sin(119*g.elapsed));
 yard(c,g.elapsed);tower(c,g,art);
 for(const v of g.cells)if(!v.removed)tile(c,v,g.elapsed);
 trajectory(c,g);
 const p=g.ball;
 if(g.swing&&!g.swing.from){
  for(let i=0;i<4;i++)path(c,[p.x-10,p.y-8+i*5,p.x-30-i*6,p.y-6+i*5],null,'#fffac3cc',2);
 }
 iron(c,p.x,p.y,g.radius,g.power,((g.swing?.u||0)*3.4));
 if(g.charge>.995&&!g.swing)blink(c,p.x+g.radius*.57,p.y-g.radius*.55,6+3*Math.sin(g.elapsed*7),'#fff9ce');
 for(const ring of g.rings){
  const k=ring.age/.36,w=(ring.big?63:37)*k;
  c.globalAlpha=1-k;c.strokeStyle=ring.big?'#ff691f':'#fff4a7';c.lineWidth=9-6*k;
  c.beginPath();c.arc(ring.x,ring.y,w,0,PI*2);c.stroke();
  for(let i=0;i<6;i++)blink(c,ring.x+w*Math.cos(i*PI/3),ring.y+w*Math.sin(i*PI/3),8,'#fff6b8');
 }
 for(const d of g.dust){
  c.save();c.globalAlpha=Math.min(1,(.65-d.age)*3);c.translate(d.x,d.y);c.rotate(d.a);
  rect(c,-d.r,-.8*d.r,d.r*2,d.r*1.6,d.color,1);c.restore();
 }
 c.restore();
}
export function emblem(c,t,art){
 c.save();c.lineCap=c.lineJoin='round';
 path(c,[14,100,49,23,134,18],null,ink,16);
 path(c,[14,100,49,23,134,18],null,gold,12);
 path(c,[17,85,38,63,30,61,54,39,45,36,59,22,70,26,79,18,89,24,101,17,112,23,126,16],null,goldDark,2);
 const a=.73*Math.sin(t*3.2),x=130+49*Math.sin(a),y=21+49*Math.cos(a);
 path(c,[130,20,x,y],null,ink,3);disk(c,130,18,6,gold,ink,2);
 rect(c,4,101,77,21,ink,11);
 for(let k=0;k<5;k++){disk(c,15+13*k,111,6,'#707f94');disk(c,15+13*k,111,3,gold);}
 cab(c,44,90,art);iron(c,x,y,17,false,a);
 tile(c,{x:143,y:103,kind:'box',prize:2,hp:.8,vy:0},t);c.restore();
}
