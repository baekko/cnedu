import test from 'node:test';
import assert from 'node:assert/strict';
import {WUXIA, WuxiaGame} from '../js/wuxia-core.js';
import {CLUE_PUZZLES} from '../js/clue-puzzles.js';

function interact(g, id) {
  const spot = g.spots.find(s => s.id === id && s.active);
  assert.ok(spot, id + ' must be active');
  Object.assign(g.player, {x:spot.x, y:spot.y});
  assert.equal(g.beginAction(),true);
  assert.equal(g.releaseAction(),false);
}

function winDuel(g) {
  assert.equal(g.phase,'duel');
  // Use real input, attack only within reach, and move towards the opponent.
  for (let frame = 0; frame < 900 && g.phase === 'duel'; frame++) {
    const d = g.duel;
    if (Math.abs(d.heroX-d.enemyX) < 61) g.act();
    g.update(1/60,{x:Math.sign(d.enemyX-d.heroX)});
  }
  assert.notEqual(g.phase,'duel');
}

function reachFork(g) {
  interact(g,'inn-sign');
  interact(g,'innkeeper');
  assert.equal(g.banked.size,2);
  interact(g,'fan');
  assert.equal(g.banked.size,2);
  winDuel(g);
  assert.equal(g.room,1);
  assert.equal(g.banked.size,3);
  g.update(.3);
  interact(g,'fork');
  assert.equal(g.phase,'choice');
}

function reachRoof(g, route) {
  reachFork(g);
  interact(g,route === 'rescue' ? 'porter' : 'blue');
  assert.equal(g.route,route);
  assert.equal(g.banked.size,5);
  if (route === 'rescue') {
    interact(g,'pack');
    assert.equal(g.banked.size,5);
    assert.equal(g.spots.some(s => s.id === 'blue' && s.active),false);
    interact(g,'save');
    assert.equal(g.phase,'rescuing');
    g.update(.6);
    assert.ok(g.rescueProgress > .4 && g.rescueProgress < 1);
    assert.equal(g.banked.size,5);
    g.update(.65);
  } else {
    interact(g,'blue-rival');
    assert.equal(g.duel.enemyHp,2);
    winDuel(g);
  }
  assert.equal(g.room,2);
  assert.equal(g.banked.size,6);
  g.update(.3);
  interact(g,'eaves');
}

for (const route of ['rescue','chase']) {
  test(route + ' route reaches its own rooftop crossing, wins and awards exactly nine distinct clues', () => {
    const events = [], g = new WuxiaGame({onEvent:event => events.push(event)});
    reachRoof(g,route);
    assert.equal(g.canUseItem,false);
    Object.assign(g.player,{x:100,y:345});
    g.update(1,{y:-1});
    assert.ok(g.player.y >= 328,'the gap blocks ordinary walking away from the rope/jump spot');
    interact(g,'gap');
    g.update(.45);
    assert.equal(g.phase,'crossing');
    assert.equal(g.crossing.route,route);
    assert.ok(g.player.y < 350 && g.player.y > 278 && g.crossing.height > 0);
    assert.equal(g.banked.size,7);
    g.update(.85);
    assert.equal(g.player.y,278);
    assert.equal(g.banked.size,8);
    assert.equal(g.flashes,1);
    interact(g,'roof');
    assert.equal(g.duel.hp,5);
    assert.equal(g.canUseItem,true);
    if (route === 'chase') {
      assert.equal(g.flash(),true);
      assert.equal(g.flashes,1,'starting a normal jump from the floor is free');
      g.update(.15);
      const oldVelocity = g.duel.velocity;
      assert.equal(g.flash(),true);
      assert.ok(g.duel.velocity > oldVelocity && g.duel.boosted);
    } else {
      assert.equal(g.flash(),true);
      assert.equal(g.duel.enemyPose,'hurt');
      assert.ok(g.duel.poseLeft >= 2);
    }
    assert.equal(g.flash(),false);
    assert.equal(g.flashes,0);
    winDuel(g);
    g.update(30); g.act();
    assert.equal(g.ended,true);
    assert.ok(events.some(e => e.type === 'end' && e.survived));
    assert.equal(events.filter(e => e.type === 'end').length,1);
    assert.equal(new Set(events.filter(e => e.type === 'card').map(e => e.id)).size,9);
    assert.deepEqual([...g.clueSources],[1,2,3,4,5,6,7,8,9]);
  });
}

test('exploration cannot skip objectives or rooms and a loss keeps exactly the earned rewards', () => {
  const events = [], g = new WuxiaGame({onEvent:e => events.push(e)});
  assert.equal(g.goRoom(2),false);
  assert.equal(g.act(),false);
  g.update(12);
  assert.equal(g.ended,false);
  assert.equal(g.remaining,Infinity);
  const fan = g.spots.find(s => s.id === 'fan');
  Object.assign(g.player,{x:fan.x,y:fan.y});
  assert.equal(g.act(),false);
  interact(g,'inn-sign'); interact(g,'innkeeper'); interact(g,'fan');
  g.update(30);
  assert.equal(g.health,0);
  assert.equal(g.ended,true);
  assert.equal(g.banked.size,2);
  assert.deepEqual(events.filter(e => e.type === 'end').map(e => e.survived),[false]);
  const restored = new WuxiaGame();
  restored.restoreResult({room:0, clues:[...g.banked], elapsed:g.elapsed, health:g.health, flashes:g.flashes});
  assert.equal(restored.phase,'complete');
  assert.equal(restored.health,0);
  assert.equal(restored.step,2);
  assert.equal(restored.act(),false);
  assert.equal(WUXIA.answer,CLUE_PUZZLES.wuxia.answer);
});

test('retreat guards a telegraphed rush, and holding up triggers only one jump', () => {
  const g = new WuxiaGame();
  interact(g,'inn-sign'); interact(g,'innkeeper'); interact(g,'fan');
  const d = g.duel;
  Object.assign(d,{heroX:130,enemyX:162,move:'rush',enemyPose:'windup',poseLeft:.02});
  g.update(.13,{x:-1});
  assert.equal(d.heroPose,'guard');
  assert.equal(d.hp,WUXIA.health);
  g.update(.15,{y:-1});
  assert.ok(d.heroHeight > 0);
  g.update(1,{y:-1});
  assert.equal(d.heroHeight,0);
  g.update(.05,{});
  g.update(.1,{y:-1});
  assert.ok(d.heroHeight > 0);
});
