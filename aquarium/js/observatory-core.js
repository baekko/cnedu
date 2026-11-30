import {FieldGame} from './field-base.js';
import {LEGACY_SKY_TARGET_IDS,SKY_CHARTS,SKY_FIGURES} from './observatory-charts.js';
import {SKY_LAYOUTS_40} from './observatory-layouts.js';

export const OBSERVATORY=Object.freeze({
 duration:120,
 intro:2.1,
 flashes:3,
 wideSeconds:10,
 wideRadius:1.24,
 missLockSeconds:5,
 answer:'망원경',
 hints:['멀리 있는 별을 가까이 보이게 해 주는 관측 도구예요.','그림 속 도구의 이름은 ‘망원경’이에요.'],
});

export const OBSERVATORY_LENS=Object.freeze({x:195,y:252,radius:174,worldRadius:.44,aimRadius:.11,strokeRadius:.032});
export const OBSERVATORY_SKY=Object.freeze({halfWidth:1.85,halfHeight:1.48});
const FIGURE_COUNT=SKY_FIGURES.length,OLD_FIGURE_COUNT=20,GOAL_COUNT=9;
const PAN_SPEED=1.04;
const figuresById=new Map(SKY_FIGURES.map(figure=>[figure.id,figure]));
const figureIds=[...figuresById.keys()];

function drawDistinct(values,count,random){
 const deck=[...values];
 for(let i=0;i<count;i++){
  const j=i+Math.floor(random()*(deck.length-i));
  [deck[i],deck[j]]=[deck[j],deck[i]];
 }
 return deck.slice(0,count);
}
function validGoals(goals,count){
 return goals.length===GOAL_COUNT&&new Set(goals).size===GOAL_COUNT&&goals.every(i=>Number.isInteger(i)&&i>=0&&i<count);
}
function planRandom(chart,goals){
 let state=chart+1;
 for(const slot of goals)state=(Math.imul(state,31)+slot)>>>0;
 return ()=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return state/4294967296;
 };
}
function upgradeLegacyPlan(chart,oldGoals){
 if(!validGoals(oldGoals,OLD_FIGURE_COUNT))return null;
 const oldFigures=oldGoals.map(i=>LEGACY_SKY_TARGET_IDS[chart][i]);
 const random=planRandom(chart,oldGoals);
 const available=drawDistinct(figureIds.filter(id=>!oldFigures.includes(id)),OLD_FIGURE_COUNT,random);
 const goals=drawDistinct(SKY_CHARTS[chart].slots.map((_,i)=>i),GOAL_COUNT,random);
 const bySlot=new Map(goals.map((slot,i)=>{
  const oldId=oldFigures[i];
  return [slot,figuresById.has(oldId)?oldId:available.pop()];
 }));
 const figures=SKY_CHARTS[chart].slots.map((_,i)=>bySlot.get(i)??available.pop());
 return [chart,...figures,...goals];
}
export function normalizeObservatoryPlan(plan){
 if(!Array.isArray(plan)||!Number.isInteger(plan[0])||!SKY_CHARTS[plan[0]])return null;
 if(plan.length===1+GOAL_COUNT){
  const legacy=upgradeLegacyPlan(plan[0],plan.slice(1));
  return legacy?normalizeObservatoryPlan(legacy):null;
 }
 const count=plan.length-1-GOAL_COUNT;
 if(count!==FIGURE_COUNT&&count!==OLD_FIGURE_COUNT)return null;
 const [chart]=plan;
 const figures=plan.slice(1,1+count),goals=plan.slice(1+count);
 if(new Set(figures).size!==count||!figures.every(id=>figuresById.has(id))||!validGoals(goals,count))return null;
 if(count===FIGURE_COUNT)return [...plan];
 // Keep the sequence of targets from older results when filling the larger layout.
 const expanded=drawDistinct(figureIds,FIGURE_COUNT,planRandom(chart,goals));
 return [chart,...expanded,...goals.map(slot=>expanded.indexOf(figures[slot]))];
}

export function chooseObservatoryPlan(random=Math.random){
 const chart=Math.floor(random()*SKY_CHARTS.length);
 const figures=drawDistinct(figureIds,FIGURE_COUNT,random);
 const goals=drawDistinct(SKY_LAYOUTS_40[chart].map((_,i)=>i),GOAL_COUNT,random);
 return [chart,...figures,...goals];
}
function makeChart(plan){
 const template=SKY_CHARTS[plan[0]];
 const targets=SKY_LAYOUTS_40[plan[0]].map(([x,y],i)=>{
  const {id,name,lines,stars}=figuresById.get(plan[i+1]);
  return {
   id,name,x,y,radius:Math.max(...stars.map(([a,b])=>Math.hypot(a,b))),
   lines:lines.map(segment=>segment.map(([a,b])=>[x+a,y+b])),
   stars:stars.map(([a,b,mag])=>[x+a,y+b,mag]),
  };
 });
 return {label:template.label,stars:template.stars,targets};
}
function distanceToLine(x,y,[[ax,ay],[bx,by]]){
 const dx=bx-ax,dy=by-ay,lengthSquared=dx*dx+dy*dy;
 const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/lengthSquared));
 return Math.hypot(x-ax-dx*t,y-ay-dy*t);
}

export class ObservatoryGame extends FieldGame{
 constructor({onEvent,characterId='haru',runPlan}={}){
  super(OBSERVATORY.duration,onEvent);
  this.flashes=OBSERVATORY.flashes;
  this.characterId=characterId;
  this.runPlan=normalizeObservatoryPlan(runPlan)||chooseObservatoryPlan();
  this.chart=makeChart(this.runPlan);
  this.order=this.runPlan.slice(1+FIGURE_COUNT).map(i=>this.chart.targets[i]);
  const start=this.chart.targets.reduce((nearest,figure)=>
   Math.hypot(figure.x,figure.y)<Math.hypot(nearest.x,nearest.y)?figure:nearest);
  this.camera={x:start.x,y:start.y};
  this.introRemaining=OBSERVATORY.intro;
  this.recordWait=0;
  this.observationLockUntil=0;
  this.lastRecord=null;
  this.wideLeft=0;
  this.pressing=false;
  this.phase='intro';
 }

 get intro(){return this.introRemaining>0;}
 get introProgress(){return 1-this.introRemaining/OBSERVATORY.intro;}
 get target(){return this.order[this.banked.size]||null;}
 get observationLockLeft(){
  const left=this.observationLockUntil-this.elapsed;
  return !this.ended&&left>1e-8?left:0;
 }
 get observationLockSeconds(){return Math.ceil(Math.max(0,this.observationLockLeft-1e-8));}
 get canMove(){return !this.ended&&!this.intro&&this.observationLockLeft===0;}
 get canAct(){return this.canMove&&this.recordWait<=0;}
 get canUseWide(){return this.canMove&&this.flashes>0&&this.wideLeft<=1e-8;}
 get worldRadius(){
  const blend=Math.min(1,this.wideLeft/.28,(OBSERVATORY.wideSeconds-this.wideLeft)/.24);
  const zoom=blend*blend*(3-2*blend);
  return OBSERVATORY_LENS.worldRadius+(OBSERVATORY.wideRadius-OBSERVATORY_LENS.worldRadius)*zoom;
 }
 get candidate(){
  const {x,y}=this.camera;
  const scale=this.worldRadius/OBSERVATORY_LENS.worldRadius;
  // Wide viewing zooms out without letting the cursor pick distant figures.
  const centerRadius=Math.min(.17,OBSERVATORY_LENS.aimRadius*scale);
  const strokeRadius=Math.min(.052,OBSERVATORY_LENS.strokeRadius*scale);
  let centered=null,nearestCenter=centerRadius,hit=null,nearestLine=strokeRadius;
  for(const figure of this.chart.targets){
   const distance=Math.hypot(figure.x-x,figure.y-y);
   if(distance<=nearestCenter){centered=figure;nearestCenter=distance;}
   if(distance>figure.radius+strokeRadius)continue;
   for(const line of figure.lines){
    const gap=distanceToLine(x,y,line);
    if(gap<=nearestLine){hit=figure;nearestLine=gap;}
   }
  }
  return hit||centered;
 }
 get canRecord(){return this.canAct&&!!this.candidate;}
 get actionLabel(){return '기록';}
 get statusDescription(){return this.target?'목표 '+this.target.name+' · 관측 '+this.banked.size+'/9':'관측 9/9';}
 get prompt(){
  if(this.observationLockLeft>0)return `잘못 기록했어요. 관측 제한 ${this.observationLockSeconds}초`;
  return this.messageLeft>0?this.message:'';
 }

 // Keep both axes inside the playable sky while allowing independent diagonal panning.
 shift(dx,dy){
  const {halfWidth,halfHeight}=OBSERVATORY_SKY;
  this.camera.x=Math.max(-halfWidth,Math.min(halfWidth,this.camera.x+dx));
  this.camera.y=Math.max(-halfHeight,Math.min(halfHeight,this.camera.y+dy));
 }
 pan(dx,dy){
  if(!this.canMove||!Number.isFinite(dx)||!Number.isFinite(dy))return;
  const units=this.worldRadius/OBSERVATORY_LENS.radius;
  this.shift(-dx*390*units,-dy*500*units);
 }
 move(dt,input){
  // Only the part of this simulation step after the lock can move the lens.
  dt=Math.min(dt,Math.max(0,this.elapsed-this.observationLockUntil));
  if(dt<=1e-8)return;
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
  this.wideLeft=Math.max(0,this.wideLeft-dt);
  if(this.lastRecord&&this.elapsed-this.lastRecord.elapsed>=.8)this.lastRecord=null;
 }
 flash(){
  if(!this.canUseWide)return false;
  this.flashes--;
  this.wideLeft=OBSERVATORY.wideSeconds;
  return true;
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
  if(!correct){
   this.observationLockUntil=this.elapsed+OBSERVATORY.missLockSeconds;
   this.queuedMove=null;
   this.cancelAction();
   this.onEvent({type:'observatoryMiss'});
   return false;
  }
  this.recordWait=.32;
  this.say(this.target.name+' 기록 완료',1.2);
  return this.award(this.banked.size+1,OBSERVATORY_LENS.x,OBSERVATORY_LENS.y);
 }
 restoreResult(record){
  super.restoreResult(record);
  this.introRemaining=0;
  this.observationLockUntil=0;
  this.wideLeft=0;
  this.room=0;
  const last=this.order[Math.max(0,this.banked.size-1)];
  if(last)Object.assign(this.camera,{x:last.x,y:last.y});
 }
}
