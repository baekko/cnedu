import {FieldGame,clamp} from './field-base.js';

const TAU=2*Math.PI, X=195, Y=287, SIDES=24, STEP=TAU/SIDES;
const {sin,cos,hypot}=Math, nodes=Array.from({length:SIDES},(_,i)=>175+6*sin(2.3*i)+3*cos(1.3*i));
const breaks=[1,5,3,7,0,4,2,6,3,7,1,5];
const index=i=>((i%SIDES)+SIDES)%SIDES;
function nextSheet(current,step){
 const radii=current.slice();
 for(let i=-2;i<=2;i++){
  const k=index(breaks[step]*3+i);
  radii[k]-=[42,36,13][Math.abs(i)];
 }
 return radii;
}
function vertex(r,i){
 return [X+r[index(i)]*cos(STEP*i),Y+r[index(i)]*sin(STEP*i)];
}
// Intersect the skater's ray with the same polygon edges used for rendering.
function radius(r,a){
 const q=a/STEP,i=Math.floor(q),s=r[index(i)],t=r[index(i+1)];
 return s*t*sin(STEP)/(s*sin((q-i)*STEP)+t*sin((i+1-q)*STEP));
}
function body(id,x,y){
 return {id,x,y,vx:0,vy:0,spin:0,r:id===5?18:14,grace:0,away:0,stun:0,pushed:0,windup:0,rush:0,missed:false,cool:0,blink:0};
}
function glide(v,x,y,speed,d){
 const n=hypot(x,y)||1;
 v.vx+=(speed*x/n-v.vx)*d;v.vy+=(speed*y/n-v.vy)*d;
}
function home(g,v){
 let best=-1,x=X,y=Y;
 for(let i=0;i<12;i++){
  const a=i*STEP*2,k=v.id===0?i===0?0:54:radius(g.sheet,a)-38;
  const u=X+k*cos(a),w=Y+k*sin(a);
  const d=Math.min(...g.team.filter(p=>p!==v&&!p.away).map(p=>hypot(u-p.x,w-p.y)));
  if(d>best){best=d;x=u;y=w;}
 }
 Object.assign(v,body(v.id,x,y),{grace:v.id?.73:2,cool:1});
}
function shove(g,v,x,y,power,time){
 v.vx=x*power;v.vy=y*power;v.stun=time;v.spin=0;v.blink=.23;
 v.windup=v.rush=0;v.missed=false;
 if(v.id)v.cool=2.4;
 g.fx.push({type:'hit',x:v.x,y:v.y-15,t:0});
}
function contact(g,a,b){
 if(a.away||b.away)return;
 const x=b.x-a.x,y=b.y-a.y,n=hypot(x,y);
 if(n>a.r+b.r)return;
 const nx=n?x/n:1,ny=n?y/n:0,d=a.r+b.r-n;
 const m=!a.id&&(g.guard||a.grace)?0:.5;
 a.x-=nx*d*m;a.y-=ny*d*m;b.x+=nx*d*(1-m);b.y+=ny*d*(1-m);
 if(!a.id&&b.rush){
  if(!g.guard&&!a.grace){
   shove(g,a,-nx,-ny,b.id===5?260:218,.28);a.grace=.95;
  }
  shove(g,b,nx,ny,g.guard?149:102,.24);
  b.pushed=0;
  return;
 }
 const k=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
 if(k<=0)return;
 if(a.id&&a.pushed&&a.stun&&k>90)b.pushed=.85;
 if(a.id&&b.pushed&&b.stun&&k>90)a.pushed=.85;
 // Glancing blows from other skaters cannot launch a stationary player.
 const f=!a.id?.29:.72;
 a.vx-=nx*k*f*m*2;a.vy-=ny*k*f*m*2;
 b.vx+=nx*k*.75*(1-m)*2;b.vy+=ny*k*.75*(1-m)*2;
}
export class Game extends FieldGame{
 constructor({onEvent,characterId}={}){
  super(80,onEvent);
  Object.assign(this.player,body(0,X,Y+70),{dir:'up'});
  this.characterId=characterId;
  this.team=[this.player,body(1,149,342),body(2,292,334),body(3,76,240),body(4,282,194),body(5,167,173)];
  this.sheet=nodes.slice();this.next=nextSheet(this.sheet,0);
  this.step=0;this.breakAt=9;this.turn=1.85;
  this.fx=[];this.cool=0;this.barrier=0;this.guard=false;this.bracing=false;
  this.arm=false;this.pending=false;this.face=0;this.swing=0;
 }
 get itemKind(){return 'iceWall';}
 get itemLabel(){return '얼음벽';}
 get statusText(){return '목숨 '+this.health+'개';}
 get canMove(){return !this.ended&&!this.player.away;}
 get canFlash(){return this.canMove&&this.flashes>0&&!this.barrier;}
 get canPush(){return this.canMove&&!this.cool;}
 action(i,down=true){
  if(i===1&&!down){this.bracing=false;return true;}
  if(!this.canMove)return false;
  if(i===1){this.bracing=true;return true;}
  if(i!==0||!down||this.cool)return false;
  this.pending=true;return true;
 }
 cancelAction(){this.bracing=this.guard=this.arm=this.pending=false;this.queuedMove=null;}
 flash(){
  if(!this.canFlash)return false;
  this.barrier=5;this.flashes--;return true;
 }
 get target(){
  let near=null,best=53;
  const p=this.player;
  for(const v of this.team.slice(1)){
   const n=hypot(v.x-p.x,v.y-p.y);
   if(!v.grace&&!v.away&&n<=best){best=n;near=v;}
  }
  return near;
 }
 push(){
  const p=this.player,v=this.target;
  this.cool=1.7;this.swing=.28;
  this.face=v?Math.atan2(v.y-p.y,v.x-p.x):Math.atan2(p.vy,p.vx);
  const ux=cos(this.face),uy=sin(this.face);
  p.dir=Math.abs(ux)>.5?ux<0?'left':'right':uy<0?'up':'down';
  if(!v)return;
  const speed=clamp(p.vx*ux+p.vy*uy,0,130);
  for(const w of this.team.slice(1)){
   const dx=w.x-p.x,dy=w.y-p.y,n=hypot(dx,dy)||1;
   if(w.grace||w.away||n>53||dx*ux+dy*uy<n*.43)continue;
   shove(this,w,dx/n,dy/n,(w.id===5?111:145)+speed*.63,.56);
   w.pushed=1.35;
  }
  p.vx-=ux*36;p.vy-=uy*36;
 }
 move(dt,input){
  const p=this.player;
  this.guard=this.canMove&&!p.stun&&(this.bracing||!!input.b);
  if(input.a&&!this.arm&&this.canPush)this.pending=true;
  this.arm=!!input.a;
  if(!this.canMove||p.stun)return;
  const x=input.x||this.queuedMove?.x||0,y=input.y||this.queuedMove?.y||0;
  if(this.queuedMove&&(this.queuedMove.left-=dt)<=0)this.queuedMove=null;
  const active=!!(x||y);
  glide(p,x,y,this.guard?0:144,1-Math.exp(-dt*(this.guard?26:active?3.3:1.6)));
  p.moving=!this.guard&&hypot(p.vx,p.vy)>20;
  if(p.moving)p.walk+=dt*.73;
  if(active&&!this.swing)p.dir=Math.abs(x)>.4?x<0?'left':'right':y<0?'up':'down';
  if(this.pending){this.push();this.pending=false;}
 }
 skate(v,dt){
  const p=this.player,x=p.x-v.x,y=p.y-v.y,n=hypot(x,y)||1;
  if(v.windup){
   v.windup=Math.max(0,v.windup-dt);
   if(!v.windup){
    v.rush=.6;v.vx=v.dx*326;v.vy=v.dy*326;v.cool=3.6;
   }
   return;
  }
  if(v.rush){
   if(n<90&&!p.away&&hypot(p.x-v.targetX,p.y-v.targetY)>23)v.missed=true;
   v.rush=Math.max(0,v.rush-dt);
   if(!v.rush){if(v.missed)v.pushed=.18;v.missed=false;v.stun=.13;}
   return;
  }
  if(!v.grace&&!v.cool&&!this.turn&&!p.grace&&!p.away&&n<141){
   v.targetX=p.x;v.targetY=p.y;v.windup=.78;v.dx=x/n;v.dy=y/n;v.vx=v.vy=0;v.missed=false;
   this.turn=3.15-.012*this.elapsed;return;
  }
  const a=this.elapsed*(v.id%2?.63:-.69)+v.id*2.51;
  const range=radius(this.sheet,a),r=range*(.51+.21*sin(a*1.43+v.id));
  const tx=X+cos(a)*r,ty=Y+sin(a)*r;
  let dx=tx-v.x,dy=ty-v.y;
  if(!this.turn&&!v.cool&&!p.away){dx=x;dy=y;}
  const near=hypot(v.x-X,v.y-Y)/radius(this.sheet,Math.atan2(v.y-Y,v.x-X));
  if(near>.78){dx=X-v.x;dy=Y-v.y;}
  glide(v,dx,dy,Math.min(near>.78?105:v.id===5?53:76,hypot(dx,dy)*2),1-Math.exp(-dt*(near>.78?6:3.2)));
 }
 edge(v,breaking=false){
  const a=Math.atan2(v.y-Y,v.x-X),limit=radius(this.sheet,a),d=hypot(v.x-X,v.y-Y);
  if(d<=limit)return;
  if(v===this.player&&(this.barrier||v.grace>1)){
   v.x=X+cos(a)*(limit-6);v.y=Y+sin(a)*(limit-6);
   glide(v,-cos(a),-sin(a),96,1);
   return;
  }
  this.fx.push({type:'splash',x:v.x,y:v.y,t:0});
  v.away=v.id?2.5:1;v.vx=v.vy=v.windup=v.rush=0;
  if(!v.id){
   this.cancelAction();
   if(--this.health===0)this.finish(true);
  }else if(!breaking&&(v.pushed||v.missed)){
   this.award(this.banked.size+1,v.x,v.y-12);
  }
 }
 tick(dt){
  this.cool=Math.max(0,this.cool-dt);this.turn=Math.max(0,this.turn-dt);
  this.barrier=Math.max(0,this.barrier-dt);this.swing=Math.max(0,this.swing-dt);
  for(const f of this.fx)f.t+=dt;
  this.fx=this.fx.filter(f=>f.t<1.15);
  const split=this.step<breaks.length&&this.elapsed>=this.breakAt;
  if(split){
   this.fx.push({type:'ice',before:this.sheet,after:this.next,i:breaks[this.step]*3,t:0});
   this.sheet=this.next;this.step++;this.breakAt+=6;
   this.next=this.step<breaks.length?nextSheet(this.sheet,this.step):null;
  }
  for(const v of this.team){
   if(v.away){
    v.away=Math.max(0,v.away-dt);
    if(!v.away)home(this,v);
    continue;
   }
   if(split){this.edge(v,true);if(this.ended)return;if(v.away)continue;}
   for(const k of ['cool','grace','pushed','blink'])v[k]=Math.max(0,v[k]-dt);
   if(v.stun){
    v.stun=Math.max(0,v.stun-dt);v.spin+=dt*11;
    v.vx*=Math.exp(-dt*.69);v.vy*=Math.exp(-dt*.69);
   }else if(v.id)this.skate(v,dt);
   v.x+=v.vx*dt;v.y+=v.vy*dt;
  }
  for(let i=0;i<5;i++)for(let j=i+1;j<6;j++)contact(this,this.team[i],this.team[j]);
  for(const v of this.team){
   if(!v.away)this.edge(v);
   if(this.ended)return;
  }
 }
}
const line='#27365a',snow='#fbffff';
function path(c,s,fill,stroke,w=1){
 const p=new Path2D(s);
 if(fill){c.fillStyle=fill;c.fill(p);}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p);}
}
function oval(c,x,y,r,q,fill,stroke,w=1){
 c.beginPath();c.ellipse(x,y,r,q,0,0,TAU);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
}
function box(c,x,y,w,h,r,color,stroke,l=1){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke();}
}
function wash(c,y,h,...stops){
 const p=c.createLinearGradient(0,y,0,y+h);
 stops.forEach((s,i)=>p.addColorStop(i/(stops.length-1),s));return p;
}
function pine(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r,r);
 box(c,-2,-16,4,16,2,'#743e58');
 for(let k=0;k<3;k++){
  c.translate(0,-7);c.scale(.83,.97);
  path(c,'M-17 -2L0 -27 17 -2Q4 8 -17 -2','#3279a2','#396286',1.2);
  path(c,'M-15 -5L-1 -28Q0 -30 2 -27L14 -5Q11 -1 7 -5Q2 3 -3 -4Q-8 0 -15 -5','#d9f6ff');
  path(c,'M-14 -7L0 -29 8 -16 0 -20 -5 -10 -5 -14Z',snow);
 }
 c.restore();
}
function cabin(c,x,y,s,color,t){
 c.save();c.translate(x,y);c.scale(s,s);
 for(let i=0;i<3;i++){
  const d=(i+t*.8)%3;
  oval(c,9+d*2+sin(d*2)*3,-39-6*d,4+d*1.8,4+d,'#fff3df8c');
 }
 box(c,7,-42,6,18,1,'#9a606c',line);box(c,6,-44,8,4,2,snow);
 box(c,-18,-20,36,20,1,color,line,1.4);
 for(const x of [-12,11]){
  box(c,x-3,-15,7,9,1,'#ffb665','#714558',1.3);
  box(c,x-2,-14,5,4,.5,'#fff4ac');
  box(c,x-4,-6,9,1.8,.5,snow);
 }
 box(c,-3,-13,7,14,2,'#824958',line);oval(c,2,-4,.7,.7,'#ffc838');
 path(c,'M-23 -19L0 -41 23 -19Z',color,line,1.3);
 oval(c,0,-24,3.5,3.5,'#ffec94','#7b445d',1.4);
 path(c,'M-22 -17L0 -37 22 -17',null,'#793e66',6);
 path(c,'M-23 -21L0 -41 23 -21',null,snow,6);
 oval(c,-19,0,10,3,snow);oval(c,14,0,6,3,snow);
 c.restore();
}
function village(c,t){
 box(c,0,0,390,170,0,wash(c,0,120,'#7e7bcc','#f4aac6','#ffe09c'));
 oval(c,140,47,21,21,'#ffecb7');
 path(c,'M0 74L67 23 118 65 148 59 172 66 249 17 289 51 340 30 390 60V127H0Z','#938bc6');
 path(c,'M22 57L67 23 105 55 78 45 71 48 59 37 49 49 43 46ZM181 60L249 17 289 51 280 48 267 46 258 40 253 47 241 34 217 50 216 44Z','#ffe1e1');
 path(c,'M0 55L33 50 74 89 154 60 181 76 225 42 287 79 326 48 390 73V109H0Z','#747eb9');
 path(c,'M0 77Q75 94 130 80T300 85Q339 73 390 81V140H0Z','#ceebfe');
 for(let j=0;j<23;j++)pine(c,j*18,91+7*sin(j),.28+.27*(.5+.5*cos(j*4)));
 path(c,'M0 86Q84 75 147 94Q230 100 320 84L390 87V144H0Z','#f3faff');
 cabin(c,47,98,1.1,'#df665c',t);cabin(c,89,96,.85,'#e99242',t+.7);
 cabin(c,291,97,1,'#b66495',t+1.2);cabin(c,337,95,.79,'#db6956',t);
 for(const x of [13,109,245,364,388])pine(c,x,101,.86+x%4*.14);
 box(c,0,98,390,404,0,wash(c,98,397,'#61b7d0','#377cba','#345492','#223f76'));
 for(let i=0;i<104;i++){
  const y=110+i*81%393,x=-12+i*127%396+6*sin(t+i);
  box(c,x,y,5+i%5*5,1.4,1,'#b9fbff40');
 }
 for(const side of [0,1]){
  c.save();if(side){c.translate(390,0);c.scale(-1,1);}
  path(c,'M0 96H196Q137 102 111 118T44 149Q20 151 0 192Z','#b4cbef');
  path(c,'M0 95H196Q137 98 107 114T43 144Q20 146 0 181Z','#f2fbff');
  for(let i=0;i<8;i++){
   const x=6+12*i,y=128-2.75*i;
   box(c,x,y-17,4,15,1,'#a75568');box(c,x-1,y-19,6,4,1.5,snow);
   if(i<7)path(c,'M'+x+' '+(y-10)+'l12 -3',null,'#914660',2.8);
  }
  pine(c,12,154,1.33);pine(c,35,144,.78);
  path(c,'M0 397Q17 423 30 422Q56 423 71 454Q91 475 150 500H0Z','#beddf2');
  path(c,'M0 405Q15 427 40 431Q74 446 68 476Q90 476 140 500H0Z',snow);
  pine(c,12,466,1.6);pine(c,40,475,1.05);pine(c,68,496,1.33);
  pine(c,-4,496,2.24);
  c.restore();
 }
 for(let i=0;i<3;i++){
  const w=130,x=w*i;
  c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+w/2,44,x+w,0);c.lineWidth=1.5;c.strokeStyle='#3d4067';c.stroke();
  for(let j=1;j<10;j++){
   const k=j*.1,dx=x+w*k,dy=88*k*(1-k);
   oval(c,dx,dy+3,4.4,5,'#ffe28951');
   oval(c,dx,dy+3,2.4,3.1,j%2?'#fff3a4':'#ffcacc','#bd6776',.9);
  }
 }
}
function points(r,start=0,span=SIDES){
 return Array.from({length:span+1},(_,i)=>vertex(r,start+i));
}
function shape(c,pts,fill,stroke,w=1){
 c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();
 if(fill){c.fillStyle=fill;c.fill();}
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}
}
function fragment(r,next,i){return points(r,i-3,6).concat(points(next,i-3,6).reverse());}
function sheet(c,g){
 const border=points(g.sheet),t=g.elapsed;
 c.save();c.translate(0,10);
 shape(c,border,'#61bce3','#224d87',2);
 for(let i=0;i<SIDES;i++){
  const p=border[i],q=border[i+1];
  shape(c,[p,q,[q[0],q[1]-10],[p[0],p[1]-10]],['#7fd2ec','#63addf','#78c0ed','#8adce8'][i%4]);
 }
 c.restore();
 c.save();shape(c,border,wash(c,122,340,'#7bc7f2','#b2edf9','#a0d8fc','#9ecbee'),'#defdff',5);c.clip();
 for(let i=0;i<8;i++){
  const x=55*i-84;
  path(c,'M'+x+' 97h'+(25+12*cos(i))+'l-273 378h-40Z','#f2ffff2c');
 }
 for(let i=0;i<12;i++){
  const a=i*TAU/12;
  c.save();c.translate(X,Y);c.rotate(a);c.scale(1,.86);
  path(c,'M0 -49V-124M-18 -108L0 -90 18 -108M-13 -88L0 -75 13 -88',null,'#f6ffff62',4);
  c.restore();
 }
 oval(c,X,Y,47,41,'#d4f3ff52','#e7ffff7a',4);
 oval(c,X,Y,41,36,'#c2f6ff48','#ecffff',1.5);
 for(let i=0;i<25;i++){
  c.save();c.translate(20+(i*87)%350,115+(i*133)%359);c.rotate(i*1.73);
  path(c,'M-27 -12Q0 -2 60 0M-30 -11Q0 2 44 2',null,'#ffffff75',.85);c.restore();
 }
 for(let i=0;i<SIDES;i++){
  const [x,y]=border[i];c.save();c.translate(x,y);c.rotate(i*STEP);
  const l=9+7*sin(i*8)+12;
  path(c,'M2 0L-7 -4 -15 3 -'+l+' 1M-15 3L-17 10',null,'#58aad89f',1.6);
  path(c,'M2 1L-7 -3 -15 4 -'+l+' 2',null,'#defdff',1.15);c.restore();
 }
 if(g.next&&g.breakAt-t<3){
  const i=breaks[g.step]*3;
  c.save();c.globalAlpha=.46+.24*sin(t*13);shape(c,fragment(g.sheet,g.next,i),'#ff792e');c.restore();
  c.beginPath();for(const p of points(g.next,i-3,6))c.lineTo(...p);
  c.strokeStyle='#c95144';c.lineWidth=2.8;c.stroke();
  c.strokeStyle='#ffec8d';c.lineWidth=1.25;c.stroke();
 }
 if(g.barrier){
  c.globalAlpha=g.barrier<1?.55+.42*cos(t*18):1;
  shape(c,border,'#c8fff524','#09bbbc',15);
  shape(c,border,'transparent','#fcffec',7);
 }
 c.restore();
}
const outfits=['','#f5594f','#ffac1c','#9b5bce','#2eae8f','#3d77e9'];
function pet(c,id,t,walk=true){
 const bear=id===5,col=outfits[id],fur=bear?'#fffdfa':'#30406a',accent=bear?'#c1dcfa':'#536b97';
 const step=walk?sin(t*10+id):0;
 c.save();c.translate(0,-.5*Math.abs(step));c.rotate(step*.07);
 if(bear)c.scale(1.13,1.13);
 for(const sign of [-1,1]){
  c.save();c.translate(sign*6,-4+sign*step*1.5);
  oval(c,0,-1,5,3,bear?'#7fa4db':'#ffb340',line,1);
  path(c,'M-5 3H4L6 1M0 3V1',null,line,1.4);
  c.restore();
 }
 oval(c,0,-13,12,11,fur,line,1.4);
 oval(c,0,-11,9,7,snow);
 for(const sign of [-1,1]){
  c.save();c.translate(sign*11,-16);c.rotate(-sign*.8+step*.29);oval(c,0,1,3.2,7,fur,line,1.2);c.restore();
 }
 box(c,6,-19,5,11,2,col,line);box(c,-11,-20,22,5,3,col,line,1.2);
 if(bear)for(const x of [-10,10])oval(c,x,-35,5,5,fur,line,1.2);
 oval(c,0,-28,14,11.8,fur,line,1.5);
 if(!bear){
  oval(c,-4.5,-26,7.4,7.3,snow);oval(c,4.5,-26,7.4,7.3,snow);
  oval(c,0,-22,8,4.5,snow);
  path(c,'M-4 -25Q0 -29 4 -25L0 -22Z','#ffc658','#9b6142',.8);
 }else{
  oval(c,0,-23,6,4,'#ffebd6');
  oval(c,0,-25,3,1.8,line);
  path(c,'M0 -24Q0 -20 3 -22M0 -24Q0 -20 -3 -22',null,line,.9);
 }
 for(const x of [-5.7,5.7]){
  oval(c,x,-27,1.65,2.3,'#252746');oval(c,x+.4,-28,.63,.63,snow);
  oval(c,x*1.39,-23,2.4,1.5,'#fba5a3');
 }
 if(id===2||id===5){
  path(c,'M-13 -28Q-13 -48 1 -42Q14 -44 14 -28',null,col,2.8);
  for(const x of [-13,13])oval(c,x,-27,3.4,5,col,line,1.35);
 }else{
  c.rotate(.052*(id-2));
  path(c,'M-12 -34Q-10 -48 4 -46Q11 -44 12 -34Z',col,line,1.3);
  path(c,'M-8 -40Q-3 -44 5 -43',null,'#fff9dcab',1.8);
  box(c,-14,-37,28,5,2.5,col,line,1.2);
  box(c,-12,-36,24,1.4,1,snow);
  oval(c,3,-46,3.4,3.4,snow,line,1.1);
 }
 c.restore();
}
function arrow(c,x,y,col){
 c.save();c.translate(x,y);
 path(c,'M-7 -5H7L0 3Z',col,snow,1.7);c.restore();
}
function track(c,v){
 if(v.away||!v.windup)return;
 c.save();c.translate(v.x,v.y);c.rotate(Math.atan2(v.dy,v.dx));
 const l=hypot(v.targetX-v.x,v.targetY-v.y)+32;
 path(c,'M10 -8H'+l+'v-7l17 15 -17 15v-7H10Z','#ec597970','#ffece7',1);
 c.setLineDash([5,4]);path(c,'M10 0H'+l,null,'#da334d',2);
 c.restore();
}
function skater(c,v,g,art,t){
 if(v.away)return;
 const p=v.id===0;
 c.save();c.translate(v.x,v.y);
 oval(c,0,1,v.r+2,5.2,p?'#2370aa74':'#4b6ca55f');
 if(v.grace>0&&v.grace<.8)c.globalAlpha=.73+.23*sin(t*22);
 const speed=hypot(v.vx,v.vy);
 if(speed>47){
  c.save();c.rotate(Math.atan2(v.vy,v.vx));
  path(c,'M-11 4L-'+(17+speed*.13)+' 4M-6 -5L-'+(9+speed*.11)+' -5',null,snow,2);c.restore();
 }
 if(p){
  const color=g.guard?'#174bd2':'#fe5958';
  oval(c,0,1,18,7,'transparent','#fcffff',3.8);
  oval(c,0,1,18,7,'transparent',color,2);
  if(g.cool){
   c.beginPath();c.ellipse(0,1,18,7,0,-TAU*.25,TAU*(.75-g.cool/1.7));
   c.strokeStyle='#ffc020';c.lineWidth=3;c.stroke();
  }
  arrow(c,0,-57+1.7*cos(t*5),color);
 }
 if(v.stun)c.rotate(.41*sin(v.spin));
 else c.rotate(clamp(v.vx*.0012,-.22,.22));
 if(p){
  for(const x of [-6,6])path(c,'M'+(x-4)+' 0h7l2 -2M'+x+' 0v-3',null,line,1.5);
  art.hero(0,-1,52,v.dir,v.moving,v.walk);
  if(g.guard){
   oval(c,0,-20,24,27,'#3188ff24','#316ed6',2);
   path(c,'M-21 -31Q-17 -42 -5 -44M12 -41L16 -38',null,snow,3);
  }
 }else{
  pet(c,v.id,t,speed>20);
  if(v.windup){
   c.translate(0,-60+2*sin(t*16));
   oval(c,0,0,9,9,'#f34553',snow,2);
   box(c,-1.5,-6,3,8,1.4,snow);oval(c,0,5,1.5,1.5,snow);
  }
 }
 c.restore();
}
export function draw(c,g,art){
 c.save();c.lineCap=c.lineJoin='round';
 const t=g.elapsed;
 village(c,t);
 for(const f of g.fx){
  if(f.type!=='ice')continue;
  c.save();c.globalAlpha*=1-f.t/1.15;
  c.translate(f.t*cos(f.i*STEP)*17,f.t*sin(f.i*STEP)*17+12*f.t*f.t);
  shape(c,fragment(f.before,f.after,f.i),'#89d3f6',snow,2);
  c.restore();
 }
 sheet(c,g);
 for(const v of g.team)track(c,v);
 const aim=!g.cool&&g.canMove&&g.target;
 if(aim){
  oval(c,aim.x,aim.y+2,19,7,'#ffb41180','#de6c14',2.3);
  oval(c,aim.x,aim.y+2,16,5,'transparent','#ffe758',1.6);
 }
 for(const v of [...g.team].sort((a,b)=>a.y-b.y))skater(c,v,g,art,t);
 if(g.swing){
  const d=1-g.swing/.28;
  c.save();c.translate(g.player.x,g.player.y-17);c.rotate(g.face);
  c.globalAlpha*=1-d;
  for(const r of [17,24]){
   c.beginPath();c.arc(0,0,r+33*d,-1,1);c.lineWidth=5-2*d;c.strokeStyle=r===17?'#ffad34':snow;c.stroke();
  }
  c.restore();
 }
 for(const f of g.fx)if(f.t<.66&&f.type!=='ice'){
  const k=f.t/.66,hit=f.type==='hit';
  c.save();c.translate(f.x,f.y);c.globalAlpha=1-k;
  if(!hit){
   oval(c,0,0,k*35,k*14,'#4695c055',snow,2);
   oval(c,0,0,k*23,k*8,'transparent','#86e7ff',2);
  }
  for(let i=0;i<8;i++){
   const a=i*TAU/8;
   const x=cos(a)*(13+18*k),y=(hit?sin(a)*23:sin(a)*12-31)*Math.sin(k*Math.PI);
   oval(c,x,y,2.5,hit?2.5:4,hit?'#ffd736':'#67d8fb',snow,1.4);
  }
  c.restore();
 }
 for(let i=0;i<60;i++){
  const y=(i*87+t*(10+i%13))%506;
  oval(c,(i*173+sin(t+i)*7+390)%390,y,i%3*.5+.6,i%3*.5+.6,'#ffffffbb');
 }
 c.restore();
}
export function emblem(c,t,art){
 c.save();c.lineCap=c.lineJoin='round';
 const a=t%4,hit=clamp(a-1,0,1),approach=Math.min(a,1);
 c.translate(36+approach*26,105);
 oval(c,0,0,19,5,'#6e9ca849');
 art.hero(0,0,73,'right',true,a);
 c.translate(47+hit*48,-24*sin(hit*Math.PI));
 c.rotate(hit*Math.PI*2);
 c.scale(1.26,1.26);pet(c,1,t);c.restore();
}
