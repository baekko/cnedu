import {beginScene} from './layout.js';
import {clamp} from './field-base.js';
import {drawClueCard} from './clue-card-art.js';
import {POLICE} from './police-core.js';
import {ink,box,dot,path,grad,glow,makeOfficer,officer,briefingArt,carSprite,roadside} from './police-art.js';

export async function loadPoliceAssets(character){
 const image=new Image();
 image.src=new URL('../assets/hero-v153/'+character.id+'-idle.webp',import.meta.url).href;
 await image.decode();
 return {officer:makeOfficer(image,character.id),characterId:character.id};
}
const zones={
 city:['#e3c6a7','#5d708b','#77869c','#53687e'],crossing:['#cae1e3','#606f8a','#73849a','#52637f'],
 tunnel:['#16213c','#252344','#3b3e63','#1c2844'],bridge:['#469ec4','#617490','#8298ac','#56667d'],
 river:['#58c3d2','#5c778a','#7997a5','#516a80'],work:['#dbad7a','#776d76','#95898a','#726a76'],
 port:['#4898b9','#606a85','#7b8294','#546175']
};
const section=(g,y)=>g.sections[Math.max(0,Math.floor((g.distance+350-y)/POLICE.sectionLength))%g.sections.length].zone;
const lane=(r,t)=>r.left+t*r.width;
function stroke(c,points,size,color){
 c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.strokeStyle=color;c.lineWidth=size;c.stroke();
}
function eachMark(g,period,off,fn){
 const moving=g.distance+off,start=-Math.floor((moving+80)/period);
 for(let n=start,y=moving+n*period;y<590;y+=period,n++)fn(y,Math.abs(n),g.road(y));
}
function roadsideStrip(c,g,side){
 eachMark(g,144,side>0?93:31,(y,i,r)=>{
  const edge=side>0?'right':'left',slope=(g.road(y+60)[edge]-g.road(y-60)[edge])/120;
  c.save();c.translate(r[edge],y);c.transform(side,0,slope,1,0,0);
  roadside(c,section(g,y),i+(side>0?1:0));c.restore();
 });
}
function asphalt(c,g){
 const z0=section(g,0),z1=section(g,500),split=(g.distance+350)%POLICE.sectionLength;
 const stops=z0===z1?[[z0,-8,516]]:[[z0,-8,split+9],[z1,split,508-split]];
 const rows=[];
 for(let y=-12;y<526;y+=22)rows.push({y,...g.road(y)});
 for(const [zone,y,h] of stops){
  const [paving,deep,main,edge]=zones[zone];
  c.fillStyle=paving;c.fillRect(-4,y,398,h);
  c.save();c.beginPath();c.rect(-5,y,400,h);c.clip();
  c.beginPath();
  for(const r of rows)c.lineTo(r.left,r.y);
  for(let i=rows.length-1;i>=0;i--)c.lineTo(rows[i].right,rows[i].y);
  c.closePath();c.fillStyle=grad(c,0,0,390,0,edge,deep,main,deep,edge);c.fill();
  c.restore();
 }
 // Long wheel-polished bands share the physical road profile and the lane widths.
 for(let j=0;j<4;j++){
  for(const k of [.3,.7])stroke(c,rows.map(r=>[lane(r,(j+k)/4),r.y]),12,'#1624440f');
 }
 for(const side of [-1,1]){
  const wall=rows.map(r=>[side<0?r.left:r.right,r.y]);
  stroke(c,wall,22,'#142c453b');
  stroke(c,wall,12,'#233653');
  stroke(c,wall,9,'#fff3d9');
  stroke(c,wall.map(([x,y])=>[x-side*9,y]),2,'#ffdc86');
  eachMark(g,48,0,(y,i,r)=>{
   const x=side<0?r.left:r.right,zone=section(g,y);
   c.save();c.translate(x,y);c.scale(side,1);
   c.fillStyle=zone==='tunnel'?'#ffae55':zone==='bridge'?'#c34d58':zone==='work'?'#ff843e':'#e66c59';
   c.fillRect(-4,-12,8,24);c.fillStyle='#ffffffa0';c.fillRect(-3,-12,1.6,24);
   if(zone==='tunnel'){c.fillStyle='#82ddff';c.fillRect(-8,-17,1.8,34);}
   if(zone==='city'||zone==='crossing'){
    c.fillStyle='#6f657844';c.fillRect(6,-1,72,1.5);
    c.fillRect(17+(i%2?0:7),-1,1.5,48);
   }
   c.restore();
  });
 }
 eachMark(g,83,32,(y,i,r)=>{
  const nxt=g.road(y+40*r.scale);
  for(const j of [.25,.5,.75]){
   stroke(c,[[lane(r,j),y],[lane(nxt,j),y+40*r.scale]],j===.5?3.6:3.1,'#f3f4e3dc');
  }
  if(i%3===1){
   const x=lane(r,((i%4)+.5)/4);
   c.save();c.translate(x,y);c.scale(r.scale,r.scale);
   box(c,-12,-8,24,16,3,'#17263f1b');
   for(let j=-8;j<=8;j+=4)box(c,j,-5,1.7,10,.6,'#152a4038');c.restore();
  }
 });
 eachMark(g,550,70,(y,i,r)=>{
  const zone=section(g,y);
  if(zone==='crossing'||zone==='city'){
   c.save();c.translate(r.center,y);
   const width=r.width-25,bars=18;
   for(let j=0;j<bars;j++)box(c,-width/2+(j+.12)*width/bars,-22,width/bars*.60,39,1,'#fdfbe4b0');
   box(c,-width/2,26,width,3,1,'#fdfbe4b0');c.restore();
  }else if(zone==='bridge'||zone==='port'){
   box(c,r.left+11,y,r.width-22,5,0,'#1729464a');box(c,r.left+11,y,r.width-22,1.5,0,'#e5e8ee80');
  }
  if(zone!=='tunnel'&&zone!=='work'){
   const rr=g.road(y+86);
   for(const j of [.125,.375,.625,.875]){
    c.save();c.translate(lane(rr,j),y+86);c.scale(rr.scale,rr.scale);
    path(c,'M-4 17V-6H-12L0 -20 12 -6H4V17Z','#fffde68f');c.restore();
   }
  }
 });
 roadsideStrip(c,g,-1);roadsideStrip(c,g,1);
 if(z0!==z1){
  const r=g.road(split);
  box(c,r.left,split-3,r.width,7,0,'#20274180');
  box(c,r.left,split-3,r.width,1.5,0,'#ccdad9ae');
 }
 if(g.boost){
  for(let i=0;i<25;i++){
   const x=(i%2?1:-1)*(138+i*37%57)+195,y=(i*97+g.distance*1.65)%650;
   stroke(c,[[195+(x-195)*.92,y-84],[x,y]],i%3+1,'#d6faff75');
  }
 }
}
function beam(c,x,y,s,h,color){
 c.save();c.translate(x,y);c.scale(s,h);
 path(c,'M-4 0L-12 -48H12L4 0Z',grad(c,0,0,0,-48,color,'#fffac900'));
 c.restore();
}
function dust(c,g,v){
 const bad=g.hp<7,n=bad?g.hp<4?8:4:0;
 for(let i=0;i<n;i++){
  const q=((g.elapsed+g.arrestTime)*1.32+i/n)%1;
  dot(c,v.x+9*Math.sin(17*i+4*q)+q*8,v.y-v.h*.42+q*v.h*1.3,3+10*q,4+8*q,
   'rgba(46,38,53,'+((1-q)*(g.hp<4?.64:.35))+')');
 }
}
function headlights(c,v,g){
 c.save();c.translate(v.x,v.y);c.rotate(v.angle);
 const tunnel=section(g,v.y)==='tunnel';
 if(tunnel||g.boost&&v===g.player){
  for(const s of [-1,1])beam(c,v.w*.28*s,-v.h*.4,1.6,tunnel?1.8:1,tunnel?'#fff9baaf':'#ccfcffa0');
 }
 if(v===g.player||v.kind==='support'){
  const sign=Math.floor((g.elapsed+g.arrestTime)*7+v.id)%2?-1:1;
  glow(c,sign*18,0,39,sign<0?'#ff4160':'#36bbff');
 }
 dot(c,2,v.h*.08,v.w*.58,v.h*.48,'#11183945');
 box(c,-v.w*.49,-v.h*.44+3,v.w,v.h*.95,9,'#10193185');
 if(v===g.player&&g.boost||v===g.target&&g.maneuver==='sprint'){
  const blue=v===g.player;
  for(const s of [-1,1]){
   const stop=45+10*Math.sin(60*g.elapsed+v.id*5+s*3);
   c.save();c.translate(v.w*.27*s,v.h*.44);
   glow(c,0,6,20,blue?'#32dbff':'#ff7941');
   c.scale(1,stop*.02);
   path(c,'M-6 -2Q-9 13 0 52Q8 15 6 -2Z',grad(c,0,0,0,52,blue?'#47ffff':'#ff9f26',blue?'#009bff00':'#ff392200'));
   path(c,'M-4 0L0 28 4 0Z','#f1ffed');c.restore();
  }
 }
 c.restore();
}
function car(c,v,g){
 c.save();c.translate(v.x,v.y);c.rotate(v.angle);
 c.scale(v.w/42,v.h/74);
 c.drawImage(carSprite(v),-24,-40,48,80);
 const law=v===g.player||v.kind==='support';
 if(law){
  const x=Math.floor((g.elapsed+g.arrestTime)*7+v.id)%2?-8:8;
  glow(c,x,0,18,x<0?'#ff395b':'#078cff');box(c,x-4,-2,8,3,1,'#fffdf3');
 }
 if(v.brake)for(const x of [-12,12]){
  glow(c,x,31,16,'#ff173c');box(c,x-4,29,8,4,1.6,'#fff1bb');
  path(c,'M'+(x-3)+' 34l-1 17h8l-1 -17Z',grad(c,0,34,0,51,'#ff303ab0','#ff303a00'));
 }
 if(v.signal&&Math.floor(g.elapsed*8)%2===0){
  for(const y of [-27,29]){glow(c,v.signal*17,y,12,'#ffb71c');box(c,v.signal*17-2,y-2,4,4,1,'#fffa88');}
 }
 if(v===g.target&&g.hp<8){
  path(c,'M-16 -12L-8 -14 -4 -9 -6 -16 -1 -18M-5 -10L-9 -9',null,'#dff8ff',1.1);
  if(g.hp<5){
   path(c,'M16 31L8 28 4 34 -1 31 4 27 0 22 8 25 13 20 18 26Z','#322b48b5');
   path(c,'M-17 -28L-8 -25 -10 -21 -4 -25 1 -20',null,ink,1.5);
  }
 }
 if(!g.arrestTime&&(v.shock||v===g.target&&g.invincible>1.33)&&Math.floor(g.elapsed*17)%2){
  box(c,-20,-35,40,70,8,'#fff3cf60','#fffac4',2);
 }
 c.restore();
}
function tag(c,text,x,y,color){
 c.save();c.font='800 14px "Noto Sans KR", "Malgun Gothic", sans-serif';
 const w=Math.min(350,c.measureText(text).width+23);
 x=clamp(x,w/2+8,382-w/2);
 box(c,x-w/2,y-13,w,26,11,color,'#ffffffcf',1.45);
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+1,w-10);c.restore();
}
function signs(c,g){
 const t=g.target,p=g.player;
 const x=clamp(t.x,44,346),y=clamp(t.y-t.h*.5-15,13,480);
 if(g.hp){
  c.save();c.translate(x,y);
  path(c,'M-8 4L0 13 8 4Z','#ff594a',ink,2);
  box(c,-38,-9,76,17,6,ink,'#fff5df',1.4);
  for(let i=0;i<9;i++){
   const a=i*7.8-34.2;
   box(c,a,-5.4,6.5,10,1.65,i<g.hp?g.invincible>.08?'#a5b6cf':g.hp<=3?'#ff8336':'#ff5251':'#384768');
   if(i<g.hp)box(c,a+.7,-4.7,5.1,2,1,'#fff7de80');
  }
  c.restore();
  if(t.signal||t.alert){
   const dir=t.signal||1;
   c.save();c.translate(t.x+dir*(t.w*.5+12+2*Math.sin(g.elapsed*12)),t.y-2);c.scale(dir,1);
   if(t.signal){
    path(c,'M-5 -12L6 0 -5 12H-12L-2 0 -12 -12Z',t.alert==='ram'?'#ff5b46':'#ffcd35',ink,1.8);
   }else{
    dot(c,0,0,10,10,t.alert==='sprint'?'#ff970f':'#f3423e','#fff6ca',1.5);
    if(t.alert==='sprint')path(c,'M1 -7L-5 1H0L-1 7 5 -2H1Z','#fff');
    else{box(c,-1.5,-6,3,8,1,'#fff');dot(c,0,5,1.7,1.7,'#fff');}
   }
   c.restore();
  }
 }
 if(!g.arrestTime){
  c.save();c.translate(p.x,Math.min(487,p.y+p.h*.5+13+1.7*Math.sin(g.elapsed*6)));
  path(c,'M-10 4L0 -5 10 4 0 2Z','#5fecff',ink,2.5);
  path(c,'M-10 4L0 -5 10 4',null,'white',1.4);c.restore();
 }
}
function fork(c,g){
 const f=g.fork;
 if(!f||f.good!=null)return;
 const y=g.player.y-f.dist;
 for(let i=0;i<7;i++){
  const j=y+i*45;if(j<-20||j>510)continue;
  const r=g.road(j);
  c.save();c.translate(r.center+f.side*r.width*.25,j);
  path(c,'M-35 6L0 -9 35 6V16L0 1 -35 16Z',Math.floor(g.elapsed*6+i)%3?'#53f49a70':'#a5f675bf');c.restore();
 }
 const r=g.road(38);
 tag(c,f.side<0?'◀  지름길':'지름길  ▶',r.center+f.side*r.width*.25,24,'#07675c');
}
function effects(c,g){
 for(const fx of g.fx){
  if(fx.type==='boost'||fx.type==='skid')continue;
  const big=fx.type==='wall',a=clamp(fx.age/(big?.55:.38),0,1);
  if(a>=1)continue;
  c.save();c.translate(fx.x,fx.y);
  c.globalAlpha=1-a;
  const r=(big?60:41)*Math.min(1,.45+5*a);
  glow(c,0,0,r,'#ffbb45');
  if(a<.6){
   c.save();c.rotate(a*.6);c.scale((1-a)*r*.031,(1-a)*r*.031);
   path(c,'M-30 -8L-9 -11 -13 -25 2 -10 21 -27 12 -5 31 3 8 10 16 31 -3 14 -24 27 -13 7 -34 11 -16 0Z','#ff962b',ink,1.3);
   path(c,'M-17 -4L-4 -6 -6 -15 5 -6 13 -11 8 0 17 4 5 5 4 17 -3 9 -14 13 -9 3Z','#fff9a9');c.restore();
  }
  for(let i=0;i<(big?23:14);i++){
   const angle=i*2.397,dist=(1-(1-a)**2)*r*(.8+(i%7)*.17);
   c.save();c.rotate(angle);
   box(c,dist,-1,i%4===0?3:12*(1-a),i%4===0?4:2.7,1,i%4===0?'#263655':i%2?'#ffe650':'#fffde2');
   c.restore();
  }
  c.restore();
 }
 for(const e of g.effects){
  if(e.type!=='card'||e.age>.9)continue;
  const a=e.age/.9,y=e.y-45*a;
  c.save();c.globalAlpha=clamp(1.5-a*1.5,0,1);
  drawClueCard(c,e.x,clamp(y,18,476),27,35);c.restore();
 }
}
function marks(c,g){
 for(const f of g.fx)if(f.type==='skid'){
  c.save();c.translate(f.x,f.y);c.globalAlpha=clamp(1-f.age/.85,0,1);
  for(const k of [-1,1]){
   box(c,k*14-2,22,4,41,1,'#0e1d327e');
   dot(c,14*k,30,7+f.age*8,6+f.age*8,'#dbe6ec7b');
  }c.restore();
 }
}
export class PoliceRenderer{
 constructor(canvas,assets,{tutorial=false}={}){
  this.ctx=canvas.getContext('2d');this.images=assets;this.tutorial=tutorial;
 }
 briefing(c,ch,t){briefingArt(c,this.images,t);}
 drawWaiting(g,ch){this.draw(g,ch);}
 effect(){}
 draw(g,ch){
  const c=this.ctx,t=g.elapsed+g.arrestTime;
  c.save();beginScene(c);c.translate(0,170);c.beginPath();c.rect(0,0,390,500);c.clip();
  c.lineCap=c.lineJoin='round';
  if(g.shake>.02)c.translate(Math.sin(t*132)*2.7*g.shake,Math.cos(t*143)*2.8*g.shake);
  asphalt(c,g);fork(c,g);marks(c,g);
  const cars=[...g.traffic,g.support,g.backup,g.target,g.player].filter(Boolean).sort((a,b)=>a.y-b.y);
  for(const v of cars)headlights(c,v,g);
  for(const v of cars)car(c,v,g);
  if(g.hp<7)dust(c,g,g.target);
  signs(c,g);effects(c,g);
  if(g.arrestTime>1.65){
   const a=clamp((g.arrestTime-1.65)/.4,0,1),p=g.player;
   c.save();c.globalAlpha=a;officer(c,this.images,p.x+18+a*28,p.y+20,62,t);c.restore();
  }
  if(g.messageLeft>0&&g.message)tag(c,g.message,195,460,'#1d3650f2');
  c.restore();
 }
}
