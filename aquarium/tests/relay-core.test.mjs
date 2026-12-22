import test from 'node:test';
import assert from 'node:assert/strict';
import {RelayGame,RELAY,FINISH,normalizeRelayPlan,HANDOFF,HORSE_SPACING,DEPARTURE,JUMP_SPAN,LONG_SPAN} from '../js/relay-core.js';
import {ArcadeRuns,arcadePlaces} from '../js/arcade-run.js';
import {SCORE_KEY,ExpeditionScores} from '../js/expedition-score.js';
import {CLUE_ORDER} from '../js/clue-order.js';

const rates=[20,30,60,120];
const route=[0,0,0,0];

function runCourse(runPlan,rate,swap=true){
  const events=[];
  const g=new RelayGame({runPlan,onEvent:e=>events.push(e)});
  for(let frame=0;!g.ended&&frame<rate*90;frame++){
    const o=g.nextObstacle,d=o?.x-g.distance;
    g.setDuck(o?.low&&d<=o.half+69);
    if(swap&&g.inStation&&g.station.x-g.distance<=100){
      g.jump();g.releaseJump();
    }
    if(o&&!o.low&&d<=(o.high?131:101)&&d>=60&&g.canJump){
      g.jump();
      if(!o.high)g.releaseJump();
    }
    g.update(1/rate);
  }
  assert.ok(g.ended,`timeout at ${g.distance} for ${runPlan} at ${rate} FPS`);
  g.update(2);
  assert.equal(events.filter(e=>e.type==='end').length,1);
  assert.deepEqual(events.at(-1).found,[...g.banked]);
  return {g,events};
}

for(const rate of rates)test(`relay: all 625 routes allow clean delivery and nine seals at ${rate} FPS`,()=>{
  for(let n=0;n<625;n++){
    const plan=[0,1,2,3].map(i=>Math.floor(n/5**i)%5);
    const {g,events}=runCourse(plan,rate);
    assert.equal(g.hits,0,`route ${plan} hit ${g.obstacles.filter(o=>o.hit).map(o=>o.type)}`);
    assert.ok(g.delivered);
    assert.equal(g.distance,FINISH);
    assert.equal(g.coat,3);
    assert.equal(g.flashes,2);
    assert.equal(events.filter(e=>e.type==='relaySwap').length,3);
    assert.deepEqual(events.filter(e=>e.type==='card').map(e=>e.id),CLUE_ORDER);
    assert.equal(g.obstacles.filter(o=>o.passed).length,33);
  }
});

test('relay: invalid or incomplete routes are rejected and valid plans copied',()=>{
  for(const invalid of [[1,,3,2],[0,2,4,5],[1,2,3],['0',0,0,0],null])assert.equal(normalizeRelayPlan(invalid),null);
  const plan=[1,2,3,4];
  const g=new RelayGame({runPlan:plan});
  plan[0]=0;
  assert.deepEqual(g.runPlan,[1,2,3,4]);
});

test('relay: releasing before the hold threshold gives a short jump; a committed long jump survives release',()=>{
  for(const hold of [.16,.2]){
    const g=new RelayGame({runPlan:route});
    assert.ok(g.jump());
    g.update(hold);
    g.releaseJump();
    assert.equal(g.longJump,hold===.2);
    const span=g.longJump?LONG_SPAN:JUMP_SPAN;
    g.update(span/(2*g.speed)-hold);
    assert.ok(Math.abs(g.height-(g.longJump?94:67))<.01);
    g.update(.8);
    assert.ok(g.landedAt>=span-1e-6&&g.landedAt<=span+g.speed/60);
    assert.equal(g.height,0);
    assert.equal(g.jumpAt,null);
    assert.equal(g.jumpHeld,false);
  }
});

// Start at a known approach to isolate a single clearance from the surrounding course.
function approach(type,distance){
  const g=new RelayGame({runPlan:route});
  const o=g.obstacles.find(o=>type==='pair'?o.pair:o.type===type);
  g.room=o.room;g.distance=o.x-distance;
  for(const prev of g.obstacles)prev.passed=prev.x<g.distance;
  return {g,o};
}

test('relay: logs and rolling stones allow early and late taps; carts and gaps require a hold',()=>{
  for(const rate of rates){
    for(const type of ['log','boulder','cart','gap']){
      for(const d of [82,95.5,96,114,131]){
        if(type==='gap'&&d<95)continue;
        const {g,o}=approach(type,d);
        const hold=d===131;
        assert.ok(g.jump());
        if(!hold)g.releaseJump();
        for(let frame=0;!o.passed&&frame<rate*2;frame++)g.update(1/rate);
        assert.ok(o.passed);
        const hit=(type==='cart'||type==='gap')&&!hold;
        assert.equal(g.hits,Number(hit),`${type} at ${d} px, ${rate} FPS`);
        assert.equal(o.hit,hit);
      }
    }
  }
});

test('relay: a short jump lands in time to duck after the log; a held jump at the same point clips the branch',()=>{
  for(const hold of [false,true]){
    const {g,o}=approach('pair',101);
    const branch=g.obstacles[g.obstacles.indexOf(o)+1];
    assert.equal(branch.type,'branch');
    g.jump();
    if(!hold)g.releaseJump();
    g.setDuck(true);
    g.update(1.8);
    assert.ok(o.passed&&branch.passed);
    assert.equal(o.hit,false);
    assert.equal(branch.hit,hold);
    assert.equal(g.hits,Number(hold));
  }
});

test('relay: the saddle pose unfolds smoothly on jump and exchange without extending the duck hit window',()=>{
  for(const station of [false,true]){
    const g=new RelayGame({runPlan:route});
    if(station)g.distance=g.station.x-185;
    g.setDuck(true);
    g.update(.11);
    assert.equal(g.riderDuck,1);
    assert.ok(g.jump());
    assert.equal(g.duck,0);
    assert.ok(g.riderDuck>.99);
    g.update(.05);assert.ok(Math.abs(g.riderDuck-.5)<.01);
    g.update(.06);assert.equal(g.riderDuck,0);
  }
});

test('relay: a stalled frame cannot skip a low obstacle or charge twice for contact',()=>{
  for(const type of ['branch','flock','awning']){
    for(const duck of [false,true]){
      const {g,o}=approach(type,148);
      g.setDuck(duck);
      g.update(1.2);
      assert.ok(o.passed);
      assert.equal(g.hits,Number(!duck));
      assert.equal(g.banked.size,Number(duck&&!!o.reward));
    }
  }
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
  const g=new RelayGame({runPlan:route});
  g.stamina=15;
  const slow=g.speed;
  assert.ok(g.flash());
  assert.equal(g.stamina,50);
  assert.ok(g.speed>slow);
  g.distance=g.station.x-100;
  assert.ok(g.jump());
  assert.equal(g.flash(),false);
  assert.equal(g.jump(),false);
  g.update(g.transfer.brake+HANDOFF+DEPARTURE+.001);
  assert.ok(g.stamina>99);
  g.stamina=80;assert.ok(g.flash());
  assert.equal(g.stamina,100);
  g.stamina=35;
  assert.equal(g.flash(),false);
  assert.equal(g.flashes,0);
});
test('relay: both ends of each exchange window stop at the rail, walk between horses, then ride out',()=>{
  for(const room of [0,1,2])for(const gap of [315,165,35]){
    const g=new RelayGame({runPlan:route});
    g.coat=g.room=room;
    const station=g.station;
    g.distance=station.x-gap;
    g.stamina=42;
    assert.ok(g.inStation&&g.jump());
    assert.ok(station.used&&!station.missed);
    assert.equal(station.oldCoat,room);
    const {brake}=g.transfer;
    let priorSpeed=g.transfer.speed;
    for(let i=0;i<60;i++){
      const old=g.distance;
      g.update(brake/60);
      assert.ok(g.distance>=old-1e-7&&g.distance<=station.x+1e-7);
      const speed=(g.distance-old)*60/brake;
      assert.ok(speed<=priorSpeed+1e-7);
      priorSpeed=speed;
    }
    assert.ok(Math.abs(g.distance-station.x)<1e-7);
    g.update(.25);
    assert.equal(g.distance,station.x);
    assert.equal(g.jumpAt,null);
    assert.equal(g.height,0);
    assert.equal(g.setDuck(true),false);
    assert.equal(g.jump(),false);
    g.update(.5);
    assert.ok(g.distance>station.x&&g.distance<station.x+HORSE_SPACING);
    assert.equal(g.stamina,42);
    assert.equal(g.coat,room);
    g.update(HANDOFF-.80);
    assert.equal(g.distance,station.x+HORSE_SPACING);
    g.update(.05+DEPARTURE+.001);
    assert.equal(g.phase,'ride');
    assert.equal(g.transfer,null);
    assert.equal(g.coat,room+1);
    assert.ok(g.stamina>99);
    assert.ok(g.distance>station.x+HORSE_SPACING&&g.distance<RELAY.boundaries[room+1]);
  }
});

test('relay: full pace until a tap, with more than a second to choose at all three stations',()=>{
  for(const room of [0,1,2])for(const fps of rates){
    const g=new RelayGame({runPlan:route});
    g.room=room;
    g.distance=g.station.x-315;
    g.stamina=72;
    for(const o of g.obstacles)if(o.x<g.distance)o.passed=true;
    assert.ok(g.inStation);
    for(let k=0;k<2*fps&&g.inStation;k++){
      const d=g.distance;
      g.update(1/fps);
      assert.ok(Math.abs(g.distance-d-RELAY.speed[room]/fps)<1e-7);
    }
    assert.ok(g.elapsed>=1.1&&Math.abs(g.elapsed-280/RELAY.speed[room])<1/fps+.001);
    assert.ok(g.station.missed&&!g.transfer);
    assert.equal(g.speed,RELAY.speed[room]);
    const late=new RelayGame({runPlan:route});
    late.room=room;
    late.distance=late.station.x-315;
    for(const o of late.obstacles)if(o.x<late.distance)o.passed=true;
    late.update(1);
    assert.ok(late.inStation&&late.jump());
    late.update(late.transfer.brake+HANDOFF+DEPARTURE+.02);
    assert.equal(late.coat,room+1);
    assert.ok(late.stamina>99);
  }
});

test('relay: an early press cannot trigger a jump or exchange; a missed station gives no refill',()=>{
  const g=new RelayGame({runPlan:route});
  g.distance=g.station.x-316;
  g.stamina=35;
  assert.equal(g.jump(),false);
  g.update(286/g.speed);
  assert.ok(g.station.missed&&!g.station.used);
  assert.equal(g.inStation,false);
  assert.ok(g.stamina<35);
  assert.equal(g.coat,0);
  assert.ok(g.jump());
  assert.equal(g.transfer,null);
});

test('relay: skipping all exchanges without carrots exhausts the horse even on a clean run',()=>{
  const {g}=runCourse(route,60,false);
  assert.equal(g.hits,0);
  assert.equal(g.delivered,false);
  assert.equal(g.stamina,0);
  assert.equal(g.coat,0);
});

test('relay: restored arrival and exhaustion results retain the distance and seals without replaying events',()=>{
  for(const delivered of [true,false]){
    const {g}=runCourse(route,60,delivered);
    const restored=new RelayGame({runPlan:route,onEvent:()=>assert.fail('replayed result')});
    const {room,distance,stamina,elapsed,flashes,coat}=g;
    restored.restoreResult({delivered,room,distance,stamina,elapsed,flashes,coat,clues:[...g.banked],clueSources:[...g.clueSources]});
    restored.update(5);
    assert.ok(restored.ended&&!restored.canMove);
    assert.equal(restored.phase,'complete');
    for(const key of ['room','distance','stamina','elapsed','flashes','delivered','coat','banked','clueSources']){
      assert.deepEqual(restored[key],g[key],key);
    }
  }
});

function oldRun(games,active=null){
  const data=new Map();
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const places=arcadePlaces().slice(0,31).map(x=>x.id==='relay'?'palace':x.id);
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
  assert.deepEqual(old.arcade.run.places.slice(30),['relay','bumper','crane','fishing','ice','mine']);
  assert.equal(old.arcade.total,0);
  old.storage.setItem(SCORE_KEY,JSON.stringify({stages:{palace:{solved:true,game:9}}}));
  const scores=new ExpeditionScores(old.storage);
  assert.equal(scores.get('relay').total,0);
  scores.finish('relay',3);
  assert.equal(scores.total,3);
  assert.equal(JSON.parse(old.storage.getItem(SCORE_KEY)).stages.palace.game,9);
});
test('relay: a missed jump across the widest gap recovers on the far bank',()=>{
  for(const rate of rates){
    const g=new RelayGame({runPlan:route});
    const gap=g.obstacles.filter(o=>o.type==='gap').sort((a,b)=>b.half-a.half)[0];
    g.room=gap.room;
    g.distance=gap.x-150;
    for(let i=0;!gap.passed&&i<rate*2;i++){
      g.update(1/rate);
      if(Math.abs(g.distance-gap.x)<gap.half)assert.ok(g.height>0);
    }
    assert.ok(gap.hit&&gap.passed);
    assert.equal(g.hits,1);
    assert.ok(g.landedAt>=gap.x+gap.half);
  }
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
