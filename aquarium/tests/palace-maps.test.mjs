import test from 'node:test';
import assert from 'node:assert/strict';
import { PalaceGame } from '../js/palace-core.js';
import {
  makePalaceMap, initialPalaceState, canStand, terrainAt,
  interact, objectsAt, canReachRelic,
} from '../js/palace-maps.js';

const directions = [[0,-1],[0,1],[-1,0],[1,0]];

test('the mirror rejects an occupied destination and rewinding never duplicates a relic', () => {
  const game = new PalaceGame({runPlan:[0,0,0]});
  game.switchEra();
  game.update(0.65);
  game.placeAt(8,14);
  assert.equal(game.switchEra(),false);
  assert.equal(game.switchesLeft,7);
  game.placeAt(11,12);
  assert.ok(game.act());
  game.update(0.2);
  assert.ok(game.flash());
  game.update(0.65);
  assert.deepEqual(game.cell,game.map.start);
  assert.equal(game.switchesLeft,8);
  assert.equal(game.flashes,1);
  assert.ok(game.switchEra());
  game.update(0.65);
  game.placeAt(11,12);
  assert.equal(game.act(),false);
  assert.equal(game.banked.size,1);
});

test('using the last switch allows an undo or an advance without skipping an available relic', () => {
  const game = new PalaceGame({runPlan:[0,0,0]});
  game.switchesLeft = 1;
  game.switchEra();
  game.update(0.65);
  assert.equal(game.phase,'explore');
  game.placeAt(11,12);
  game.act();
  game.update(0.2);
  assert.equal(game.phase,'exhausted');
  assert.ok(game.flash());
  game.update(0.65);
  assert.equal(game.switchesLeft,1);
  game.switchEra();
  game.update(0.65);
  assert.equal(game.phase,'exhausted');
  assert.ok(game.act());
  assert.equal(game.room,1);
  assert.equal(game.switchesLeft,10);
  assert.equal(game.flashes,1);
  assert.equal(game.banked.size,1);
});

// Exhaust every walk, pickup and device interaction before spending one more
// transition. Each frontier therefore covers precisely one transition count.
function minimumSwitches(map) {
  const seen = new Set();
  let frontier = [{...map.start, state:initialPalaceState(), found:[false,false,false]}];
  for (let cost=0; frontier.length; cost++) {
    const layer = frontier;
    frontier = [];
    for (const {state, x, y, found} of layer) {
      const key = [x,y,state.past,state.seed,state.plant,state.sluice,state.shelf,...found].join();
      if (seen.has(key)) continue;
      seen.add(key);
      if (found.every(Boolean)) return cost;
      const result = interact(map,state,x,y,found);
      if (result) {
        const collected = [...found];
        if (Number.isInteger(result.relic)) collected[result.relic] = true;
        layer.push({...result, found:collected});
      }
      for (const [dx,dy] of directions) {
        if (canStand(map,state,x+dx,y+dy)) layer.push({x:x+dx,y:y+dy,state,found});
      }
      const next = {...state, past:!state.past};
      if (canStand(map,next,x,y)) frontier.push({x,y,state:next,found});
    }
  }
  return Infinity;
}

test('all five layouts of each palace room can be cleared with 4, 6 and 9 switches', () => {
  for (const [room,minimum] of [4,6,9].entries()) {
    for (let variant=0; variant<5; variant++) {
      const map = makePalaceMap(room,variant);
      assert.equal(map.relics.length,3);
      assert.ok(canStand(map,initialPalaceState(),map.start.x,map.start.y));
      assert.equal(minimumSwitches(map),minimum,'room '+room+', layout '+variant);
    }
  }
});

test('depleted mirrors leave only still-reachable relics available', () => {
  const map = makePalaceMap(0,0);
  const present = initialPalaceState();
  const past = {...present,past:true};
  assert.equal(canReachRelic(map,present,8,16),false);
  assert.equal(canReachRelic(map,past,8,16),true);
  assert.equal(canReachRelic(map,past,8,16,[true,false,false]),false);
  assert.equal(canReachRelic(map,present,5,11,[true,false,false]),true);
  assert.equal(canReachRelic(map,present,5,11,[true,true,false]),false);
  assert.equal(canReachRelic(map,present,5,3,[true,true,false]),true);
  assert.equal(canReachRelic(map,present,5,3,[true,true,true]),false);
  assert.equal(interact(map,present,4,2,[true,true,true]),null);
});

test('each planting moves the log to a different island and the sluice drains only the present', () => {
  const map = makePalaceMap(1,0);
  const past = {...initialPalaceState(),past:true};
  assert.equal(canStand(map,past,8,15),false);
  assert.equal(canStand(map,initialPalaceState(),8,15),true);
  assert.equal(interact(map,past,9,13).state.plant,-1);
  let state = interact(map,past,9,15).state;
  for (const x of [9,15,3]) {
    state = interact(map,state,x,13).state;
    const now = {...state,past:false};
    assert.equal(terrainAt(map,state,x,11),'water');
    assert.deepEqual(map.banks.filter(bank => canStand(map,now,bank,11)),[x]);
    assert.equal(canReachRelic(map,now,9,16),x !== 3);
  }
  state = interact(map,state,2,15).state;
  assert.equal(terrainAt(map,state,3,5),'water');
  assert.equal(terrainAt(map,{...state,past:false},3,5),'dry');
  assert.equal(canReachRelic(map,{...state,past:false},9,16),true);
});

test('the bookshelf opens a present-day passage and the lift runs both ways in the past', () => {
  const map = makePalaceMap(2,0);
  const present = initialPalaceState();
  const past = {...present,past:true};
  assert.equal(canStand(map,past,6,18),false);
  assert.equal(canStand(map,present,9,16),false);
  const moved = interact(map,past,9,17).state;
  assert.equal(canStand(map,moved,9,16),false);
  assert.equal(canStand(map,{...moved,past:false},9,16),true);
  const lift = objectsAt(map,moved).find(o => o.type === 'lift' && o.up);
  const upper = interact(map,moved,lift.x,lift.y);
  assert.ok(upper.y < 12);
  const lower = interact(map,moved,upper.x,upper.y);
  assert.deepEqual([lower.x,lower.y],[lift.x,lift.y]);
  const rusted = interact(map,present,lift.x,lift.y);
  assert.deepEqual([rusted.x,rusted.y],[lift.x,lift.y]);
});
