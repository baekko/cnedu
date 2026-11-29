import {FieldGame} from './field-base.js';

export const MARKET=Object.freeze({
 duration:120,
 flashes:0,
 answer:'저울',
 hints:['가게에서 물건의 무게를 잴 때 쓰는 도구예요.','그림 속 물건은 저울이에요.'],
});

const west=[24,238],east=[358,238],leftCrossing=[112,238],rightCrossing=[278,238];
const leftEntrance=[112,446],rightEntrance=[278,446],leftStall=[112,88],rightStall=[278,88];
export const MARKET_ROADS=Object.freeze([[west,east],[leftStall,leftEntrance],[rightStall,rightEntrance]]);
export const MARKET_JUNCTIONS=Object.freeze([leftCrossing,rightCrossing].map(([x,y])=>({x,y})));
export const MARKET_STALLS=Object.freeze({
 vegetable:{x:112,y:88,name:'채소 가게',color:'#699467'},
 fish:{x:278,y:88,name:'생선 가게',color:'#6594b0'},
 ricecake:{x:358,y:238,name:'떡집',color:'#c37963'},
});

const WAVE_LABELS=['첫 교차로','이어진 교차로','붐비는 하역장'];
// Every shared road runs in just one direction, including the approaches to a shared stall.
const WAVES=[
 [
  {kind:'vegetable',route:[leftEntrance,leftCrossing,leftStall],speed:42,arrival:0,unloadSeconds:1.8},
  {kind:'ricecake',route:[west,leftCrossing,rightCrossing,east],speed:43,arrival:2.88,unloadSeconds:2.2},
  {kind:'fish',route:[rightEntrance,rightCrossing,rightStall],speed:40,arrival:9,holdOnArrival:true,unloadSeconds:2.1},
 ],
 [
  {kind:'vegetable',route:[west,leftCrossing,leftStall],speed:42,arrival:0,holdOnArrival:true,unloadSeconds:2.8},
  {kind:'ricecake',route:[leftEntrance,leftCrossing,rightCrossing,east],speed:38,arrival:1.3,unloadSeconds:3.1},
  {kind:'fish',route:[rightEntrance,rightCrossing,rightStall],speed:43,arrival:6.25,unloadSeconds:2.5},
 ],
 [
  {kind:'ricecake',route:[west,leftCrossing,rightCrossing,east],speed:40,arrival:0,unloadSeconds:5},
  {kind:'fish',route:[leftEntrance,leftCrossing,rightCrossing,rightStall],speed:43,arrival:1.2,holdOnArrival:true,unloadSeconds:2.7},
  {kind:'ricecake',route:[rightEntrance,rightCrossing,east],speed:47,arrival:4.5,unloadSeconds:4},
 ],
];

const CART_SPACING=38,HIT_RADIUS=25;
const JUNCTION_ENTRY=46,JUNCTION_EXIT=37;
const BLOCK_SECONDS=2,WAVE_DELAY=1.55;
const visible=cart=>cart.state!=='incoming'&&cart.state!=='delivered';
const selectable=cart=>visible(cart)&&cart.state!=='unloading';
const controllable=cart=>cart.state==='moving'||cart.state==='held';
const heading=([x,y],[nx,ny])=>Math.atan2(ny-y,nx-x);

function createCart(spec,id){
 const {route}=spec;
 const lengths=[0];
 for(let i=1;i<route.length;i++){
  const [x,y]=route[i],[px,py]=route[i-1];
  lengths.push(lengths[i-1]+Math.hypot(x-px,y-py));
 }
 const junctions=MARKET_JUNCTIONS.flatMap(({x,y},index)=>{
  const pointIndex=route.findIndex(point=>point[0]===x&&point[1]===y);
  return pointIndex<0?[]:[{index,distance:lengths[pointIndex]}];
 });
 const [[x,y],next]=route;
 return {...spec,id,x,y,angle:heading(route[0],next),lengths,junctions,progress:0,waypoint:1,
  state:spec.arrival>0?'incoming':spec.holdOnArrival?'held':'moving',blockedLeft:0,unloadLeft:0};
}

export class MarketGame extends FieldGame{
 constructor({onEvent}={}){
  super(MARKET.duration,onEvent);
  this.flashes=MARKET.flashes;
  this.startRound(0);
 }
 get roundLabel(){return WAVE_LABELS[this.room];}
 get finishedRound(){return this.carts.filter(cart=>cart.state==='delivered').length;}
 get waveDelay(){return this.nextWaveAt===null?0:Math.max(0,this.nextWaveAt-this.elapsed);}
 get selected(){
  return this.carts.find(cart=>cart.id===this.selectedId&&selectable(cart))||
   this.carts.find(controllable)||this.carts.find(selectable)||null;
 }
 get canMove(){return false;}
 get canAct(){return !this.ended&&this.selected!==null&&controllable(this.selected);}
 get actionLabel(){return this.selected?.state==='held'?'출발':'멈춤';}
 get prompt(){return this.messageLeft>0?this.message:'';}
 get statusDescription(){
  const selected=this.selected;
  const state=selected?.state==='moving'?'이동 중':selected?.state==='blocked'?'길이 막힌 상태':'대기 중';
  return `${this.room+1}구간. 수레 ${this.banked.size}/9대 도착.${selected?' '+MARKET_STALLS[selected.kind].name+' 수레 '+state+'.':''}`;
 }
 move(){}
 flash(){return false;}

 startRound(index){
  if(this.ended||!WAVES[index])return false;
  this.room=index;
  this.carts=WAVES[index].map((spec,i)=>createCart(spec,index*3+i+1));
  this.waveStartedAt=this.elapsed;
  this.nextWaveAt=null;
  this.selectedId=null;
  this.cancelAction();
  if(index>0)this.say(`다음 골목 · ${this.roundLabel}`,1.8);
  return true;
 }

 cartAt(x,y){
  if(this.ended||!Number.isFinite(x)||!Number.isFinite(y))return null;
  let hit=null,best=HIT_RADIUS;
  for(const cart of this.carts){
   if(!selectable(cart))continue;
   const distance=Math.hypot(cart.x-x,cart.y-y);
   if(distance>best)continue;
   hit=cart;best=distance;
  }
  return hit;
 }
 selectAt(x,y){
  const cart=this.cartAt(x,y);
  if(cart)this.selectedId=cart.id;
  return cart;
 }
 selectByOffset(delta){
  if(this.ended||!delta)return false;
  const available=this.carts.filter(selectable);
  if(!available.length)return false;
  const current=available.indexOf(this.selected);
  this.selectedId=available[(current+Math.sign(delta)+available.length)%available.length].id;
  return true;
 }
 toggleCart(id){
  if(this.ended)return false;
  const cart=this.carts.find(c=>c.id===id&&selectable(c));
  if(!cart)return false;
  this.selectedId=id;
  if(!controllable(cart))return false;
  cart.state=cart.state==='moving'?'held':'moving';
  return true;
 }
 act(){return this.canAct&&this.toggleCart(this.selected.id);}
 beginAction(){
  this.pressing=this.canAct?this.selected.id:null;
  return this.pressing!==null;
 }
 releaseAction(){
  const id=this.pressing;
  this.cancelAction();
  return id!==null&&this.toggleCart(id);
 }
 cancelAction(){this.pressing=null;}

 tick(dt){
  if(this.nextWaveAt!==null&&this.elapsed+1e-8>=this.nextWaveAt)this.startRound(this.room+1);
  for(const cart of this.carts){
   if(this.ended)break;
   this.updateCart(cart,dt);
  }
 }
 updateCart(cart,dt){
  if(cart.state==='incoming'){
   if(this.elapsed-this.waveStartedAt+1e-8>=cart.arrival)cart.state=cart.holdOnArrival?'held':'moving';
   return;
  }
  if(cart.state==='blocked'){
   cart.blockedLeft=Math.max(0,cart.blockedLeft-dt);
   if(cart.blockedLeft<=1e-8){
    cart.blockedLeft=0;
    cart.state='held';
   }
   return;
  }
  if(cart.state==='unloading'){
   cart.unloadLeft=Math.max(0,cart.unloadLeft-dt);
   if(cart.unloadLeft<=1e-8)this.deliverCart(cart);
   return;
  }
  if(cart.state!=='moving')return;
  this.advanceCart(cart,dt);
 }

 advanceCart(cart,dt){
  const {route,lengths}=cart;
  const end=lengths.at(-1);
  const progress=Math.min(end,cart.progress+cart.speed*dt);
  let waypoint=cart.waypoint;
  while(waypoint<route.length-1&&progress>=lengths[waypoint])waypoint++;
  const start=lengths[waypoint-1];
  const fraction=(progress-start)/(lengths[waypoint]-start);
  const [x,y]=route[waypoint-1],[nx,ny]=route[waypoint];
  const nextX=x+(nx-x)*fraction,nextY=y+(ny-y)*fraction;
  if(this.wouldBlock(cart,progress,nextX,nextY)){
   cart.state='blocked';
   cart.blockedLeft=BLOCK_SECONDS;
   this.say('길이 막혔어요. 2초 뒤 빈 길을 보고 다시 출발시켜요.',2.7);
   this.onEvent({type:'marketBlocked',cartId:cart.id});
   return;
  }
  Object.assign(cart,{progress,waypoint,x:nextX,y:nextY,angle:heading(route[waypoint-1],route[waypoint])});
  if(progress>=end){
   cart.state='unloading';
   cart.unloadLeft=cart.unloadSeconds;
  }
 }

 wouldBlock(cart,progress,x,y){
  return this.carts.some(other=>{
   if(other===cart||!visible(other))return false;
   // Reserve the junction before entering, so a waiting cart stays clear of crossing traffic.
   const entering=cart.junctions.find(({distance})=>cart.progress<distance-JUNCTION_ENTRY&&progress>=distance-JUNCTION_ENTRY);
   if(entering&&other.junctions.some(({index,distance})=>index===entering.index&&
    other.progress>=distance-JUNCTION_ENTRY&&other.progress<distance+JUNCTION_EXIT))return true;
   const nextDistance=Math.hypot(x-other.x,y-other.y);
   return nextDistance<CART_SPACING&&nextDistance<Math.hypot(cart.x-other.x,cart.y-other.y)-1e-8;
  });
 }
 deliverCart(cart){
  cart.state='delivered';
  this.award(cart.id,cart.x,cart.y);
  if(!this.ended&&this.finishedRound===this.carts.length&&this.room<WAVES.length-1){
   this.nextWaveAt=this.elapsed+WAVE_DELAY;
   this.say('세 대가 모두 도착했어요!',WAVE_DELAY);
  }
 }

 restoreResult(record){
  this.startRound(record.room||0);
  super.restoreResult(record);
  for(const cart of this.carts){
   cart.state=this.clueSources.has(cart.id)?'delivered':cart.state==='incoming'?'incoming':'held';
  }
 }
}
