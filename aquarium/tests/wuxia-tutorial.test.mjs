import assert from 'node:assert/strict';
import test from 'node:test';
import {createTutorial} from '../js/play-tutorials.js';
import {TutorialPlayback} from '../js/tutorial-playback.js';

function watchPage(page) {
  const lesson = createTutorial('wuxia', 'haru');
  const playback = new TutorialPlayback(lesson, page);
  const game = lesson.game;
  const phases = new Set(), poses = new Set();
  for (let frame = 0; !playback.done && frame < 1800; frame++) {
    playback.update(1 / 60);
    phases.add(game.phase);
    if (game.duel) poses.add(game.duel.heroPose);
  }
  assert.ok(playback.done, 'A page must finish and be able to loop');
  return {game, phases, poses, inputs: lesson.inputDisplay.events.map(event => event.id)};
}

test('the guide walks up to the first note and innkeeper, then demonstrates defense and an airborne attack', () => {
  assert.equal(watchPage(0).game.banked.size, 2);
  const {game, poses, inputs} = watchPage(1);
  assert.ok(poses.has('guard') && poses.has('airAttack'));
  assert.ok(game.duel.enemyHp < game.duel.enemyMaxHp);
  assert.ok(inputs.includes('field-act'));
});

test('direct page selection can complete the rescue and show either rooftop ability', () => {
  const rescue = watchPage(2);
  assert.ok(rescue.phases.has('rescuing'));
  assert.equal(rescue.game.room, 2);
  assert.equal(rescue.game.banked.size, 6);
  for (const [page, route] of [[3, 'rescue'], [4, 'chase']]) {
    const {game, phases, inputs} = watchPage(page);
    assert.ok(phases.has('crossing') && phases.has('duel'));
    assert.equal(game.route, route);
    assert.equal(game.flashes, 0);
    assert.ok(inputs.includes('flash-button'));
    assert.ok(game.duel.enemyHp < game.duel.enemyMaxHp);
  }
});
