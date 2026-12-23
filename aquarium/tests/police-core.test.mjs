import test from 'node:test';
import assert from 'node:assert/strict';
import {POLICE,PoliceGame} from '../js/police-core.js';
import {vehicleContact,vehicleRadius} from '../js/police-physics.js';

function random(seed=1){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function create(seed=1,variant=0){
 const events=[];
 const game=new PoliceGame({characterId:'haru',random:random(seed),variant,onEvent:e=>events.push(e)});
 return {g:game,events};
}
const impacts=events=>events.filter(e=>e.type==='police-hit').map(e=>e.kind);
const cards=events=>events.filter(e=>e.type==='card');
const body=(x,y,angle=0)=>({x,y,w:40,h:70,angle});
const seconds=(g,s,input,fps=60)=>{
 for(let t=0;t<s-1e-9;t+=1/fps)g.update(Math.min(s-t,1/fps),input);
};

test('swept police hull catches a skipped rear impact and a skipped sideswipe',()=>{
 const fixed=body(195,240);
 const rear=vehicleContact({...body(195,40),prevX:195,prevY:440},fixed);
 assert.ok(rear.time>.3&&rear.time<.4);
 assert.ok(rear.ny<-.99);
 const side=vehicleContact({...body(340,240),prevX:35,prevY:240},fixed);
 assert.ok(side.time>.36&&side.time<.44);
 assert.ok(side.nx>.99);
 assert.equal(vehicleContact({...body(235,40),prevX:235,prevY:440},fixed),null);
 assert.equal(vehicleContact({...body(340,310),prevX:35,prevY:310},fixed),null);
});

test('collision hull accounts for turn angle and transparent corners',()=>{
 const v=body(0,0);
 assert.equal(vehicleContact(v,body(38,66)),null);
 assert.ok(vehicleContact(v,body(37,51)));
 assert.equal(vehicleContact(v,body(40,0)),null);
 assert.ok(vehicleContact(v,body(40,0,.21)));
 assert.ok(vehicleRadius(body(0,0,.22))>vehicleRadius(v));
});

for(const fps of [20,60,144]){
 test('rear impact after overtaking the slower vehicle at '+fps+' fps',()=>{
  const {g,events}=create();g.startDemo(0);
  seconds(g,.35,{},fps);seconds(g,.36,{x:1},fps);
  assert.ok(g.action(0));g.action(0,false);
  seconds(g,2.2,{},fps);
  assert.deepEqual(impacts(events),['rear']);
  assert.equal(g.hp,8);assert.equal(cards(events).length,1);
  assert.ok(cards(events)[0].y>=170&&cards(events)[0].y<=670);
 });
 test('side impact against a barrier yields exactly two rewards at '+fps+' fps',()=>{
  const {g,events}=create();g.startDemo(1);
  seconds(g,.5,{},fps);seconds(g,.46,{x:1},fps);seconds(g,1.7,{},fps);
  assert.deepEqual(impacts(events),['side','wall']);
  assert.equal(g.hp,7);assert.equal(cards(events).length,2);
  assert.equal(new Set(cards(events).map(e=>e.id)).size,2);
 });
 test('braking past a truck and calling support does not give free rewards at '+fps+' fps',()=>{
  const {g,events}=create();g.startDemo(2);
  seconds(g,.4,{},fps);g.action(1);seconds(g,.4,{x:-1},fps);g.action(1,false);
  assert.ok(g.flash());assert.equal(g.flashes,1);
  assert.ok(!g.flash());
  seconds(g,2.4,{},fps);
  assert.ok(g.support);assert.ok(!g.canFlash);
  assert.deepEqual(impacts(events),[]);assert.equal(g.hp,9);
  seconds(g,3.6,{},fps);
  assert.ok(g.canFlash);assert.ok(g.flash());assert.equal(g.flashes,0);
  seconds(g,6.1,{},fps);assert.ok(!g.flash());assert.equal(g.hp,9);
 });
}
test('inward force is required for side contact; a central sideswipe does not pay a wall bonus',()=>{
 const {g,events}=create();g.startDemo(1);
 g.target.lane=2;g.target.x=g.lane(2,g.target.y);g.player.x=g.lane(1,g.player.y);
 seconds(g,.36,{x:1});seconds(g,1.2,{});
 assert.equal(g.hp,8);assert.deepEqual(impacts(events),['side']);
 const other=create();other.g.startDemo(1);
 const {target,player}=other.g;
 target.x=player.x+37;target.vx=-110;target.lane=1;
 other.g.encounter();assert.equal(other.g.hp,9);
 other.g.target.x=380;other.g.wall(other.g.target);assert.equal(other.g.hp,9);
});

test('separation and expiry are required before the next valid collision',()=>{
 const {g,events}=create();
 function hit(){
  Object.assign(g.player,{x:189,y:306,vy:-120,angle:0});
  Object.assign(g.target,{x:189,y:245,vy:0,angle:0});
  g.encounter();
 }
 hit();assert.equal(g.hp,8);
 g.stun=0;g.invincible=0;
 hit();assert.equal(g.hp,8,'still touching');
 g.player.y=420;g.encounter();assert.ok(!g.touchLock);
 g.invincible=.001;hit();assert.equal(g.hp,8,'still protected');
 g.invincible=0;g.player.y=420;g.encounter();hit();
 assert.equal(g.hp,7);assert.equal(cards(events).length,2);
});

test('speed input is edge-triggered, braking cuts a boost, and its cooldown is independent',()=>{
 const {g}=create();
 g.startDemo(1);g.target.lane=0;g.target.x=70;
 g.update(.5,{a:true});assert.ok(g.speed>600);
 assert.equal(g.canDash,false);assert.ok(Math.abs(g.boost-.4)<1e-6);
 g.action(1);assert.equal(g.boost,0);
 g.update(.5,{a:true});assert.ok(g.speed<210);assert.ok(g.brake);
 g.action(1,false);g.update(1.51,{a:true});assert.ok(g.canDash);
 g.update(.1,{a:true});assert.equal(g.boost,0);
 g.update(.01);g.update(.01,{a:true});assert.ok(g.boost>0);
});
test('all car models can be struck in the opening five seconds',()=>{
 for(let i=0;i<5;i++){
  const {g,events}=create(19+i,i);
  assert.ok(g.action(0));g.update(2);
  assert.equal(g.hp,8);
  assert.deepEqual(impacts(events),['rear']);
 }
});
test('last hit freezes the chase, shows one arrest, then emits one end',()=>{
 const {g,events}=create();
 g.startDemo(1);
 for(let i=0;i<8;i++)g.bankPoint(170,287);
 g.update(.5);g.update(.37,{x:1});
 assert.equal(g.hp,0);assert.equal(g.phase,'arrest');
 assert.ok(!g.canMove&&!g.canDash&&!g.canFlash);
 const before=g.elapsed;
 g.update(2.38);assert.ok(!g.ended);assert.equal(before,g.elapsed);
 g.update(3);g.update(80);
 assert.equal(g.ended,true);assert.equal(g.phase,'complete');
 assert.equal(events.filter(e=>e.type==='police-arrest').length,1);
 assert.equal(events.filter(e=>e.type==='end').length,1);
 assert.equal(cards(events).length,9);
 assert.equal(g.player.x,156);assert.equal(g.player.y,336);
 assert.equal(g.target.x,195);assert.equal(g.target.y,235);
});

test('time limit preserves earned rewards. Restore does not fire another event',()=>{
 const {g,events}=create();
 g.startDemo(0);g.update(.35);g.update(.36,{x:1});g.action(0);
 g.update(2.2);g.update(81);
 assert.equal(g.elapsed,80);assert.equal(g.hp,8);assert.ok(g.ended);
 const end=events.at(-1);
 assert.equal(end.type,'end');assert.equal(end.found.length,1);
 const old=create();old.g.restoreResult({elapsed:end.elapsed,clues:end.found,flashes:1});
 assert.equal(old.g.hp,8);assert.equal(old.g.flashes,1);
 assert.equal(old.g.canDash,false);assert.deepEqual(old.events,[]);
});

test('road sections cover all seven settings, have continuous joins and varied plans',()=>{
 const plans=new Set(),zones=new Set();
 for(let i=0;i<50;i++){
  const {g}=create(7+i);
  const first=g.sections.slice(0,7);assert.equal(new Set(first.map(s=>s.zone)).size,7);
  for(const s of g.sections)zones.add(s.zone+s.variant);
  plans.add(JSON.stringify(first));
  const y=150;
  g.distance=POLICE.sectionLength-350+y-.001;const left=g.road(y);
  g.distance+=.002;const right=g.road(y);
  assert.ok(Math.abs(left.center-right.center)<.01);assert.ok(Math.abs(left.width-right.width)<.01);
 }
 assert.ok(plans.size>40);assert.equal(zones.size,35);
});

test('correct fork choice gives the driver a short opportunity; missing it does not end play',()=>{
 for(const correct of [true,false]){
  const {g}=create();
  g.nextFork=5;g.fork={side:1,dist:5,good:null};g.cooldown=1.25;
  g.player.x=correct?266:124;
  g.update(.08);assert.equal(g.fork.good,correct);
  assert.equal(g.canDash,correct);assert.ok(g.canMove);assert.equal(g.hp,9);
 }
});

test('a hit at the clock boundary is not lost or finished twice',()=>{
 const {g,events}=create();
 for(let i=0;i<8;i++)g.bankPoint(160,250);
 g.elapsed=POLICE.duration-.005;
 Object.assign(g.player,{x:162,y:273.2,vy:-150});
 Object.assign(g.target,{x:162,y:211,vy:0});
 g.update(.02,{y:-1});
 assert.equal(g.phase,'arrest');assert.equal(g.hp,0);
 g.update(3.1);
 assert.equal(cards(events).length,9);
 assert.equal(events.filter(e=>e.type==='end').length,1);
});
test('traffic and patrol remain within guardrails while escort gives way',()=>{
 const {g}=create(174,3);g.flash();
 for(let i=0;i<360;i++){
  g.update(1/60,{x:Math.sign(Math.sin(i*.056)),y:i%110>55?1:-1});
  for(const v of [g.player,g.target,...g.traffic]){
   const r=g.road(v.y),w=vehicleRadius(v);
   assert.ok(v.x>=r.left+w-.0001&&v.x<=r.right-w+.0001);
  }
  if(g.support)for(const v of [g.player,g.target])assert.ok((vehicleContact(v,g.support,false)?.depth??0)<1);
 }
});
test('blind boost and weaving do not guarantee full rewards',()=>{
 for(const x of [false,true]){
  const {g}=create(98523,3);
  for(let i=0;i<80*30&&g.canMove;i++){
   if(g.canDash)g.action(0);
   g.update(1/30,x?{x:Math.sign(Math.sin(i/15)),y:-1}:{});
  }
  assert.ok(g.hp>0);
  assert.equal(g.elapsed,80);
 }
});
