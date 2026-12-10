import assert from 'node:assert/strict';
import test from 'node:test';
import {createTutorial} from '../js/play-tutorials.js';
import {TutorialPlayback} from '../js/tutorial-playback.js';
import {WUXIA_CHAPTERS} from '../js/wuxia-moves.js';

function watchPage(page,dt=1/60) {
  const lesson = createTutorial('wuxia', 'haru');
  assert.equal(lesson.total, 6);
  const playback = new TutorialPlayback(lesson, page);
  const game = lesson.game;
  const start = lesson.inputDisplay.events.length;
  const phases = new Set(), exchanges = [], xs = new Set(), shots = new Set();
  let heldGuard = false;
  for (let frame=0; !playback.done && dt*frame<22; frame++) {
    playback.update(dt);
    phases.add(game.phase);
    if (game.training) xs.add(Math.round(game.training.targetX));
    if (game.duel) {
      for (const hit of [game.duel.heroFeedback,game.duel.enemyFeedback]) {
        if (hit && !exchanges.includes(hit)) exchanges.push(hit);
      }
      for (const shot of game.duel.projectiles) shots.add(shot.move);
      heldGuard ||= game.duel.guarding && lesson.activeButtons().includes('wuxia-guard');
    }
  }
  assert.ok(playback.done, 'Each page must finish independently and be able to loop');
  return {game, phases, exchanges, xs, shots, heldGuard, inputs:lesson.inputDisplay.events.slice(start).map(e=>e.id)};
}

for (const [page,room] of [[0,0],[2,1],[3,2],[4,3]]) {
  test('the guide completes the actual '+WUXIA_CHAPTERS[room].skill+' exercise and enters its duel', () => {
    const {game,phases,inputs,xs,shots} = watchPage(page);
    const chapter = WUXIA_CHAPTERS[room];
    assert.ok(phases.has('explore') && phases.has('training') && phases.has('duel'));
    assert.equal(game.duel.enemyId, chapter.enemyId);
    assert.equal(game.banked.size, room*2+1);
    assert.equal(game.availableSkills.length+1, room+3); // attacks plus the held guard
    assert.ok(game.learnedSkills.has(chapter.skill));
    assert.ok(inputs.includes('field-act') && inputs.includes('wuxia-'+chapter.skill));
    if (room===0 || room===1) assert.ok(xs.size>4);
    if (room===2) assert.ok(shots.has('trainingRing'));
  });
}

test('first duel uses the attack and held-guard controls against a live opponent', () => {
  const {game,inputs,heldGuard,exchanges} = watchPage(1);
  assert.equal(game.duel.enemyId, 'fan');
  assert.ok(inputs.includes('wuxia-punch') && inputs.includes('wuxia-guard'));
  assert.ok(heldGuard && !game.duel.guarding);
  assert.ok(exchanges.some(hit=>hit.target==='enemy' && hit.amount===8));
});

test('fifth encounter starts as a duel with four learned moves and a 150-HP boss', () => {
  const {game,phases,shots,exchanges} = watchPage(5,1/30);
  assert.ok(phases.has('duel') && !phases.has('training'));
  assert.equal(game.room,4);
  assert.equal(game.banked.size,8);
  assert.equal(game.duel.enemyMaxHp,150);
  assert.equal(game.availableSkills.length,5);
  assert.ok(shots.has('wave'));
  assert.ok(exchanges.some(hit=>hit.label==='방어 격파' && hit.amount===26));
});
