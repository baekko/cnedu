import test from 'node:test';
import assert from 'node:assert/strict';
import {RelayGame,FINISH,normalizeRelayPlan} from '../js/relay-core.js';
import {ArcadeRuns,arcadePlaces} from '../js/arcade-run.js';
import {SCORE_KEY,ExpeditionScores} from '../js/expedition-score.js';
import {CLUE_ORDER} from '../js/clue-order.js';

function complete(runPlan,rate,threshold=105) {
  const events=[];
  const g=new RelayGame({runPlan,onEvent:event=>events.push(event)});
  let frames=0;
  while(!g.ended && ++frames<rate*85) {
    const o=g.nextObstacle, d=o?.x-g.distance;
    g.setDuck(o?.type==='branch'&&d<=85);
    if((g.inStation && g.station.x-g.distance<60) || (o && o.type!=='branch' && d<=threshold && d>=threshold-18))g.jump();
    g.update(1/rate);
  }
  g.update(2);
  assert.ok(g.delivered&&g.ended);
  assert.equal(g.distance,FINISH);
  assert.equal(g.coat,3);
  assert.equal(g.hits,0);
  assert.equal(g.flashes,2);
  assert.equal(events.filter(e=>e.type==='end').length,1);
  assert.equal(events.filter(e=>e.type==='relaySwap').length,3);
  assert.deepEqual(events.filter(e=>e.type==='card').map(e=>e.id),CLUE_ORDER);
  assert.equal(g.obstacles.filter(o=>o.passed).length,22);
}
test('relay: all 625 combinations allow nine recoverable seals and a single clean arrival',()=>{
  for(let n=0;n<625;n++){
    const plan=[0,1,2,3].map(i=>Math.floor(n/5**i)%5);
    complete(plan,30);
  }
});
test('relay: clearances survive early and late taps across different frame rates',()=>{
  for(const fps of [20,30,60,120])for(const x of [87,105,133])complete([2,4,3,2],fps,x);
  for(const invalid of [[1,,3,2],[0,2,4,5],[1,2,3],['0',0,0,0],null])assert.equal(normalizeRelayPlan(invalid),null);
});
test('relay: hit costs once, holding duck does not bypass logs, exhaustion keeps prior rewards',()=>{
  const g=new RelayGame({runPlan:[0,0,0,0]});
  assert.equal(g.flash(),false);
  g.update((g.obstacles[0].x-103)/g.speed);
  assert.ok(g.jump());
  assert.equal(g.jump(),false);
  g.update(1.25);
  assert.equal(g.banked.size,1);
  g.update(2);
  assert.equal(g.hits,1);
  assert.equal(g.banked.size,1);
  g.setDuck(true);
  g.update(2.4);
  assert.equal(g.hits,2);
  g.cancelAction();
  assert.ok(!g.duckHeld);
  g.update(45);
  assert.equal(g.stamina,0);
  assert.equal(g.ended,true);
  assert.equal(g.delivered,false);
  assert.equal(g.banked.size,1);
  assert.ok(!g.jump()&&!g.flash());
});
test('relay: carrots are capped and cannot be spent during the exchange',()=>{
  const g=new RelayGame();
  g.stamina=15;
  const slow=g.speed;
  assert.ok(g.flash());
  assert.equal(g.stamina,50);
  assert.ok(g.speed>slow);
  g.distance=g.station.x;
  assert.ok(g.jump());
  assert.equal(g.flash(),false);
  assert.equal(g.jump(),false);
  g.update(.78);
  assert.ok(g.stamina>99);
  g.stamina=80;assert.ok(g.flash());
  assert.equal(g.stamina,100);
  g.stamina=35;
  assert.equal(g.flash(),false);
  assert.equal(g.flashes,0);
});
test('relay: never crossing a post on a new horse cannot finish the course without carrots',()=>{
  const g=new RelayGame();
  while(!g.ended&&g.elapsed<80){
    const o=g.nextObstacle,d=o?.x-g.distance;
    g.setDuck(o?.type==='branch'&&d<=85);
    if(o&&o.type!=='branch'&&d<=108&&d>92)g.jump();
    g.update(1/60);
  }
  assert.equal(g.hits,0);
  assert.equal(g.delivered,false);
  assert.equal(g.stamina,0);
  assert.equal(g.coat,0);
});
function oldRun(games,active=null){
  const data=new Map();
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const places=arcadePlaces().map(x=>x.id==='relay'?'palace':x.id);
  const run={id:'old',player:{name:'test',character:'haru'},places,games,active};
  storage.setItem('ptb_aquarium_arcade_v1',JSON.stringify({version:1,run,records:[]}));
  return {storage,arcade:new ArcadeRuns(storage,{createId:()=> 'new'})};
}
test('relay: unfinished palace slot replaced without awarding its coins, finished slot archived',()=>{
  const {arcade}=oldRun({wuxia:{coins:8}},{place:'palace',coins:4});
  assert.equal(arcade.run.places.at(-1),'relay');
  assert.equal(arcade.run.active,null);
  assert.equal(arcade.total,8);
  assert.ok(arcade.canPlay('relay'));
  const old=oldRun({palace:{coins:6,abandoned:false}});
  assert.equal(old.arcade.total,6);
  assert.equal(old.arcade.run.places.at(-1),'palace');
  assert.ok(!old.arcade.canPlay('palace'));
  assert.ok(!old.arcade.canPlay('relay'));
  old.arcade.start({character:'haru',name:'test'});
  assert.equal(old.arcade.run.places.at(-1),'relay');
  assert.equal(old.arcade.run.places.length,31);
  assert.equal(old.arcade.total,0);
  old.storage.setItem(SCORE_KEY,JSON.stringify({stages:{palace:{solved:true,game:9}}}));
  const scores=new ExpeditionScores(old.storage);
  assert.equal(scores.get('relay').total,0);
  scores.finish('relay',3);
  assert.equal(scores.total,3);
  assert.equal(JSON.parse(old.storage.getItem(SCORE_KEY)).stages.palace.game,9);
});
test('relay: an early landing in a broken bridge gap costs only one hit and gives no seal',()=>{
  const g=new RelayGame({runPlan:[0,0,0,0]});
  const gap=g.obstacles.find(o=>o.type==='gap');
  g.room=gap.room;
  g.distance=gap.x-218;
  g.jump();
  for(let i=0;i<100;i++){
    g.update(1/60);
    if(gap.hit && Math.abs(g.distance-gap.x)<gap.half)assert.ok(g.height>0);
  }
  assert.equal(g.hits,1);
  assert.equal(g.banked.size,0);
});
