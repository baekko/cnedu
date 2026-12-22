import test from 'node:test';
import assert from 'node:assert/strict';
import {Game as Bumper} from '../js/bumper.js';
import {Game as Crane} from '../js/crane.js';
import {Game as Fishing} from '../js/fishing.js';
import {Game as Ice} from '../js/ice.js';
import {Game as Mine} from '../js/mine.js';
import {candidateIds,candidates,meter} from '../js/candidate-list.js';
import {CLUE_ORDER} from '../js/clue-order.js';

const games={bumper:Bumper,crane:Crane,fishing:Fishing,ice:Ice,mine:Mine};
function create(Game,options={}){
 const events=[];
 const g=new Game({characterId:'soi',onEvent:e=>events.push(e),random:()=>.5,...options});
 return {g,events};
}

test('the five candidate HUDs start with the correct limit, item count and controls',()=>{
 assert.deepEqual(candidateIds,Object.keys(games));
 for(const [id,Game] of Object.entries(games)){
  const {g}=create(Game),info=candidates[id];
  assert.equal(g.flashes,info.flashes,id);
  assert.equal(g.duration,info.duration,id);
  assert.equal(info.buttons.length,2,id);
  assert.equal(meter(id,g).fraction,1,id);
  assert.equal(g.banked.size,0,id);
 }
});

for(const fps of [20,60,144]){
 test('bumper: dash claims the crown and protection preserves three cumulative seconds at '+fps+' fps',()=>{
  const {g,events}=create(Bumper);
  assert.equal(g.cars.length,4);
  assert.equal(g.cars[0],g.player);
  assert.ok(g.action(0,true));
  g.update(.31,{y:-1});
  assert.equal(g.holder,0);
  assert.equal(g.action(0,true),false);
  assert.ok(g.flash());
  g.action(1,true);
  for(let i=0;i<2.9*fps;i++){
   if(i===Math.floor(1.3*fps))assert.ok(g.flash());
   g.update(1/fps);
  }
  assert.equal(g.flash(),false);
  assert.equal(g.banked.size,1);
  assert.equal(events.filter(e=>e.type==='card').length,1);
  g.claim(1);
  g.update(.5);
  assert.equal(g.banked.size,1);
 });
 test('ice: a push over the edge counts once at '+fps+' fps',()=>{
  const {g}=create(Ice);
  Object.assign(g.player,{x:297,y:287});
  Object.assign(g.team[1],{x:341,y:287});
  assert.ok(g.action(0,true));
  for(let i=0;i<.8*fps;i++)g.update(1/fps);
  assert.equal(g.banked.size,1);
  assert.ok(g.team[1].away>0);
  assert.equal(g.action(0,true),false);
  Object.assign(g.team[2],{x:399,y:287,pushed:1});
  g.edge(g.team[2],true);
  assert.equal(g.banked.size,1,'passive ice collapse is not a push');
 });
}

test('ice: barrier protects a fall, expires, and three unprotected drops end the game',()=>{
 const {g,events}=create(Ice);
 assert.ok(g.flash());
 assert.equal(g.flash(),false);
 g.player.x=412;
 g.edge(g.player);
 assert.equal(g.health,3);
 assert.ok(g.player.x<390);
 g.update(5.1);
 assert.equal(g.barrier,0);
 for(let i=2;i>=0;i--){
  Object.assign(g.player,{x:420,y:287,away:0,grace:0});
  g.edge(g.player);
  assert.equal(g.health,i);
 }
 assert.equal(g.ended,true);
 assert.equal(events.filter(e=>e.type==='end').length,1);
});

test('crane: a held shot survives release, triggers explosions, and consumes one attempt',()=>{
 const {g}=create(Crane,{layout:0});
 assert.equal(g.action(1,true),false);
 g.action(0,true);g.update(1.1);g.action(0,false);g.update(.4);
 assert.equal(g.charge,1);
 assert.ok(g.action(1,true));
 assert.equal(g.action(1,true),false);
 assert.equal(g.flash(),false);
 g.update(2);
 assert.ok(g.cells.some(c=>c.kind==='tnt'&&c.removed));
 assert.ok(g.banked.size>=2);
 assert.equal(g.shotsLeft,5);
 assert.ok(g.ready);
 assert.ok(g.flash());
 assert.equal(g.flash(),false);
});

test('crane: every blueprint has nine unique crates and six shots end even a partial run',()=>{
 for(let layout=0;layout<30;layout++){
  const {g,events}=create(Crane,{layout});
  assert.equal(new Set(g.cells.filter(c=>c.prize).map(c=>c.prize)).size,9);
  for(let shot=0;shot<6&&!g.ended;shot++){
   g.action(0,true);g.update(.08);g.action(0,false);
   assert.ok(g.action(1,true));
   g.update(3);
  }
  assert.equal(g.shotsLeft,0);
  assert.equal(g.ended,true);
  assert.equal(events.filter(e=>e.type==='end').length,1);
  assert.equal(g.action(1,true),false);
 }
});

test('fishing: golden bait attracts a fish, scoring only on a successful landing',()=>{
 const {g,events}=create(Fishing);
 assert.ok(g.flash());
 assert.equal(g.flash(),false);
 g.update(1);
 assert.equal(g.level,0,'the golden bait only works in deeper water');
 for(let i=0;i<240&&!g.level;i++)g.update(1/60,{b:g.line<200});
 assert.equal(g.level,5);
 assert.equal(g.banked.size,0);
 for(let i=0;i<600&&g.level;i++)g.update(1/60,{a:!g.struggling,b:g.struggling&&g.tension>55});
 assert.equal(g.tries,4);
 assert.equal(g.banked.size,5);
 g.update(1.2);
 // An ordinary landing followed by a large catch must never pay more than nine.
 Object.assign(g,{level:2,line:29,tension:30,catchTime:0});
 g.update(.2,{a:true});g.update(1.2);
 Object.assign(g,{level:4,line:29,tension:30,catchTime:0});
 g.update(.2,{a:true});g.update(2);
 assert.deepEqual([...g.banked],CLUE_ORDER);
 assert.equal(events.filter(e=>e.type==='card').length,9);
 assert.equal(events.filter(e=>e.type==='end').length,1);
});

test('fishing: losing tension or snapping the line consumes attempts without rewards',()=>{
 const {g}=create(Fishing);
 for(let i=0;i<5;i++){
  Object.assign(g,{level:2,tension:i%2?99.99:.01,line:165,catchTime:.8});
  g.update(.05,i%2?{a:true}:{b:true});
  g.update(1.2);
  assert.equal(g.tries,4-i);
  assert.equal(g.banked.size,0);
 }
 assert.equal(g.ended,true);
});

test('mine: a pick swing opens the floor, then the player falls through the cleared tile',()=>{
 const {g}=create(Mine);
 const y=g.player.y;
 assert.ok(g.solid(5,2));
 g.action(0,true);
 g.update(.1,{y:1});
 g.action(0,false);
 assert.ok(!g.solid(5,2));
 assert.ok(g.player.y>y);
 assert.ok(g.flash());
 assert.equal(g.flash(),false);
 assert.equal(g.flashes,2);
});

test('mine: ore rewards are unique across three areas, including mirrored layouts',()=>{
 for(const random of [()=>0,()=>.99]){
  const {g,events}=create(Mine,{random});
  for(let room=0;room<3;room++){
   assert.equal(g.room,room);
   for(const id of ['1','2','3']){
    const i=g.grid.indexOf(id);
    assert.ok(i>=0);
    g.crack(i%11,Math.floor(i/11));
    g.crack(i%11,Math.floor(i/11));
   }
   assert.equal(g.banked.size,(room+1)*3);
   g.update(1.2);
  }
  assert.deepEqual([...g.banked],CLUE_ORDER);
  assert.equal(events.filter(e=>e.type==='fieldRoom').length,2);
  assert.equal(events.filter(e=>e.type==='end').length,1);
 }
});

test('the two turn-based games never display a time limit and waiting cannot burn a cast',async()=>{
 const {briefingCopy}=await import('../js/briefing-copy.js');
 for(const id of ['crane','fishing']){
  assert.doesNotMatch(briefingCopy(id,'하루',candidates[id].duration).lead,/Infinity|NaN|초 동안/);
 }
 const g=new Fishing({random:()=>.5});
 g.update(12);
 assert.equal(g.tries,5);
 assert.equal(g.level,0);
 g.flash();
 g.update(8);
 assert.equal(g.level,0);
 assert.equal(g.tries,5);
});
