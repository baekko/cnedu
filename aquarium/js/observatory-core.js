import {FieldGame} from './field-base.js';
import {SKY_CHARTS} from './observatory-charts.js';

export const OBSERVATORY=Object.freeze({
 duration:120,
 intro:2.1,
 flashes:0,
 answer:'망원경',
 hints:['멀리 있는 별을 가까이 보이게 해 주는 관측 도구예요.','그림 속 도구의 이름은 ‘망원경’이에요.'],
});

export const OBSERVATORY_LENS=Object.freeze({x:195,y:252,radius:174,worldRadius:.44,aimRadius:.11});
const GOAL_COUNT=9;
const PAN_SPEED=.76;

export function normalizeObservatoryPlan(plan){
 if(!Array.isArray(plan)||plan.length!==GOAL_COUNT+1||!plan.every(Number.isInteger))return null;
 const [chart,...targets]=plan;
 if(!SKY_CHARTS[chart]||new Set(targets).size!==GOAL_COUNT||targets.some(i=>!SKY_CHARTS[chart].targets[i]))return null;
 return [...plan];
}

export function chooseObservatoryPlan(random=Math.random){
 const chart=Math.floor(random()*SKY_CHARTS.length);
 const targets=SKY_CHARTS[chart].targets.map((_,i)=>i);
 for(let i=0;i<GOAL_COUNT;i++){
  const j=i+Math.floor(random()*(targets.length-i));
  [targets[i],targets[j]]=[targets[j],targets[i]];
 }
 return [chart,...targets.slice(0,GOAL_COUNT)];
}

export class ObservatoryGame extends FieldGame{
 constructor({onEvent,characterId='haru',runPlan}={}){
  super(OBSERVATORY.duration,onEvent);
  this.flashes=OBSERVATORY.flashes;
  this.characterId=characterId;
  this.runPlan=normalizeObservatoryPlan(runPlan)||chooseObservatoryPlan();
  this.chart=SKY_CHARTS[this.runPlan[0]];
  this.order=this.runPlan.slice(1).map(i=>this.chart.targets[i]);
  this.camera={x:0,y:0};
  this.introRemaining=OBSERVATORY.intro;
  this.recordWait=0;
  this.lastRecord=null;
  this.pressing=false;
  this.phase='intro';
 }

 get intro(){return this.introRemaining>0;}
 get introProgress(){return 1-this.introRemaining/OBSERVATORY.intro;}
 get target(){return this.order[this.banked.size]||null;}
 get canMove(){return !this.ended&&!this.intro;}
 get canAct(){return this.canMove&&this.recordWait<=0;}
 get candidate(){
  let nearest=null,limit=OBSERVATORY_LENS.aimRadius;
  for(const figure of this.chart.targets){
   const distance=Math.hypot(figure.x-this.camera.x,figure.y-this.camera.y);
   if(distance<=limit){nearest=figure;limit=distance;}
  }
  return nearest;
 }
 get canRecord(){return this.canAct&&!!this.candidate;}
 get actionLabel(){return '기록';}
 get statusDescription(){return this.target?'목표 '+this.target.name+' · 관측 '+this.banked.size+'/9':'관측 9/9';}
 get prompt(){return this.messageLeft>0?this.message:'';}

 // Keep the viewing direction on the sky disk, including along its boundary.
 shift(dx,dy){
  const x=this.camera.x+dx,y=this.camera.y+dy,scale=Math.max(1,Math.hypot(x,y));
  this.camera.x=x/scale;
  this.camera.y=y/scale;
 }
 pan(dx,dy){
  if(!this.canMove||!Number.isFinite(dx)||!Number.isFinite(dy))return;
  const units=OBSERVATORY_LENS.worldRadius/OBSERVATORY_LENS.radius;
  this.shift(-dx*390*units,-dy*500*units);
 }
 move(dt,input){
  let x=Number(input.x)||0,y=Number(input.y)||0;
  if(this.queuedMove){
   x||=this.queuedMove.x;
   y||=this.queuedMove.y;
   this.queuedMove.left-=dt;
   if(this.queuedMove.left<=0)this.queuedMove=null;
  }
  const length=Math.max(1,Math.hypot(x,y));
  this.shift(x*dt*PAN_SPEED/length,y*dt*PAN_SPEED/length);
 }
 update(dt,input={}){
  if(this.ended||!Number.isFinite(dt)||dt<=0)return;
  if(this.intro){
   const transition=Math.min(this.introRemaining,dt);
   this.introRemaining-=transition;
   if(this.introRemaining<=1e-8){this.introRemaining=0;this.phase='observe';}
   dt-=transition;
  }
  super.update(dt,input);
 }
 tick(dt){
  this.recordWait=Math.max(0,this.recordWait-dt);
  if(this.lastRecord&&this.elapsed-this.lastRecord.elapsed>=.8)this.lastRecord=null;
 }
 beginAction(){
  this.pressing=this.canAct;
  return this.pressing;
 }
 releaseAction(){
  const started=this.pressing;
  this.cancelAction();
  return started&&this.act();
 }
 cancelAction(){this.pressing=false;}
 act(){
  if(!this.canAct||!this.target)return false;
  const aimed=this.candidate;
  const correct=aimed?.id===this.target.id;
  this.lastRecord={correct,elapsed:this.elapsed};
  this.recordWait=.32;
  if(!correct){
   this.say(aimed?'다른 별자리예요. 모양을 다시 살펴봐요.':'별자리 모양을 렌즈 중앙에 맞춰요.',1.45);
   this.onEvent({type:'observatoryMiss'});
   return false;
  }
  this.say(this.target.name+' 기록 완료',1.2);
  return this.award(this.banked.size+1,OBSERVATORY_LENS.x,OBSERVATORY_LENS.y);
 }
 restoreResult(record){
  super.restoreResult(record);
  this.introRemaining=0;
  this.room=0;
  const last=this.order[Math.max(0,this.banked.size-1)];
  if(last)Object.assign(this.camera,{x:last.x,y:last.y});
 }
}
