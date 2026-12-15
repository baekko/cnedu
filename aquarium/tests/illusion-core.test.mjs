import test from 'node:test';
import assert from 'node:assert/strict';
import {CLUE_ORDER} from '../js/clue-order.js';
import {IllusionGame,ILLUSION,STEP,bridgePoint} from '../js/illusion-core.js';

// Use one direction button at a time, relative to the visible bridge.
function key(angle,sign=1){
  const x=Math.sin(angle*STEP),y=-Math.cos(angle*STEP);
  return Math.abs(x)>Math.abs(y)?{x:sign*Math.sign(x)}:{y:sign*Math.sign(y)};
}

function play(rate=60){
  const events=[];
  const g=new IllusionGame({onEvent:e=>events.push(e)});
  function until(done,input=()=>({})){
    for(let i=0;i<rate*10;i++){
      if(done())return;
      assert.ok(!g.ended,'unexpected end');
      g.update(1/rate,input());
    }
    assert.fail(`stuck on exhibit ${g.stepIndex+1}, leg ${g.leg+1}, ${g.zone}: ${done}`);
  }
  function align(target){
    for(let i=0;i<12;i++){
      const {period}=g.bridge;
      if(period&&!g.freezeLeft)until(()=>g.autoTime%period<period*.4);
      const turns=Math.round(((target()-g.angle()+4)%8+8)%8-4);
      if(!turns)return;
      assert.ok(g.rotate(Math.sign(turns)));
      until(()=>!g.turn);
    }
    assert.fail('could not align '+g.bridge.kind);
  }
  function board(){
    align(()=>g.bridge.start);
    if(g.bridge.drive)until(()=>g.near.joined&&g.near.tip===0&&g.autoTime%g.bridge.period<.425);
    until(()=>g.zone==='bridge',()=>key(g.near.a));
  }
  function cross(){
    const leg=g.leg,count=g.banked.size;
    board();
    until(()=>g.s>g.bridge.length-10,()=>key(g.angle()));
    align(()=>g.far.a-4);
    until(()=>g.far.joined&&g.far.tip===1);
    until(()=>g.zone==='exit',()=>key(g.angle()));
    until(()=>g.zone!=='exit',()=>key(g.far.a,-1));
    if(leg+1<g.bridges.length){
      assert.equal(g.leg,leg+1);
      assert.equal(g.banked.size,count,'intermediate island must not award a card');
    }else assert.equal(g.banked.size,count+1);
  }
  function collect(count,useItem=false){
    while(g.banked.size<count){
      assert.equal(g.room,Math.floor(g.banked.size/3));
      assert.equal(g.section,g.banked.size%3);
      if(useItem&&g.stepIndex>=7&&g.leg===0)assert.ok(g.flash());
      cross();
      until(()=>g.ended||g.canMove);
    }
  }
  return {g,events,until,board,cross,collect};
}

for(const rate of [20,60,120])for(const useItem of [false,true]){
  test(`illusion: all nine crossings by normal input at ${rate} FPS, freeze ${useItem?'on':'off'}`,()=>{
    const {g,events,collect}=play(rate);
    assert.equal(g.goRoom(2),false);
    collect(9,useItem);
    assert.ok(g.ended&&g.elapsed<120);
    assert.equal(g.flashes,useItem?0:2);
    assert.deepEqual([...g.clueSources],[1,2,3,4,5,6,7,8,9]);
    assert.deepEqual([...g.banked],CLUE_ORDER);
    g.update(1,{y:-1});
    assert.deepEqual(events.filter(e=>e.type==='card').map(e=>e.id),CLUE_ORDER);
    assert.equal(events.filter(e=>e.type==='end').length,1);
    assert.deepEqual(events.at(-1).found,CLUE_ORDER);
  });
}

test('illusion: timeout preserves only earned clues and locks the result at 120 seconds',()=>{
  const {g,events,collect}=play();
  collect(3);
  g.update(120-g.elapsed-.1);
  assert.equal(g.ended,false);
  g.update(2);
  assert.equal(g.ended,true);
  assert.equal(g.elapsed,120);
  assert.equal(g.rotate(1),false);
  assert.equal(g.flash(),false);
  g.update(5,{y:-1});
  assert.deepEqual(events.filter(e=>e.type==='end').map(e=>e.found),[CLUE_ORDER.slice(0,3)]);
  assert.equal(g.banked.size,3);
});

function onDeck(g,s){
  const {x,y}=bridgePoint(g.bridge,g.angle(),s);
  assert.equal(g.zone,'bridge');
  assert.equal(g.s,s);
  assert.ok(Math.hypot(g.player.x-x,g.player.y-y)<1e-5);
}

test('illusion: a curved handle carries the player through a turn without sliding along it',()=>{
  const {g,until,board}=play();
  board();
  until(()=>g.s>=g.bridge.length/2,()=>({y:-1}));
  assert.ok(g.player.x>g.bridge.x+60,'the player should follow the bend of the handle');
  const s=g.s;
  assert.equal(g.rotate(0),false);
  assert.ok(g.rotate(1));
  assert.equal(g.rotate(-1),false);
  g.update(ILLUSION.turnSeconds/2,{y:-1});
  assert.ok(Math.abs(g.angle()-.5)<1e-5);
  onDeck(g,s);
  until(()=>!g.turn);
  assert.equal(g.angle(),1);
  onDeck(g,s);
});

test('illusion: missing an exit returns to the last island and preserves earlier rewards',()=>{
  const {g,until,collect,cross,board}=play();
  collect(4);
  cross();
  assert.equal(g.leg,1);
  board();
  assert.equal(g.far.joined,false);
  until(()=>g.fallLeft>0,()=>key(g.angle()));
  assert.equal(g.rotate(1),false);
  until(()=>!g.fallLeft);
  assert.equal(g.stepIndex,4);
  assert.equal(g.leg,1);
  assert.equal(g.zone,'start');
  assert.equal(g.s,0);
  assert.deepEqual({x:g.player.x,y:g.player.y},g.near.center);
  assert.deepEqual([...g.banked],CLUE_ORDER.slice(0,4));
  collect(5);
  assert.equal(g.banked.size,5);
});

test('illusion: automatic gear motion and manual turns both carry a stationary rider',()=>{
  const {g,collect,cross,board,until}=play();
  collect(7);
  cross();
  board();
  assert.ok(g.bridge.drive);
  const {s}=g,a=g.angle();
  g.update(g.bridge.period);
  assert.ok(Math.abs(g.angle()-a-g.bridge.drive)<1e-5);
  onDeck(g,s);
  assert.ok(g.rotate(-1));
  until(()=>!g.turn);
  onDeck(g,s);
  assert.ok(g.angle()<a+g.bridge.drive);
});

test('illusion: two five-second freezes stop exhibit motion, while controls and countdown continue',()=>{
  const {g,collect}=play();
  assert.equal(g.flash(),false);
  collect(6);
  g.update(1.7);
  const {elapsed}=g;
  assert.equal(g.flashes,2);
  assert.ok(g.flash());
  const {autoTime}=g,angle=g.far.a;
  assert.ok(Math.abs(angle-Math.round(angle))<1e-8,'the paused exit can be reached with whole turns');
  assert.equal(g.flash(),false);
  assert.equal(g.flashes,1);
  assert.ok(g.rotate(-1));
  g.update(ILLUSION.turnSeconds);
  g.update(.2,{y:-1});
  assert.ok(g.s>0);
  g.update(5-.2-ILLUSION.turnSeconds);
  assert.ok(Math.abs(g.elapsed-elapsed-5)<1e-5);
  assert.ok(Math.abs(g.autoTime-autoTime)<1e-5);
  assert.ok(Math.abs(g.far.a-angle)<1e-5);
  g.update(.2);
  assert.notEqual(g.far.a,angle);
  assert.ok(g.flash());
  g.update(5.1);
  assert.equal(g.flashes,0);
  assert.equal(g.flash(),false);
});

test('illusion: a freeze in transit never strands a rider between notches',()=>{
  const {g,collect}=play();
  collect(8);
  g.update(g.bridge.period*.73);
  assert.ok(Math.abs(g.angle()-Math.round(g.angle()))>.1);
  assert.ok(g.flash());
  const at=g.angle();
  assert.ok(Math.abs(at-Math.round(at))<1e-8);
  g.update(4.99);
  assert.equal(g.angle(),at);
  assert.ok(g.freezeLeft>0);
});

test('illusion: the former direction is not immediately repeated upon landing',()=>{
  const {g,until}=play();
  until(()=>g.fallLeft>0,()=>({y:-1}));
  until(()=>!g.fallLeft,()=>({y:-1}));
  g.update(.25,{y:-1});
  assert.equal(g.s,0);
  g.update(.05);
  g.update(.05,{y:-1});
  assert.ok(g.s>0);
});
