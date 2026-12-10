import assert from 'node:assert/strict';
import test from 'node:test';
import {AirportGame} from '../js/airport-game.js';
import {ExpeditionScores, SCORE_KEY} from '../js/expedition-score.js';
import {scoresHTML} from '../js/expedition-shell.js';
import {JOURNEY_KEY, readJourney, saveJourney, visitPlace} from '../js/journey.js';

function memoryStorage() {
  const values = new Map();
  return {getItem: key => values.get(key), setItem: (key, value) => values.set(key, value)};
}

test('airport picture pieces and handback rewards survive an expedition reload', () => {
  const storage = memoryStorage();
  const game = new AirportGame();
  for (let guest = 0; guest < 12; guest++) {
    const match = game.shelf.findIndex(item => item.kind === game.record.kind && item.variant === game.record.target);
    assert.equal(game.examine(match), true);
    assert.equal(game.act(), true);
    game.update(2);
  }
  assert.equal(game.banked.size, 9);
  assert.equal(game.handbacks, 12);
  const journey = visitPlace(null, 'airport');
  Object.assign(journey.airport, {phase: 'result', survived: true, clues: [...game.banked],
    answered: game.handbacks, credits: 0, runPlan: game.runPlan});
  assert.equal(saveJourney(storage, journey), true);
  const record = readJourney(storage).airport;
  const restored = new AirportGame({runPlan: record.runPlan});
  restored.banked = new Set(record.clues);
  restored.restoreResult(record);
  assert.equal(restored.handbacks, 12);
  assert.equal(restored.banked.size, 9);
  assert.equal(restored.credits, 0);
  const scores = new ExpeditionScores(storage);
  scores.importJourneys(storage);
  scores.finish('math', 12);
  scores.solve('airport');
  const reloaded = new ExpeditionScores(storage);
  assert.equal(reloaded.get('airport').game, 9);
  assert.equal(reloaded.get('airport').total, 15);
  assert.match(scoresHTML(reloaded,'airport'), /15<small> \/ 15점/);
  assert.equal(reloaded.get('math').game, 9);
});

test('old airport results restore points for actual puzzle pieces only', () => {
  const storage = memoryStorage();
  const journey = visitPlace(null, 'airport');
  Object.assign(journey.airport, {phase: 'result', survived: true, clues: [2, 4, 5]});
  storage.setItem(JOURNEY_KEY, JSON.stringify(journey));
  const record = readJourney(storage).airport;
  assert.equal(record.answered, 3);
  journey.airport.answered=12;
  saveJourney(storage,journey);
  const scores = new ExpeditionScores(storage);
  scores.importJourneys(storage);
  assert.equal(scores.get('airport').game, 3);
});


test('caps an old airport score in storage while retaining hints and other places', () => {
  const storage=memoryStorage();
  const stage={played:true,game:6,solved:true,hints:2};
  storage.setItem(SCORE_KEY,JSON.stringify({version:1,stages:{
    airport:{played:true,game:14,solved:true,hints:1},math:stage
  }}));
  const scores=new ExpeditionScores(storage);
  assert.deepEqual(scores.get('airport'),{place:'airport',played:true,game:9,solved:true,hints:1,problem:4,total:13});
  assert.deepEqual(scores.get('math'),{place:'math',...stage,problem:2,total:8});
  assert.deepEqual(JSON.parse(storage.getItem(SCORE_KEY)).stages,{
    airport:{played:true,game:9,solved:true,hints:1},math:stage
  });
});
