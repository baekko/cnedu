import {FieldGame,clamp} from './field-base.js';
import {awardClue} from './clue-order.js';
import {blockContact,vehicleContact} from './police-physics.js';
import {CITY,zoneAt,nearestRoad,blocksNear} from './police-city.js';
import {drivePatrol,driveAI,putOnRoad,range} from './police-driving.js';

export const POLICE=Object.freeze({duration:180,flashes:3,rooms:['도심'],turbo:3,shield:.48});
const MODELS=['sport','mini','suv','van','sedan'];
const HEALTH=[3,3,4,4,5];
const SIZE={player:[34,58],sport:[34,56],suv:[37,61],mini:[31,48],sedan:[35,57],van:[36,64],
 car:[33,56],taxi:[34,56],truck:[38,71],bus:[38,76],bike:[17,38]};
const dec=(x,dt)=>x>dt+1e-8?x-dt:0;
const pick=(random,items)=>items[clamp(Math.floor(random()*items.length),0,items.length-1)];
function car(id,kind){
 const [w,h]=SIZE[kind];
 return {id,kind,w,h,x:0,y:0,angle:0,vx:0,vy:0,speed:0,steering:0,brake:false,
  rotating:0,shock:0,slow:0,signal:0,cool:0};
}
function before(v,dt){
 v.prevX=v.x;v.prevY=v.y;v.cool=dec(v.cool,dt);v.slow=dec(v.slow,dt);
}
function split(a,b,hit,ratio){
 const n=hit.depth+.025,x=n*hit.nx,y=n*hit.ny;
 a.x-=x*ratio;a.y-=y*ratio;
 b.x+=x*(1-ratio);b.y+=y*(1-ratio);
}
function north(v,x,y){
 const edge=nearestRoad(1320,y);
 putOnRoad(v,edge,edge.a,edge.y2-y,Math.round((x-1345)/50));
 v.x=v.prevX=x;v.y=v.prevY=y;
}
export class PoliceGame extends FieldGame{
 constructor({characterId='haru',onEvent,random=Math.random}={}){
  super(POLICE.duration,onEvent);
  this.characterId=characterId;this.random=random;this.demo=-1;
  this.phase='chase';this.mapOpen=this.brake=false;this.flashes=POLICE.flashes;
  this.captured=0;this.wave=0;this.traffic=[];this.nextCar=10;
  this.boost=this.hitPause=this.speed=this.skid=this.shake=this.nextTraffic=0;
  this.arrestTime=0;this.fx=[];this.usedZones=[];
  this.player=Object.assign(this.player,car(0,'player'),CITY.start);
  this.player.prevX=this.player.x;this.player.prevY=this.player.y;
  this.dispatch();
  this.populate(true);
 }
 get canMove(){return !this.ended&&this.phase==='chase';}
 get canFlash(){return this.canMove&&!this.mapOpen&&!this.boost&&this.flashes>0&&!this.brake;}
 get itemLabel(){return '터보';}
 get itemKind(){return 'policeTurbo';}
 get statusText(){return zoneAt(this.player.x,this.player.y)+'구역 · '+this.captured+'/5';}
 action(i,down=true){
  if(!this.canMove)return false;
  if(i===0&&down){
   this.mapOpen=!this.mapOpen;
   this.cancelAction();return true;
  }
  if(i===1){
   this.brake=down&&!this.mapOpen;
   if(this.brake)this.boost=0;
   return true;
  }
  return false;
 }
 cancelAction(){
  this.brake=false;this.queuedMove=null;
  Object.assign(this.player,{steering:0,held:0,reverseTime:0,pending:false,wantTurn:false,signal:0});
 }
 flash(){
  if(!this.canFlash)return false;
  this.flashes--;this.boost=POLICE.turbo;
  this.effect('boost',this.player.x,this.player.y,this.player.angle);
  this.onEvent({type:'police-boost'});
  return true;
 }
 dispatch(){
  this.wave=this.captured;
  this.maxHp=this.hp=HEALTH[this.wave];
  this.phase='chase';this.touchLock=false;this.sideShot=null;
  this.strikes=this.sinceRadio=this.arrestTime=this.blockTime=this.invincible=0;
  this.pursuitTime=0;this.waitingForDriver=!this.wave;
  this.pin=null;this.lastContact=-Infinity;
  this.trick=3;this.feint='';this.boost=0;
  const t=this.target=car(1,MODELS[this.wave]),p=this.player;
  if(!this.wave){
   north(t,CITY.start.x,CITY.start.y-190-this.random()*47);
  }else{
   // Pick an unvisited district for each call, preferring nearby blocks.
   // Once dispatched the route is entirely free to cross district boundaries.
   let score=Infinity;
   for(const e of CITY.edges){
    const spot={x:(e.x1+e.x2)/2,y:(e.y1+e.y2)/2};
    if(this.usedZones.includes(e.zone)||range(p,spot)<450)continue;
    // A lane straddling a district boundary may be on the other side.
    const lane=putOnRoad(car(1,t.kind),e,this.random()<.5?e.a:e.b,e.length*.5);
    if(zoneAt(lane.x,lane.y)!==e.zone)continue;
    const dist=range(p,spot)+(e.lanes===1&&this.wave!==1?380:0)+this.random()*900;
    if(dist<score){
     score=dist;Object.assign(t,lane);
    }
   }
  }
  this.radioZone=zoneAt(t.x,t.y);
  this.radioX=t.x;this.radioY=t.y;this.radioLeft=3;
  this.usedZones.push(this.radioZone);
  this.traffic=this.traffic.filter(v=>range(v,t)>110);
  if(this.wave)this.onEvent({type:'police-radio',wave:this.wave,zone:this.radioZone});
 }
 populate(first=false){
  const p=this.player,t=this.target;
  this.traffic=this.traffic.filter(v=>range(v,p)<1030);
  const roads=CITY.edges.filter(e=>e.lanes>1&&Math.abs(e.x1+e.x2-2*p.x)<1800&&Math.abs(e.y1+e.y2-2*p.y)<1800);
  if(!roads.length)return;
  const count=this.wave<2?5:7;
  for(let n=0;n<18&&this.traffic.length<count;n++){
   const e=pick(this.random,roads),v=car(this.nextCar,pick(this.random,['car','taxi','car','truck','bike','bus']));
   const northbound=this.random()<.5;
   putOnRoad(v,e,northbound?e.a:e.b,e.length*(.2+this.random()*.6),this.random()<.64?0:1);
   if(range(p,v)<(first?275:558)||range(p,v)>906||range(v,t)<155||
    this.traffic.some(u=>range(u,v)<165))continue;
   if(!this.wave&&this.pursuitTime<4&&Math.abs(v.x-CITY.start.x)<128)continue;
   v.speed=90;this.nextCar++;this.traffic.push(v);
  }
 }
 effect(type,x,y,angle=0){this.fx.push({type,x,y,angle,age:0});}
 impact(kind,x,y){
  this.effect(kind,x,y,this.player.angle);
  this.shake=kind==='wall'?1:kind==='traffic'||kind==='guard'?.38:.71;
  this.onEvent({type:'police-hit',kind,x:195,y:420});
 }
 damage(kind,x,y){
  if(!this.canMove||this.hp<=0)return;
  this.impact(kind,x,y);
  this.hp--;this.strikes++;this.touchLock=true;this.hitPause=.042;
  this.invincible=POLICE.shield;
  if(this.hp===0)this.arrest();
 }
 arrest(){
  if(!this.canMove)return;
  this.pin=null;this.hp=0;this.captured++;
  this.phase='arrest';this.cancelAction();this.mapOpen=false;
  this.sideShot=null;this.hitPause=this.boost=this.radioLeft=this.arrestTime=this.invincible=0;
  for(const car of [this.player,this.target]){
   car.speed=car.vx=car.vy=car.signal=car.shock=car.slow=0;car.brake=true;
  }
  this.speed=0;
  // The final collision may squeeze one car between a wall and the other
  // car. Resolve that last fraction of a step before freezing the scene.
  const p=this.player;
  for(let pass=0;pass<7;pass++){
   this.wall(p);this.wall(this.target);
   const hit=vehicleContact(p,this.target,false);
   if(!hit||hit.depth<.05||pass===6)break;
   split(p,this.target,hit,.5);
  }
  const total=this.captured===5?9:this.captured*2;
  const t=this.target;
  for(let i=0;this.banked.size<total&&i<2;i++){
   const id=awardClue(this,this.banked.size+1);
   if(!id)break;
   this.effects.push({type:'card',id,x:t.x+(i?20:-20),y:t.y,age:0});
   this.onEvent({type:'card',id,x:195,y:410,rewardSide:this.captured===5?0:i?1:-1});
  }
  this.onEvent({type:'police-arrest',captured:this.captured});
 }
 wall(v){
  for(const b of blocksNear(v.x,v.y,50)){
   const hit=blockContact(v,b);if(!hit)continue;
   const {nx,ny,depth}=hit;
   v.x+=nx*(depth+.035);v.y+=ny*(depth+.035);
   const vn=v.vx*nx+v.vy*ny;
   if(vn>=0)continue;
   if(v===this.target&&this.sideShot&&this.sideShot.x*nx+this.sideShot.y*ny<-.45){
    this.sideShot=null;
    this.damage('wall',v.x-nx*17,v.y-ny*17);
   }
   if(v===this.player&&vn< -100&&!v.cool){
    v.cool=.48;v.slow=.21;this.boost=0;
    this.impact('guard',v.x-nx*20,v.y-ny*20);
   }
   v.vx-=vn*nx*1.25;v.vy-=vn*ny*1.25;
   v.speed*=clamp(1-Math.abs(vn)/Math.max(1,Math.abs(v.speed)),.08,1);
  }
 }
 encounter(dt){
  const p=this.player,t=this.target;
  const hit=vehicleContact(p,t);
  if(hit)this.lastContact=this.elapsed;
  const tx=Math.sin(t.angle),ty=-Math.cos(t.angle),dx=p.x-t.x,dy=p.y-t.y;
  // Only a car deliberately parked across the fugitive's path can block
  // it. A closing gap counts if the patrol car holds its position for 2 s.
  const head=dx*tx+dy*ty;
  const blocking=head>18&&head<(p.h+t.h)/2+10&&Math.abs(dx*ty-dy*tx)<(p.w+t.w)*.39
   &&Math.abs(p.speed)<40&&Math.hypot(p.vx,p.vy)<46&&(p.brake||this.blockTime>0);
  if(blocking){
   t.vx=t.vy=t.speed=0;t.brake=true;t.shock=0;
   this.blockTime+=dt;
   if(hit)split(p,t,hit,0);
   if(this.blockTime>=2-1e-8)this.arrest();
   return;
  }
  this.blockTime=0;
  if(!hit){
   if(range(p,t)>Math.max(p.h,t.h)+4)this.touchLock=false;
   return;
  }
  const {nx,ny}=hit;
  const inward=p.vx*nx+p.vy*ny,relative=inward-t.vx*nx-t.vy*ny;
  const x=(p.x+t.x)*.5,y=(p.y+t.y)*.5;
  split(p,t,hit,.64);
  if(!this.invincible&&!this.touchLock&&!p.slow&&!p.brake&&relative>24&&inward>48){
   const side=Math.abs(tx*nx+ty*ny)<.7;
   this.sideShot=side?{x:nx,y:ny,left:.42}:null;
   t.vx=t.vx*.62+nx*(side?310:214);t.vy=t.vy*.62+ny*(side?310:214);
   t.shock=side?.38:.21;t.speed*=.78;
   p.speed*=.41;p.vx=p.vx*.29-nx*110;p.vy=p.vy*.29-ny*110;
   p.slow=.16;
   this.damage(side?'side':'rear',x,y);return;
  }
  this.touchLock=true;
  if(relative>0){
   p.vx-=nx*relative*.63;p.vy-=ny*relative*.63;
   t.vx+=nx*relative*.37;t.vy+=ny*relative*.37;
  }
 }
 driveTraffic(dt){
  const p=this.player,t=this.target;
  if(this.demo<0&&(this.nextTraffic-=dt)<=0){
   this.populate();this.nextTraffic=.45;
  }
  for(let i=0;i<this.traffic.length;i++){
   const v=this.traffic[i];before(v,dt);
   // Cross traffic stops short of the first pursuit lane while the
   // player learns to accelerate. Cars on the other streets keep moving.
   if(!this.wave&&this.pursuitTime<4&&Math.abs(v.x-CITY.start.x)<125&&
      (CITY.start.x-v.x)*Math.sin(v.angle)>0&&v.y<CITY.start.y+80){
    v.brake=true;v.vx=v.vy=v.speed=0;
   }else driveAI(this,v,dt);
   if(v.yieldTime>0){
    // A car in a sustained jam pulls aside, keeping the same solid hull.
    v.yieldTime-=dt;
    const offset=clamp(v.clearTo-v[v.cross],-108*dt,108*dt);
    v[v.cross]+=offset;
   }
   this.wall(v);
   for(let j=-2;j<i;j++){
    const a=j===-2?p:j===-1?t:this.traffic[j];
    if(Math.abs(a.x-v.x)>95||Math.abs(a.y-v.y)>95)continue;
    const hit=vehicleContact(a,v);if(!hit)continue;
    split(a,v,hit,j<0?.27:.5);
    if(j<0&&!(v.yieldTime>0)){
     if(v.near!==a.id||this.elapsed-v.lastTouch>.3){
      v.near=a.id;v.sinceTouch=this.elapsed;
     }
     v.lastTouch=this.elapsed;
     if(this.elapsed-v.sinceTouch>.23){
      const e=CITY.edges[v.edge],flat=e.y1===e.y2,mid=flat?e.y1:e.x1;
      v.cross=flat?'y':'x';
      const dir=a[v.cross]>mid?-1:1;
      v.clearTo=mid+dir*(e.width/2-v.w/2-5);
      v.yieldTime=.58;
     }
    }
    if(a===p&&!v.cool&&!p.cool){
     this.impact('traffic',(v.x+p.x)*.5,(v.y+p.y)*.5);
     this.boost=0;p.speed*=.48;p.slow=.28;p.cool=.33;v.cool=.88;
    }
    if(j>=0)a.speed*=.75;
    v.speed*=.68;
    this.wall(a);this.wall(v);
   }
  }
 }
 // Cars can wedge against a curb or one another. Count a genuine
 // stationary blockade once, without awarding repeated contact damage.
 checkPin(dt){
  const p=this.player,t=this.target;
  if(this.waitingForDriver||this.mapOpen||this.blockTime||this.invincible||
   this.elapsed-this.lastContact>.075||!this.touchLock||range(p,t)>(p.h+t.h)/2+8){
   this.pin=null;return;
  }
  const pin=this.pin;
  if(!pin||Math.hypot(t.x-pin.tx,t.y-pin.ty)>9||Math.hypot(p.x-pin.px,p.y-pin.py)>9){
   this.pin={px:p.x,py:p.y,tx:t.x,ty:t.y,time:0};return;
  }
  pin.time+=dt;
  if(pin.time>=2-1e-8)this.arrest();
 }
 feedback(dt){
  this.shake=dec(this.shake,dt*4);this.skid=dec(this.skid,dt);
  this.messageLeft=dec(this.messageLeft,dt);
  for(const f of this.fx)f.age+=dt;
  for(const e of this.effects)e.age+=dt;
  this.fx=this.fx.filter(f=>f.age<(f.type==='skid'?.7:.56));
  this.effects=this.effects.filter(e=>e.age<1.2);
 }
 step(dt,input){
  this.feedback(dt);
  if(this.phase==='arrest'){
   this.arrestTime+=dt;
   if(this.arrestTime>=(this.captured===5?2.8:2)-1e-8){
    if(this.captured===5||this.remaining<1e-8)this.finish(true);
    else this.dispatch();
   }
   return;
  }
  this.elapsed=Math.min(POLICE.duration,this.elapsed+dt);
  this.sinceRadio+=dt;this.radioLeft=dec(this.radioLeft,dt);this.trick=dec(this.trick,dt);
  this.invincible=dec(this.invincible,dt);this.boost=dec(this.boost,dt);
  this.hitPause=dec(this.hitPause,dt);
  if(!this.hitPause){
   const p=this.player,t=this.target;
   before(p,dt);before(t,dt);
   if(this.sideShot&&(this.sideShot.left-=dt)<=0)this.sideShot=null;
   drivePatrol(this,dt,this.mapOpen?{}:input);
   // On the first call let the driver read the dispatch without giving
   // the suspect an entire boulevard's head start. The game timer still runs.
   if(this.waitingForDriver&&(p.speed!==0||this.demo>=0))this.waitingForDriver=false;
   if(!this.waitingForDriver){
    this.pursuitTime+=dt;
    driveAI(this,t,dt);
   }
   this.wall(p);this.wall(t);
   if(!this.canMove)return;
   this.encounter(dt);
   if(!this.canMove)return;
   this.wall(p);this.wall(t);
   if(!this.canMove)return;
   this.driveTraffic(dt);
   // Resting contact is solved independently of damage. If a kerb forces
   // one car back into the other, resolve the pair again without scoring.
   if(Math.abs(p.x-t.x)<75&&Math.abs(p.y-t.y)<75){
    for(let pass=0;pass<6;pass++){
     const touch=vehicleContact(p,t,false);
     if(!touch||touch.depth<.04)break;
     split(p,t,touch,.5);
     this.wall(p);this.wall(t);
     if(!this.canMove)return;
    }
   }
  }
  if(this.canMove&&!this.hitPause)this.checkPin(dt);
  if(this.canMove&&this.remaining<1e-8){this.elapsed=POLICE.duration;this.finish(true);}
 }
 update(dt,input={}){
  if(this.ended||!Number.isFinite(dt)||dt<=0)return;
  for(let left=dt;left>1e-8&&!this.ended;){
   const d=this.canMove?Math.min(this.remaining,1/120,left):Math.min(1/120,left);
   this.step(d,input);left-=d;
  }
 }
 restoreResult(rec){
  super.restoreResult(rec);
  this.captured=this.banked.size===9?5:Math.floor(this.banked.size/2);
  this.wave=Math.min(4,this.captured);
  this.maxHp=HEALTH[this.wave];this.hp=this.captured===5?0:this.maxHp;
  this.radioLeft=0;this.mapOpen=false;
 }
 startDemo(page){
  Object.assign(this,new PoliceGame({characterId:this.characterId,random:()=>.4,onEvent:this.onEvent}));
  this.demo=page;this.traffic=[];this.radioLeft=0;
  const p=this.player,t=this.target;
  if(page===1){
   north(p,1395,1810);north(t,1445,1755);
   p.speed=t.speed=350;p.vy=t.vy=-350;this.hp=1;
  }
  if(page===2){p.speed=332;p.vy=-332;t.speed=305;t.vy=-305;}
  return this;
 }
}
