import { FieldGame, clamp } from './field-base.js';
import { awardClue } from './clue-order.js';
import { CLUE_PUZZLES } from './clue-puzzles.js';

export const RELAY = Object.freeze({
  rooms: ['들판', '산길', '강변', '한양 도성'],
  duration: Infinity, flashes: 2, speed: [198, 225, 252, 275],
  boundaries: [0, 2710, 5650, 8820, 11940],
  answer: CLUE_PUZZLES.relay.answer, hints: CLUE_PUZZLES.relay.hints,
});
export const HORSE_X=93, JUMP_SPAN=192, LONG_SPAN=252, JUMP_HEIGHT=94;
export const HANDOFF=1.56, HORSE_SPACING=114, DEPARTURE=.44;
export const FINISH=RELAY.boundaries.at(-1);
// Only the input interval extends farther up the road. The horse keeps
// its normal pace until the player requests a change at the station.
const STATION_START=315, STATION_END=35;
const HOLD_TIME=.18;
const OFFSETS=[
  [370,720,1075,1420,1730,2030],
  [305,500,838,1118,1400,1675,1925,2205],
  [310,604,920,1120,1452,1710,2015,2270,2520],
  [315,565,820,1070,1330,1600,1855,2050,2348,2640],
];
// Changes of pace are built around the amount of room required to land.
// A short log-to-canopy passage demands a tap; heavy carts and wide gaps
// require a full stride in the air. Moving objects cross at the marked x.
const SEQUENCES=[
  ['LBLBCL','LBBLCF','LBLFCB','LBLCBL','LBFCLB'],
  ['LBRBCFRL','LBCRBFCL','LBRFLCBR','LBLRCBRF','LBFRLCRB'],
  ['GFLBGRFBG','FGLBFCGBR','GBLBLGRCF','RGLBFCBGL','GFLBCFRGB'],
  ['CABFLCLARC','FCLABRLACF','BCRALCLBFA','CLAFRCLBAC','ALCFRBLACF'],
];
const PRIZES=[[0,1],[2,6],[0,6],[1,5,9]];
const TYPES={
  L:['log',24,28,1], B:['branch',36,0,1], R:['boulder',20,39,1.28],
  G:['gap',85,11,1], F:['flock',62,0,1.20], C:['cart',36,49,1], A:['awning',75,0,1],
};
export function normalizeRelayPlan(plan){
  if(!Array.isArray(plan)||plan.length!==4)return null;
  const copy=[...plan];
  return copy.every(n=>Number.isInteger(n)&&n>=0&&n<5)?copy:null;
}
export function relayCourse(plan){
  const obstacles=[],stations=[];
  let ticket=0;
  for(let room=0;room<4;room++){
    const variant=plan[room], pattern=SEQUENCES[room][variant];
    OFFSETS[room].forEach((offset,i)=>{
      const pair=(room===1&&i===0)||(room===2&&i===2)||(room===3&&i===6);
      const jitter=(!room&&i<2)||!variant?0:((variant*19+13*i)%29)-14;
      const [type,width,height,relative]=TYPES[pattern[i]];
      const half=width+(type==='gap'?3*((variant+i)%3):0);
      const reward=PRIZES[room].includes(i)?++ticket:0;
      obstacles.push({x:RELAY.boundaries[room]+offset+jitter,room,type,half,height,relative,pair,
        high:type==='gap'||type==='cart',low:height===0,reward,passed:false,hit:false});
    });
    if(room<3)stations.push({x:RELAY.boundaries[room+1]-250,room,used:false,missed:false});
  }
  return {obstacles,stations};
}
export function separation(o,distance){return (o.x-distance)*o.relative;}
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const sat=t=>clamp(t,0,1);

export class RelayGame extends FieldGame {
  constructor({characterId,onEvent,runPlan,random=Math.random}={}){
    super(RELAY.duration,onEvent);
    this.characterId=characterId;
    this.runPlan=normalizeRelayPlan(runPlan)||RELAY.rooms.map(()=>clamp(Math.floor(random()*5),0,4));
    Object.assign(this,relayCourse(this.runPlan));
    this.phase='ride';this.flashes=RELAY.flashes;
    this.distance=0;this.stamina=100;this.coat=0;
    this.jumpAt=null;this.jumpHeld=false;this.longJump=false;
    this.duck=0;this.duckHeld=false;this.unfoldUntil=0;
    this.height=0;this.flight=undefined;
    this.transfer=null;this.delivered=false;
    this.hits=0;this.hitLeft=0;this.landingLeft=0;this.finishLeft=0;
    this.combo=0;
    this.player={...this.player,x:HORSE_X,y:386,dir:'right',moving:true};
  }
  get canMove(){return !this.ended&&this.phase==='ride';}
  get station(){return this.stations[this.room];}
  get inStation(){
    const s=this.station, d=s?.x-this.distance;
    return !!(this.canMove&&s&&!s.used&&!s.missed&&d<=STATION_START&&d>=STATION_END&&this.jumpAt===null);
  }
  get approaching(){
    const s=this.station;
    return !!(s&&!s.used&&!s.missed&&s.x-this.distance<STATION_START+70);
  }
  get canJump(){return this.canMove&&this.jumpAt===null&&(!this.approaching||this.inStation);}
  get canDuck(){return this.canMove;}
  // Collision uses duck. The rider finishes unfolding even if a jump
  // or a station transition takes control before the button is released.
  get riderDuck(){return Math.max(this.duck,sat((this.unfoldUntil-this.elapsed)*10));}
  unfold(){
    this.unfoldUntil=this.elapsed+this.riderDuck/10;
    this.duck=0;
  }
  get canUseCarrot(){return this.canMove&&this.flashes>0&&this.stamina<99;}
  get speed(){
    return RELAY.speed[this.room]*(.77+.23*sat(this.stamina/30))*(1-.33*sat(this.hitLeft/.5));
  }
  get heightRatio(){return this.height/JUMP_HEIGHT;}
  get nextObstacle(){return this.obstacles.find(o=>!o.passed&&o.x+o.half+30>=this.distance);}
  jump(){
    if(!this.canJump)return false;
    if(this.inStation){
      const s=this.station;
      const speed=this.speed, travel=(s.x-this.distance)/speed;
      // Keep the initial slope of the stopping curve between 1.5 and
      // 2 so even the earliest accepted input can only slow the horse.
      this.transfer={age:0,from:this.coat,to:this.room+1,start:this.distance,
        brake:clamp(1.18,1.5*travel,2*travel),speed,stop:s.x};
      this.phase='transfer';
      this.duckHeld=false;this.unfold();
      s.used=true;s.oldCoat=this.coat;
      this.onEvent({type:'relaySwap'});
      return true;
    }
    this.jumpAt=this.distance;
    this.jumpedAtTime=this.elapsed;
    this.flight=0;
    this.jumpHeld=true;
    this.longJump=false;
    this.unfold();
    this.onEvent({type:'relayJump'});
    return true;
  }
  releaseJump(){this.jumpHeld=false;}
  setDuck(down){
    this.duckHeld=!!down&&this.canDuck;
    return this.duckHeld;
  }
  cancelAction(){this.duckHeld=false;this.releaseJump();}
  flash(){
    if(!this.canUseCarrot)return false;
    this.flashes--;
    const gain=Math.min(35,100-this.stamina);
    this.stamina+=gain;
    this.effects.push({type:'carrot',age:0,amount:Math.ceil(gain)});
    this.say('당근으로 체력을 회복했어요.',1.05);
    this.onEvent({type:'relayCarrot'});
    return true;
  }
  collect(o){
    const id=awardClue(this,o.reward);
    if(!id)return;
    const x=HORSE_X+6,y=386-this.height-82;
    this.effects.push({type:'card',id,x,y,age:0});
    this.onEvent({type:'card',id,x,y:y+170});
  }
  collide(o){
    o.hit=true;
    this.combo=0;this.hits++;
    this.stamina=Math.max(0,this.stamina-18);
    this.hitLeft=.6;
    this.effects.push({type:'hit',age:0,kind:o.type,x:o.x});
    // A missed edge costs one hit. Recover forward without running on water.
    if(o.type==='gap'){
      this.jumpAt=this.distance-1;
      this.jumpHeld=false;
      this.longJump=false;
      this.height=1.4;this.flight=.005;
    }
    this.onEvent({type:'relayHit',obstacle:o.type});
  }
  judge(o){
    const dx=separation(o,this.distance);
    const reach=o.half+(o.low?12:o.type==='gap'?8:19);
    if(!o.hit&&Math.abs(dx)<=reach){
      const contact=o.low?this.height+84-this.duck*24>69:this.height<o.height;
      if(contact)this.collide(o);
    }
    if(dx < -reach){
      o.passed=true;
      if(!o.hit){
        this.combo++;
        if(o.reward)this.collect(o);
      }
    }
  }
  complete(delivered){
    this.phase='arriving';this.delivered=delivered;
    this.finishLeft=delivered?1.35:.85;
    this.cancelAction();this.unfold();
    this.jumpAt=null;this.flight=undefined;this.height=0;
    this.messageLeft=0;this.player.moving=false;
  }
  move(){} // The courier travels automatically.
  changeHorse(dt){
    const f=this.transfer;
    f.age+=dt;
    const t=f.age-f.brake;
    if(t<0){
      // Cubic approach begins at the incoming speed and stops at the rail.
      const u=f.age/f.brake;
      this.distance=mix(f.start,f.stop,smooth(u))+f.speed*f.brake*u*(1-u)**2;
    }else if(t<HANDOFF){
      this.distance=f.stop+HORSE_SPACING*smooth(sat((t-.42)/.70));
    }else{
      const u=sat((t-HANDOFF)/DEPARTURE);
      this.distance=f.stop+HORSE_SPACING+.5*DEPARTURE*RELAY.speed[this.room]*u*u;
      this.stamina=100;this.coat=f.to;
      if(u>=1){
        this.transfer=null;this.phase='ride';
        this.say('새 말로 갈아탔어요!',.85);
      }
    }
  }
  airborne(){
    if(this.jumpAt===null)return;
    const d=this.distance-this.jumpAt;
    if(this.jumpHeld&&this.elapsed-this.jumpedAtTime>=HOLD_TIME)this.longJump=true;
    // Keep the first 50 pixels identical so a longer press never snaps the horse upward.
    const extra=this.longJump?smooth(sat((d-50)/60)):0;
    const u=sat(d/JUMP_SPAN),v=sat(d/LONG_SPAN);
    this.height=mix(4*67*u*(1-u),4*JUMP_HEIGHT*v*(1-v),extra);
    this.flight=mix(u,v,extra);
    if(this.flight>=1){
      this.landedAt=this.distance;
      this.jumpAt=null;this.landingLeft=.16;this.flight=undefined;this.jumpHeld=false;
    }
  }
  tick(dt){
    this.hitLeft=Math.max(0,this.hitLeft-dt);
    this.landingLeft=Math.max(0,this.landingLeft-dt);
    if(this.phase==='arriving'){
      if((this.finishLeft-=dt)<=0)this.finish(true);
      return;
    }
    if(this.transfer){this.changeHorse(dt);return;}
    const step=dt*this.speed;
    this.distance=Math.min(FINISH,this.distance+step);
    if(this.room<3&&this.distance>=RELAY.boundaries[this.room+1])this.room++;
    const length=RELAY.boundaries[this.room+1]-RELAY.boundaries[this.room];
    this.stamina=Math.max(0,this.stamina-54*step/length);
    this.airborne();
    this.duck=clamp(this.duck+dt*(this.duckHeld&&this.jumpAt===null?12:-10),0,1);
    this.player.y=386-this.height;
    const s=this.station;
    if(s&&!s.used&&!s.missed&&s.x-this.distance<STATION_END){
      s.missed=true;
      this.say('역참을 지나쳤어요.',1.1);
    }
    for(const o of this.obstacles){
      if(o.x>this.distance+100)break;
      if(!o.passed&&o.x>this.distance-150)this.judge(o);
    }
    if(this.stamina<=0||this.distance>=FINISH)this.complete(this.distance>=FINISH);
  }
  restoreResult(record){
    super.restoreResult(record);
    this.room=clamp(record.room||0,0,3);
    this.delivered=!!record.delivered;
    this.distance=clamp(record.distance??(this.delivered?FINISH:RELAY.boundaries[this.room]),0,FINISH);
    this.stamina=clamp(record.stamina??0,0,100);
    this.coat=Number.isInteger(record.coat)?clamp(record.coat,0,3):this.room;
    for(const o of this.obstacles)o.passed=o.x<this.distance;
  }
}
