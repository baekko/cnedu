import test from 'node:test';
import assert from 'node:assert/strict';
import {AirportGame} from '../js/airport-game.js';
import {LANGUAGES} from '../js/airport-data.js';

function desk(rtl = false) {
  const game = new AirportGame();
  const w = game.words;
  const word = (index, x) => ({area:'words', index:w[index], x});
  const shelf = index => ({area:'shelf', index, x:25 + 50 * (index % 4)});
  // Rows are ordered by screen position, including when the first word is on the right.
  const lines = rtl ? [
    [word(2, 35), word(1, 104), word(0, 175)],
    [word(4, 72), word(3, 149)],
  ] : [
    [word(0, 28), word(1, 77), word(2, 162)],
    [word(3, 44), word(4, 144)],
    [word(5, 98), word(6, 158)],
  ];
  game.record = {...game.record, lang:rtl ? 'ar' : 'en'};
  game.guest = {...game.guest, lang:game.record.lang};
  const shelves = [[0,1,2,3].map(shelf), [4,5,6,7].map(shelf)];
  game.navigationRows = () => [...lines, ...shelves];
  return {game, w, lines};
}

test('vertical movement follows adjacent visual lines and the nearest shelf column', () => {
  const {game, w, lines} = desk();
  assert.equal(game.moveSelection(0,-1), false);
  assert.equal(game.cursorArea, 'words');
  game.wordCursor = w[2];
  game.moveSelection(0,1); assert.equal(game.wordCursor, w[4]);
  game.moveSelection(0,1); assert.equal(game.wordCursor, w[6]);
  game.moveSelection(0,1); assert.equal(game.shelfCursor, 3);
  assert.equal(game.cursorArea, 'shelf');
  game.moveSelection(0,-1); assert.equal(game.wordCursor, w[6]);
  game.moveSelection(0,-1); assert.equal(game.wordCursor, w[4]);
  // A changed wrap must be used by the very next press.
  lines[0][2].x = 260;
  game.moveSelection(0,-1); assert.equal(game.wordCursor, w[1]);
});

test('right and left follow physical RTL cells and continue in reading order across lines', () => {
  const {game, w} = desk(true);
  assert.equal(game.moveSelection(1,0), false);
  game.moveSelection(-1,0); assert.equal(game.wordCursor, w[1]);
  game.moveSelection(-1,0); assert.equal(game.wordCursor, w[2]);
  game.moveSelection(-1,0); assert.equal(game.wordCursor, w[3]);
  game.moveSelection(1,0); assert.equal(game.wordCursor, w[2]);
  game.moveSelection(0,1); assert.equal(game.wordCursor, w[4]);
  game.moveSelection(0,1); assert.equal(game.shelfCursor, 1);
  game.moveSelection(0,-1); assert.equal(game.wordCursor, w[4]);
});

test('Every wrong handback costs credits without moving the shelf or changing the guest', () => {
  const {game} = desk();
  const guest = game.guest;
  const shelf = game.shelf;
  const wrong = game.order.find(option => option !== game.record.target);
  assert.equal(game.credits, 45);
  for (const balance of [42, 39, 36]) {
    assert(game.examine(wrong));
    assert.equal(game.act(), false);
    assert.equal(game.credits, balance);
    assert.equal(game.guestReply, LANGUAGES.en.rejection);
    assert.equal(game.canAct, false);
    game.update(2);
    assert.equal(game.guestDeparting, false);
    assert.equal(game.guest, guest);
    assert.equal(game.shelf, shelf);
    assert.equal(game.round, 0);
    assert.equal(game.phase, 'visit');
    assert.equal(game.banked.size, 0);
  }
  game.credits = 2;
  assert(game.examine(wrong));
  assert.equal(game.act(), false);
  assert.equal(game.credits, 0);
  assert.equal(game.feedback, '크레딧 −2');
  game.update(1.5);
  assert.equal(game.guest, guest);
  assert.equal(game.guestReply, LANGUAGES.en.rejection);
  assert.equal(game.guestDeparting, false);
  game.update(.1);
  assert.equal(game.guestDeparting, true);
  game.update(.65);
  assert.equal(game.ended, true);
  assert.equal(game.round, 0);
  assert.equal(game.banked.size, 0);
});

test('Each guest thanks in their language before leaving and one reward is awarded', () => {
  const shown = new Set();
  for (const [lang, lines] of Object.entries(LANGUAGES)) {
    const {game} = desk();
    game.guest = {...game.guest, lang};
    const actualWrong = game.order.find(option => option !== game.record.target);
    game.examine(actualWrong);
    game.act();
    assert.ok(lines.rejection);
    assert.equal(game.guestReply, lines.rejection);
    game.update(1.4);
    assert.equal(game.round, 0);
    assert.equal(game.guestReply, '');
    game.examine(game.record.target);
    game.act();
    assert.ok(lines.thanks);
    assert.equal(game.guestReply, lines.thanks);
    assert.ok(!shown.has(game.guestReply));
    shown.add(game.guestReply);
    assert.equal(game.banked.size, 1);
    game.update(1.2);
    assert.equal(game.guestDeparting, false);
    game.update(.1);
    assert.equal(game.guestDeparting, true);
    assert.equal(game.guestReply, lines.thanks);
    game.update(.65);
    assert.equal(game.round, 1);
    assert.equal(game.banked.size, 1);
  }
  assert.equal(shown.size, 12);
});

test('Correct handbacks extend the run beyond nine and retain distinct reward events', () => {
  const events = [];
  const game = new AirportGame({onEvent: event => events.push(event)});
  for (let count = 1; count <= 19; count++) {
    assert(game.examine(game.record.target));
    assert(game.act());
    assert.equal(game.handbacks, count);
    assert.equal(game.credits, 45);
    game.update(3);
    assert.equal(game.round, count);
    assert.equal(game.ended, false);
  }
  assert.equal(game.banked.size, 9);
  assert.equal(events.filter(event => event.type === 'card').length, 9);
  assert.deepEqual(events.filter(event => event.type === 'airport-handback').map(event => event.handbacks),
    [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);

  const restored = new AirportGame({runPlan: game.runPlan});
  assert.deepEqual(restored.runPlan, game.runPlan);
  restored.restoreResult({clues: [...game.banked], answered: 19});
  assert.equal(restored.handbacks, 19);
  const legacy = new AirportGame();
  legacy.restoreResult({clues: [...game.banked]});
  assert.equal(legacy.handbacks, 9);
});
