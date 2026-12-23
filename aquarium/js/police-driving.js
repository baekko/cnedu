// The road graph is shared by the map, steering assists and traffic.
import {CITY,nearestRoad} from './police-city.js';
import {clamp} from './field-base.js';
export const UNIT=4.4;
export const approach=(a,b,rate)=>a+clamp(b-a,-rate,rate);
export const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const range=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const quarter=Math.PI/2;
const cardinal=angle=>Math.round(angle/quarter)*quarter;
const dir=(e,to)=>e.x1===e.x2?{x:0,y:to===e.b?1:-1}:{x:to===e.b?1:-1,y:0};
const lateral=(v,e)=>e.lanes===1?0:(.5+Math.min(v.lane||0,e.lanes/2-1))*e.width/e.lanes;
const axis=(to,e)=>dir(CITY.edges[e],to);
const speedScale=v=>v.kind==='truck'?.43:v.kind==='bike'?.58:.48;

export function putOnRoad(v,e,to,progress,lane=0){
 const n=CITY.nodes[to],a=dir(e,to);
 v.lane=lane;
 const k=lateral(v,e);
 v.x=n.x-a.x*(e.length-progress)-a.y*k;
 v.y=n.y-a.y*(e.length-progress)+a.x*k;
 v.angle=Math.atan2(a.x,-a.y);
 v.to=to;v.edge=e.id;v.next=null;v.signal=0;
 v.prevX=v.x;v.prevY=v.y;
 return v;
}
function selectExit(g,v,edge,node,a){
 const wanted=v===g.target,p=g.player;
 let best=-Infinity,choice;
 const px=p.x-node.x,py=p.y-node.y;
 const away=range(p,v)>1150;
 for(const link of node.links){
  if(link.edge===edge.id&&node.links.length>1)continue;
  const b=axis(link.to,link.edge),road=CITY.edges[link.edge],straight=b.x*a.x+b.y*a.y===1;
  let score=g.random()*2;
  if(wanted){
   if(g.wave===0)score+=straight?g.demo>=0||g.strikes===0&&g.sinceRadio<3?9:.8:.1;
   if(g.wave===1&&road.lanes<3)score+=.8;
   if(g.wave===2&&road.lanes>2)score+=.55;
   if(g.wave===3&&(road.zone==='C'||road.zone==='D'))score+=.5;
   if(g.wave===4&&!straight)score+=.35;
   // Regroup at a nearby junction when the driver misses a turn. The
   // fugitive stays on the same streets and never teleports or waits offscreen.
   if(away)score+=2.8*(px*b.x+py*b.y)/Math.max(100,Math.hypot(px,py));
   else if(g.wave>1&&range(p,v)<430)score-=.6*(px*b.x+py*b.y)/430;
  }else{
   if(road.lanes===1)score-=8;
   if(straight)score+=.7;
  }
  if(score>best){best=score;choice=link;}
 }
 return choice;
}
// Enter from the right-hand approach and follow the curved lane
// counterclockwise until the chosen exit is on the outside of the bend.
function circleGoal(v,node,out,b,exit){
 const x=v.x-node.x,y=v.y-node.y,r=Math.max(1,Math.hypot(x,y));
 const ahead=x*b.x+y*b.y,side=-x*b.y+y*b.x;
 const radius=103+(v.lane||0)*8;
 if(ahead>62&&side<Math.max(62,exit+14)){
  v.edge=out.edge;v.to=out.to;v.next=null;v.signal=0;v.rotating=.1;
  return {x:b.x,y:b.y,limit:60,cap:160};
 }
 const correction=clamp((radius-r)/42,-1.2,1.2);
 v.signal=ahead>28?1:0;
 return {x:(y+x*correction)/r,y:(-x+y*correction)/r,limit:40,cap:150};
}
function laneGoal(g,v){
 const e=CITY.edges[v.edge],node=CITY.nodes[v.to],a=dir(e,v.to);
 const out=v.next??(v.next=selectExit(g,v,e,node,a)),b=axis(out.to,out.edge);
 const turn=a.x*b.y-a.y*b.x,reverse=a.x*b.x+a.y*b.y===-1;
 const offset=lateral(v,e),exit=lateral(v,CITY.edges[out.edge]);
 if(node.roundabout&&range(v,node)<155)return circleGoal(v,node,out,b,exit);
 const tx=node.x-a.y*offset-(turn?b.y*exit:0);
 const ty=node.y+a.x*offset+(turn?b.x*exit:0);
 const dx=tx-v.x,dy=ty-v.y,along=dx*a.x+dy*a.y,lateralErr=dy*a.x-dx*a.y;
 v.signal=along<180?turn:0;
 if(along<(turn?32:reverse?9:7)&&Math.abs(lateralErr)<50){
  v.edge=out.edge;v.to=out.to;v.next=null;
  v.rotating=reverse?.52:turn?.21:0;
  v.signal=0;
  return {x:b.x,y:b.y,limit:Math.min(e.limit,CITY.edges[out.edge].limit),cap:reverse?35:turn?156:600};
 }
 const nudge=clamp(lateralErr/64,-1.3,1.3),speed=Math.max(.01,along<0?.02:1);
 const length=Math.hypot(speed,nudge);
 return {x:(a.x*speed-a.y*nudge)/length,y:(a.y*speed+a.x*nudge)/length,limit:e.limit,
  cap:node.roundabout?Math.max(155,(range(v,node)-131)*1.7):reverse?Math.max(40,along*1.55):turn?Math.max(158,along*1.95):600};
}
export function roll(v,dt){
 v.x+=v.vx*dt;v.y+=v.vy*dt;
}
export function driveAI(g,v,dt){
 if(v.shock>0){
  v.shock=Math.max(0,v.shock-dt);
  v.vx*=Math.exp(-dt*3);v.vy*=Math.exp(-dt*3);
  roll(v,dt);return;
 }
 const wanted=v===g.target,goal=laneGoal(g,v);
 const evade=wanted&&g.trick<.76&&g.feint==='swerve'&&goal.limit>=80&&!v.rotating;
 const yaw=evade?.51*Math.sin(Math.PI*g.trick/.76):0;
 const dif=delta(v.angle,Math.atan2(goal.x,-goal.y)+yaw);
 v.angle+=clamp(dif,-dt*7.2,dt*7.2);
 v.rotating=Math.max(0,v.rotating-dt);
 const cap=goal.limit*UNIT;
 let desired=wanted?cap:speedScale(v)*cap;
 if(wanted){
  if(g.wave===2||g.wave===4){
   if(g.trick<=0){
    g.trick=3+g.random()*4;
    g.feint=g.random()<.55?'brake':'swerve';
   }
   if(g.trick<.65&&g.feint==='brake')desired*=.34;
   if(evade)v.signal=1;
  }
  if(g.blockTime>0)desired=0;
 }
 if(Math.abs(dif)>.45||v.rotating>0)desired=Math.min(desired,145);
 desired=Math.min(desired,goal.cap);
 if(v.slow>0)desired*=.42;
 v.brake=v.speed-desired>44;
 // Gentler launch on the first call, with the same speed ceiling as every other chase.
 const acceleration=wanted&&g.wave===0&&g.sinceRadio<1.5?285:385;
 v.speed=approach(v.speed,desired,dt*(v.brake?1060:acceleration));
 v.vx=Math.sin(v.angle)*v.speed;v.vy=-Math.cos(v.angle)*v.speed;
 roll(v,dt);
}
export function drivePatrol(g,dt,input){
 const p=g.player,q=g.queuedMove;
 const x=Math.sign(input.x||q?.x||0),y=Math.sign(input.y||q?.y||0);
 if(q&&(q.left-=dt)<=0)g.queuedMove=null;
 p.brake=g.brake||!!input.b;
 // Ignore a minor cross street while passing it, especially on the six-lane boulevard.
 const horizontal=Math.abs(Math.sin(p.angle))>.707;
 let e=nearestRoad(p.x,p.y);
 if((e.y1===e.y2)!==horizontal){
  const n=CITY.nodes[(Math.abs(p.x-e.x1)+Math.abs(p.y-e.y1))<(Math.abs(p.x-e.x2)+Math.abs(p.y-e.y2))?e.a:e.b];
  const forward=n.links.find(l=>{
   const out=CITY.edges[l.edge],m=CITY.nodes[l.to];
   return (out.y1===out.y2)===horizontal&&(m.x-n.x)*Math.sin(p.angle)-(m.y-n.y)*Math.cos(p.angle)>0;
  });
  if(forward)e=CITY.edges[forward.edge];
 }
 const max=e.limit*UNIT*(g.boost>0?1.5:1.2);
 const reversing=y>0&&!p.brake;
 // One sustained push of a steering button completes a quarter turn.
 // Shorter taps make lane changes. Releasing completes the nearer heading.
 if(x!==p.steering){
  p.steering=x;
  p.turnStop=cardinal(p.angle)+x*quarter;
 }
 const drive=p.brake?0:reversing?-155:y<0||g.boost>0?max:x?Math.min(max,218):0;
 p.speed=approach(p.speed,drive,dt*(p.brake?1240:reversing&&p.speed>0?960:p.slow?130:drive===0?156:drive<p.speed?825:630));
 if(p.slow)p.speed=clamp(p.speed,-145,115);
 const rate=clamp(5.65-Math.abs(p.speed)*.007,2.5,5.65);
 if(x){
  p.angle=approach(p.angle,p.turnStop,rate*dt);
 }else{
  const heading=cardinal(p.angle);
  p.angle=approach(p.angle,heading,dt*4.7);
 }
 const yawing=Math.abs(cardinal(p.angle)-p.angle)>.24;
 if(x&&yawing)p.speed=approach(p.speed,Math.min(p.speed,230),dt*1080);
 const acc=p.brake?21:yawing?12:19;
 const drift=1-Math.exp(-acc*dt);
 p.vx+=(Math.sin(p.angle)*p.speed-p.vx)*drift;
 p.vy+=(-Math.cos(p.angle)*p.speed-p.vy)*drift;
 if(!x&&!yawing&&Math.abs(p.speed)>10){
  // Centre narrow alleys without moving a parked vehicle.
  if(e.lanes===1){
   if(e.x1===e.x2&&Math.abs(Math.sin(p.angle))<.1)p.vx+=clamp((e.x1-p.x)*3,-56,56)*drift;
   if(e.y1===e.y2&&Math.abs(Math.cos(p.angle))<.1)p.vy+=clamp((e.y1-p.y)*3,-56,56)*drift;
  }
 }
 roll(p,dt);
 g.speed=Math.abs(p.speed);
 if((p.brake||yawing&&g.speed>180)&&g.speed>45&&!g.skid){
  g.effect('skid',p.x,p.y,p.angle);g.skid=.055;
 }
}
