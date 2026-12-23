import {FieldGame,clamp} from './field-base.js';
import {awardClue} from './clue-order.js';
import {vehicleContact,vehicleRadius} from './police-physics.js';

export const POLICE=Object.freeze({duration:80,flashes:2,sectionLength:3060,rooms:['도심'],dash:.9,cooldown:2.5,shield:1.5,backup:6});
const TYPES=['sport','suv','compact','sedan','van'];
const SIZE={player:[41,70],support:[41,70],sport:[42,68],suv:[44,74],compact:[38,60],sedan:[41,69],van:[44,77],
 mini:[36,57],car:[40,66],taxi:[40,66],truck:[46,91],bus:[46,104],bike:[20,46]};
const TYPES_TRAFFIC=['mini','car','taxi','truck','car','bus','bike'];
const SECTIONS=['city','bridge','tunnel','work','river','port','crossing'];
const LENGTH=POLICE.sectionLength,BASE=350;
const approach=(a,b,r,t)=>a+(b-a)*(1-Math.exp(-r*t));
const dec=(v,dt)=>v>dt+1e-8?v-dt:0;
const pick=(rng,n)=>clamp(Math.floor(rng()*n),0,n-1);
const ease=a=>a*a*(3-2*a);
const randIdx=(rng,list)=>list[pick(rng,list.length)];
function car(id,kind,x,y){
 const [w,h]=SIZE[kind];
 return {id,kind,x,y,w,h,vx:0,vy:0,angle:0,brake:false,signal:0,alert:'',shock:0};
}
function begin(v){v.prevX=v.x;v.prevY=v.y;}
function split(a,b,impact,ratio=.5){
 const d=impact.depth+.05,x=impact.nx*d,y=impact.ny*d;
 a.x-=x*ratio;a.y-=y*ratio;b.x+=x*(1-ratio);b.y+=y*(1-ratio);
}
function steer(v,vx,vy,rate,dt){
 v.vx=approach(v.vx,vx,rate,dt);
 v.vy=approach(v.vy,vy,rate,dt);
}
function roll(v,dt){
 v.x+=v.vx*dt;v.y+=v.vy*dt;
 v.angle=approach(v.angle,clamp(v.vx*.00094,-.25,.25),12,dt);
}
function roadPlan(rng){
 const blocks=[];
 // Cover every setting once before introducing another shuffled set.
 for(let tour=0;tour<3;tour++){
  const rest=SECTIONS.slice();
  while(rest.length){
   const i=!blocks.length?0:pick(rng,rest.length);
   const zone=rest.splice(i,1)[0],variant=pick(rng,5);
   blocks.push({zone,variant});
  }
 }
 return blocks;
}
export class PoliceGame extends FieldGame{
 constructor({characterId='haru',onEvent,random=Math.random,variant}={}){
  super(POLICE.duration,onEvent);
  this.phase='chase';this.characterId=characterId;this.random=random;
  this.variant=Number.isInteger(variant)?clamp(variant,0,4):pick(random,TYPES.length);
  this.sections=roadPlan(random);this.distance=0;this.speed=BASE;
  this.zone='city';this.zoneVariant=this.sections[0].variant;
  this.flashTime=this.boost=this.cooldown=this.invincible=this.shake=0;
  this.hitPause=this.slow=this.stun=this.scrape=this.skid=this.catchup=0;
  this.openGap=0;this.steeringLoad=0;
  this.brake=this.held=this.touchLock=false;this.sideShot=0;
  this.arrestTime=0;this.fx=[];this.fork=null;this.nextFork=3950;
  this.nextId=4;this.traffic=[];this.nextTraffic=1.6;
  this.support=this.backup=null;this.supportSide=1;
  this.player=Object.assign(this.player,car(0,'player',this.lane(1,358),358));
  this.target=car(1,TYPES[this.variant],this.lane(1,211),211);
  this.resize(this.player);this.resize(this.target);
  this.target.lane=1;this.intent=null;this.maneuver='';this.maneuverLeft=0;
  this.decision=3.65;this.pendingChange=false;
  this.demo=-1;
  this.addTraffic(3,190,'car',110);
  this.addTraffic(0,32,'mini',135);
 }
 get hp(){return 9-this.banked.size;}
 get canMove(){return !this.ended&&this.phase==='chase';}
 get canDash(){return this.canMove&&!this.cooldown;}
 get canFlash(){return this.canMove&&this.flashes>0&&!this.flashTime;}
 get itemLabel(){return '지원차';}
 get itemKind(){return 'policeBackup';}
 get statusText(){
  if(this.phase==='arrest'||this.hp===0)return '검거 성공';
  if(this.flashTime)return '지원차 '+Math.ceil(this.flashTime)+'초';
  if(this.boost)return '가속 중';
  return this.cooldown?'대기 '+(Math.ceil(this.cooldown*10)/10).toFixed(1)+'초':'가속 준비';
 }
 road(y){
  const u=clamp(y/500,0,1),f=(this.distance+350-y)/LENGTH;
  const index=Math.max(0,Math.floor(f)),block=this.sections[index%this.sections.length];
  const k=clamp(f-index,0,1),shape=Math.sin(Math.PI*k)**2;
  const bend=[0,1,-1,1.2,-1.2][block.variant];
  const curve=block.variant>=3?Math.sin(k*2*Math.PI):1;
  const center=195+shape*bend*curve*(23-11*u);
  const scale=.87+.16*u;
  const width=316*scale*(1-(block.zone==='work'?.14:0)*shape);
  return {center,width,left:center-width/2,right:center+width/2,scale};
 }
 lane(i,y){
  const r=this.road(y);return r.left+(i+.5)*r.width/4;
 }
 closest(v){
  const r=this.road(v.y);return clamp(Math.floor((v.x-r.left)*4/r.width),0,3);
 }
 resize(v){
  const [w,h]=SIZE[v.kind],s=this.road(v.y).scale;
  v.w=w*s;v.h=h*s;
 }
 action(i,down=true){
  if(i===1){
   this.brake=!!down&&this.canMove;
   if(this.brake){this.boost=0;this.player.vy=Math.max(65,this.player.vy);}
   return this.canMove;
  }
  if(i!==0||!down||!this.canDash||this.brake)return false;
  this.boost=POLICE.dash;this.cooldown=POLICE.cooldown;
  this.effect('boost',this.player.x,this.player.y);
  this.onEvent({type:'police-boost'});
  return true;
 }
 cancelAction(){this.held=false;this.brake=false;this.queuedMove=null;}
 flash(){
  if(!this.canFlash)return false;
  const t=this.target;
  this.flashes--;this.flashTime=POLICE.backup;
  this.supportSide=t.x<195?1:-1;
  this.support=car(2,'support',this.lane(this.supportSide===1?3:0,555),555);
  this.onEvent({type:'police-support'});
  return true;
 }
 effect(type,x,y,dir=0){this.fx.push({type,x,y,dir,age:0});}
 impact(kind,x,y,dir=0){
  this.effect(kind,x,y,dir);
  this.shake=kind==='wall'?1:kind==='traffic'?.4:kind==='guard'?.25:.72;
  this.onEvent({type:'police-hit',kind,x,y:y+170});
 }
 damage(kind,x,y,dir=0){
  if(!this.canMove||!this.hp)return;
  if(!this.bankPoint(x,y))return;
  this.impact(kind,x,y,dir);
  this.invincible=POLICE.shield;this.touchLock=true;
  this.stopIntent();this.decision=.16;this.pendingChange=true;
  this.openGap=this.hp>=7?2.1:this.hp>=4?5.6:6.5;
  this.boost=0;this.hitPause=.05;
  if(kind==='wall')this.slow=.2;
  if(!this.hp)this.arrest();
 }
 bankPoint(x,y){
  // FieldGame.award normally ends on the ninth reward. Here the last
  // award starts a short arrest sequence before the common result screen.
  const id=awardClue(this,this.banked.size+1);
  if(!id)return false;
  this.effects.push({type:'card',id,x,y,age:0});
  this.onEvent({type:'card',id,x,y:y+170});
  return true;
 }
 stopIntent(){
  this.intent=null;this.target.alert='';this.target.signal=0;this.target.brake=false;
  this.maneuver='';this.maneuverLeft=0;
 }
 chooseLane(){
  const t=this.target,current=this.closest(t),police=this.closest(this.player);
  const nearby=[0,1,2,3].filter(i=>i!==current&&Math.abs(i-current)<=(this.hp<=6||this.variant===2?2:1));
  const open=nearby.filter(i=>!this.traffic.some(v=>v.lane===i&&Math.abs(v.y-t.y)<108));
  const allowed=(open.length?open:nearby).filter(i=>i!==police);
  if(allowed.length===0&&nearby.some(i=>i!==police))return randIdx(this.random,nearby.filter(i=>i!==police));
  if(this.hp<=6&&allowed.length>1&&this.random()<.82)return allowed.sort((a,b)=>Math.abs(b-police)-Math.abs(a-police))[0];
  return randIdx(this.random,allowed.length?allowed:open.length?open:nearby);
 }
 planAction(){
  const t=this.target,p=this.player,dx=p.x-t.x,dy=p.y-t.y;
  const weights=['change','change','change','change','change','sprint','brake',this.variant===0?'sprint':this.variant===3?'brake':'change'];
  let move=(this.pendingChange||this.hp>6)?'change':randIdx(this.random,weights);
  if(!this.pendingChange&&this.hp<=6&&Math.abs(dy)<84&&Math.abs(dx)>42&&Math.abs(dx)<135&&this.random()<(this.variant===1?.8:.52))move='ram';
  if(this.openGap&&move==='brake')move='change';
  const lane=move==='change'?this.chooseLane():t.lane;
  this.pendingChange=false;
  this.intent={move,lane,left:this.hp<=3?.72:.84};
  t.alert=move;t.signal=move==='ram'?Math.sign(dx):move==='change'?Math.sign(this.lane(lane,t.y)-t.x):0;
  t.brake=move==='brake';
 }
 driveTarget(dt){
  const t=this.target,p=this.player;
  if(t.shock){
   t.shock=dec(t.shock,dt);
   steer(t,0,0,this.sideShot?2.7:4.3,dt);
  }else{
   if(this.demo<0&&!this.flashTime){
    if(this.intent){
     this.intent.left-=dt;
     if(this.intent.left<=0){
      const {move,lane}=this.intent;
      this.stopIntent();this.maneuver=move;t.lane=lane;
      this.maneuverLeft=move==='ram'?.49:move==='change'?1:.72;
      this.decision=(this.hp>=7?1.65:this.hp>=4?1.33:1.11)+this.random()*.64;
     }
    }else if((this.decision-=dt)<=0)this.planAction();
   }else if(this.flashTime){
    this.stopIntent();this.decision=.62;
   }
   const pace=this.hp<=1?.78:1;
   let aim=this.lane(t.lane,t.y),goal=209+Math.sin(this.elapsed*1.95)*15;
   if(this.hp<=6)goal=147+Math.sin(this.elapsed*1.55)*77;
   if(this.openGap)goal=93;
   if(this.demo===1)goal=291;
   if(this.flashTime){
    goal=254;
    aim=this.lane(this.supportSide>0?0:3,t.y);
   }
   if(this.catchup)goal=278;
   if(this.maneuver==='ram')aim=p.x;
   if(this.maneuver==='brake'&&!this.openGap){goal=309;t.brake=true;}
   if(this.maneuver==='sprint')goal=110;
   if(p.y<t.y-66&&this.demo<0)goal=Math.min(325,p.y+124);
   const vx=clamp((aim-t.x)*6,-212,212);
   const vy=clamp((goal-t.y)*2.4,-172,140);
   steer(t,vx*(this.variant===2?1.15:this.variant===4?.85:1),vy<0?vy*pace:vy,9.2,dt);
   if(this.maneuverLeft>0&&!(this.maneuverLeft=dec(this.maneuverLeft,dt))){
    if(this.maneuver==='ram')t.lane=this.closest(t);
    this.maneuver='';t.brake=false;
   }
  }
  roll(t,dt);t.y=clamp(t.y,87,393);this.resize(t);
 }
 drivePlayer(dt,input){
  const p=this.player,q=this.queuedMove;
  let x=input.x||q?.x||0,y=input.y||q?.y||0;
  if(q&&(q.left-=dt)<=0)this.queuedMove=null;
  const braking=this.brake||!!input.b;
  p.brake=braking;
  if(braking)this.boost=0;
  this.stun=dec(this.stun,dt);
  // Sustained hard steering scrubs forward speed. A quick sidestep
  // beside the fugitive retains momentum; zig-zagging corner to corner does not.
  this.steeringLoad=clamp(this.steeringLoad+(Math.abs(x)>.45?dt:-dt*1.8),0,1);
  const loss=clamp((this.steeringLoad-.41)/.44,0,1);
  if(!this.stun){
   const dx=x*(this.boost?242:braking?187:213);
   const dy=braking?206:this.boost?-156:y<0?-111:y>0?115:clamp((this.demo===1?291:358)-p.y,-64,112)*1.95;
   // The fugitive accelerates away from each impact. The chase camera
   // widens the gap until the patrol car catches up again.
   const gap=this.flashTime||this.catchup?0:Math.min(1,this.openGap*.96);
   const low=(this.boost?121:184)+(this.boost?135:145)*gap+(1-gap)*loss*119;
   const vy=dy<0?Math.max(dy*(1-loss*.6),Math.min(183,(low-p.y)*7)):dy;
   steer(p,dx,vy,braking?19:13,dt);
  }else steer(p,0,0,4,dt);
  roll(p,dt);
  if(p.y>431){p.y=431;p.vy=Math.min(p.vy,0);}
  if(p.y<117){p.y=117;p.vy=Math.max(p.vy,0);}
  this.resize(p);
  if((p.brake||this.stun||Math.abs(p.vx)>177)&&!this.skid){
   this.effect('skid',p.x,p.y,Math.sign(p.vx));this.skid=.047;
  }
 }
 wall(v){
  const r=this.road(v.y),half=vehicleRadius(v);
  const dir=v.x<r.left+half?-1:v.x>r.right-half?1:0;
  if(!dir)return;
  v.x=dir<0?r.left+half:r.right-half;
  if(v===this.target&&this.sideShot&&dir===this.sideShot.dir){
   this.sideShot=null;
   v.vx=-dir*135;v.vy=-185;v.shock=.32;
   this.damage('wall',v.x+half*dir,v.y,dir);
  }else{
   if(v===this.player&&!this.scrape&&v.vx*dir>128){
    this.impact('guard',v.x+half*dir,v.y,dir);this.scrape=1.08;
    v.vx=-dir*105;v.vy=148;this.boost=0;this.stun=.36;
   }
   if(v.vx*dir>0)v.vx=0;
  }
 }
 encounter(){
  const p=this.player,t=this.target;
  const hit=vehicleContact(p,t);
  if(!hit){
   if(Math.abs(t.x-p.x)>(p.w+t.w)*.5+7||Math.abs(t.y-p.y)>(p.h+t.h)*.5+7)this.touchLock=false;
   return;
  }
  const {nx,ny}=hit,dir=Math.sign(t.x-p.x)||1;
  const x=(p.x+t.x)/2,y=(p.y+t.y)/2;
  const dv=(p.vx-t.vx)*nx+(p.vy-t.vy)*ny;
  const rear=p.y>t.y+(p.h+t.h)*.29&&ny<-.42&&p.vy< -26&&dv>24;
  const side=!rear&&Math.abs(nx)>.54&&p.vx*dir>64&&dv>52&&Math.abs(p.y-t.y)<(p.h+t.h)*.34;
  split(p,t,hit);
  if(!this.invincible&&!this.touchLock&&!this.stun&&!p.brake&&(rear||side)){
   const boosted=this.boost>0;
   this.sideShot=null;
   if(side){
    t.vx=dir*(boosted?452:267)*(this.variant===1?.84:1);t.vy=-62;t.shock=.44;
    p.vx=-dir*103;p.vy=141;
    this.sideShot={dir,left:.46};
   }else{
    t.vy=-208;t.vx=nx*56;t.shock=.34;
    p.vy=214;p.vx=-nx*65;
   }
   this.stun=.31;
   this.damage(side?'side':'rear',x,y,dir);
   return;
  }
  if(this.maneuver==='ram'&&dv>36&&!this.touchLock){
   this.impact('shove',x,y,-dir);this.maneuver='';this.stun=.19;
   p.vx=-dir*171;p.vy=96;t.vx=dir*81;
  }else if(dv>0){
   p.vx-=nx*dv*.66;p.vy-=ny*dv*.66;
   t.vx+=nx*dv*.45;t.vy+=ny*dv*.45;
  }
  this.touchLock=true;
 }
 addTraffic(lane,y,kind,speed){
  const v=car(this.nextId++,kind,this.lane(lane,y),y);
  Object.assign(v,{speed,lane,cool:0,change:0});
  this.resize(v);this.traffic.push(v);return v;
 }
 spawn(){
  const reserved=this.traffic.filter(v=>v.y<134).map(v=>v.lane);
  const lanes=[0,1,2,3].filter(i=>!reserved.includes(i)&&!(this.fork&&this.fork.dist>0&&i===(this.fork.side===-1?0:3)));
  // Leave two open lanes in every approaching row, including a bus-length margin.
  if(reserved.length>=2||!lanes.length)return;
  const count=this.hp<=6&&reserved.length===0&&this.random()<.47?2:1;
  for(let i=0;i<count;i++){
   if(!lanes.length)break;
   const lane=lanes.splice(pick(this.random,lanes.length),1)[0];
   const kind=randIdx(this.random,TYPES_TRAFFIC);
   const v=this.addTraffic(lane,-66-i*22,kind,(kind==='bus'||kind==='truck'?150:106)+this.random()*32);
   if(kind==='taxi'&&this.random()<.6){
    const next=lane===0?1:lane===3?2:lane+(this.random()<.5?-1:1);
    if(!reserved.includes(next)&&lanes.includes(next)){v.signal=next-lane;v.change=1.45;}
   }
  }
 }
 driveTraffic(dt){
  if(this.demo<0&&(this.nextTraffic-=dt)<=0){
   this.spawn();this.nextTraffic=(this.hp>6?1.77:this.hp>3?1.42:1.12)+this.random()*.37;
  }
  const p=this.player,t=this.target;
  for(const v of this.traffic){
   begin(v);
   v.cool=dec(v.cool,dt);
   if(v.change&&!(v.change=dec(v.change,dt))){
    const lane=v.lane+v.signal;
    if(!this.traffic.some(u=>u!==v&&u.lane===lane&&Math.abs(u.y-v.y)<165))v.lane=lane;
    v.signal=0;
   }
   const flow=Math.max(35,v.speed+(this.speed-BASE)*.31);
   steer(v,clamp((this.lane(v.lane,v.y)-v.x)*5,-99,99),flow,10,dt);
   roll(v,dt);this.resize(v);
   for(const a of [t,p]){
    const hit=vehicleContact(a,v);
    if(!hit)continue;
    split(a,v,hit,.5);
    const dx=Math.sign(a.x-v.x)||1;
    if(hit.ny<-.5&&a.y>v.y&&Math.abs(a.x-v.x)<(a.w+v.w)*.45){
     // Keep a slower vehicle moving past, not pinned to the front bumper.
     const other=this.closest(v)+(dx<0?1:-1);
     if(other>=0&&other<=3&&this.traffic.every(u=>u===v||u.lane!==other||Math.abs(u.y-v.y)>120))v.lane=other;
     else {a.x+=dx*1.7;v.x-=dx*.7;}
    }
    if(a===p&&!v.cool&&!this.stun){
     this.impact('traffic',(p.x+v.x)*.5,(p.y+v.y)*.5,dx);
     this.stun=.41;this.boost=0;v.cool=1.65;
     p.vx=dx*117;p.vy=191;v.vx=-dx*95;
    }else if(a===t&&!t.shock&&!v.cool){
     t.vx=dx*79;t.vy=80;v.vx=-dx*109;
     if(!this.intent&&!this.support&&this.demo<0)this.decision=Math.min(.17,this.decision);
    }
   }
   this.wall(v);
  }
  this.traffic=this.traffic.filter(v=>v.y<583);
  // Settle side contacts between nearby vehicles. A tyre touching the
  // boundary must not push another car into the scenery or hide the target.
  for(let pass=0;pass<4;pass++){
   let moved=false;
   for(let i=0;i<this.traffic.length;i++){
    const v=this.traffic[i];
    for(let j=-2;j<i;j++){
     const u=j===-2?p:j===-1?t:this.traffic[j];
     if(Math.abs(v.y-u.y)>107||Math.abs(v.x-u.x)>64)continue;
     const touch=vehicleContact(u,v,false);
     if(!touch||touch.depth<.05)continue;
     split(u,v,touch,j<0?.11:.5);
     this.wall(u);this.wall(v);
     moved=true;
    }
   }
   if(!moved)break;
  }
 }
 convoy(dt){
  if(!this.support)return;
  const v=this.support,t=this.target;
  this.flashTime=dec(this.flashTime,dt);
  const p=this.player,side=this.supportSide,r=this.road(v.y);
  let x=t.x+side*61;
  if(Math.abs(p.y-v.y)<125&&Math.abs(p.x-x)<58)x+=side*69;
  x=clamp(x,r.left+26,r.right-26);
  const y=this.flashTime?t.y-17:625;
  steer(v,clamp((x-v.x)*6,-255,255),clamp((y-v.y)*5,-405,372),11,dt);
  roll(v,dt);this.resize(v);this.wall(v);
  // This is a friendly escort, not a second attacking or collidable driver.
  // The escort alone yields if a lane change puts either principal car in its path.
  for(let pass=0;pass<4;pass++){
   let moved=false;
   for(const other of [t,p]){
    const hit=vehicleContact(v,other,false);
    if(!hit)continue;
    const before=v.x;
    split(v,other,hit,1);
    this.wall(v);
    if(Math.abs(hit.nx)>.5&&Math.abs(before-v.x)<hit.depth*.35){
     v.y+=(v.y<other.y?-1:1)*Math.min(8,hit.depth+1);
    }
    moved=true;
   }
   if(!moved)break;
  }
  if(!this.flashTime&&v.y>557)this.support=null;
 }
 route(dt){
  const delta=this.speed*dt;
  this.distance+=delta;
  const s=this.sections[Math.floor(this.distance/LENGTH)%this.sections.length];
  this.zone=s.zone;this.zoneVariant=s.variant;
  if(this.demo>=0)return;
  if(!this.fork&&this.nextFork-this.distance<980){
   this.fork={side:this.random()<.5?-1:1,dist:this.nextFork-this.distance,good:null};
  }
  const f=this.fork;
  if(!f)return;
  f.dist=this.nextFork-this.distance;
  if(f.dist<=0&&f.good===null){
   f.good=(this.player.x-this.road(this.player.y).center)*f.side>0;
   if(f.good){
    this.catchup=2.3;this.cooldown=0;
    this.say('지름길 진입!  가속 준비',1.08);
   }
  }
  if(f.dist< -680){this.fork=null;this.nextFork=this.distance+5190+this.random()*1300;}
 }
 arrest(){
  this.phase='arrest';this.cancelAction();this.messageLeft=0;
  this.fork=null;this.sideShot=null;this.arrestTime=0;
  this.flashTime=this.boost=this.hitPause=this.slow=0;
  this.support??=car(2,'support',77,586);
  this.backup=car(3,'support',310,630);
  this.origins=[this.target,this.player,this.support,this.backup].map(v=>({x:v.x,y:v.y,angle:v.angle}));
  this.onEvent({type:'police-arrest'});
 }
 arrestTick(dt){
  this.arrestTime+=dt;
  const age=this.arrestTime;
  const u=ease(clamp(age<.6?age*.24:.144+(age-.6)*.856/1.05,0,1));
  this.speed=106*(1-u);this.distance+=this.speed*dt;
  for(const v of this.traffic)v.y+=dt*392;
  const parked=[[195,235],[156,336],[103,187],[286,206]];
  const cars=[this.target,this.player,this.support,this.backup];
  for(let i=0;i<cars.length;i++){
   const v=cars[i],a=this.origins[i],b=parked[i];
   v.x=a.x+(b[0]-a.x)*u;v.y=a.y+(b[1]-a.y)*u;
   v.angle=a.angle*(1-u)+(i===0?Math.PI*2.16*u:i===2?-.4*u:i===3?.45*u:0);
   v.brake=age>.5;this.resize(v);
  }
  if(age<1.56&&!this.skid){this.effect('skid',this.target.x,this.target.y);this.skid=.044;}
  if(age>=3-1e-8)this.finish(true);
 }
 feedback(dt){
  this.shake=dec(this.shake,dt*4);
  this.skid=dec(this.skid,dt);
  this.messageLeft=dec(this.messageLeft,dt);
  for(const e of this.effects)e.age+=dt;
  this.effects=this.effects.filter(e=>e.age<1.2);
  for(const e of this.fx){
   e.age+=dt;
   if(e.type==='skid')e.y+=this.speed*dt;
  }
  this.fx=this.fx.filter(e=>e.age<(e.type==='skid'?.85:.6));
 }
 step(dt,input){
  const t=this.target,p=this.player;
  if(this.phase==='arrest'){
   this.arrestTick(dt);this.feedback(dt);return;
  }
  this.elapsed=Math.min(POLICE.duration,this.elapsed+dt);
  this.cooldown=dec(this.cooldown,dt);this.boost=dec(this.boost,dt);
  this.invincible=dec(this.invincible,dt);this.scrape=dec(this.scrape,dt);
  this.catchup=dec(this.catchup,dt);this.openGap=dec(this.openGap,dt);
  this.hitPause=dec(this.hitPause,dt);
  if(!this.hitPause){
   const sim=this.slow?dt*.35:dt;
   this.slow=dec(this.slow,dt);
   this.feedback(sim);
   begin(p);begin(t);
   const roadSpeed=this.stun?208:this.brake||input.b?160:this.boost?630:this.catchup?461:input.y<0?414:input.y>0?272:BASE;
   this.speed=approach(this.speed,roadSpeed,8,sim);
   this.route(sim);this.drivePlayer(sim,input);this.driveTarget(sim);
   if(this.sideShot&&((this.sideShot.left-=sim)<=0||t.vx*this.sideShot.dir<=0))this.sideShot=null;
   this.encounter();
   if(!this.canMove)return;
   this.wall(p);this.wall(t);
   if(!this.canMove)return;
   this.driveTraffic(sim);
   this.wall(p);this.wall(t);
   if(this.canMove)this.convoy(sim);
  }
  if(this.canMove&&this.remaining<1e-8){this.elapsed=POLICE.duration;this.finish(true);}
 }
 update(dt,input={}){
  if(this.ended||!Number.isFinite(dt)||dt<=0)return;
  if(input.a&&!this.held)this.action(0);
  this.held=!!input.a;
  for(let left=dt;left>1e-8&&!this.ended;){
   const d=this.canMove?Math.min(left,1/120,this.remaining):Math.min(left,1/120);
   this.step(d,input);left-=d;
  }
 }
 startDemo(page){
  // Play the real collisions; only the opening positions and traffic are staged.
  Object.assign(this,new PoliceGame({onEvent:this.onEvent,characterId:this.characterId,variant:0,random:()=>.22}));
  this.demo=page;this.traffic=[];
  const p=this.player,t=this.target;
  p.y=page===1?291:358;
  p.x=this.lane(page===1?2:1,p.y);
  t.y=page===1?291:209;
  t.lane=page===1?3:page===0?2:0;
  t.x=this.lane(t.lane,t.y);
  this.resize(p);this.resize(t);
  if(page===0)this.addTraffic(1,194,'mini',118);
  if(page===2)this.addTraffic(1,143,'truck',144);
  return this;
 }
}
