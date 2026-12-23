import {beginScene} from './layout.js';
import {clamp} from './field-base.js';
import {drawClueCard} from './clue-card-art.js';
import {drawDispatch} from './police-dispatch.js';
import {drawStreets,underpass} from './police-streets.js';
import {ink,box,dot,path,grad,glow,makeOfficer,officer,briefingArt,carSprite} from './police-art.js';

export async function loadPoliceAssets(character){
 const image=new Image();
 image.src=new URL('../assets/hero-v153/'+character.id+'-idle.webp',import.meta.url).href;
 await image.decode();
 return {officer:makeOfficer(image,character.id),characterId:character.id};
}
function beam(c,x,y,s,h,color){
 c.save();c.translate(x,y);c.scale(s,h);
 path(c,'M-4 0L-12 -48H12L4 0Z',grad(c,0,0,0,-48,color,'#fffac900'));
 c.restore();
}
function dust(c,g,v){
 c.save();c.translate(v.x,v.y);c.rotate(v.angle);
 const bad=g.hp<g.maxHp,n=bad?g.hp<2?7:3:0;
 for(let i=0;i<n;i++){
  const q=((g.elapsed+g.arrestTime)*1.32+i/n)%1;
  dot(c,9*Math.sin(17*i+4*q)+q*8,-v.h*.42+q*v.h*1.3,3+10*q,4+8*q,
   'rgba(46,38,53,'+((1-q)*(g.hp<2?.64:.35))+')');
 }
 c.restore();
}
function headlights(c,v,g){
 c.save();c.translate(v.x,v.y);c.rotate(v.angle);
 const tunnel=underpass(v);
 if(tunnel||g.boost&&v===g.player){
  for(const s of [-1,1])beam(c,v.w*.28*s,-v.h*.4,1.6,tunnel?1.8:1,tunnel?'#fff9baaf':'#ccfcffa0');
 }
 if(v===g.player||v.kind==='support'){
  const sign=Math.floor((g.elapsed+g.arrestTime)*7+(v.id||0))%2?-1:1;
  glow(c,sign*18,0,39,sign<0?'#ff4160':'#36bbff');
 }
 dot(c,2,v.h*.08,v.w*.58,v.h*.48,'#11183945');
 box(c,-v.w*.49,-v.h*.44+3,v.w,v.h*.95,9,'#10193185');
 if(v===g.player&&g.boost||v===g.target&&v.sprint>0){
  const blue=v===g.player;
  for(const s of [-1,1]){
   const stop=45+10*Math.sin(60*g.elapsed+(v.id||0)*5+s*3);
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
  const x=Math.floor((g.elapsed+g.arrestTime)*7+(v.id||0))%2?-8:8;
  glow(c,x,0,18,x<0?'#ff395b':'#078cff');box(c,x-4,-2,8,3,1,'#fffdf3');
 }
 if(v.brake)for(const x of [-12,12]){
  glow(c,x,31,16,'#ff173c');box(c,x-4,29,8,4,1.6,'#fff1bb');
  path(c,'M'+(x-3)+' 34l-1 17h8l-1 -17Z',grad(c,0,34,0,51,'#ff303ab0','#ff303a00'));
 }
 if(v.signal&&Math.floor(g.elapsed*8)%2===0){
  for(const y of [-27,29]){glow(c,v.signal*17,y,12,'#ffb71c');box(c,v.signal*17-2,y-2,4,4,1,'#fffa88');}
 }
 if(v===g.target&&g.hp<g.maxHp){
  path(c,'M-16 -12L-8 -14 -4 -9 -6 -16 -1 -18M-5 -10L-9 -9',null,'#dff8ff',1.1);
  if(g.hp<=1){
   path(c,'M16 31L8 28 4 34 -1 31 4 27 0 22 8 25 13 20 18 26Z','#322b48b5');
   path(c,'M-17 -28L-8 -25 -10 -21 -4 -25 1 -20',null,ink,1.5);
  }
 }
 if(!g.arrestTime&&(v.shock||v===g.target&&g.invincible>.65)&&Math.floor(g.elapsed*17)%2){
  box(c,-20,-35,40,70,8,'#fff3cf60','#fffac4',2);
 }
 c.restore();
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
}
function tracks(c,g){
 for(const f of g.fx)if(f.type==='skid'){
  c.save();c.translate(f.x,f.y);c.rotate(f.angle??0);c.globalAlpha=clamp(1-f.age/.69,0,1);
  for(const k of [-1,1]){
   box(c,k*11-1.8,19,3.6,25,1,'#0e1d3275');
   dot(c,11*k,23+f.age*22,4+f.age*7,5+f.age*7,'#cbd4dc81');
  }c.restore();
 }
}
// Map coordinates share a single camera with the in-world sprites, rewards
// and target markers, including when the player makes a sharp turn.
function viewport(v,cam){
 const x=v.x-cam.x,y=v.y-cam.y,c=Math.cos(cam.angle),s=Math.sin(cam.angle);
 return {x:195+cam.zoom*(c*x+s*y),y:250+cam.zoom*(c*y-s*x)};
}
function follow(g,previous){
 const p=g.player,clock=g.elapsed+g.arrestTime;
 const dt=previous?clock-previous.clock:0;
 const jump=!previous||previous.player!==p||dt<0||dt>.5;
 const ease=rate=>jump?1:1-Math.exp(-rate*dt);
 const old=previous?.angle??p.angle;
 const delta=Math.atan2(Math.sin(p.angle-old),Math.cos(p.angle-old));
 const angle=old+delta*ease(11);
 const speed=clamp((p.speed||0)/530,-.3,1.17);
 const scale=g.arrestTime?.95:.94-.235*Math.max(0,speed);
 const target=g.arrestTime?0:85+speed*(speed<0?400:27);
 const zoom=(previous?.zoom??scale)+(scale-(previous?.zoom??scale))*ease(4.8);
 const prior=previous?.lead??target;
 const lead=prior+(target-prior)*ease(7);
 const focus=g.arrestTime?Math.min(g.arrestTime,1)*.45:0;
 const x=p.x+Math.sin(angle)*lead/zoom+(g.target.x-p.x)*focus;
 const y=p.y-Math.cos(angle)*lead/zoom+(g.target.y-p.y)*focus;
 return {player:p,clock,lead,angle,x,y,zoom};
}
function rewards(c,g,cam){
 const cards=g.effects.filter(e=>e.type==='card'&&e.age<1);
 cards.forEach((e,i)=>{
  const p=viewport(e,cam),a=e.age;
  c.save();c.globalAlpha=clamp((1-a)*1.8,0,1);
  const spread=i-(cards.length-1)*.5;
  drawClueCard(c,clamp(p.x+spread*(9+12*a),20,370),clamp(p.y-45*a,18,476),27,35);
  c.restore();
 });
}
function speedTrails(c,g){
 if(g.phase!=='chase')return;
 const f=clamp(((g.player.speed||0)-300)/220,0,1);
 if(f<.01)return;
 c.save();c.globalAlpha=(g.boost?.91:.44)*f;
 for(let i=0;i<27;i++){
  const x=(i%2?1:-1)*(152+i*37%44)+195;
  const y=(i*97+g.elapsed*1220)%650;
  c.beginPath();c.moveTo(195+(x-195)*.943,y-88*f);c.lineTo(x,y);
  c.lineWidth=i%3+1;c.strokeStyle='#e0faff89';c.stroke();
 }
 c.restore();
}
function patrol(c,g){
 const p=g.player;
 c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.translate(0,p.h*.5+13+1.7*Math.sin(g.elapsed*6));
 path(c,'M-10 4L0 -5 10 4 0 2Z','#5fecff',ink,2.5);
 path(c,'M-10 4L0 -5 10 4',null,'white',1.4);c.restore();
}
export class PoliceRenderer{
 constructor(canvas,assets,{tutorial=false}={}){
  this.ctx=canvas.getContext('2d');this.images=assets;this.tutorial=tutorial;
 }
 briefing(c,ch,t){briefingArt(c,this.images,t);}
 drawWaiting(g,ch){this.draw(g,ch);}
 effect(){}
 rewardPoint(target,side=0){
  const p=this.camera?viewport(target,this.camera):{x:195,y:250};
  return {x:clamp(p.x,70,286)+side*38,y:170+clamp(p.y-24,28,472)};
 }
 draw(g,ch){
  const c=this.ctx,t=g.elapsed+g.arrestTime;
  c.save();beginScene(c);c.translate(0,170);c.beginPath();c.rect(0,0,390,500);c.clip();
  c.lineCap=c.lineJoin='round';
  const cam=this.camera=follow(g,this.camera);
  c.save();
  if(g.shake>.02)c.translate(Math.sin(t*132)*2.7*g.shake,Math.cos(t*143)*2.8*g.shake);
  c.translate(195,250);c.scale(cam.zoom,cam.zoom);c.rotate(-cam.angle);c.translate(-cam.x,-cam.y);
  drawStreets(c,cam);tracks(c,g);
  const cars=[...g.traffic,g.target,g.player].filter(v=>v&&Math.abs(v.x-cam.x)<600&&Math.abs(v.y-cam.y)<600);
  for(const v of cars)headlights(c,v,g);
  for(const v of cars)car(c,v,g);
  if(g.hp<g.maxHp)dust(c,g,g.target);
  if(!g.arrestTime)patrol(c,g);
  effects(c,g);c.restore();
  speedTrails(c,g);rewards(c,g,cam);
  if(g.arrestTime>.48){
   const a=clamp((g.arrestTime-.48)/.35,0,1),p=viewport(g.player,cam),v=viewport(g.target,cam);
   const side=v.x>p.x?-1:1;
   c.save();c.globalAlpha=a;officer(c,this.images,p.x+side*(15+a*22),p.y+20,56,t);c.restore();
  }
  drawDispatch(c,g,cam);
  c.restore();
 }
}
