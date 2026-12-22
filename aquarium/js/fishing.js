import {FieldGame,clamp} from './field-base.js';
const names=['','피라미','붕어','잉어','메기','황금 물고기'];
const hues=['','#82d3f3','#9fba75','#ff814a','#657da2','#ffcd26'];
const dark=['','#316492','#376c58','#b04025','#354661','#df800d'];
const lengths=[0,39,52,68,85,74];
const water=125;
const dist=(x,y)=>Math.hypot(x,y);
export class Game extends FieldGame {
 constructor({onEvent,random=Math.random}={}){
  super(Infinity,onEvent);this.boat=158;this.hook={x:195,y:156};this.flashes=1;this.tries=5;
  this.line=42;this.level=0;this.tension=40;this.cool=0;this.catchTime=0;this.splash=0;
  this.a=false;this.b=false;this.random=random;this.fish=[];this.spawn();
 }
 spawn(){
  this.fish=[];
  for(const [level,count] of [[1,4],[2,3],[3,3],[4,2]])for(let i=0;i<count;i++){
   let dir=(i+level)%2?1:-1;
   this.fish.push({level,x:((i+.45+this.random()*.35)*390/count),base:148+level*65+12*Math.sin(i*2+level),
    y:148+level*65,phase:this.random()*6.28,dir,speed:26+this.random()*24+level*3,retreat:0});
  }
 }
 get statusText(){return this.level?names[this.level]+' +'+this.level:this.golden?'깊이 내리기':'낚시 중'}
 get struggling(){return this.level>0&&this.catchTime>.65&&((this.catchTime-.65)%2.8)<(.62+this.level*.095)}
 get canUse(){return this.flashes>0&&!this.ended&&!this.cool&&this.level<5}
 action(i,down){if(this.ended)return;this[i?'b':'a']=down}
 cancelAction(){this.a=false;this.b=false}
 flash(){
  if(!this.canUse)return false;
  this.golden=true;this.flashes--;
  this.fish.push({level:5,x:this.hook.x>195?0:390,y:300,base:300,speed:127,phase:0,dir:1,retreat:0});
  this.say('바늘을 깊이 내려 보세요!',1.15);return true;
 }
 move(dt,input){
  if(this.cool>0)return;
  const q=this.queuedMove,dx=input.x||q?.x||0,dy=input.y||q?.y||0;
  if(q&&(q.left-=dt)<=0)this.queuedMove=null;
  this.boat=clamp(this.boat+dx*dt*147,30,315);
  const reel=this.a||input.a||dy<0,letOut=this.b||input.b||dy>0;
  let stress=this.struggling;
  this.reeling=reel;this.out=letOut;
  if(!this.level){
   this.line+=dt*(letOut?139:reel?-167:0);
  }else{
   this.catchTime+=dt;
   const n=this.level;
   if(reel&&!letOut){
    this.line-=dt*(stress?20:139-n*10);
    this.tension+=dt*(stress?48+n*8:4+n*2);
   }else if(letOut){
    this.line+=dt*85;this.tension-=dt*(stress?23:35);
   }else{
    this.tension+=dt*(stress?11+n*2:-9);
   }
   if(this.tension<=0||this.tension>=100){this.land(false);return}
  }
  this.line=clamp(this.line,23,342);
  this.hook.x+=(this.boat+37-this.hook.x+Math.sin(this.elapsed*12)*(stress?13:1))*dt*7;
  this.hook.y=115+this.line;
  if(this.level&&this.line<=25)this.land(true);
 }
 land(ok){
  const level=this.level;this.tries--;this.cool=1.1;this.splash=1;this.raised=ok?level:0;
  this.say(ok?names[level]+'  +'+Math.min(9-this.banked.size,level):this.tension<=0?'줄이 느슨해져 놓쳤어요':'낚싯줄이 끊어졌어요',1.1);
  this.level=0;this.golden=false;this.hook.y=145;this.line=30;
  if(ok)for(let i=0;i<level&&!this.ended;i++)this.award(this.banked.size+1,clamp(this.hook.x+23*(i-(level-1)/2),18,372),162-(i%2)*22);
 }
 tick(dt){
  if(this.cool>0){
   this.cool=Math.max(0,this.cool-dt);this.splash=this.cool/1.1;
   if(!this.cool){if(this.tries===0)this.finish(true);else this.spawn()}
   return;
  }
  for(const f of this.fish){
   f.phase+=dt*2.1;
   const h=this.hook,r=f.level,dx=h.x-f.x,dy=h.y-f.y,d=dist(dx,dy);
   const hungry=this.golden?r===5:r===this.level+1;
   const baitReady=h.y>=(this.golden?305:168);
   const near=hungry&&baitReady&&d<(this.golden?655:62+r*6);
   if(near){
    f.dir=dx>0?1:-1;
    f.x+=dx*dt*Math.min(7,(f.speed+50)/Math.max(1,d));f.y+=dy*dt*Math.min(7,(f.speed+50)/Math.max(1,d));
   }else{
    f.x+=f.dir*dt*f.speed;f.y+=(f.base-f.y+Math.cos(f.phase)*12)*dt*2;
    if(f.x>385)f.dir=-1;if(f.x<5)f.dir=1;
   }
   if(near&&d<17+r*2){
    this.catchTime=0;this.level=r;this.tension=39+2*r;
    this.fish.splice(this.fish.indexOf(f),1);
    this.golden=false;
    break;
   }
   f.target=hungry;
  }
 }
}
const tau=Math.PI*2;
function oval(c,x,y,w,h,fill,line='',lw=1.4){
 c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=fill;c.fill();if(line){c.strokeStyle=line;c.lineWidth=lw;c.stroke()}
}
function path(c,s,fill='',line='',lw=1.6){
 const p=new Path2D(s);if(fill){c.fillStyle=fill;c.fill(p)}if(line){c.strokeStyle=line;c.lineWidth=lw;c.stroke(p)}
}
function box(c,x,y,w,h,r,fill){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()}
function text(c,s,x,y,size,color){c.font='800 '+size+'px sans-serif';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)}
function gradient(c,y,h,colors){const g=c.createLinearGradient(0,y,0,h);colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g}
function fish(c,r,x,y,dir,phase,active,scale=1){
 c.save();c.translate(x,y);const len=lengths[r]*scale;c.scale(dir*len/66,len/66);
 c.rotate(Math.sin(phase)*.065);
 const ink=dark[r],color=hues[r];
 if(active){c.shadowColor=r===5?'#ffe244':'#b9fff1';c.shadowBlur=9}
 c.save();c.translate(-17,0);c.scale(.92+.12*Math.sin(phase*4),1);
 path(c,'M1 -3 Q-6 -12 -17 -14 Q-14 -2 -17 0 Q-14 6 -17 13 Q-6 11 1 3Z',color,ink);c.restore();
 path(c,'M-10 -9 Q-5 -22 10 -16 L15 -8 M-11 9 Q-3 19 5 15 L12 8',ink,ink);
 const h=r===4?10:14;
 oval(c,4,0,26,h,gradient(c,-h,h,[ink,color,color,'#fffcd4']),ink);
 c.shadowBlur=0;
 if(r===3||r===5){
  path(c,'M-10 -10Q-4 -4 -9 3M-2 -11Q4 -4 -1 4M6 -12Q12 -5 7 2','','#fff3be92',2.6);
 }else for(let i=0;i<5;i++)oval(c,-11+i*5,-3+Math.sin(i)*2,1.6,1.1,'#fff8c77d');
 path(c,'M9 2Q-3 -1 -4 9Q6 10 9 2',color,ink,1.05);
 oval(c,19,-3,5,5,'#fff8e7',ink,1);oval(c,20,-3,2.8,3,'#16334b');oval(c,20.7,-4.4,1,1,'white');
 path(c,'M25 3 Q28 5 30 2','',ink,1.2);
 if(r===4)path(c,'M26 2 Q41 0 38 14 M23 5 Q31 9 24 14','',ink,1.75);
 if(r===5)path(c,'M4 -13 L1 -23 L7 -20 L11 -26 L15 -20 L22 -23 L18 -12Z','#fff789','#c9740a');
 c.restore();
}
function lake(c,t){
 c.fillStyle=gradient(c,0,125,['#7bccfa','#ffefd9']);c.fillRect(0,0,390,129);
 oval(c,294,36,24,24,'#fff4ae');
 for(const [x,y] of [[61,34],[185,27],[337,59]]){
  for(const [dx,dy,r] of [[-19,2,15],[0,-3,22],[19,3,14],[3,8,28]])oval(c,x+dx+3*Math.cos(t*.13),y+dy,r,r*.52,'#fff9ea');
 }
 path(c,'M0 62L28 40 61 68 109 39 147 72 200 43 229 70 265 48 312 76 367 26 390 44V135H0Z','#71acae');
 path(c,'M0 55Q55 55 93 83Q146 56 182 84Q251 98 306 71L390 52V126H0Z','#358d85');
 for(let i=0;i<25;i++){
  let x=i*17-6,y=76+Math.sin(i*.71)*7+Math.sin(i*4)*7,h=26+Math.sin(i*1.7)*18;
  for(let j=0;j<3;j++)path(c,`M${x} ${y-h/2+j*8}l-12 24h24Z`,['#6db684','#3b996e','#236e61'][j]);
 }
 path(c,'M0 112Q65 100 180 112T390 101V132H0Z','#c3d57e');
 for(const [x,y] of [[35,84],[355,91]]){
  box(c,x-14,y,30,24,1,'#ffe0a1');path(c,`M${x-20} ${y+2}l19 -16 23 16Z`,'#b75240','#813d35');box(c,x-4,y+6,10,16,1,'#894a37');
 }
 c.fillStyle=gradient(c,125,500,['#55dbc7','#21adbe','#0e7aa4','#1d5680','#123563']);c.fillRect(0,125,390,375);
 c.save();c.beginPath();c.rect(0,125,390,375);c.clip();
 for(let i=0;i<7;i++){
  const x=i*89+18*Math.cos(i+t*.1);
  path(c,`M${x} 125h${i%2?45:20}l-195 375h-72Z`,'#e6fff711');
 }
 for(let i=0;i<61;i++){
  let x=(111*i+Math.sin(t+i)*7)%400,y=130+(i*53)%354;
  if(i%4===0)oval(c,x,130+(y+375-t*12%375)%375,2+i%3,2+i%3,'#fbffff12','#e1ffff63',1);
  else if(i%3)oval(c,x,y,7+i%13,1.5,'#d9ffff19');
 }
 for(let i=0;i<26;i++){
  const x=(i*111)%405,sz=12+i%8*2;
  oval(c,x,492+Math.cos(i)*9,sz,sz*.8,i%2?'#16426b':'#11375c','#346383');
 }
 for(let i=0;i<12;i++){
  let x=i<6?i*8:390-(i-6)*9,h=25+i*19%65,sway=6*Math.sin(i+t*.9);
  path(c,`M${x} 504q14 ${-h*.3} ${sway} ${-h}q-12 ${h*.56} -6 ${h}Z`,i%2?'#209691':'#146775');
 }
 c.restore();for(let i=0;i<22;i++)oval(c,19*i+Math.sin(t+i)*5,125+Math.cos(t+i*3)*2,16,2.2,'#cdfff5');
}
function boat(c,x,y,art,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);
 oval(c,0,37,53,5,'#163d6540');
 path(c,'M-29 17L4 8L44 -19Q51 -23 50 -6','','#3c3447',3);
 path(c,'M-8 11L10 4','','#e27a31',5);
 art.hero(0,23,54,'down',false,0);
 path(c,'M-48 16Q-43 29 -32 35H29Q42 32 48 16Z','#c9412e','#79332a',2.4);
 path(c,'M-44 21L44 21 40 27H-40Z','#fff0b5');
 box(c,-50,13,100,7,3,'#744231');box(c,-49,13,98,3,2,'#ffd285');
 for(let i=-1;i<=1;i++)oval(c,i*22,26,4,4,'#264567','#ffd080',1.7);
 c.restore();
}
export function draw(c,g,art){
 const t=g.elapsed,x=g.boat,h=g.hook,bob=2*Math.sin(t*3);
 lake(c,t);
 for(const f of g.fish){
  fish(c,f.level,f.x,f.y,f.dir,f.phase,f.target);
  if(f.target)oval(c,f.x,f.y-19,3.2,3.2,'#fff6ab','#d4921e',1.3);
 }
 path(c,`M${x+50} ${84+bob} Q${h.x} 130 ${h.x} ${h.y}`,'',g.struggling?'#ffaf89':'#f6ffff',1.6);
 boat(c,x,94+bob,art,.015*Math.cos(t*3));
 if(g.level){
  c.save();c.translate(h.x,h.y);c.rotate(-1.18+(g.struggling?.37*Math.cos(t*25):.11*Math.cos(t*5)));fish(c,g.level,-14,0,1,t*2,true);c.restore();
  let y=g.hook.y>389?h.y-43:h.y+68;
  const left=clamp(h.x-52,6,281);
  box(c,left,y-2,104,13,6,'#153652');box(c,left+3,y+1,98,7,3,'#ff7268');box(c,left+19,y+1,64,7,2,'#66e99f');
  const n=clamp(g.tension,0,100);box(c,left+1+n*.94,y-4,6,17,3,'#ffffff');
  if(g.struggling){box(c,left+27,y-28,50,22,8,'#9d3928');text(c,'저항!',left+52,y-17,13,'#fff8da')}
 }else if(!g.cool){
  path(c,`M${h.x} ${h.y-9}v16q0 8 -7 6q-5 -2 -2 -8l3 3`,'','#203752',3.8);
  path(c,`M${h.x} ${h.y-9}v16q0 8 -7 6q-5 -2 -2 -8l3 3`,'','#f1ffff',1.7);
  oval(c,h.x,h.y-2,5.8,6,g.golden?'#ffcf16':'#ff6660','#823426',1.4);
  oval(c,h.x-2,h.y-4,1.7,1.3,'white');
 }
 if(g.cool&&g.raised)fish(c,g.raised,x+25,104-Math.sin(g.splash*Math.PI)*65,-1,t*3,true,1.1);
 if(g.splash>0)for(let i=0;i<9;i++)oval(c,x+22+(i-4)*8*(1-g.splash),127-Math.sin(g.splash*Math.PI)*(i%3*14+8),2,4,'#edfff9');
}
export function emblem(c,t,art){
 boat(c,62,61+Math.cos(t*3)*2,art);
 path(c,'M112 51V77','','#65899d',1.5);
 c.save();c.translate(124,84-9*Math.sin(t*3));c.rotate(-.62);fish(c,3,0,0,1,t*3,false,1.15);c.restore();
}
