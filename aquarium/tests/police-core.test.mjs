import test from 'node:test';
import assert from 'node:assert/strict';
import {POLICE,PoliceGame} from '../js/police-core.js';
import {vehicleContact,vehicleRadius,blockContact} from '../js/police-physics.js';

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

import {CITY,zoneAt,blocksNear} from '../js/police-city.js';
import {UNIT,putOnRoad,drivePatrol,driveAI} from '../js/police-driving.js';

test('building contacts use rotated bodies and rounded kerbs, not sprite boxes',()=>{
 const b={x:100,y:100,w:205,h:252};
 assert.equal(blockContact(body(80,170),b),null);
 assert.ok(blockContact(body(80,170,.1),b));
 assert.equal(blockContact(body(82,67),b),null);
 assert.ok(blockContact(body(87,76),b));
 const h=blockContact(body(85,154),b);
 assert.ok(Math.abs(h.depth-4.4)<1e-8);
 assert.equal(h.nx,-1);
});
for(const fps of [20,60,144]){
 test('map, rear pursuit and clean high speed contact at '+fps+'fps',()=>{
  const {g,events}=create();
  g.startDemo(0);g.action(0);seconds(g,.75,{},fps);g.action(0);
  assert.ok(!g.mapOpen&&g.elapsed>.74);
  seconds(g,2.1,{y:-1},fps);
  assert.equal(g.hp,3);assert.equal(g.player.speed,528);
  seconds(g,1.5,{y:-1},fps);
  assert.equal(g.hp,2);assert.deepEqual(impacts(events),['rear']);
  assert.equal(cards(events).length,0);
 });
 test('side capture produces two distinct rewards at '+fps+'fps',()=>{
  const {g,events}=create();
  g.startDemo(1);
  seconds(g,.5,{y:-1},fps);seconds(g,.32,{x:1,y:-1},fps);seconds(g,1,{},fps);
  assert.deepEqual(impacts(events),['side']);
  assert.equal(g.phase,'arrest');assert.equal(g.hp,0);assert.equal(g.captured,1);
  assert.equal(cards(events).length,2);
  assert.equal(new Set(cards(events).map(e=>e.id)).size,2);
 });
 test('brake then turbo at '+fps+'fps',()=>{
  const {g}=create();
  g.startDemo(2);g.action(1);seconds(g,.38,{},fps);
  assert.ok(g.player.speed<1);assert.ok(!g.flash());
  g.action(1,false);assert.ok(g.flash());seconds(g,1.4,{y:-1},fps);
  assert.ok(Math.abs(g.player.speed-660)<1e-5);
  assert.equal(g.flashes,2);assert.ok(!g.flash());
  seconds(g,1.6,{},fps);assert.equal(g.boost,0);
 });
}
test('all four road classes have a fixed 1.2 patrol multiplier and a 1.5 turbo multiplier',()=>{
 for(const lanes of [1,2,4,6]){
  const {g}=create();
  const e=CITY.edges.find(e=>e.lanes===lanes&&e.length>300);
  const p=g.player,t=g.target;
  putOnRoad(p,e,e.b,105);putOnRoad(t,e,e.b,105);
  const roadMax=e.limit*UNIT;
  p.speed=roadMax*1.2;t.speed=roadMax;
  drivePatrol(g,1/120,{y:-1});driveAI(g,t,1/120);
  assert.ok(Math.abs(p.speed/t.speed-1.2)<.0001);
  p.speed=roadMax*1.5;
  assert.ok(g.flash());drivePatrol(g,1/120,{y:-1});
  assert.ok(Math.abs(p.speed/t.speed-1.5)<.0001);
 }
});
test('the same contact cannot be farmed after the shield expires',()=>{
 const {g,events}=create();
 const p=g.player,t=g.target;
 function ram(){
  Object.assign(p,{x:1395,y:900,vx:0,vy:-352,slow:0});
  Object.assign(t,{x:1395,y:846,vx:0,vy:-109});
  for(const v of [p,t]){v.prevX=v.x;v.prevY=v.y;}
  g.encounter(1/120);
 }
 ram();g.invincible=0;ram();assert.equal(g.hp,2);
 t.prevY=t.y=732;g.encounter(1/120);ram();
 assert.deepEqual(impacts(events),['rear','rear']);assert.equal(g.hp,1);
});
test('a side hit adds a second hit only with a matching physical wall contact',()=>{
 const {g,events}=create();
 g.startDemo(1);g.hp=3;
 seconds(g,.5,{y:-1});seconds(g,.32,{x:1,y:-1});seconds(g,.5,{});
 assert.deepEqual(impacts(events),['side','wall']);assert.equal(g.hp,1);
 assert.equal(cards(events).length,0);
});
test('two second roadblock requires a real stop in front of the fugitive',()=>{
 const {g}=create();
 g.startDemo(0);const t=g.target,p=g.player;
 Object.assign(p,{x:t.x,y:t.y-63});g.action(1);
 seconds(g,1.94,{});assert.equal(g.captured,0);assert.ok(g.blockTime>1.8);
 seconds(g,.1,{});assert.equal(g.captured,1);
});
test('radio calls preserve the patrol location, cover all districts, award 2/2/2/2/1 then stop once',()=>{
 const {g,events}=create();
 const zones=[],models=[];
 for(let i=0;i<5;i++){
  const {x,y}=g.player;
  assert.equal(g.radioZone,zoneAt(g.target.x,g.target.y));
  assert.equal(g.maxHp,[3,3,4,4,5][i]);
  models.push(g.target.kind);zones.push(g.radioZone);
  g.arrest();g.arrest();
  assert.equal(g.captured,i+1);assert.equal(g.banked.size,Math.min(9,2*(i+1)));
  g.update(i<4?2:2.8);
  assert.ok(Math.abs(g.player.x-x)+Math.abs(g.player.y-y)<1e-5);
 }
 g.update(1);assert.ok(g.ended);
 assert.equal(new Set(zones).size,5);assert.equal(new Set(models).size,5);
 assert.equal(cards(events).length,9);assert.equal(new Set(cards(events).map(e=>e.id)).size,9);
 assert.equal(events.filter(e=>e.type==='police-radio').length,4);
 assert.equal(events.filter(e=>e.type==='end').length,1);
});
test('timeout preserves partial rewards, no duplicated events on restore',()=>{
 const {g,events}=create();
 g.arrest();g.update(2);g.elapsed=179.92;g.update(.1);
 assert.equal(g.elapsed,180);assert.equal(g.banked.size,2);assert.ok(g.ended);
 const restored=create();restored.g.restoreResult({clues:[...g.banked],elapsed:180,flashes:1});
 assert.equal(restored.g.captured,1);assert.equal(restored.g.flashes,1);
 assert.deepEqual(restored.events,[]);assert.equal(events.at(-1).type,'end');
});
test('a last-instant arrest is paid exactly once before results',()=>{
 const {g,events}=create();g.startDemo(1);
 seconds(g,.5,{y:-1});seconds(g,.15,{x:1,y:-1});
 g.elapsed=179.99166666666667;
 g.update(.02,{x:1,y:-1});g.update(3);
 assert.ok(g.ended);assert.equal(g.captured,1);
 assert.equal(events.filter(e=>e.type==='end').length,1);
});
test('reverse, single steering taps, and steering at a wall remain responsive',()=>{
 const {g}=create();g.startDemo(0);
 g.update(.35,{y:1});assert.ok(g.player.speed<0&&g.player.y>CITY.start.y);
 g.queueMove({x:-1});g.update(.07);assert.ok(g.player.angle<0);
 g.update(.75,{x:1});assert.ok(Math.abs(g.player.angle-Math.PI/2)<.04);
 g.update(1.5,{y:-1});
 for(const b of blocksNear(g.player.x,g.player.y))assert.equal(blockContact(g.player,b),null);
});
test('map is reversible, turbo is limited and cannot be silently consumed through the map',()=>{
 const {g}=create();
 g.action(0);g.update(.5);assert.ok(g.mapOpen);assert.ok(!g.flash());
 g.action(0);assert.equal(g.flashes,3);assert.ok(g.elapsed>.4);
 for(let i=0;i<3;i++){assert.ok(g.flash());g.update(3.1);}
 assert.ok(!g.flash());assert.equal(g.flashes,0);
});
test('cross-district traffic and fleeing vehicles remain outside buildings and water',()=>{
 let crossed=false;
 for(let i=0;i<5;i++){
  const {g}=create(i+11);
  g.captured=i;g.dispatch();
  for(let j=0;j<120;j++){
   g.update(.15,{x:j%17<3?1:j%28<4?-1:0,y:-1});
   for(const v of [g.target,g.player,...g.traffic]){
    assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y));
    for(const b of blocksNear(v.x,v.y,49))assert.ok((blockContact(v,b)?.depth??0)<.35);
   }
   if(zoneAt(g.target.x,g.target.y)!==g.radioZone)crossed=true;
  }
 }
 assert.ok(crossed);
});

test('street atlas has one connected city with continuous routes and no misplaced curbs',()=>{
 const seen=new Set([CITY.start.node]);
 for(const i of seen)for(const link of CITY.nodes[i].links)seen.add(link.to);
 assert.equal(seen.size,CITY.nodes.length);
 assert.equal(CITY.edges.filter(e=>e.kind==='bridge').length,5);
 assert.ok(CITY.edges.some(e=>e.kind==='tunnel'));
 assert.ok(CITY.nodes.some(n=>n.links.length===1));
 assert.deepEqual(new Set(CITY.edges.map(e=>e.zone)),new Set('ABCDE'));
 for(const e of CITY.edges){
  for(const [a,b] of [[e.a,e.b],[e.b,e.a]])assert.ok(CITY.nodes[a].links.some(l=>l.to===b&&l.edge===e.id));
  const roadEntersCircle=CITY.nodes[e.a].roundabout||CITY.nodes[e.b].roundabout;
  for(let d=10;d<e.length;d+=18){
   const x=e.x1+(e.x2-e.x1)*d/e.length,y=e.y1+(e.y2-e.y1)*d/e.length;
   const v={x,y,w:35,h:57,angle:e.y1===e.y2?Math.PI/2:0};
   for(const b of blocksNear(x,y,48)){
    if(roadEntersCircle&&b.kind==='island')continue;
    assert.ok(!blockContact(v,b),'edge '+e.id+' / block '+b.id);
   }
  }
 }
});
test('traffic follows the riverside curve through each exit from all three incoming lanes',()=>{
 const node=CITY.roundabout;
 for(let lane=0;lane<3;lane++)for(const from of node.links)for(const to of node.links){
  if(from===to)continue;
  const {g}=create(),v=g.target,e=CITY.edges[from.edge];
  putOnRoad(v,e,node.id,e.length-245,lane);v.speed=380;v.next=to;
  for(let frame=0;frame<700;frame++){
   driveAI(g,v,1/120);
   const r=Math.hypot(v.x-node.x,v.y-node.y);
   assert.ok(blocksNear(v.x,v.y,52).every(b=>!blockContact(v,b)));
   if(v.edge===to.edge&&r>180)break;
  }
  assert.equal(v.edge,to.edge);
  assert.equal(v.to,to.to);
 }
});
