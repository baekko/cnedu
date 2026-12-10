import {FieldGame,clamp} from './field-base.js';
import {CLUE_PUZZLES} from './clue-puzzles.js';
import {WUXIA_CHAPTERS,WUXIA_MOVES,WUXIA_HERO_SKILLS} from './wuxia-moves.js';
import {isWuxiaWalkable} from './wuxia-walkmap.js';
import {restoreSources} from './clue-order.js';
export {WUXIA_CHAPTERS} from './wuxia-moves.js';

export const WUXIA = Object.freeze({
  duration:Infinity, health:100, flashes:0, endingDuration:8,
  answer:CLUE_PUZZLES.wuxia.answer, hints:CLUE_PUZZLES.wuxia.hints,
});
const LEFT=20, RIGHT=370, GROUND_GAP=54, BODY_HALF_WIDTH=12, BODY_HEIGHT=57;
const OUTCOME_DURATION=1.85, FALL_GRAVITY=700;
const HITSTOP=.075, SLOW_RECOVERY=.28, INITIAL_RATE=.4;
const TIME_EPSILON=1e-9;
const fighters=['hero','enemy'];
// Jump attacks reach forward and down. Heights are relative to the fighter's
// moving feet, so a punch can pass over a standing rival at the jump apex.
const airStrikes={
  punch:{...WUXIA_MOVES.punch,low:3,high:44},
  kick:{...WUXIA_MOVES.kick,low:-4,high:35},
};
const sideOf=(from,to,fallback=1)=>Math.sign(to-from)||fallback;
const rivalOf=side=>side==='hero'?'enemy':'hero';
const openingLines = {
  fan:'내 부채가 접히는 순간을 잘 보렴. 그게 네가 한 발 다가올 때란다.',
  blue:'나루를 건너왔구나. 물결이 발밑에 닿기 전에 내게 닿을 수 있겠어?',
  iron:'이 협곡이 왜 우는지 아느냐? 내 발이 땅에 닿을 때, 그 답을 듣게 될 거다.',
  snow:'이 눈밭에 먼저 발자국을 남겨 보시지. 자네가 고른 걸음에 내가 답하겠네.',
  boss:'네가 넘긴 네 장의 이야기를 들었다. 마지막 장은 나와 함께 쓰자꾸나.',
};
const drills={
  kick:{goal:'흔들리는 짚공 차기',targetLabel:'짚공',instruction:'짚공 가까이 가서 발차기를 두 번 맞혀요.',required:2,anchorX:224,anchorHeight:112,targetRadius:12},
  wave:{goal:'물 위의 등불 맞히기',targetLabel:'등불',instruction:'날아가는 장풍으로 나루의 두 등불을 맞혀요.',required:2,anchorX:226,anchorHeight:37,targetRadius:11},
  rise:{goal:'파동을 넘어 종 울리기',targetLabel:'매달린 종',instruction:'파동이 다가오면 비천각으로 뛰어넘으며 종을 울려요.',required:1,anchorX:226,anchorHeight:112,targetRadius:11},
  break:{goal:'방패 격파',targetLabel:'훈련 방패',instruction:'방패가 닫히면 가까이서 파쇄장을 두 번 맞혀요.',required:2,anchorX:238,anchorHeight:0,targetRadius:23},
};

function newScene(chapter){
  return {
    hp:100,maxHp:100,enemyHp:chapter.enemyHp,enemyMaxHp:chapter.enemyHp,enemyId:chapter.enemyId,enemyName:chapter.enemyName,
    heroX:99,enemyX:282,heroHeight:0,enemyHeight:0,heroFacing:1,enemyFacing:-1,
    heroVelocity:0,enemyVelocity:0,heroPose:'idle',enemyPose:'idle',heroMove:'',enemyMove:'',
    heroAction:null,enemyAction:null,heroHurt:0,enemyHurt:0,heroSafe:0,enemySafe:0,
    heroFlash:0,enemyFlash:0,guarding:false,enemyGuarding:false,guardAge:0,
    heroFeedback:null,enemyFeedback:null,feedback:null,countersLanded:0,
    projectiles:[],outcome:'',outcomeAge:0,outcomeLeft:0,outcomeDuration:OUTCOME_DURATION,knockdown:null,
    hitstop:false,fallAge:0,finishingHits:{hero:null,enemy:null},
    telegraph:'',poseLeft:0,windupDuration:0,
    brainLeft:.60,pattern:0,bossPhase:1,time:0,upHeld:false,jumpQueued:false,riseFlight:false,
  };
}
function shotContact(fromX,shot,target){
  const margin=shot.radius+target.half;
  return Math.min(fromX,shot.x)<=target.x+margin && Math.max(fromX,shot.x)>=target.x-margin &&
    shot.height+shot.radius>=target.low && shot.height-shot.radius<=target.high;
}
function meleeContact(attackerX,height,facing,move,target){
  const forward=(target.x-attackerX)*facing;
  return forward>0 && forward<=move.reach+target.half &&
    height+move.high>=target.low && height+move.low<=target.high;
}
// Intersect horizontal motion with a height interval. Height is ballistic
// between takeoff and landing, including when both fighters are airborne.
function firstOverlap(start,end,x,vx,left,right,y,vy,gravity,low,high){
  if(vx){
    const a=(left-x)/vx,b=(right-x)/vx;
    start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
  }else if(x<left||x>right)return Infinity;
  if(start>end+TIME_EPSILON)return Infinity;
  const initial=y+vy*start+gravity*start*start;
  if(initial>=low-1e-8&&initial<=high+1e-8)return start;
  const distance=y-(initial<low?low:high);
  let roots;
  if(gravity){
    const square=vy*vy-4*gravity*distance;
    if(square<0)return Infinity;
    const delta=Math.sqrt(square);
    roots=[(-vy-delta)/(2*gravity),(-vy+delta)/(2*gravity)];
  }else roots=vy?[-distance/vy]:[];
  return Math.min(Infinity,...roots.filter(t=>t>=start-TIME_EPSILON&&t<=end+TIME_EPSILON));
}
function fallClock(wallAge){
  // Integrate the smoothly increasing playback rate. Sampling by absolute
  // wall time gives the same path even when a frame crosses a speed boundary.
  const elapsed=Math.max(0,wallAge-HITSTOP),ramp=Math.min(elapsed,SLOW_RECOVERY);
  const u=ramp/SLOW_RECOVERY;
  return INITIAL_RATE*ramp+(1-INITIAL_RATE)*SLOW_RECOVERY*(u**3-.5*u**4)+(elapsed-ramp);
}
function fallingFighter(d,side){
  const fromX=d[side+'X'],fromHeight=d[side+'Height'],facing=d[side+'Facing'];
  const direction=d.finishingHits[side]?.facing??sideOf(d[rivalOf(side)+'X'],fromX,-facing);
  const velocity=fromHeight>0?clamp(d[side+'Velocity'],-240,96):88;
  const impactTime=(velocity+Math.sqrt(velocity*velocity+2*FALL_GRAVITY*fromHeight))/FALL_GRAVITY;
  const margin=side==='enemy'&&d.enemyId==='boss'?78:74;
  return {fromX,fromHeight,facing,direction,velocity,impactTime,margin,
    toX:clamp(fromX+direction*(23+fromHeight*.18),margin,390-margin),
    duration:Math.max(.54,impactTime+.13),progress:0,landed:false};
}

function makeRoomForDraw(hero,enemy){
  const [left,right]=hero.fromX<=enemy.fromX?[hero,enemy]:[enemy,hero];
  if(right.toX-left.toX>=120)return;
  const center=clamp((left.toX+right.toX)/2,left.margin+60,390-right.margin-60);
  left.toX=center-60;right.toX=center+60;
}
function fallX(fall,t){
  if((fall.toX-fall.fromX)*fall.direction>=0){
    const travel=1-(1-fall.progress)**2;
    return fall.fromX+(fall.toX-fall.fromX)*travel;
  }
  // At the edge the upright fighter can stand nearer the wall than the
  // prone body fits. Recoil against it first, then rebound into the arena.
  const turnTime=.12,wallX=clamp(fall.fromX+fall.direction*10,LEFT,RIGHT);
  if(t<=turnTime)return fall.fromX+(wallX-fall.fromX)*(1-(1-t/turnTime)**2);
  const u=Math.min(1,(t-turnTime)/(fall.duration-turnTime));
  return wallX+(fall.toX-wallX)*u*u*(3-2*u);
}

export class WuxiaGame extends FieldGame{
  constructor({onEvent,characterId}={}){
    super(Infinity,onEvent);
    this.characterId=characterId;
    this.health=WUXIA.health;
    this.flashes=0;
    this.speed=145;
    this.step=0;
    this.learnedSkills=new Set();
    this.guardHeld=false;
    this.training=null;
    this.duel=null;
    this.ending=null;
    Object.assign(this.player,this.currentChapter.spawn,{dir:'up'});
  }
  get currentChapter(){return WUXIA_CHAPTERS[this.room];}
  get spots(){return this.currentChapter.spots.map(s=>({...s,
    active:s.kind==='teacher'?this.step===0:!this.currentChapter.teacher||this.step>0,
    done:s.kind==='teacher'&&this.step>0,
  }));}
  get target(){return this.spots.find(s=>s.active);}
  get nearTarget(){return !!this.target&&Math.hypot(this.player.x-this.target.x,this.player.y-this.target.y)<=36;}
  get canMove(){return this.phase!=='prefight'&&!this.ending&&!this.duel?.outcome&&super.canMove;}
  get opponentLine(){return openingLines[this.currentChapter.enemyId];}
  get canAct(){return !this.ended&&this.transitionLeft<=0&&(this.phase==='explore'?this.nearTarget:this.canPerform('punch'));}
  get actionLabel(){if(this.phase==='prefight')return '대련 시작';return this.phase==='explore'?(this.target?.kind==='teacher'?'수련':'대련'):'주먹';}
  get statusDescription(){return (this.room+1)+'장 · '+this.currentChapter.name;}
  get prompt(){
    if(this.phase==='prefight'||this.ending)return '';
    if(this.messageLeft>0)return this.message;
    if(this.phase==='training')return this.training.instruction;
    if(this.phase==='duel')return this.duel.telegraph||'거리를 보고 기술을 골라요.';
    return this.target ? this.target.label+(this.nearTarget?' · '+this.actionLabel:' 쪽으로 가요.') : '';
  }
  get availableSkills(){return WUXIA_HERO_SKILLS.filter(id=>id==='punch'||this.learnedSkills.has(id)||this.training?.skill===id);}
  get canUseItem(){return false;}
  flash(){return false;}
  goRoom(){return false;}
  cancelAction(){this.guardHeld=false;if(this.duel){this.duel.guarding=false;this.duel.upHeld=false;this.duel.jumpQueued=false;}}
  beginAction(){return this.act();}
  releaseAction(){return false;}
  blocked(x,y){
    const chapter=this.currentChapter;
    if(!isWuxiaWalkable(chapter.id,x,y))return true;
    return chapter.objects.some(o=>x>o.x-5&&x<o.x+o.w+5&&y>o.y-2&&y<o.y+o.h+2);
  }
  act(){
    if(!this.canAct)return false;
    if(this.phase!=='explore')return this.perform('punch');
    if(this.target.kind==='teacher')this.startTraining();else this.beginDuelIntro();
    return true;
  }
  enterSideView(phase){
    this.phase=phase;
    this.duel=newScene(this.currentChapter);
    this.guardHeld=false;
    this.health=WUXIA.health;
    this.messageLeft=0;
    this.queuedMove=null;
    this.player.moving=false;
  }
  beginDuelIntro(){
    if(this.ended||this.ending)return false;
    this.phase='prefight';
    this.health=WUXIA.health;
    this.training=null;this.duel=null;this.guardHeld=false;
    this.messageLeft=0;this.queuedMove=null;this.player.moving=false;
  }
  confirmDuel(){
    if(this.ended||this.phase!=='prefight')return false;
    return this.startDuel();
  }
  startDuel(){
    if(this.ended||this.ending)return false;
    this.training=null;
    this.enterSideView('duel');
    return true;
  }
  startTraining(){
    const skill=this.currentChapter.skill;
    if(this.ended||!skill||this.learnedSkills.has(skill))return false;
    this.enterSideView('training');
    this.training={...drills[skill],skill,progress:0,age:0,targetX:0,targetHeight:0,guarded:false,
      bellTouched:false,clearedWave:false,completeLeft:0,ringLeft:1.8};
    this.duel.enemyName=this.training.targetLabel;
    this.updateTarget(0);
    if(skill==='rise')this.spawnRing(245);
    return true;
  }
  canPerform(id){
    const d=this.duel;
    return !!(d&&!this.ended&&!d.outcome&&(this.phase==='duel'||this.phase==='training')&&
      !this.training?.completeLeft&&!this.guardHeld&&!d.heroAction&&d.heroHurt<=0&&
      ((id!=='rise'&&id!=='wave')||d.heroHeight===0)&&this.availableSkills.includes(id));
  }
  perform(id){
    if(!this.canPerform(id))return false;
    const d=this.duel;
    // Only a new rising kick can connect the two parts of the bell exercise.
    if(id==='rise'&&this.training?.skill==='rise'){
      this.training.bellTouched=false;this.training.clearedWave=false;
    }
    this.beginMove('hero',id);
    return true;
  }
  setGuard(held){
    const d=this.duel;
    if(!d||d.outcome||this.ended)return false;
    this.guardHeld=!!held;
    if(!held)d.guarding=false;
    return true;
  }
  jump(){
    const d=this.duel;
    if(!d||this.ended||d.outcome||this.training?.completeLeft||d.heroHeight>0||
       this.guardHeld||d.heroHurt>0)return false;
    const action=d.heroAction;
    if(action){
      const move=WUXIA_MOVES[action.id];
      const remaining=action.startup+move.active+move.recovery-action.age;
      if(action.id==='wave'||remaining>.12||action.age<action.startup+move.active)return false;
      d.jumpQueued=true;d.upHeld=true;
      return true;
    }
    d.jumpQueued=false;
    d.heroHeight=.1;d.heroVelocity=279;d.riseFlight=false;d.upHeld=true;d.heroPose='jump';
    return true;
  }
  queueMove(input){
    super.queueMove(input);
    if(this.queuedMove&&input.y<-.3&&this.duel)this.jump();
  }
  beginMove(side,id){
    const d=this.duel, spec=WUXIA_MOVES[id];
    const faster=side==='enemy'&&d.bossPhase===2?.88:1;
    const airborne=side==='hero'&&d.heroHeight>0&&Boolean(airStrikes[id]);
    const action={id,age:0,facing:d[side+'Facing'],hit:false,spawned:false,startup:spec.startup*faster,airborne};
    d[side+'Action']=action;d[side+'Move']=id;d[side+'Pose']='windup';
    if(spec.lift){
      d[side+'Height']=Math.max(d[side+'Height'],.1);d[side+'Velocity']=spec.lift;
      if(side==='hero'&&id==='rise')d.riseFlight=true;
    }
    if(side==='enemy'){
      d.windupDuration=action.startup;d.poseLeft=action.startup;d.telegraph=spec.name;
    }
    return action;
  }
  update(dt,input={}){
    if(this.ended||this.phase==='prefight'||!Number.isFinite(dt)||dt<=1e-8)return;
    if(this.phase==='ending'){
      this.ending.age=Math.min(this.ending.duration,this.ending.age+dt);
      if(this.ending.age>=this.ending.duration-1e-8)this.completeEnding();
      return;
    }
    if(this.phase!=='duel'){super.update(dt,input);return;}
    if(this.duel.outcome){
      const hold=Math.min(dt,this.duel.outcomeLeft);
      if(hold>1e-8)super.update(hold,input);
      else this.finishExchange();
      if(dt-hold>1e-8)this.update(dt-hold,input);
      return;
    }
    let left=dt;
    while(left>1e-8&&!this.ended&&this.phase==='duel'&&!this.duel.outcome){
      this.move(0,input);
      this.enemyBrain(0);
      const slice=this.nextCombatSlice(Math.min(1/60,left),input);
      this.combatSlice=slice;
      super.update(slice.dt,input);
      this.combatSlice=null;
      left-=slice.dt;
    }
    if(left>1e-8)this.update(left,input);
  }
  nextCombatSlice(limit,input){
    const d=this.duel;
    let dt=limit;
    // Each interval has one action phase and ends by the next change in
    // attack reach, invulnerability, hitstun or airborne motion.
    const splitAt=t=>{if(t>1e-8)dt=Math.min(dt,t);};
    if(!d.enemyAction)splitAt(d.brainLeft);
    for(const side of fighters){
      const a=d[side+'Action'],height=d[side+'Height'],velocity=d[side+'Velocity'];
      if(a){
        const spec=WUXIA_MOVES[a.id],end=a.startup+spec.active;
        for(const time of [a.startup,end,end+spec.recovery])splitAt(time-a.age);
      }
      if(height>0)splitAt((velocity+Math.sqrt(velocity*velocity+1320*height))/660);
      splitAt(d[side+'Hurt']);splitAt(d[side+'Safe']);
    }
    const contacts=new Map();
    if(!d.projectiles.length&&!fighters.some(side=>{
      const a=d[side+'Action'];
      return a&&!a.hit&&!WUXIA_MOVES[a.id].projectile&&a.age+dt>=a.startup-TIME_EPSILON;
    }))return {dt,contacts};
    const motion=this.combatMotion(dt,input);
    for(const side of fighters){
      const a=d[side+'Action'];
      if(!a||a.hit)continue;
      const m=motion[side],r=motion[rivalOf(side)];
      const spec=a.airborne&&m.y>0?airStrikes[a.id]:WUXIA_MOVES[a.id];
      if(spec.projectile||a.age>=a.startup+spec.active-TIME_EPSILON)continue;
      const t=firstOverlap(Math.max(0,a.startup-a.age),dt,(r.x-m.x)*a.facing,(r.vx-m.vx)*a.facing,
        1e-8,spec.reach+BODY_HALF_WIDTH,m.y-r.y,m.vy-r.vy,m.gravity-r.gravity,-spec.high,BODY_HEIGHT-spec.low);
      if(Number.isFinite(t))contacts.set(a,t);
    }
    for(const p of d.projectiles){
      const r=motion[rivalOf(p.owner)],width=p.radius+BODY_HALF_WIDTH;
      const t=firstOverlap(0,dt,p.x-r.x,p.facing*p.speed-r.vx,-width,width,
        r.y,r.vy,r.gravity,p.height-p.radius-BODY_HEIGHT,p.height+p.radius);
      if(Number.isFinite(t)&&(p.castX===undefined||(r.x+r.vx*t-p.castX)*p.facing>0))contacts.set(p,t);
    }
    if(contacts.size){
      const earliest=Math.min(...contacts.values());
      for(const [source,t] of contacts)if(t>earliest+TIME_EPSILON)contacts.delete(source);
      // FieldGame ignores deltas at or below 1e-8. An overlap already present
      // at the start still needs one update to retire its hitbox.
      dt=Math.min(limit,Math.max(2e-8,earliest));
    }
    return {dt,contacts};
  }
  combatMotion(dt,input){
    const d=this.duel,queue=this.queuedMove;
    // Project the same walk, pushbox and dash as the real update. Recompute
    // after every contact, since a hit may move or interrupt either fighter.
    const preview={...d,projectiles:[],heroAction:d.heroAction&&{...d.heroAction},enemyAction:d.enemyAction&&{...d.enemyAction}};
    this.duel=preview;this.queuedMove=queue&&{...queue};
    this.move(dt,input);
    for(const side of fighters)this.moveAir(side,dt);
    this.enemyBrain(dt);this.separate();
    for(const side of fighters){
      const a=preview[side+'Action'];
      if(a&&d[side+'Action'])this.advanceFootwork(side,a,dt);
    }
    this.duel=d;this.queuedMove=queue;
    const motion={};
    for(const side of fighters){
      const x=d[side+'X'],y=d[side+'Height'];
      motion[side]={x,y,vx:(preview[side+'X']-x)/dt,vy:y>0?d[side+'Velocity']:0,gravity:y>0?-330:0};
    }
    return motion;
  }
  advanceFootwork(side,a,dt){
    const d=this.duel,spec=WUXIA_MOVES[a.id];
    if(!spec.stepSpeed)return;
    const start=spec.lift?0:a.startup,end=a.startup+spec.active;
    const duration=Math.max(0,Math.min(a.age+dt,end)-Math.max(a.age,start));
    d[side+'X']=clamp(d[side+'X']+a.facing*spec.stepSpeed*duration,LEFT,RIGHT);
  }
  move(dt,input){
    if(this.phase==='explore'){
      if(!Number.isFinite(dt)||dt<=0)return;
      // Test the foot path continuously. Keep both axis checks so players can
      // slide along a bank instead of getting stuck when moving diagonally.
      const steps=Math.ceil(dt*this.speed),stepTime=dt/steps;
      for(let i=0;i<steps;i++)super.move(stepTime,input);
      return;
    }
    const d=this.duel;
    if(!d||d.outcome||this.training?.completeLeft)return;
    d.previousHeroX=d.heroX;
    let x=input.x||0,y=input.y||0;
    if(this.queuedMove){
      x ||= this.queuedMove.x; y ||= this.queuedMove.y;
      this.queuedMove.left-=dt;if(this.queuedMove.left<=0)this.queuedMove=null;
    }
    if(typeof input.guard==='boolean')this.setGuard(input.guard);
    const guarding=this.guardHeld&&!d.heroAction&&!d.heroHurt&&d.heroHeight===0;
    d.guardAge=guarding&&d.guarding?d.guardAge+dt:0;d.guarding=guarding;
    if(!d.heroAction)d.heroFacing=sideOf(d.heroX,d.enemyX,d.heroFacing);
    const up=y<-.3;
    if(up&&!d.upHeld)this.jump();
    d.upHeld=up;
    const direction=Math.abs(x)>.2?Math.sign(x):0;
    if(d.heroAction&&!d.heroHurt&&d.heroAction.id!=='rise'){
      // A committed attack shortens the player's step, but pressing the attack
      // button and walking forward together still approaches the opponent.
      const speed=d.heroAction.airborne&&d.heroHeight>0?125:45;
      d.heroX=clamp(d.heroX+direction*speed*dt,LEFT,RIGHT);
    }
    if(!d.heroAction&&!d.heroHurt){
      if(!guarding)d.heroX=clamp(d.heroX+direction*147*dt,LEFT,RIGHT);
      d.heroPose=guarding?'guard':d.heroHeight>0?'jump':direction?'walk':'idle';
    }
    if(d.heroHurt)d.heroPose='hurt';
  }
  body(side){
    const d=this.duel;
    if(this.training&&side==='enemy'){
      const t=this.training;return {x:t.targetX,low:t.targetHeight-t.targetRadius,high:t.targetHeight+t.targetRadius,half:t.targetRadius};
    }
    const height=d[side+'Height'];return {x:d[side+'X'],low:height,high:height+BODY_HEIGHT,half:BODY_HALF_WIDTH};
  }
  separate(){
    const d=this.duel;if(this.training)return;
    const gap=GROUND_GAP*Math.max(0,1-Math.abs(d.heroHeight-d.enemyHeight)/34);
    const overlap=gap-Math.abs(d.heroX-d.enemyX);
    if(overlap<=.00001)return;
    const side=sideOf(d.heroX,d.enemyX,d.heroFacing);
    const heroRoom=side>0?d.heroX-LEFT:RIGHT-d.heroX, enemyRoom=side>0?RIGHT-d.enemyX:d.enemyX-LEFT;
    const heroPush=Math.min(heroRoom,Math.max(overlap/2,overlap-enemyRoom));
    d.heroX-=side*heroPush;d.enemyX+=side*(overlap-heroPush);
  }
  moveAir(side,dt){
    const d=this.duel,key=side+'Height',v=side+'Velocity';
    if(!d[key])return;
    d[key]=Math.max(0,d[key]+d[v]*dt-330*dt*dt);
    d[v]-=660*dt;
    if(!d[key]){d[v]=0;if(side==='hero')d.riseFlight=false;}
  }
  enemyBrain(dt){
    const d=this.duel,c=this.currentChapter;
    d.bossPhase=c.enemyId==='boss'&&d.enemyHp<=c.enemyHp/2?2:1;
    if(d.enemyAction||d.enemyHurt)return;
    d.enemyFacing=sideOf(d.enemyX,d.heroX,d.enemyFacing);
    const distance=Math.abs(d.heroX-d.enemyX);
    const sequence=d.bossPhase===2?['dragonBreak','dragonWave','dragonClaw','dragonClaw']:c.enemyMoves;
    // The first half introduces two moves; the third, armor-breaking move belongs to the second half.
    const index=d.pattern%(c.enemyId==='boss'&&d.bossPhase===1?2:sequence.length);
    const id=sequence[index],spec=WUXIA_MOVES[id];
    d.brainLeft=Math.max(0,d.brainLeft-dt);
    const wantsRange=spec.projectile?226:spec.reach+(spec.stepSpeed||0)*spec.active-4;
    d.enemyGuarding=false;
    if(distance>wantsRange || (d.brainLeft>0&&distance>c.range+10)){
      d.enemyX=clamp(d.enemyX+d.enemyFacing*c.speed*dt,LEFT,RIGHT);
      d.enemyPose='walk';
    }else{
      d.enemyGuarding=c.enemyId==='boss'||(c.enemyId==='iron'&&d.pattern%2===0);
      d.enemyPose=d.enemyGuarding?'guard':'idle';
    }
    if(!d.brainLeft&&distance<=wantsRange+2){
      d.pattern++;this.beginMove('enemy',id);d.enemyGuarding=!!spec.brace;
    }
  }
  advanceMove(side,dt,contacts){
    const d=this.duel,a=d[side+'Action'];
    if(!a)return;
    const spec=a.airborne&&d.heroHeight>0?airStrikes[a.id]:WUXIA_MOVES[a.id];
    const prev=a.age;
    this.advanceFootwork(side,a,dt);
    a.age+=dt;
    const end=a.startup+spec.active;
    const active=a.age>=a.startup-TIME_EPSILON&&prev<end;
    d[side+'Pose']=a.age<a.startup?'windup':a.age<end?'strike':'recover';
    if(side==='enemy'){
      d.poseLeft=Math.max(0,a.startup-a.age);
      d.enemyGuarding=!!spec.brace&&a.age<end;
      d.telegraph=a.age<a.startup?spec.name:'';
    }
    if(active&&spec.projectile&&!a.spawned){
      a.spawned=true;
      if(side!=='hero'||a.id!=='wave'||d.heroHeight===0){
        const shot=spec.projectile;
        const castX=d[side+'X'];
        const projectile={owner:side,move:a.id,castX,x:castX+a.facing*shot.originX,height:d[side+'Height']+shot.height,
          facing:a.facing,radius:shot.radius,speed:shot.speed,age:0};
        d.projectiles.push(projectile);
        if(this.combatSlice)projectile.releaseDelay=clamp(a.startup-prev,0,dt);
      }
    }
    if(active&&!a.hit&&!spec.projectile){
      const target=this.body(rivalOf(side)),origin=d[side+'X'],feet=d[side+'Height'];
      if(this.combatSlice?this.combatSlice.contacts.has(a):meleeContact(origin,feet,a.facing,spec,target)){
        const front=(target.x-origin)*a.facing-target.half;
        const x=origin+a.facing*clamp(front,0,spec.reach);
        const height=(Math.max(feet+spec.low,target.low)+Math.min(feet+spec.high,target.high))/2;
        a.hit=true;
        contacts.push({side,id:a.id,facing:a.facing,airborne:a.airborne&&d.heroHeight>0,
          x,height,sourceAction:a,pose:'strike'});
      }
    }
    if(a.age>=end+spec.recovery){
      d[side+'Action']=null;d[side+'Move']='';d[side+'Pose']='idle';
      if(side==='enemy'){d.enemyGuarding=false;d.brainLeft=this.currentChapter.pause*(d.bossPhase===2?.72:1);}
      else if(d.jumpQueued){d.jumpQueued=false;this.jump();}
    }
  }
  stepShots(dt,contacts){
    const d=this.duel;
    d.projectiles=d.projectiles.filter(p=>{
      // Cover the extending arm on release, then the full flight segment each frame.
      const first=!p.releaseChecked&&p.age===0&&p.castX!==undefined;
      const prev=first?p.castX+p.facing*19:p.x;
      const flight=dt-(p.releaseDelay||0);
      delete p.releaseDelay;
      p.x+=p.facing*p.speed*flight;p.age+=flight;
      if(first)p.releaseChecked=true;
      if(p.move==='trainingRing'){
        if(d.riseFlight&&d.heroHeight>16&&(prev-(d.previousHeroX??d.heroX))*(p.x-d.heroX)<=0)this.training.clearedWave=true;
        if(shotContact(prev,p,this.body('hero'))){
          this.showHit('hero','다시 도전',0);return false;
        }
      }else{
        const target=this.body(rivalOf(p.owner));
        const inFront=p.castX===undefined||(target.x-p.castX)*p.facing>0;
        const intersects=(!this.combatSlice||first)?shotContact(prev,p,target):this.combatSlice.contacts.has(p);
        if(inFront&&intersects){
          const nearEdge=target.x-p.facing*target.half;
          const shotX=clamp(nearEdge-p.facing*p.radius,Math.min(prev,p.x),Math.max(prev,p.x));
          const x=clamp(shotX+p.facing*p.radius,target.x-target.half,target.x+target.half);
          contacts.push({side:p.owner,id:p.move,facing:p.facing,projectile:true,x,
            height:clamp(p.height,target.low,target.high),shotX,shotHeight:p.height,radius:p.radius,
            sourceAction:d[p.owner+'Action'],pose:d[p.owner+'Pose']});
          return false;
        }
      }
      return p.x>=LEFT-30&&p.x<=RIGHT+30&&p.age<4;
    });
  }
  showHit(target,label,amount,flags={}){
    const d=this.duel;
    const hit={target,label,amount,duration:.78,left:.78};
    if(this.training&&target==='enemy'){hit.x=this.training.targetX;hit.height=this.training.targetHeight;}
    d[target+'Feedback']=hit;d.feedback=hit;
    this.onEvent({type:'wuxiaHit',target,label,amount,parried:!!flags.parried,counter:!!flags.counter});
  }
  resolveHit(hit){
    const {side,id,facing,airborne}=hit;
    const d=this.duel,target=rivalOf(side),spec=WUXIA_MOVES[id];
    const hpKey=target==='hero'?'hp':'enemyHp';
    if(d.outcome||d[hpKey]===0||d[target+'Safe']>0)return;
    const blocker=target==='hero'?d.guarding:d.enemyGuarding;
    const blocked=blocker&&d[target+'Facing']===-facing&&!spec.guardBreak;
    const parried=blocked&&target==='hero'&&d.guardAge<=.24;
    const damage=blocked?(parried||target==='enemy'?0:Math.min(3,Math.ceil(spec.damage/6))):spec.damage;
    const actual=Math.min(d[hpKey],damage);
    const counter=side==='hero'&&!blocked&&d.enemyPose==='recover';
    d[hpKey]-=actual;this.health=d.hp;
    if(actual>0&&d[hpKey]===0){
      const endpoint=this.body(target),source=hit.sourceAction;
      const action=source?{...source}:null;
      if(action&&!hit.projectile)action.age=clamp(action.age,action.startup,action.startup+spec.active-1e-6);
      d.finishingHits[target]={
        side,move:id,facing,projectile:!!hit.projectile,
        x:hit.x??endpoint.x,height:hit.height??(endpoint.low+endpoint.high)/2,
        action,pose:hit.pose??d[side+'Pose'],
      };
      if(hit.projectile)Object.assign(d.finishingHits[target],{shotX:hit.shotX,shotHeight:hit.shotHeight,radius:hit.radius});
    }
    let label=blocked?(parried?'받아내기':'방어'):airborne?'공중 '+spec.name:spec.name;
    if(!blocked&&blocker&&spec.guardBreak)label='방어 격파';
    if(counter)d.countersLanded++;
    this.showHit(target,label,actual,{parried,counter});
    if(blocked){
      if(parried)d.heroSafe=.18;
      return;
    }
    d[target+'Flash']=.18;
    d[target+'Safe']=target==='hero'?.48:.18;
    if(d[hpKey]>0)d[target+'X']=clamp(d[target+'X']+facing*(spec.guardBreak?9:4),LEFT,RIGHT);
    // Enemy tells run to completion through light hits. Breaking a braced enemy
    // interrupts the attack; on recovery the next tell starts independently.
    if(target==='hero'||!d.enemyAction||(spec.guardBreak&&blocker)){
      d[target+'Hurt']=target==='hero'?.28:.24;
      d[target+'Action']=null;d[target+'Move']='';d[target+'Pose']='hurt';
      if(target==='hero')d.jumpQueued=false;
      if(target==='enemy'){
        d.enemyGuarding=false;d.telegraph='';
        if(spec.guardBreak&&blocker)d.brainLeft=.18;
      }
    }
  }
  updateTarget(dt){
    const t=this.training,d=this.duel;t.age+=dt;
    if(t.skill==='kick'){
      t.targetX=224+Math.sin(t.age*2.5)*31;t.targetHeight=34+4*(1-Math.cos(t.age*5));
    }else if(t.skill==='wave'){
      t.targetX=(t.progress?308:226)+Math.sin(t.age*1.7)*11;t.targetHeight=37+Math.sin(t.age*3)*3;
    }else if(t.skill==='rise'){
      t.targetX=226;t.targetHeight=79;
      t.ringLeft-=dt;
      if(t.ringLeft<=0){this.spawnRing(288);t.ringLeft=1.85;}
    }else{
      t.targetX=238;t.targetHeight=45;t.guarded=(t.age%2.65)<1.65;
    }
    d.enemyX=t.targetX;d.enemyGuarding=t.guarded;d.enemyPose=t.guarded?'guard':'idle';
  }
  spawnRing(x){
    this.duel.projectiles.push({owner:'enemy',move:'trainingRing',x,height:9,radius:8,facing:-1,speed:139,age:0});
  }
  trainingHit(hit){
    const t=this.training,d=this.duel;
    if(hit.side!=='hero'||t.completeLeft)return;
    if(hit.id!==t.skill){this.showHit('enemy',t.guarded?'막힘':'배울 기술을 써요',0);return;}
    if(t.skill==='break'&&!t.guarded){this.showHit('enemy','방패가 닫힐 때',0);return;}
    if(t.skill==='wave'&&!hit.projectile)return;
    if(t.skill==='rise'){
      if(d.heroHeight<=0||!d.riseFlight)return;
      t.bellTouched=true;
      if(!t.clearedWave){this.showHit('enemy','종이 울려요',0);return;}
    }
    this.completeRep();
  }
  completeRep(){
    const t=this.training;
    if(t.completeLeft)return;
    t.progress++;
    t.lastRepAt=t.age;
    this.showHit('enemy',t.skill==='break'?'방패 격파':'명중',WUXIA_MOVES[t.skill].damage);
    if(t.progress>=t.required){
      t.completeLeft=.8;this.say(WUXIA_MOVES[t.skill].name+' 수련 성공!',.8);
    }else this.updateTarget(0);
  }
  finishTraining(){
    const t=this.training,teacher=this.currentChapter.spots[0];
    this.learnedSkills.add(t.skill);
    this.award(this.room*2+1,teacher.x,teacher.y);
    this.step=1;this.phase='explore';this.training=null;this.duel=null;this.guardHeld=false;
    this.say(WUXIA_MOVES[t.skill].name+' 수련을 마쳤어요. '+this.currentChapter.enemyName+'에게 가요.',1.9);
  }
  endExchange(){
    const d=this.duel;
    if(d.outcome)return;
    d.outcome=d.hp===0?(d.enemyHp===0?'draw':'lost'):'won';
    d.outcomeAge=0;d.outcomeLeft=d.outcomeDuration;d.fallAge=0;d.hitstop=true;d.telegraph='';
    d.knockdown={hero:d.hp===0?fallingFighter(d,'hero'):null,enemy:d.enemyHp===0?fallingFighter(d,'enemy'):null};
    if(d.outcome==='draw')makeRoomForDraw(d.knockdown.hero,d.knockdown.enemy);
    this.cancelAction();this.queuedMove=null;d.enemyGuarding=false;d.projectiles=[];
    for(const side of ['hero','enemy']){
      const landedHit=d.finishingHits[rivalOf(side)];
      if(d.knockdown[side]&&!(d.outcome==='draw'&&landedHit)){
        d[side+'Action']=null;d[side+'Move']='';d[side+'Pose']='hurt';
      }else if(landedHit){
        d[side+'Action']=landedHit.action?{...landedHit.action}:null;
        d[side+'Move']=landedHit.action?.id??'';
        d[side+'Pose']=landedHit.pose;
      }
    }
    this.say(d.outcome==='won'?'대련에서 이겼어요!':d.outcome==='draw'?'동시에 쓰러졌어요. 다시 겨뤄요.':'대련을 마쳤어요.',d.outcomeDuration);
  }
  animateOutcome(dt){
    const d=this.duel;
    d.outcomeAge=Math.min(d.outcomeDuration,d.outcomeAge+dt);
    d.outcomeLeft=d.outcomeDuration-d.outcomeAge;
    d.hitstop=d.outcomeAge<HITSTOP-1e-9;
    const next=fallClock(d.outcomeAge),visualDt=next-d.fallAge;
    d.fallAge=next;
    if(!visualDt&&d.hitstop)return;
    for(const hit of [d.heroFeedback,d.enemyFeedback])if(hit)hit.left=Math.max(0,hit.left-visualDt);
    for(const side of ['hero','enemy']){
      const fall=d.knockdown[side];
      if(!fall){
        this.moveAir(side,visualDt);
        const action=d[side+'Action'];
        if(action){
          const spec=WUXIA_MOVES[action.id],activeEnd=action.startup+spec.active;
          action.age+=visualDt;
          if(action.age<activeEnd+spec.recovery){
            d[side+'Pose']=action.age<action.startup?'windup':action.age<activeEnd?'strike':'recover';
            continue;
          }
          d[side+'Action']=null;d[side+'Move']='';
        }
        d[side+'Pose']=d[side+'Height']>0?'jump':'idle';
        continue;
      }
      if(fall.landed)continue;
      d[side+'Action']=null;d[side+'Move']='';d[side+'Pose']='fall';
      const t=d.fallAge;
      fall.progress=Math.min(1,t/fall.duration);
      d[side+'X']=fallX(fall,t);
      d[side+'Height']=t>=fall.impactTime?0:Math.max(0,fall.fromHeight+fall.velocity*t-.5*FALL_GRAVITY*t*t);
      d[side+'Velocity']=t>=fall.impactTime?0:fall.velocity-FALL_GRAVITY*t;
      fall.landed=fall.progress===1&&d[side+'Height']===0;
      if(fall.landed)d[side+'Pose']='down';
    }
    if(d.outcomeLeft<=1e-8)this.finishExchange();
  }
  finishExchange(){
    const d=this.duel;
    if(this.phase!=='duel'||!d?.outcome)return;
    if(d.outcome==='draw'){this.beginDuelIntro();return;}
    if(d.outcome==='lost'){this.finish(false);return;}
    const spot=this.currentChapter.spots.at(-1);
    if(this.room===WUXIA_CHAPTERS.length-1){
      this.beginEnding();
      this.award(9,spot.x,spot.y);
      this.onEvent({type:'wuxiaEnding'});
      return;
    }
    this.award(this.room*2+2,spot.x,spot.y);
    if(this.ended)return;
    this.room++;this.step=this.currentChapter.teacher?0:1;
    this.duel=null;this.guardHeld=false;this.phase='explore';this.transitionLeft=.25;this.queuedMove=null;
    Object.assign(this.player,this.currentChapter.spawn,{dir:'up',moving:false});
    this.onEvent({type:'fieldRoom',room:this.room});
    this.say(this.currentChapter.name+'에 도착했어요.',1.5);
  }
  beginEnding(age=0){
    this.phase='ending';
    this.ending={age:clamp(age,0,WUXIA.endingDuration),duration:WUXIA.endingDuration};
    this.duel=null;this.training=null;this.guardHeld=false;this.queuedMove=null;
    this.player.moving=false;this.messageLeft=0;
  }
  finish(survived=true){
    // FieldGame's ninth-card award normally ends the run immediately. The
    // boss has already earned that card, but its ending still has to play.
    if(this.phase!=='ending')super.finish(survived);
  }
  completeEnding(){
    if(this.phase!=='ending'||this.ended)return false;
    this.ending.age=this.ending.duration;
    super.finish(true);
    return true;
  }
  tick(dt){
    if(this.phase==='explore'&&this.canMove&&this.target?.kind==='duelist'&&this.nearTarget){
      this.beginDuelIntro();
      return;
    }
    const d=this.duel;
    if(!d||this.ended)return;
    if(d.outcome){this.animateOutcome(dt);return;}
    for(const hit of [d.heroFeedback,d.enemyFeedback])if(hit)hit.left=Math.max(0,hit.left-dt);
    if(this.training?.completeLeft){this.training.completeLeft-=dt;if(this.training.completeLeft<=0)this.finishTraining();return;}
    d.time+=dt;
    for(const s of ['hero','enemy']){
      for(const key of ['Hurt','Safe','Flash'])d[s+key]=Math.max(0,d[s+key]-dt);
      this.moveAir(s,dt);
    }
    const previousEnemyAction=d.enemyAction;
    if(this.training)this.updateTarget(dt);else this.enemyBrain(dt);
    this.separate();
    const contacts=[];
    this.advanceMove('hero',dt,contacts);
    this.advanceMove('enemy',this.combatSlice&&!previousEnemyAction?0:dt,contacts);
    this.stepShots(dt,contacts);
    if(this.training){
      for(const hit of contacts)this.trainingHit(hit);
      const t=this.training;
      if(t.skill==='rise'&&t.bellTouched&&t.clearedWave&&!t.completeLeft)this.completeRep();
    }else{
      // The slice contains only contacts at the earliest instant. Apply the
      // whole simultaneous group, then end a KO before considering later hits.
      for(const hit of contacts)this.resolveHit(hit);
      if(d.hp===0||d.enemyHp===0)this.endExchange();
      else this.separate();
    }
  }
  restoreResult(record){
    super.restoreResult(record);
    this.room=clamp(record.room??0,0,4);
    this.health=clamp(record.health??100,0,100);
    this.flashes=0;
    this.learnedSkills=new Set(WUXIA_CHAPTERS.slice(0,4).filter((c,i)=>this.clueSources.has(i*2+1)).map(c=>c.skill));
    this.step=this.currentChapter.teacher&&!this.learnedSkills.has(this.currentChapter.skill)?0:1;
    this.training=null;this.duel=null;
    this.ending=this.room===WUXIA_CHAPTERS.length-1&&record.survived===true&&this.clueSources.has(9)?
      {age:WUXIA.endingDuration,duration:WUXIA.endingDuration}:null;
  }
  restoreEnding(record){
    if(record?.phase!=='ending'||record.room!==WUXIA_CHAPTERS.length-1||!restoreSources(record).has(9))return false;
    this.restoreResult(record);
    this.ended=false;
    this.beginEnding(Number.isFinite(record.endingAge)?record.endingAge:0);
    return true;
  }
}
