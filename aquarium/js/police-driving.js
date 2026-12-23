// The road graph is shared by the map, steering assists and traffic.
import {CITY} from './police-city.js';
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
 const away=range(p,v)>810;
 for(const link of node.links){
  if(link.edge===edge.id&&node.links.length>1)continue;
  const b=axis(link.to,link.edge),road=CITY.edges[link.edge],straight=b.x*a.x+b.y*a.y===1;
  let score=g.random()*2;
  if(wanted){
   if(g.wave===0)score+=straight?g.demo>=0||g.pursuitTime<4.5?9:.8:.1;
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
  // The target cannot use a higher road limit to outrun a patrol car
  // that is still in the alley. Ease off outside the driver's view.
  const patrolRoad=Math.min(g.player.road?.limit??goal.limit,g.player.bend?.exit.limit??Infinity);
  const lead=clamp((range(v,g.player)-280)/450,0,1);
  desired=Math.min(goal.limit,patrolRoad)*UNIT*(1-lead*.32);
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
 const acceleration=wanted&&g.wave===0&&g.pursuitTime<1.5?285:385;
 v.speed=approach(v.speed,desired,dt*(v.brake?1060:acceleration));
 v.vx=Math.sin(v.angle)*v.speed;v.vy=-Math.cos(v.angle)*v.speed;
 roll(v,dt);
}
// Keep the selected roadway through intersections. A query for the nearest
// centre line switches axes halfway across a junction, even while going straight.
const corridors=[[],[]],roadForEdge=[];
const flat=e=>e.y1===e.y2;
for(const e of CITY.edges.slice().sort((a,b)=>a.x1-b.x1||a.y1-b.y1)){
 const horizontal=flat(e),list=corridors[+horizontal];
 const mid=horizontal?e.y1:e.x1;
 let r=list.find(r=>r.end===e.a&&r.width===e.width&&r.mid===mid);
 if(!r){
  r={horizontal,mid,start:e.a,min:horizontal?e.x1:e.y1,width:e.width,lanes:e.lanes,
   pitch:e.width/e.lanes,limit:e.limit,nodes:[e.a],exits:[]};
  list.push(r);
 }
 r.end=e.b;r.max=horizontal?e.x2:e.y2;r.nodes.push(e.b);
 roadForEdge[e.id]=r;
}
for(const list of corridors)for(const r of list)for(const id of r.nodes){
 const node=CITY.nodes[id];
 if(node.roundabout)r.circle=r.horizontal?node.x:node.y;
 for(const link of node.links){
  const out=roadForEdge[link.edge];
  if(out.horizontal===r.horizontal)continue;
  const dest=CITY.nodes[link.to];
  const side=Math.sign(r.horizontal?dest.y-node.y:dest.x-node.x);
  r.exits.push({side,out,node});
 }
}
function roadAt(p,horizontal,along,cross){
 const fits=r=>r.horizontal===horizontal&&cross>=r.mid-r.width/2-12&&cross<=r.mid+r.width/2+12
  &&along>=r.min-160&&along<=r.max+160;
 if(p.road&&fits(p.road))return p.road;
 let best,score=Infinity;
 for(const road of corridors[+horizontal]){
  const d=Math.abs(cross-road.mid)+Math.max(0,road.min-along,along-road.max);
  if(d<score){best=road;score=d;}
 }
 p.line=null;
 return p.road=best;
}
const laneIndex=(r,cross)=>clamp(Math.floor((cross-r.mid)/r.pitch+r.lanes/2),0,r.lanes-1);
const centre=(r,i)=>r.mid+(clamp(i,0,r.lanes-1)+.5-r.lanes/2)*r.pitch;
function nextExit(road,along,sign,side){
 let best=null,dist=235;
 for(const exit of road.exits){
  if(exit.side!==side)continue;
  const d=(exit.out.mid-along)*sign;
  const endOfRoad=sign>0?exit.node.id===road.end:exit.node.id===road.start;
  // Leave a little room for a late press without pulling a car back
  // towards a junction it has already driven through.
  const behind=endOfRoad?exit.out.width/2:Math.min(24,exit.out.width/2-16);
  if(d<dist&&d>=-behind){best=exit;dist=d;}
 }
 return best;
}
function requestLane(p,r,cross,side){
 if(!side||r.lanes===1)return;
 const at=laneIndex(r,p.line??cross);
 p.line=centre(r,at+side);
 p.shift=Math.abs(p.line-cross)>1;
}
const HOLD=.16;
function steer(p,dt,r,along,cross,sign,side,forward,tap){
 // A diagonal is an explicit lane change, never an unwanted turn. A single
 // thumb may tap the side alone or keep pressing it to take a side road.
 if(p.steering!==side){
  if(p.pending)requestLane(p,r,cross,p.steering);
  p.pending=false;p.steering=side;p.held=0;p.wantTurn=false;
  if(side){
   const near=nextExit(r,along,sign,side);
   p.pending=!tap&&!forward&&!!near;
   if(!p.pending)requestLane(p,r,cross,side);
  }
 }
 if(!side)return null;
 if(forward){
  if(p.pending)requestLane(p,r,cross,side);
  p.pending=p.wantTurn=false;p.held=0;return null;
 }
 p.held+=dt;
 if(p.held>=HOLD){
  p.pending=false;p.wantTurn=true;
 }
 const choice=nextExit(r,along,sign,side);
 if(!choice)return null;
 const {out,node}=choice;
 if(node.roundabout){
  // On the near side, take the first exit. On the far side, trace a
  // quarter circle round the island to the opposite side of the avenue.
  const near=side*(cross-r.mid)>0;
  const radial=near?-sign:sign;
  return {exit:out,sign:side,line:out.mid+radial*75,
   gap:(out.mid+radial*94-along)*sign,radius:near?36:94};
 }
 // Enter the correct half of the new street. On a late turn, another
 // open lane is preferable to jumping or reversing back to a missed corner.
 const line=out.mid+(out.lanes===1?0:(out.horizontal?1:-1)*side*out.pitch/2);
 const late=(line-along)*sign<22;
 const apex=late?centre(out,laneIndex(out,along+sign*24)):line;
 const gap=(apex-along)*sign;
 const inside=r.width/2-side*(cross-r.mid);
 const after=out.width/2+sign*(apex-out.mid);
 const radius=clamp((inside+after)*.58,32,69);
 return {exit:out,sign:side,line,gap,radius};
}
function beginBend(p,to){
 const dest=to.exit.horizontal?to.sign*quarter:to.sign>0?Math.PI:0;
 const arc=delta(p.heading,dest);
 const radius=clamp(to.gap,1,to.radius);
 p.bend={from:p.heading,arc,radius,progress:0,exit:to.exit,line:to.line};
 p.pending=p.wantTurn=p.shift=false;p.steering=p.held=0;
 p.line=null;
}
function bendStep(p,dt){
 const b=p.bend;
 const cap=Math.min(b.radius*5.2,300,b.exit.limit*UNIT*1.2);
 p.speed=approach(p.speed,p.brake?0:p.slow?Math.min(80,cap):cap,dt*(p.brake||p.speed>cap?1950:660));
 // Integrate the arc rather than setting the car's position. Collision
 // separation from the previous substep must remain in effect.
 const yawRate=p.brake?clamp(p.speed/b.radius,0,7.8):b.reverse?9:clamp(p.speed/b.radius,2.9,7.8);
 const next=Math.min(1,b.progress+dt*yawRate/Math.abs(b.arc));
 const mid=b.from+b.arc*(b.progress+next)*.5;
 const vel=(next-b.progress)*Math.abs(b.arc)*b.radius/dt;
 p.vx=Math.sin(mid)*vel;p.vy=-Math.cos(mid)*vel;
 b.progress=next;p.angle=b.from+next*b.arc;
 roll(p,dt);
 if(next>=1){
  p.heading=p.angle=cardinal(p.angle);
  p.road=b.exit;p.line=b.line;p.bend=null;p.signal=0;
  p.speed=Math.min(p.speed,cap);
 }
}
function laneVelocity(diff,prev,dt){
 // Fast initial response, then ease into the lane centre; stop cleanly
 // even if an input arrives between two animation frames.
 const max=Math.min(267,Math.sqrt(2*2700*Math.abs(diff)),Math.abs(diff)*20);
 const speed=approach(prev,Math.sign(diff)*max,dt*3400);
 return Math.sign(diff)===Math.sign(speed)&&Math.abs(speed*dt)>Math.abs(diff)?diff/dt:speed;
}
export function drivePatrol(g,dt,input){
 const p=g.player,q=g.queuedMove;
 const x=Math.sign(input.x||q?.x||0),y=Math.sign(input.y||q?.y||0);
 if(q&&(q.left-=dt)<=0)g.queuedMove=null;
 p.brake=g.brake||!!input.b;
 p.heading??=cardinal(p.angle);
 const horizontal=Math.abs(Math.sin(p.heading))>.5;
 const sign=Math.sign(horizontal?Math.sin(p.heading):-Math.cos(p.heading));
 const along=horizontal?p.x:p.y,cross=horizontal?p.y:p.x;
 const fwd=sign*(horizontal?x:y),side=horizontal?y:x;
 const r=roadAt(p,horizontal,along,cross);
 if(p.brake&&p.steering){
  p.steering=p.held=0;p.pending=p.wantTurn=false;
 }
 const turn=p.bend||p.brake?null:steer(p,dt,r,along,cross,sign,side,fwd,!!q);
 const request=turn&&p.wantTurn;
 if(request&&turn.gap<=turn.radius)beginBend(p,turn);
 if(p.bend){
  bendStep(p,dt);
 }else{
  p.line??=centre(r,laneIndex(r,cross));
  const max=r.limit*UNIT*(g.boost>0?1.5:1.2);
  const circle=r.circle===undefined?Infinity:(r.circle-along)*sign;
  if(circle<249&&circle>-80&&Math.abs(p.line-r.mid)<75){
   p.line=r.mid+75*(Math.sign(cross-r.mid)||sign*(horizontal?1:-1));
  }
  const reverse=fwd<0&&!p.brake;
  p.reverseTime=reverse?(p.reverseTime||0)+dt:0;
  if(p.reverseTime>.52&&Math.abs(p.speed)<165){
   // Hold the opposite direction to turn back, including in a dead end.
   p.bend={from:p.heading,arc:Math.PI,reverse:true,progress:0,radius:1,exit:r,line:p.line};
   p.reverseTime=0;p.speed=0;
  }
  let drive=p.brake?0:reverse?-155:fwd>0||side||g.boost?max:p.shift?clamp(p.speed,135,max):0;
  let decel=drive===0?245:1040;
  if(turn&&drive>0){
   if(request){
    const cornerSpeed=Math.min(295,turn.radius*5.2,turn.exit.limit*UNIT*1.2);
    drive=Math.min(drive,Math.sqrt(cornerSpeed**2+2*1900*Math.max(0,turn.gap-turn.radius)));
    decel=2050;
   }else if(turn.gap<p.speed*(HOLD-p.held)+34){
    drive=Math.min(drive,Math.max(60,(turn.gap-20)/Math.max(HOLD-p.held,.01)));
    decel=3900;
   }
  }
  p.speed=approach(p.speed,drive,dt*(p.brake?1500:p.slow?225:drive<p.speed?decel:850));
  if(p.slow)p.speed=clamp(p.speed,-145,115);
  if(p.brake&&p.speed===0)p.shift=false;
  const straight=horizontal?p.vx:p.vy,transverse=horizontal?p.vy:p.vx;
  let forward=straight+(p.speed*sign-straight)*(1-Math.exp(-dt*(p.brake?34:27)));
  if(!request&&turn&&turn.gap<Math.max(24,sign*forward*(HOLD-p.held)+26)){
   const pace=Math.max(0,turn.gap-7)/Math.max(.014,HOLD-p.held);
   forward=sign*Math.min(sign*forward,pace);
  }
  const diff=p.line-cross;
  const lateralSpeed=p.brake||p.slow||(!p.shift&&Math.abs(p.speed)<10)?approach(transverse,0,dt*2800):laneVelocity(diff,transverse,dt);
  if(Math.abs(diff)<.15&&Math.abs(lateralSpeed)<5)p.shift=false;
  const yaw=clamp(Math.atan2(lateralSpeed*sign*(horizontal?1:-1),Math.max(220,Math.abs(p.speed))),-.39,.39);
  p.angle=approach(p.angle,p.heading+yaw,dt*5.8);
  p.signal=side&&p.wantTurn?side*sign*(horizontal?1:-1):0;
  p.vx=horizontal?forward:lateralSpeed;p.vy=horizontal?lateralSpeed:forward;
  roll(p,dt);
 }
 g.speed=Math.abs(p.speed);
 if((p.brake||p.bend&&g.speed>180)&&g.speed>45&&!g.skid){
  g.effect('skid',p.x,p.y,p.angle);g.skid=.055;
 }
}
