import { FieldGame, clamp } from './field-base.js';
import { awardClue } from './clue-order.js';
import { CLUE_PUZZLES } from './clue-puzzles.js';

export const RELAY = Object.freeze({
  rooms: ['들판', '산길', '강변', '한양 도성'],
  duration: Infinity, flashes: 2, speed: [182, 200, 216, 232],
  boundaries: [0, 2380, 5030, 7840, 10480],
  answer: CLUE_PUZZLES.relay.answer, hints: CLUE_PUZZLES.relay.hints,
});
export const HORSE_X = 93;
export const JUMP_SPAN = 218;
export const JUMP_HEIGHT = 97;
export const SWAP_TIME = 0.72;
export const SWAP_WINDOW = 106;
export const FINISH = RELAY.boundaries.at(-1);
const OFFSETS = [
  [390, 812, 1220, 1640],
  [335, 725, 1095, 1480, 1900],
  [320, 690, 1020, 1350, 1705, 2050],
  [335, 700, 1020, 1335, 1640, 1960, 2260],
];
// The first two obstacles teach both controls in the same order on every run.
// L = log, B = low branch, G = gap. Variants preserve safe landing distances.
const SEQUENCES = [
  ['LBLB', 'LBLL', 'LBBL', 'LBLB', 'LBLL'],
  ['BLBLB', 'LBLLB', 'BBLLB', 'LLBLB', 'BLBBL'],
  ['GBLGBG', 'LGBGBL', 'BGLBGL', 'GBGBLG', 'GLBGBG'],
  ['LBLLBLB', 'BLLBBLL', 'LLBLBBL', 'BBLBLLB', 'LBLBBLL'],
];
const REWARDS = [[0,1], [1,4], [0,4], [0,3,6]];

export function normalizeRelayPlan(plan) {
  if (!Array.isArray(plan) || plan.length !== 4) return null;
  const copy = [...plan];
  return copy.every(n=>Number.isInteger(n) && n>=0 && n<5) ? copy : null;
}
export function relayCourse(plan) {
  let ticket = 0;
  const obstacles = [];
  const stations = [];
  for (let room=0; room<4; room++) {
    const variant=plan[room];
    const types=SEQUENCES[room][variant];
    OFFSETS[room].forEach((offset,i)=>{
      const type=({L:'log',B:'branch',G:'gap'})[types[i]];
      const jitter = variant && (room || i>1) ? ((variant*17+13*i)%37)-18 : 0;
      const x=RELAY.boundaries[room]+offset+jitter;
      const half=type==='log'?24:type==='branch'?36:42+3*((variant+i)%3);
      const reward=REWARDS[room].includes(i)?++ticket:0;
      obstacles.push({x,room,type,half,reward,passed:false,hit:false});
    });
    if(room<3) stations.push({x:RELAY.boundaries[room+1]-274,room,used:false,missed:false});
  }
  return {obstacles,stations};
}

export class RelayGame extends FieldGame {
  constructor({characterId,onEvent,runPlan,random=Math.random}={}) {
    super(RELAY.duration,onEvent);
    this.characterId=characterId;
    this.runPlan=normalizeRelayPlan(runPlan) || RELAY.rooms.map(()=>clamp(Math.floor(random()*5),0,4));
    Object.assign(this,relayCourse(this.runPlan));
    this.phase='ride';
    this.flashes=RELAY.flashes;
    this.distance=0;
    this.stamina=100;
    this.coat=0;
    this.jumpAt=null;
    this.duck=0;
    this.duckHeld=false;
    this.height=0;
    this.transfer=null;
    this.delivered=false;
    this.hits=0;
    this.hitLeft=0;
    this.landingLeft=0;
    this.finishLeft=0;
    this.combo=0;
    this.player={...this.player,x:HORSE_X,y:386,dir:'right',moving:true};
  }
  get canMove() { return !this.ended && this.phase==='ride'; }
  get station() { return this.stations[this.room]; }
  get inStation() {
    const s=this.station;
    return !!(this.canMove && s && !s.used && !s.missed && Math.abs(s.x-this.distance)<=SWAP_WINDOW);
  }
  get canJump() {return this.canMove && (this.inStation || this.jumpAt===null);}
  get canDuck() {return this.canMove;}
  get canUseCarrot() {return this.canMove && this.flashes>0 && this.stamina<99;}
  get speed() {
    return RELAY.speed[this.room]*(.72+.28*clamp(this.stamina/32,0,1))*
      (1-.38*clamp(this.hitLeft/.55,0,1));
  }
  get heightRatio() {return this.height/JUMP_HEIGHT;}
  get stride() {return this.distance/96;}
  get nextObstacle() {
    return this.obstacles.find(o=>!o.passed && o.x+o.half+26>=this.distance);
  }
  jump() {
    if(!this.canJump)return false;
    if(this.inStation) {
      const station=this.station;
      this.phase='transfer';
      this.transfer={age:0,from:this.coat,to:this.room+1,offset:112+.56*(station.x-this.distance),
        startHeight:this.height};
      station.used=true;
      this.jumpAt=null;
      this.height=0;
      this.duck=0;this.duckHeld=false;
      this.onEvent({type:'relaySwap'});
      return true;
    }
    this.jumpAt=this.distance;
    this.duck=0;
    this.onEvent({type:'relayJump'});
    return true;
  }
  setDuck(down) {
    this.duckHeld=!!down && this.canDuck;
    return this.duckHeld;
  }
  cancelAction(){this.duckHeld=false;}
  flash() {
    if(!this.canUseCarrot)return false;
    this.flashes--;
    const gain=Math.min(35,100-this.stamina);
    this.stamina+=gain;
    this.effects.push({type:'carrot',age:0,amount:Math.ceil(gain)});
    this.say('당근으로 체력을 회복했어요.',1.05);
    this.onEvent({type:'relayCarrot'});
    return true;
  }
  collect(o) {
    const id=awardClue(this,o.reward);
    if(!id)return;
    const x=HORSE_X+6,y=386-this.height-82;
    this.effects.push({type:'card',id,x,y,age:0});
    this.onEvent({type:'card',id,x,y:y+170});
    // The final reward can be earned before the rider reaches the city gate.
  }
  collide(o) {
    o.hit=true;
    this.combo=0;
    this.hits++;
    this.stamina=Math.max(0,this.stamina-16);
    this.hitLeft=.60;
    this.effects.push({type:'hit',age:0,kind:o.type,x:o.x});
    // Missed takeoffs and short landings get a single recovery leap.
    // Never let the horse walk on the exposed river.
    if(o.type==='gap'){
      this.jumpAt=this.distance-4;
      this.height=7;
    }
    this.onEvent({type:'relayHit',obstacle:o.type});
  }
  judge(o) {
    const dx=o.x-this.distance;
    // Compare the branch with the rider, logs with the hooves, and gaps with
    // the load-bearing centre of the horse. Loose reins and tails do not count.
    const reach=o.half+(o.type==='branch'?12:o.type==='log'?21:1);
    const overlap=dx<=reach && dx>=-reach;
    if(!o.hit && overlap) {
      const contact=o.type==='branch' ? this.height+84-this.duck*24>69 :
        o.type==='log' ? this.height<27 : this.height<4;
      if(contact)this.collide(o);
    }
    if(dx< -reach){
      o.passed=true;
      if(!o.hit){
        this.combo++;
        if(o.reward)this.collect(o);
      }
    }
  }
  complete(delivered) {
    this.phase='arriving';
    this.delivered=delivered;
    this.finishLeft=delivered?1.35:.85;
    this.duckHeld=false;
    this.duck=0;
    this.jumpAt=null;
    this.height=0;
    this.messageLeft=0;
    this.player.moving=false;
  }
  move() {} // The courier runs automatically; the two actions are edge-triggered.
  tick(dt) {
    this.hitLeft=Math.max(0,this.hitLeft-dt);
    this.landingLeft=Math.max(0,this.landingLeft-dt);
    if(this.phase==='arriving'){
      this.finishLeft-=dt;
      if(this.finishLeft<=0)this.finish(true);
      return;
    }
    if(this.transfer){
      this.transfer.age+=dt;
      if(this.transfer.age>=SWAP_TIME) {
        this.coat=this.transfer.to;
        this.transfer=null;
        this.stamina=100;
        this.landingLeft=.24;
        this.phase='ride';
        this.say('새 말로 갈아탔어요!',1.1);
      }
    }
    const step=dt*this.speed*(this.transfer ? .80 : 1);
    this.distance=Math.min(FINISH,this.distance+step);
    if(this.distance>=RELAY.boundaries[this.room+1] && this.room<3)this.room++;
    if(this.transfer)return;
    const length=RELAY.boundaries[this.room+1]-RELAY.boundaries[this.room];
    this.stamina=Math.max(0,this.stamina-48*step/length);
    if(this.jumpAt!==null) {
      const u=clamp((this.distance-this.jumpAt)/JUMP_SPAN,0,1);
      this.height=4*JUMP_HEIGHT*u*(1-u);
      if(u>=1){this.jumpAt=null;this.landingLeft=.16;}
    }
    this.duck=clamp(this.duck+dt*(this.duckHeld && this.jumpAt===null?12:-10),0,1);
    this.player.y=386-this.height;
    const station=this.station;
    if(station && !station.used && !station.missed && this.distance>station.x+SWAP_WINDOW){
      station.missed=true;
      this.say('역참을 지나쳤어요.',1.15);
    }
    for(const o of this.obstacles){
      if(o.x>this.distance+70)break;
      if(!o.passed && o.x>this.distance-90)this.judge(o);
    }
    if(this.stamina<=0 || this.distance>=FINISH)this.complete(this.distance>=FINISH);
  }
  restoreResult(record) {
    super.restoreResult(record);
    this.room=clamp(record.room||0,0,3);
    this.delivered=!!record.delivered;
    this.distance=clamp(record.distance??(this.delivered?FINISH:RELAY.boundaries[this.room]),0,FINISH);
    this.stamina=clamp(record.stamina??0,0,100);
    this.coat=this.room;
    for(const o of this.obstacles)o.passed=o.x<this.distance;
  }
}
