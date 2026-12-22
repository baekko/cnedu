import {FieldGame,clamp} from './field-base.js';

const TAU=Math.PI*2, dist=Math.hypot, X=195,Y=282,R=21;
const pads=[[82,198,1],[308,366,-1]], ice=[[308,198],[82,366]];
function driver(id,x,y){
 return {id,x,y,vx:0,vy:0,ax:0,ay:id===0?-1:1,lock:0,cool:0,pad:0,blitz:0,stun:0,alert:0,shake:0};
}
function repel(g,v,nx,ny,strength){
 v.vx=nx*strength;v.vy=ny*strength;
 v.stun=.19;v.shake=.23;v.alert=v.blitz=0;
 g.sparks(v.x,v.y);
}
function strike(g,v,x,y){
 const n=dist(x,y)||1;
 v.vx=x/n*(v.id===0?480:350);v.vy=y/n*(v.id===0?480:350);
 v.cool=v.id===0?1.5:[0,2.25,2.6,3.1][v.id];
 v.blitz=.27;v.alert=0;
}
function wall(g,v,nx,ny,d,speed=0){
 if(d<=0)return;
 v.x+=nx*d;v.y+=ny*d;
 const dot=v.vx*nx+v.vy*ny-speed;
 if(dot>=0)return;
 const force=Math.min(415,Math.max(-dot*.86,Math.min(145,-dot*1.6)));
 v.vx+=nx*(force-dot);v.vy+=ny*(force-dot);
 if(dot<-95){
  v.stun=.085;v.shake=.19;v.blitz=0;
  g.sparks(v.x-nx*R,v.y-ny*R);
 }
}
function barriers(g,v){
 if(g.elapsed>=18){
  const a=g.rot,s=Math.sin(a),c=Math.cos(a);
  const dx=v.x-X,dy=v.y-Y,h=clamp(dx*c+dy*s,-58,58),x=dx-c*h,y=dy-s*h;
  const n=dist(x,y),nx=n?x/n:-s,ny=n?y/n:c;
  wall(g,v,nx,ny,R+8-n,1.55*h*(ny*c-nx*s));
 }
 if(g.elapsed>=36){
  for(const sign of [-1,1]){
   const x=v.x-X-sign*(126+g.slide),y=v.y-Y,n=dist(x,y);
   wall(g,v,n?x/n:sign,n?y/n:0,R+17-n,sign*44.8*Math.cos((g.elapsed-36)*1.4)*(n?x/n:sign));
  }
 }
 wall(g,v,1,0,43-v.x);wall(g,v,-1,0,v.x-347);
 wall(g,v,0,1,119-v.y);wall(g,v,0,-1,v.y-445);
}
function bump(g,a,b){
 const x=b.x-a.x,y=b.y-a.y,n=dist(x,y);
 if(n>=2*R)return;
 const nx=n?x/n:1,ny=n?y/n:0,d=(R*2-n)/2;
 a.x-=nx*d;a.y-=ny*d;b.x+=nx*d;b.y+=ny*d;
 const av=a.vx*nx+a.vy*ny,bv=-b.vx*nx-b.vy*ny,closing=av+bv;
 if(closing<=0)return;
 const winner=a.blitz&&av>40&&(!b.blitz||av>bv)?a:b.blitz&&bv>40?b:null;
 if(winner){
  const loser=winner===a?b:a,sign=winner===a?1:-1;
  if(g.holder===loser.id&&g.shield<=0)g.claim(winner.id);
  repel(g,loser,nx*sign,ny*sign,335);
  winner.blitz=0;winner.vx=-nx*sign*75;winner.vy=-ny*sign*75;
 }else{
  const kick=closing*.9+Math.min(38,closing*.65);
  a.vx-=nx*kick;a.vy-=ny*kick;b.vx+=nx*kick;b.vy+=ny*kick;
  if(closing>115){g.sparks(a.x+R*nx,a.y+R*ny);a.shake=b.shake=.18;}
 }
}
function seek(g,v,dt){
 const target=g.cars[g.holder]||{x:X,y:Y,vx:0,vy:0};
 let x=target.x-v.x,y=target.y-v.y;
 if(v.id===g.holder){
  const a=g.elapsed*.84+v.id*2;
  x=X+116*Math.cos(a)-v.x;y=Y+125*Math.sin(a)-v.y;
  for(const w of g.cars)if(v!==w){
   const dx=v.x-w.x,dy=v.y-w.y,n=dist(dx,dy)||1,weight=Math.max(0,132-n)/n;
   x+=dx*weight;y+=dy*weight;
  }
 }else{
  const n=dist(x,y);
  if(v.alert>0){
   v.alert=Math.max(0,v.alert-dt);
   if(!v.alert)strike(g,v,v.aimX,v.aimY);
   return;
  }
  const lead=[0,.08,.34,.20][v.id];
  x+=lead*target.vx;y+=lead*target.vy;
  if(!v.cool&&g.holder>=0&&g.shield<.18&&n<108&&n>20&&g.wait<=0){
   v.aimX=x;v.aimY=y;v.alert=.32;g.wait=.57;
   if(n<60){v.vx*=-.65;v.vy*=-.65;}
   return;
  }
  if(g.holder>=0&&v.id===3&&n>=108){
   x+=Math.sin(g.elapsed*2.7)*54;y+=Math.cos(g.elapsed*2.7)*42;
  }
  if(g.elapsed>=18&&dist(v.x-X,v.y-Y)<124&&x*(X-v.x)+y*(Y-v.y)>0){
   x+=.86*(Y-v.y);y-=.86*(X-v.x);
  }
 }
 const d=dist(x,y)||1;
 v.ax=x/d;v.ay=y/d;
}
export class Game extends FieldGame{
 constructor({onEvent,characterId}={}){
  super(60,onEvent);
  this.characterId=characterId;Object.assign(this.player,driver(0,X,408));
  this.cars=[this.player,driver(1,X,133),driver(2,60,284),driver(3,330,284)];
  this.holder=-1;this.charge=0;this.shield=0;this.wait=0;
  this.brake=false;this.pending=false;this.rot=0;this.slide=0;
  this.fx=[];this.held=false;
 }
 get statusText(){return this.player.cool>.05?'돌진 '+this.player.cool.toFixed(1)+'초':'돌진 준비';}
 get itemKind(){return 'bumperPulse';}
 get itemLabel(){return '충격파';}
 get canFlash(){return this.canMove&&this.flashes>0;}
 get canDash(){return this.canMove&&this.player.cool<=0;}
 action(i,down=true){
  if(!this.canMove)return false;
  if(i===1){
   this.brake=!!down;
   if(down){this.player.blitz=0;this.player.vx*=.12;this.player.vy*=.12;}
   return true;
  }
  if(i!==0||!down||!this.canDash)return false;
  this.pending=true;return true;
 }
 cancelAction(){this.brake=this.pending=this.held=false;}
 flash(){
  if(!this.canFlash)return false;
  this.flashes--;
  const p=this.player;
  this.fx.push({kind:'pulse',x:p.x,y:p.y,t:0});
  for(const v of this.cars.slice(1)){
   const x=v.x-p.x,y=v.y-p.y,n=dist(x,y)||1;
   if(n<=164){
    repel(this,v,x/n,y/n,445);
    v.cool=Math.max(v.cool,1.55);v.stun=.38;
   }
  }
  this.wait=1.15;return true;
 }
 sparks(x,y){
  if(this.fx.length<24)this.fx.push({kind:'spark',x,y,t:0});
 }
 claim(id){
  this.holder=id;this.shield=id===0?1.38:.83;
  const v=this.cars[id];v.alert=0;
  this.fx.push({kind:'claim',x:v.x,y:v.y,t:0});
 }
 move(dt,input){
  const v=this.player;let x=input.x||0,y=input.y||0;
  if(this.queuedMove){
   if(!x&&!y){x=this.queuedMove.x;y=this.queuedMove.y;}
   if((this.queuedMove.left-=dt)<=0)this.queuedMove=null;
  }
  const n=dist(x,y);
  if(n){v.ax=x/n;v.ay=y/n;}
  if(input.a&&!this.held&&this.canDash)this.pending=true;
  this.held=!!input.a;
  if(this.pending&&!v.stun){
   const aim=this.cars[this.holder]||{x:X,y:Y},dx=aim.x-v.x,dy=aim.y-v.y;
   const assist=this.holder!==0&&(!n||dx*v.ax+dy*v.ay>.84*dist(dx,dy));
   strike(this,v,assist?dx:v.ax,assist?dy:v.ay);this.pending=false;
  }
  this.stopping=this.brake||input.b;
  this.steering=!!n;
 }
 tick(dt){
  this.rot=(this.elapsed-18)*1.55;this.slide=32*Math.sin((this.elapsed-36)*1.4);
  this.wait=Math.max(0,this.wait-dt);this.shield=Math.max(0,this.shield-dt);
  for(const f of this.fx)f.t+=dt;
  this.fx=this.fx.filter(f=>f.t<.48);
  for(const v of this.cars){
   for(const key of ['cool','pad','stun','blitz','shake'])v[key]=Math.max(0,v[key]-dt);
   if(!v.stun&&!v.blitz){
    const npc=v.id!==0;
    if(npc)seek(this,v,dt);
    const skid=ice.some(([x,y])=>dist(x-v.x,y-v.y)<34);
    const decel=!npc&&this.stopping?24:skid?1.8:npc?4.9:7.3;
    const velocity=npc?(v.alert?0:[0,119,112,106][v.id]):this.stopping||!this.steering?0:172;
    const k=1-Math.exp(-dt*decel);
    if(!v.blitz){v.vx+=(v.ax*velocity-v.vx)*k;v.vy+=(v.ay*velocity-v.vy)*k;}
   }
   for(const [x,y,dir] of pads){
    if(v.pad||v.stun||v.blitz||dist(v.x-x,v.y-y)>24)continue;
    v.vx=dir*365;v.vy=dir*155;v.pad=.95;v.stun=.15;
    this.fx.push({kind:'spark',x,y,t:0});
   }
   v.x+=v.vx*dt;v.y+=v.vy*dt;
   barriers(this,v);
   if(this.holder<0&&dist(v.x-X,v.y-Y)<R+14)this.claim(v.id);
  }
  for(let i=0;i<3;i++)for(let j=i+1;j<4;j++)bump(this,this.cars[i],this.cars[j]);
  for(const v of this.cars)barriers(this,v);
  if(this.holder===0){
   this.charge+=dt;
   if(this.charge>=3-1e-7){
    this.charge=Math.max(0,this.charge-3);
    this.award(this.banked.size+1,this.player.x,this.player.y-30);
   }
  }
 }
}
const ink='#342757',white='#fff9df';
function path(c,d,fill,stroke,w=1){
 const p=new Path2D(d);
 if(fill){c.fillStyle=fill;c.fill(p);}
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p);}
}
function oval(c,x,y,a,b,fill,stroke,w=1){
 c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
}
function box(c,x,y,w,h,r,fill,stroke,lw=1){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
}
function grad(c,y,h,...colors){
 const f=c.createLinearGradient(0,y,0,y+h);
 colors.forEach((v,i)=>f.addColorStop(i/(colors.length-1),v));return f;
}
function star(c,x,y,r,color){
 c.save();c.translate(x,y);c.scale(r,r);
 path(c,'M0 -1Q.14 -.09 .8 0Q.12 .12 0 1Q-.12 .1 -.8 0Q-.15 -.12 0 -1',color);c.restore();
}
function crown(c,x,y,r=1){
 c.save();c.translate(x,y);c.scale(r,r);
 path(c,'M-10 7L-13 -6 -6 -1 0 -10 6 -1 13 -6 10 7Q0 9 -10 7Z',grad(c,-9,16,'#fff885','#ffd938','#ff8937'),ink,2.1);
 path(c,'M-9 4L-11 -3 -6 1 0 -7 4 -1',null,'#fffea5',1.6);
 path(c,'M0 -3L3 .2 0 3 -3 .2Z','#f6475e','#b43d36');
 box(c,-10,4,20,4,2,'#ffde55',ink,1.6);
 for(const [x,y] of [[-13,-6],[0,-10],[13,-6]])oval(c,x,y,2.3,2.3,'#fff877',ink,1.4);
 c.restore();
}
function fair(c,t){
 box(c,0,0,390,500,0,grad(c,0,96,'#604bbb','#e88ea9','#ffcd87'));
 oval(c,310,46,23,23,'#fff6b9');
 for(let j=0;j<5;j++){
  const x=16+j*82,y=29+(j%3)*10;
  for(let i=0;i<3;i++)oval(c,x+i*13,y+(i===1?-4:0),13,6,'#ffe7c378');
 }
 for(const [x,y,r] of [[76,58,38],[337,48,29]]){
  path(c,'M'+(x-r*.5)+' 90L'+x+' '+y+' '+(x+r*.5)+' 90',null,'#9d4f83',5);
  oval(c,x,y,r,r,'#feab834b','#fff5ca',2);
  oval(c,x,y,r*.91,r*.91,'transparent','#d64066',1.5);
  for(let i=0;i<10;i++){
   const a=i*TAU/10+t*.22,dx=x+r*Math.sin(a),dy=y+r*Math.cos(a);
   c.beginPath();c.moveTo(x,y);c.lineTo(dx,dy);c.strokeStyle='#fff1bb';c.lineWidth=1.5;c.stroke();
   box(c,dx-4,dy-1,8,9,3,['#ed5f78','#048faf','#fbcd36'][i%3],ink,.85);
   box(c,dx-2.8,dy+.2,5.6,3,1,white);
  }
  oval(c,x,y,5,5,'#faa745',ink,1.2);
 }
 path(c,'M-8 45C45 62 102 125 184 53C237 7 270 104 416 61',null,'#83396a',3);
 for(let i=0;i<17;i++){
  const x=i*24,y=72+(i%4)*3;
  box(c,x-12,y,26,32,3,['#805385','#693673','#9b5a86'][i%3]);
  if(i%4===0){
   path(c,'M'+x+' '+(y-22)+'v-12l13 4 -13 6','#f55262',ink);
   path(c,'M'+(x-23)+' '+(y+2)+'l23 -24 23 24Z','#f16473','#9b4764');
   path(c,'M'+(x-6)+' '+(y+2)+'l6 -24 6 24Z','#fff1c1');
  }
 }
 box(c,-4,84,398,430,4,'#301f59');
 box(c,7,88,376,399,42,grad(c,88,400,'#e5487f','#804786','#514284'),ink,4);
 box(c,12,90,366,386,37,'#272568','#fa9a95',2.4);
 box(c,20,96,350,370,24,grad(c,96,370,'#38789b','#3ebfc1','#5ac8cc','#3896b7'),'#1d2557',4);
 c.save();c.clip();
 for(let i=-12;i<=11;i++){
  c.beginPath();c.moveTo(X+56*i-375,94);c.lineTo(X+56*i+375,94);c.lineTo(X+56*i-35,500);c.lineTo(X+56*i-785,500);
  c.strokeStyle='#f5ffff21';c.lineWidth=1.5;c.stroke();
  c.beginPath();c.moveTo(X+56*i-375,94);c.lineTo(X+56*i-375+410,500);c.stroke();
 }
 for(const x of [0,1]){
  c.save();if(x){c.translate(390,0);c.scale(-1,1);}
  path(c,'M18 96L236 96 18 319Z','#fffddd17');
  path(c,'M22 162L22 101Q34 94 48 96H117L88 128H51V154Z','#fffcf545');
  path(c,'M23 407L93 464H127L23 364Z','#f5ffff21');
  path(c,'M21 209V231M21 337V359M30 221V233M30 326V338',null,'#ffeea276',5);
  c.restore();
 }
 path(c,'M20 282H370',null,'#e5faf853',3);
 box(c,32,109,326,344,19,'transparent','#d0fff966',2);
 for(const r of [76,70,33])oval(c,X,Y,r,r,'#c6f6f31c','#f6ffff75',r===70?1.5:3);
 for(let i=0;i<12;i++){
  const a=i*TAU/12;
  star(c,X+54*Math.cos(a),Y+54*Math.sin(a),i%3===0?12:6,'#e4fcf87d');
 }
 for(const [x,y] of ice){
  oval(c,x,y,36,33,'#73dcf9','#c5fcfd',2);
  oval(c,x,y,29,27,'#aaedfe');
  c.save();c.translate(x,y);
  for(let j=0;j<6;j++){
   c.rotate(TAU/6);path(c,'M0 0V-19M-6 -12L0 -7 6 -12',null,'#508ec0',2.3);
   path(c,'M0 0V-17M-5 -12L0 -7 5 -12',null,'#edfffe',1.5);
  }
  c.restore();
 }
 for(const [x,y,sign] of pads){
  c.save();c.translate(x,y);c.rotate(.4+(sign<0?Math.PI:0));
  box(c,-30,-17,60,34,9,'#2d528e','#d0ffff',2);
  for(let i=0;i<3;i++){
   c.translate(i?14:-20,0);
   path(c,'M-2 -11H7L15 0 7 11H-2L6 0Z',Math.floor(t*6)%3===i?'#fffb97':'#0de6d7');
  }
  c.restore();
 }
 c.restore();
 for(let i=0;i<33;i++){
  const p=i*10+35,q=(Math.floor(t*4)+i)%5;
  const fill=q<2?'#fffada':q===2?'#ffd761':'#6ed5ec';
  if(i%2===0)for(const y of [87,474])oval(c,p,y,3.1,3.1,fill,ink,.7);
  if(i%2===0)for(const x of [11,379])oval(c,x,p+85,3.4,3.4,fill,ink,.8);
 }
 for(const x of [10,380])for(const y of [178,282,386]){
  box(c,x-8,y-16,16,32,5,'#f1597c',ink,2);
  for(let i=-1;i<=1;i++)box(c,x-4,y-1.5+i*7,8,3,1.5,'#ffd698');
 }
 for(let i=0;i<22;i++){
  const x=-6+i*19;
  path(c,'M'+x+' 484l-9 16h20l9 -16Z',i%2?'#74326d':'#c34d76');
 }
}
function obstacles(c,g){
 const t=g.elapsed;
 if(t>=15){
  c.save();c.translate(X,Y);c.rotate(g.rot);
  if(t<18)c.globalAlpha=.32+.24*Math.cos(t*12);
  box(c,-66,-5,132,17,8,'#1f28645a');
  box(c,-66,-8,132,16,8,'#ff6245',ink,2);
  for(const s of [-1,1]){
   c.save();c.scale(s,1);
   for(let i=0;i<4;i++)path(c,'M'+(i*12+7)+' 7l6 -14h6l-6 14Z','#fff1a5');
   c.restore();
  }
  box(c,-61,-6,122,3,1.5,'#ffffff80');oval(c,0,0,13,13,'#823667',ink,2);
  oval(c,0,-1,9,9,'#ffb026');star(c,0,-1,9,white);
  c.restore();
 }
 if(t>=33)for(const s of [-1,1]){
  c.save();c.translate(X+s*126,Y);
  if(t<36)c.globalAlpha=.32+.24*Math.cos(t*12);
  box(c,-38,-6,76,12,6,'#246e85',white,1);
  c.translate(s*g.slide,0);
  oval(c,0,5,17,17,'#1f285562');oval(c,0,0,17,17,'#633965',ink,2);
  oval(c,0,-2,13,13,'#ff5b7c','#ffd863',3);star(c,0,-3,12,white);
  c.restore();
 }
}
const palettes=[
 ['#fa4451','#c71948','#ffaca3'],
 ['#f79327','#c35128','#ffe988'],
 ['#365edf','#30268e','#6adafc'],
 ['#b650d4','#6930a5','#ffafe4']
];
function guest(c,id){
 const face=[null,'#f6b67d','#aa653b','#ffcd98'][id];
 if(id===2){
  for(const sign of [-1,1]){
   oval(c,sign*11,-9,6,6,'#3e2632',ink,1.2);
   oval(c,sign*11,-6,5,3,'#ff5b84',ink);
   oval(c,sign*6,-17,3,9,white,ink,1.4);
   oval(c,sign*6,-17,1,6,'#fa9ca2');
  }
 }
 oval(c,0,0,12,12,face,ink,1.4);
 for(const sign of [-1,1]){
  oval(c,sign*4.7,1,1.5,2.4,ink);
  oval(c,sign*4.4,.6,.5,.7,white);
  oval(c,sign*7.2,4,2.6,1.6,'#f27978');
 }
 path(c,'M-2 5Q0 7 2 5',null,ink,1);
 if(id===1){
  path(c,'M-12 -2Q-12 -17 0 -16Q13 -16 13 -1Q4 -1 -1 -5Q-5 -2 -12 -2Z','#a5443f',ink,1.3);
  path(c,'M-14 -6Q-10 -20 1 -17Q11 -16 13 -6Q0 -10 -14 -6','#2edab1',ink,1.4);
  oval(c,-5,-6,11,2.7,'#40c8b0',ink,1.2);
  oval(c,1,-17,2.2,1.5,'#ffbe31',ink);
 }else if(id===2){
  path(c,'M-12 -1Q-16 -13 0 -13Q15 -13 12 -1Q7 -5 5 -9Q-2 -3 -12 -1','#452537',ink,1.4);
 }else{
  path(c,'M-12 0Q-19 -7 -10 -10Q-8 -18 1 -14Q9 -17 11 -9Q18 -6 12 0L8 -7Q0 -3 -8 -8Z','#fbf4e9',ink,1.4);
  for(const x of [-5,5])oval(c,x,1,4.6,4.2,'#cdeaff52',ink,1.2);
  path(c,'M-6 7Q-4 4 0 4Q4 4 6 7L0 6Z',white,ink,.7);
 }
}
function car(c,v,art,t,owned,protectedCar){
 const id=v.id,[a,b,h]=palettes[id],me=id===0;
 c.save();c.translate(v.x,v.y);
 if(protectedCar){
  oval(c,0,-6,28,30,'#fff58c43','#fffed2',2);
  star(c,20,-25,6,white);
 }
 if(v.blitz>0){
  const angle=Math.atan2(v.vy,v.vx);
  c.save();c.rotate(angle);
  path(c,'M-72 1L-8 -14V13Z','#fff7ae9e');
  path(c,'M-42 -13H-12M-53 0H-10M-47 13H-13',null,'#ffffd1',3);c.restore();
 }
 oval(c,0,10,22,12,'#1b285855');
 c.rotate(v.shake*Math.sin(90*t)+.12*clamp(v.vx/145,-1,1));
 oval(c,0,6,22,14,ink,me?'#fffcdf':ink,me?2.5:1);
 oval(c,0,3,21,13,'#5c5676',ink,1.3);
 oval(c,0,1,19,13,b,ink,1.2);
 oval(c,0,-2,18,13,a,ink,1);
 oval(c,0,-5,13,8,ink,h,1.7);
 c.save();c.translate(v.ax*2,-13+Math.sin(t*6+id)*.65);
 if(me)art.head(0,0,28);else guest(c,id);
 c.restore();
 path(c,'M-17 1Q-13 -4 0 -4Q13 -4 17 1Q12 11 0 11Q-13 11 -17 1Z',grad(c,-3,14,h,a,b),ink,1.15);
 for(const x of [-11,11])oval(c,x,3,3,2.7,'#fffde7','#f1ba57');
 path(c,'M-4 2L0 5 4 2',null,white,2);
 box(c,-10,12,20,2,1,'#928199');
 c.restore();
}
function indicators(c,v,g){
 const up=v.y<334,t=g.elapsed,me=v.id===0;
 c.save();c.translate(v.x,v.y);
 if(v.alert>0){
  c.save();c.rotate(Math.atan2(v.aimY,v.aimX));
  c.setLineDash([5,5]);path(c,'M24 0H92',null,'#fb244a',3);c.restore();
  oval(c,16,-28,9,10,'#fa3557',white,1.5);
  box(c,14.5,-35,3,9,1.5,white);oval(c,16,-23,1.8,1.8,white);
 }
 if(me){
  oval(c,0,0,25,25,'transparent','#fff9db82',2);
  if(v.cool>0){
   c.beginPath();c.arc(0,0,25,-TAU*.25,TAU*(.75-v.cool/1.5));c.strokeStyle='#ffdb53';c.lineWidth=3;c.stroke();
  }
  c.save();c.translate(0,26+2*Math.sin(t*5));path(c,'M0 -4L9 5H-9Z','#ff3650',white,2);c.restore();
 }
 if(g.holder===v.id)crown(c,0,-40+2*Math.sin(t*6),.91);
 c.restore();
}
export function draw(c,g,art){
 const t=g.elapsed;
 c.save();c.lineJoin=c.lineCap='round';fair(c,t);
 box(c,122,24,146,47,17,'#4f326e',ink,2.5);
 box(c,125,25,140,42,15,'#472263','#ffe189',2);
 for(let i=0;i<9;i++)oval(c,139+i*14,32,1.8,1.8,(i+Math.floor(t*4))%3?'#fff4b9':'#f96e67');
 crown(c,145,49,.79);
 box(c,163,42,91,15,7,'#281849','#9a6591',1.4);
 for(let j=0;j<3;j++){
  const x=165+j*29,v=clamp(g.charge-j,0,1);
  box(c,x,44,28,11,4,'#5b497f');
  if(v>0)box(c,x,44,v*28,11,4,grad(c,44,11,'#fff79e','#ffbd13'));
 }
 obstacles(c,g);
 const cars=[...g.cars].sort((a,b)=>a.y-b.y);
 for(const v of cars)car(c,v,art,t,g.holder===v.id,g.holder===v.id&&g.shield>0);
 for(const v of cars)indicators(c,v,g);
 if(g.holder<0){
  oval(c,X,Y,25,25,'#fff33d66','#fff3cf',1.5);
  crown(c,X,Y+Math.sin(4*t)*3,1.33);
  for(let i=0;i<3;i++)star(c,X+26*Math.sin(t+i*TAU/3),Y+25*Math.cos(t+i*TAU/3),6,white);
 }
 for(const f of g.fx){
  const k=f.t/.48;c.save();c.globalAlpha*=1-k;c.translate(f.x,f.y);
  if(f.kind==='pulse'){
   const r=164*Math.sqrt(k);
   oval(c,0,0,r,r,'#fffacf69','#c4ffff',4);oval(c,0,0,.75*r,.75*r,'transparent',white,2);
  }else{
   for(let i=0;i<7;i++){
    const a=i*TAU/7+f.x,r=(f.kind==='claim'?45:22)*k+5;
    star(c,Math.cos(a)*r,Math.sin(a)*r,8-i%3,i%2?'#fff772':white);
   }
  }
  c.restore();
 }
 c.restore();
}
export function emblem(c,t,art){
 c.save();c.lineJoin=c.lineCap='round';c.translate(90+21*Math.sin(t*2),83+2*Math.cos(t*4));c.scale(1.87,1.87);
 const v=driver(0,0,0);
 v.vx=Math.cos(t*2)*120;v.ax=Math.sign(v.vx);
 car(c,v,art,t,false,false);
 crown(c,0,-33+Math.sin(t*4)*2,.87);
 star(c,-19,-27,4,ink);star(c,18,-35,4,'#f79c1a');c.restore();
}
