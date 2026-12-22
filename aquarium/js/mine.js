import {FieldGame,clamp} from './field-base.js';

// Tile values describe destructible material, never a second collision map.
const levels=[
 [
 '...........',
 '...........',
 'sss#sss#sss',
 'so.ss#.ss#s',
 '#s.#.ss.1s#',
 'ss..os.ssss',
 'so.sss##oss',
 's2.##....ss',
 's##ss..os#s',
 's.sso.ss#ss',
 '#osss#s..os',
 'ss..sso.s3s',
 'ss##sss##ss',
 ],
 [
 '...........',
 '...........',
 's##ss#ss##s',
 'sso#swwssos',
 '#1s#sssw.s#',
 'sss....s.ss',
 '#o#......os',
 'ss.w.#.#s2s',
 's##wws.ss##',
 'sso.ww#so.s',
 's.sss.#s.ww',
 's##3sso.sss',
 '##sss#ss###',
 ],
 [
 '...........',
 '...........',
 '#ss##ss##s#',
 'sso#lls#oss',
 '#ss...ss#1#',
 'lls.s.#s#ss',
 's#.....sso#',
 's#ssll#ss.s',
 's2o#s..o#ll',
 '##ss..s#s#s',
 's.o#o.slsos',
 'ss#sss#3#ss',
 '##lls#ss###',
 ]
];
const roomTitles=['폐광','수정 동굴','용암 지대'];
const S=33,W=11,H=13,L=13.5,T=47;
const centre=i=>L+(i+.5)*S, middle=j=>T+(j+.5)*S;
const col=x=>Math.floor((x-L)/S), row=y=>Math.floor((y-T)/S);
const key=(i,j)=>j*W+i;
const inside=(i,j)=>i>=0&&i<W&&j>=0&&j<H;
const tau=Math.PI*2;
const dx=8,dy=30;
const rand=i=>{let v=Math.sin(i*71.26+5.1)*4711.6;return v-Math.floor(v);};
const isGem=k=>k==='1'||k==='2'||k==='3';
export class Game extends FieldGame{
 constructor({onEvent,characterId,random=Math.random}={}){
  super(135,onEvent);this.characterId=characterId;this.random=random;this.flashes=3;
  this.dust=[];this.springs=[];this.boom=null;this.pickHeld=this.jumpHeld=false;
  this.resetLevel(0);
 }
 resetLevel(n){
  this.room=n;
  const mirror=n>0&&this.random()<.5;
  this.grid=levels[n].flatMap(r=>mirror?[...r].reverse():[...r]);
  if(n>0&&this.random()<.5){
   // Move the buried veins, keeping every objective reachable.
   for(const [idx,to] of (n===1?[[45,56],[86,97],[124,123]]:[[53,42],[89,77],[128,126]])){
    const a=key(mirror?10-idx%11:idx%11,Math.floor(idx/11));
    const b=key(mirror?10-to%11:to%11,Math.floor(to/11));
    [this.grid[a],this.grid[b]]=[this.grid[b],this.grid[a]];
   }
  }
  this.hits=new Set();
  this.stones=[];this.dust=[];this.springs=[];this.boom=null;
  this.bats=[];
  if(n){
   const j=6;
   this.bats.push({x:centre(5),y:middle(j),j,dir:1});
   if(n===2)this.bats.push({x:centre(1),y:middle(1),j:1,dir:1});
  }
  Object.assign(this.player,{x:centre(5),y:T+2*S,dir:'right',moving:false,vy:0});
  this.pickHeld=this.jumpHeld=false;
  this.puff=this.pickTime=this.jumpTime=this.hitTime=this.blink=this.wet=0;
  this.face=1;this.aim={x:0,y:1};
  this.pickQueued=this.jumpQueued=false;
  this.clearing=0;this.gathered=0;this.queuedMove=null;
 }
 get statusText(){return roomTitles[this.room]+' '+this.gathered+'/3';}
 get canMove(){return !this.ended&&!this.clearing&&!this.hitTime;}
 solid(i,j){return !inside(i,j)||this.grid[key(i,j)]!=='.';}
 target(){
  const p=this.player,i=col(p.x),j=row(p.y-dy*.5);
  let a=i+this.aim.x,b=j+this.aim.y;
  if(this.aim.x&&(!this.solid(a,b)||!inside(a,b))){
   for(const yy of [row(p.y-1),row(p.y-dy+1)]){
    if(inside(a,yy)&&this.solid(a,yy)){b=yy;break;}
   }
  }
  // When straddling the edge of a platform, mine the supporting block.
  if(this.aim.y&&inside(a,b)&&!this.solid(a,b)){
   for(const x of [col(p.x-dx),col(p.x+dx)]){
    if(inside(x,b)&&this.solid(x,b)){a=x;break;}
   }
  }
  return {i:a,j:b};
 }
 action(i,down){
  if(i===0){this.pickHeld=down&&this.canMove;if(this.pickHeld)this.pickQueued=true;}
  if(i===1){this.jumpHeld=down&&this.canMove;if(this.jumpHeld)this.jumpQueued=true;}
 }
 cancelAction(){this.pickHeld=this.jumpHeld=this.pickQueued=this.jumpQueued=false;}
 spray(x,y,color,n=9){
  for(let i=0;i<n;i++){
   const a=Math.random()*tau,v=Math.random()*96+25;
   this.dust.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-45,age:0,color,r:1.5+Math.random()*2.4});
  }
 }
 crack(i,j,blast=false){
  if(!inside(i,j))return;
  const idx=key(i,j),k=this.grid[idx],x=centre(i),y=middle(j);
  if(k==='.')return;
  const gem=isGem(k),armored=k==='#'||k==='o';
  this.spray(x,y,gem?'#fff6a2':armored?'#d6dcf7':k==='l'?'#ffb029':k==='w'?'#5cdaff':'#f4c496',gem?15:6);
  if(armored&&!blast&&!this.hits.has(idx)){this.hits.add(idx);return;}
  this.grid[idx]='.';this.hits.delete(idx);
  if(gem){
   this.gathered++;
   if(this.gathered===3&&this.room<2)this.clearing=1.15;
   this.award(this.room*3+Number(k),x,y);
  }
  if(k==='l'||k==='w'){
   this.springs.push({x,y,k,age:0,life:k==='w'?5.2:3.5});
  }
 }
 flash(){
  if(!this.canMove||this.flashes<=0||this.boom)return false;
  const {i,j}=this.target();
  const a=clamp(i,0,W-1),b=clamp(j,0,H-1);
  this.flashes--;this.boom={x:centre(a),y:middle(b),age:0};
  for(let y=b-2;y<=b+2;y++)for(let x=a-2;x<=a+2;x++){
   if(!this.ended&&Math.hypot(x-a,y-b)<=2.25)this.crack(x,y,true);
  }
  this.bats=this.bats.filter(o=>Math.hypot(o.x-centre(a),o.y-middle(b))>85);
  this.stones=this.stones.filter(o=>Math.hypot(o.x-centre(a),o.y-middle(b))>85);
  this.blink=Math.max(this.blink,1);return true;
 }
 hurt(what){
  if(this.blink||this.clearing||this.ended)return;
  this.hitTime=1.15;this.blink=2.3;this.cancelAction();this.say(what,1.12);
  this.spray(this.player.x,this.player.y-18,'#ffe27a');
 }
 move(dt,input){
  const p=this.player;
  for(const prop of ['puff','pickTime','jumpTime','hitTime','blink','wet'])this[prop]=Math.max(0,this[prop]-dt);
  if(this.clearing){
   this.clearing=Math.max(0,this.clearing-dt);
   if(!this.clearing){
    this.resetLevel(this.room+1);this.onEvent({type:'fieldRoom',room:this.room});
    this.say(roomTitles[this.room],1.05);
   }
   return;
  }
  let x=input.x||0,y=input.y||0;
  if(this.queuedMove){x=x||this.queuedMove.x;y=y||this.queuedMove.y;this.queuedMove.left-=dt;if(this.queuedMove.left<=0)this.queuedMove=null;}
  if(this.hitTime)x=y=0;
  if(x)this.face=Math.sign(x);
  if(x||y)this.aim=y?{x:0,y:Math.sign(y)}:{x:this.face,y:0};
  if(this.canMove&&(this.pickQueued||input.a||this.pickHeld)&&!this.pickTime){
   this.pickTime=.345;this.pickQueued=false;
   const {i,j}=this.target();
   this.swing={...this.aim};
   this.crack(i,j);
   this.bats=this.bats.filter(b=>{
    if(Math.hypot(b.x-centre(i),b.y-middle(j))>26&&Math.hypot(b.x-p.x,b.y-p.y+16)>22)return true;
    this.spray(b.x,b.y,'#dc9bef');return false;
   });
   if(this.clearing||this.ended)return;
  }
  if(this.canMove&&(this.jumpQueued||input.b||this.jumpHeld)&&!this.jumpTime){
   p.vy=-286;this.jumpTime=.31;this.jumpQueued=false;this.puff=.24;
   this.spray(p.x,p.y,'#fff5cd',5);
  }
  const oldX=p.x;
  let nx=p.x+x*dt*(this.wet?65:122);
  if(x){
   const a=col(nx+Math.sign(x)*dx);
   if(this.solid(a,row(p.y-.01))||this.solid(a,row(p.y-dy+.01)))
    nx=L+(x>0?a:a+1)*S-(dx+.01)*Math.sign(x);
  }
  p.x=clamp(nx,L+dx+.02,L+W*S-dx-.02);
  p.moving=Math.abs(p.x-oldX)>.01;
  if(p.moving)p.walk+=dt;
  p.dir=this.face===1?'right':'left';
  p.vy=Math.min(this.wet?130:330,p.vy+dt*770);
  let ny=p.y+p.vy*dt;
  const b=row(ny+(p.vy<0?-dy:0));
  if(this.solid(col(p.x-dx),b)||this.solid(col(p.x+dx),b)){
   ny=T+S*(p.vy<0?b+1:b)+(p.vy<0?dy+.01:0);
   p.vy=0;
  }
  p.y=clamp(ny,T+dy+.01,T+S*H);
 }
 tick(dt){
  const p=this.player;
  this.dust=this.dust.filter(e=>{e.age+=dt;e.x+=dt*e.vx;e.y+=dt*e.vy;e.vy+=450*dt;return e.age<.45;});
  if(this.boom&&(this.boom.age+=dt)>.48)this.boom=null;
  if(this.clearing||this.ended)return;
  // Unsupported stones shake before dropping; they shatter on impact.
  for(let j=H-2;j>=0;j--)for(let i=0;i<W;i++){
   const idx=key(i,j);
   if(this.grid[idx]!=='o'||this.solid(i,j+1))continue;
   this.grid[idx]='.';this.hits.delete(idx);
   this.stones.push({x:centre(i),y:middle(j),i,wait:.68,v:0});
  }
  this.stones=this.stones.filter(o=>{
   if(o.wait>0){o.wait-=dt;return true;}
   o.v+=600*dt;o.y+=o.v*dt;
   if(Math.abs(o.x-p.x)<21&&Math.abs(p.y-15-o.y)<24){
    this.hurt('낙석에 맞았어요!');this.spray(o.x,o.y,'#cbb296');return false;
   }
   this.bats=this.bats.filter(b=>Math.hypot(b.x-o.x,b.y-o.y)>21);
   if(this.solid(o.i,row(o.y+14))){this.spray(o.x,o.y,'#b5a0a0');return false;}
   return true;
  });
  for(const bat of this.bats){
   const dx=bat.dir*dt*(this.room===1?55:73);
   if(this.solid(col(bat.x+dx+9*bat.dir),bat.j))bat.dir*=-1;
   else bat.x+=dx;
   bat.y=middle(bat.j)+Math.sin(this.elapsed*5)*4;
   if(Math.hypot(bat.x-p.x,bat.y-p.y+15)<19)this.hurt('박쥐와 부딪혔어요!');
  }
  this.springs=this.springs.filter(f=>{
   f.age+=dt;
   if(f.age>.27&&Math.hypot(f.x-p.x,f.y-p.y+15)<34){
    if(f.k==='l')this.hurt('용암에 데었어요!');
    else this.wet=.65;
   }
   return f.age<f.life;
  });
 }
}

// All scenery is drawn at canvas resolution. The cache contains only static
// stonework and rails, so breaking a tile is reflected in the very next frame.
const palettes=[
 ['#352039','#814641','#b96748','#d68857','#f8bc78','#5f3539','#e7a965','#ffe090'],
 ['#161c46','#364784','#4564a3','#658bd2','#91dffc','#23355e','#4edbfa','#bafffe'],
 ['#351633','#693956','#945263','#b95d5f','#ffb273','#482440','#ff692d','#ffea96']
];
function oval(c,x,y,rx,ry,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill();
}
function poly(c,fill,pts,stroke,width=1){
 c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
 if(fill){c.closePath();c.fillStyle=fill;c.fill();}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function line(c,color,width,...pts){poly(c,null,pts,color,width);}
function box(c,x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
function glow(c,x,y,r,color){
 const grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
 oval(c,x,y,r,r,grad);
}
function sparkle(c,x,y,r){
 poly(c,'#fffdef',[x-r,y,x-r*.21,y-r*.21,x,y-r*1.42,x+r*.21,y-r*.21,x+r,y,x+r*.21,y+r*.21,x,y+r*1.42,x-r*.21,y+r*.21]);
}
function lamp(c,x,y,n=0){
 const color=palettes[n][7];
 line(c,'#2b1928',2.7,x,y-38,x,y);
 glow(c,x,y,55,palettes[n][6]+'c5');
 box(c,x-7,y-8,14,18,4,'#472d3f');
 box(c,x-5.5,y-6,11,13,2,color);
 box(c,x-2.5,y-3,5,9,2,'#fffdea');
 line(c,'#382936',2,x-8,y-6,x+8,y-6);
 poly(c,'#674151',[x-7,y-7,x-3,y-11,x+3,y-11,x+7,y-7]);
 box(c,x-6,y+7,12,2,1,'#c89968');
}
function crystal(c,x,y,h,r,colors){
 c.save();c.translate(x,y);c.rotate(r);c.scale(h/22,h/22);
 poly(c,colors[0],[-4,0,-4,-15,0,-22,5,-14,4,0]);
 poly(c,colors[1],[0,0,0,-22,5,-14,4,0]);
 poly(c,colors[2],[-4,-15,0,-22,5,-14,0,-12]);
 line(c,'#ffffffb3',.8,-3,-5,-3,-13,0,-20);c.restore();
}
function back(c,n){
 const pal=palettes[n],beam=n===1?'#80607a':'#996047';
 const light=n===1?'#c59398':'#da9558';
 const g=c.createLinearGradient(0,0,0,500);g.addColorStop(0,pal[0]);g.addColorStop(.45,pal[5]);g.addColorStop(1,pal[0]);
 c.fillStyle=g;c.fillRect(0,0,390,500);
 for(let j=0;j<4;j++){
  const y=113+126*j;
  for(let a=0;a<12;a++){
   const x=a*36-15,o=rand(a+j*17);
   poly(c,'#120c2649',[x,y-120,x+40,y-120,x+30,y-120+o*58,x+8,y-96]);
   poly(c,'#100c213c',[x,y,x+10,y-7-40*o,x+19,y-9,x+42,y-18-o*39,x+55,y]);
  }
  c.fillStyle='#18112691';c.beginPath();c.arc(195,y-9,58,Math.PI,tau);c.lineTo(253,y);c.lineTo(137,y);c.fill();
  for(let i=0;i<4;i++){
   const x=18+i*118;
   line(c,'#25182fcc',10,x,y,x+5,y-69,x+43,y-94,x+88,y-94,x+121,y-67,x+120,y);
   line(c,'#412b3d',5,x,y,x+5,y-69,x+43,y-94,x+88,y-94,x+121,y-67,x+120,y);
  }
  if(n===1){
   for(let i=0;i<33;i++)crystal(c,rand(i+1)*390,y,9+rand(i)*29,rand(i)*1.2-.6,['#3583b7','#344697','#7ce3ea']);
  }else if(n===2){
   for(let i=0;i<11;i++)glow(c,25+35*i,y+10,60,'#ff541860');
   line(c,'#e85435',3,6,y-5,108,y-6,165,y-4,235,y-7,381,y-6);
   for(let i=0;i<20;i++)oval(c,380*rand(i),y-5-rand(i+4)*30,1,2,'#ffab45af');
  }
  for(const x of [49,341]){
   const d=x<150?1:-1;
   line(c,'#2c1e30',13,x,y,x,y-97,x+39*d,y-97);
   line(c,beam,9,x,y,x,y-97,x+39*d,y-97);
   line(c,'#2c1e30',11,x,y-55,x+d*39,y-95);
   line(c,beam,7,x,y-55,x+d*39,y-95);
   for(let i=0;i<3;i++)line(c,light,1,x-3,y-96+i*38,x-3,y-76+i*38);
   box(c,x-7,y-20,14,6,1,'#423045');oval(c,x,y-17,1.7,1.7,'#ab9a9f');
  }
  box(c,8,y-100,374,9,1,beam);line(c,light,1,14,y-99,377,y-99);
  c.beginPath();c.moveTo(12,y-96);c.quadraticCurveTo(142,y-50,272,y-96);c.quadraticCurveTo(328,y-77,382,y-96);
  c.strokeStyle='#241729';c.lineWidth=2;c.stroke();
  lamp(c,101,y-59,n);lamp(c,289,y-59,n);
  for(let k=0;k<2;k++){
   const x=k?318:71;
   if(n!==1)for(let i=0;i<3;i++)crystal(c,x+i*9,y,14+i%2*11,i*.55-.55,n?['#f45227','#c33336','#ffb459']:['#d89046','#99564a','#ffcd65']);
  }
  line(c,'#c3958a',2,5,y-3,385,y-3);line(c,'#241730',3,5,y,385,y);
  // Abandoned ore cart on the far side of the platform.
  const ox=j%2?301:128;
  for(let k=-1;k<=1;k++)oval(c,ox+10*k,y-20,7,6+rand(k+3)*5,'#9f7263');
  poly(c,'#67526d',[ox-20,y-22,ox+20,y-22,ox+15,y-7,ox-15,y-7],'#332133',2);
  line(c,'#ad8a87',3,ox-20,y-21,ox+20,y-21);
  for(const x of [ox-10,ox+10]){oval(c,x,y-6,4.5,4.5,'#2b1c2f');oval(c,x,y-6,2.3,2.3,'#b39589');}
 }
 for(const x of [0,377])for(let j=0;j<16;j++){
  box(c,x,31*j,14,31,3,pal[1]);line(c,pal[3],2,x+2,31*j+3,x+11,31*j+2);
 }
 box(c,0,476,390,24,0,pal[0]);box(c,0,476,390,7,1,pal[3]);line(c,pal[4],1,0,477,390,477);
 for(let x=6;x<390;x+=27)oval(c,x,486,4,3,pal[2]);
}
function tile(c,x,y,p,k,idx,broken){
 const v=rand(idx),iron=k==='#',light=iron?'#b6a9c4':p[4],main=iron?'#665978':v>.5?p[2]:p[3],dark=iron?'#423c5c':p[1],rim=iron?'#998ca9':p[3];
 c.save();c.translate(x-16.5,y-16.5);
 c.fillStyle=p[0];c.fillRect(-.3,-.3,33.6,33.6);
 const a=4+rand(idx+2)*5;
 poly(c,dark,[.5,a,5,1,30,1,32.5,5,32.5,28,30,32,5,32,.5,29]);
 poly(c,main,[1,a,5,1,29,1,32,6,31,21+a/2,24,27,18,26,8,29,1,24]);
 poly(c,light,[1,a,5,1,29,1,31,4,18,3,12,5,6,4]);
 poly(c,dark,[1,18,7,23,14,24,22,20,28,21,32,17,30,26,19,28,9,30,2,26]);
 poly(c,rim,[3,12,12,6,21,7,24,15,17,21,10,21]);
 if(iron){
  poly(c,'#867b9c',[3,13,13,6,22,10,26,22,21,27,11,23]);
  line(c,'#e7d9e3',2,5,13,13,7,19,9);
  line(c,'#524360',1.8,12,22,14,16,21,14,24,9,31,8);
  line(c,'#ffc774',2,23,21,26,19,27,14);
  oval(c,11,14,2,1.4,'#f7c786');
 }else{
  for(let n=0;n<4;n++){
   const X=5+rand(idx*9+n+5)*23,Y=8+rand(idx*21+n+2)*15;
   oval(c,X,Y,1.8,1.35,n===0?light:dark);
  }
  if(v>.47)line(c,dark,1.1,24,4,20,9,22,14,16,16);
 }
 c.restore();
 if(k==='o')boulder(c,x,y);
 if(broken){
  line(c,'#271d36',2.5,x+1,y-14,x-4,y-4,x+3,y,x-4,y+5,x-1,y+14);
  line(c,'#271d36',2,x-4,y-4,x-11,y-5);line(c,'#271d36',2,x+2,y,x+11,y+5);
 }
}
function boulder(c,x,y){
 c.save();c.translate(x,y);
 poly(c,'#473349',[-15,6,-14,-7,-5,-14,7,-14,14,-6,15,6,8,14,-6,15],'#251832',1.7);
 poly(c,'#65566c',[-14,1,-12,-7,-5,-13,6,-13,12,-6,11,4,3,10,-9,8]);
 poly(c,'#948397',[-13,-5,-4,-13,6,-13,10,-8,7,-4,-6,-2,-13,3]);
 line(c,'#e1d4d0',1.7,-10,-7,-4,-11,3,-11);
 line(c,'#47334a',1.6,12,-5,6,1,3,6);
 c.restore();
}
const jewelColors=[['#117774','#27e2ab','#a8fff1','#199db5'],['#6335c2','#a28aff','#f6dfef','#8644ea'],['#b92566','#ff4776','#ffdeee','#ee2561']];
function jewel(c,x,y,r,n,t){
 const colors=jewelColors[n];c.save();c.translate(x,y);c.scale(r,r);
 glow(c,0,0,27,colors[1]+'b8');
 poly(c,colors[0],[-14,-4,-8,-11,8,-11,14,-4,0,13],'#ffffcf',2.4);
 poly(c,colors[1],[-13,-4,-8,-10,8,-10,13,-4,0,12]);
 poly(c,colors[2],[-13,-4,-8,-10,0,-10,-6,-4]);
 poly(c,colors[3],[-6,-4,5,-4,0,12]);
 poly(c,colors[2],[-13,-4,-6,-4,0,12]);
 poly(c,colors[0],[5,-4,13,-4,0,12]);
 line(c,'#fffee4',1,-13,-4,13,-4);
 line(c,'#fffbe6',.9,-6,-4,0,-10,5,-4);
 sparkle(c,8,-9,3+Math.sin(t*5)*2.5);
 sparkle(c,-13,6,Math.max(0,2*Math.cos(t*3)));
 c.restore();
}
function fluid(c,x,y,k,t,a){
 const water=k==='w',light=water?'#b8fffc':'#fff483',mid=water?'#2fd7f9':'#ff9121',dark=water?'#1677bf':'#ea3730';
 c.save();c.translate(x,y);
 const w=a?29:14,h=a?10:13;
 if(a)c.globalAlpha=clamp(a,0,1);
 glow(c,0,0,w+13,mid+'a4');
 box(c,-w,-h,w*2,h*2,6,dark);
 const pts=[];
 for(let i=-w;i<=w;i+=2)pts.push(i,Math.cos(i*.3+t*4)*1.5-h*.43);
 poly(c,mid,[...pts,w,h-4,0,h,-w,h-4]);poly(c,null,pts,light,2.5);
 for(let j=0;j<4;j++){
  const u=(j*.38+t*.7)%1;
  oval(c,Math.sin(j*8+t)*.76*w,h-u*(h*2+5),1.4,1.7,light);
 }
 if(!water)poly(c,'#fff09e',[0,10,-6,6,-4,-1,-2,2,2,-7,2,0,5,-2,6,5]);
 c.restore();
}
function bat(c,x,y,t){
 c.save();c.translate(x,y);const fl=Math.sin(t*18)*5;
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1);
  poly(c,'#8d56b2',[4,-3,13,fl-6,20,fl-5,16,fl+4,13,fl+2,8,7,4,6],'#341945',1.4);
  line(c,'#c892da',1,7,-2,13,fl-5,18,fl-5);c.restore();
 }
 poly(c,'#422254',[-8,-9,-2,-5,3,-5,8,-9,7,4,0,9,-7,4],'#22152c',1.6);
 for(const a of [-3,3]){oval(c,a,-1,2.2,1.8,'#ffec5e');oval(c,a+1,-1,.85,1.4,'#7a1935');}
 poly(c,'#fff6de',[-3,3,3,3,1,5,-1,5]);c.restore();
}
function pick(c,x,y,angle,scale){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
 line(c,'#4e2732',5.8,-4,0,20,0);line(c,'#eea955',3.1,-4,0,20,0);
 poly(c,'#9ab4d0',[15,-12,21,-5,22,4,16,12,18,5,18,-4],'#2c253c',1.7);
 line(c,'#fff',1.1,17,-9,20,-5,21,3);box(c,16,-2,7,4,1,'#ffd758');c.restore();
}
const cache=new WeakMap();
function scene(c,g){
 const n=g.room,p=palettes[n];
 const id=n+':'+g.grid.join('')+':'+Array.from(g.hits).join('.');
 let entry=cache.get(g);
 if(entry?.id===id){c.drawImage(entry.canvas,0,0,390,500);return;}
 if(!entry&&typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=780;canvas.height=1000;
  entry={canvas,id:''};cache.set(g,entry);
 }
 const pen=entry?.canvas.getContext('2d')||c;
 pen.save();if(entry)pen.scale(2,2);pen.lineJoin=pen.lineCap='round';back(pen,n);
 g.grid.forEach((k,idx)=>{
  if(k!=='.')tile(pen,centre(idx%W),middle(Math.floor(idx/W)),p,k,idx,g.hits.has(idx));
 });
 pen.restore();if(entry){entry.id=id;c.drawImage(entry.canvas,0,0,390,500);}
}
export function draw(c,g,art){
 const p=g.player,t=g.elapsed;
 c.save();c.lineJoin=c.lineCap='round';
 scene(c,g);
 for(const x of [101,289])glow(c,x,54,32+3*Math.sin(t*6+x),'#ffdc8840');
 g.grid.forEach((k,idx)=>{
  const x=centre(idx%W),y=middle(Math.floor(idx/W));
  if(isGem(k))jewel(c,x,y+Math.sin(t*3+idx)*1.5,1,g.room,t+idx);
  if(k==='w'||k==='l')fluid(c,x,y,k,t+idx,0);
 });
 for(const b of g.stones){
  boulder(c,b.x+(b.wait>0?1.6*Math.cos(t*40):0),b.y);
  if(b.wait>0){glow(c,b.x,b.y+21,16,'#ff814ac9');line(c,'#ffdc3f',3,b.x-6,b.y+16,b.x,b.y+22,b.x+6,b.y+16);}
 }
 for(const a of g.springs)fluid(c,a.x,a.y,a.k,t,Math.min(1,2*(a.life-a.age)));
 for(const b of g.bats)bat(c,b.x,b.y,t);
 if(g.canMove){
  const {i,j}=g.target(),x=centre(i),y=middle(j);
  if(inside(i,j)&&g.solid(i,j)){
   c.strokeStyle='#ffef93';c.lineWidth=2;
   for(const a of [-1,1])for(const b of [-1,1])
    line(c,'#fff5a8',2.5,x+a*7,y+b*15,x+a*15,y+b*15,x+a*15,y+b*7);
  }
 }
 c.save();
 if(g.blink>0)c.globalAlpha=.73+.24*Math.sin(t*29);
 glow(c,p.x,p.y-18,43,'#ffea8970');oval(c,p.x,p.y,11,2.8,'#26142383');
 art.hero(p.x,p.y,34,p.dir,p.moving,p.walk);
 const s=g.pickTime>0?g.swing:{x:g.face,y:0},face=g.face;
 const ang=Math.atan2(s?.y||0,s?.x||0)+face*(g.pickTime>0?-.88*(g.pickTime/.345)**2:-.94);
 pick(c,p.x+face*7,p.y-13,ang,g.pickTime>0?1:.79);
 if(g.hitTime>0)for(let i=0;i<3;i++)sparkle(c,p.x+Math.cos(t*6+i*tau/3)*14,p.y-37+Math.sin(t*6+i*tau/3)*4,3.5);
 c.restore();
 for(const d of g.dust){
  c.save();c.globalAlpha=Math.max(0,1-d.age/.45);c.translate(d.x,d.y);c.rotate(d.age*12+d.x);
  box(c,-d.r,-d.r,d.r*2,d.r*2,1,d.color);c.restore();
 }
 if(g.boom){
  const b=g.boom,u=b.age/.48;c.save();c.globalAlpha=1-u;
  glow(c,b.x,b.y,90,'#ffcd38dc');c.strokeStyle='#fff098';c.lineWidth=7*(1-u);
  c.beginPath();c.arc(b.x,b.y,10+68*(1-(1-u)**3),0,tau);c.stroke();c.restore();
 }
 if(g.clearing){c.fillStyle='rgba(255,246,194,'+(.65*Math.sin((1.15-g.clearing)/1.15*Math.PI))+')';c.fillRect(0,0,390,500);}
 c.restore();
}
export function emblem(c,t,art){
 c.save();c.lineJoin=c.lineCap='round';
 const k=(t%1.45)/1.45,a=Math.sin(Math.PI*clamp(k*1.7,0,1))**2;
 tile(c,120,89,palettes[0],'s',3,false);
 art.hero(62,106,76,'right',false,0);
 pick(c,77,79,-1.3+1.5*a,1.9);
 jewel(c,121,79-12*Math.sin(t*3),1.35,0,t);
 for(let i=0;i<5;i++)if(k>.26&&k<.64){
  const u=(k-.26)/.38;sparkle(c,113+Math.cos(i*1.1)*u*36,80-25*u+17*Math.sin(i*3)*u,3.5*(1-u));
 }
 c.restore();
}
