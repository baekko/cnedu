import test from 'node:test';
import assert from 'node:assert/strict';
import {AIRPORT_CASES} from '../js/airport-data.js';
import {AIRPORT_GUESTS} from '../js/airport-guests.js';
import {AirportGame, parseAirportLine} from '../js/airport-game.js';

function gameStartingWith(record) {
  const languages = new Set([record.lang]);
  const rounds = [record];
  for (const other of AIRPORT_CASES) {
    if (languages.has(other.lang)) continue;
    rounds.push(other);
    languages.add(other.lang);
    if (rounds.length === 9) break;
  }
  const runPlan = rounds.map(({id, lang, guestId}) => ({
    caseId: id,
    guestId: guestId ?? AIRPORT_GUESTS.find(g => g.lang === lang).id,
    order: [0, 1, 2, 3, 4, 5, 6, 7]
  }));
  return new AirportGame({runPlan});
}

test('Every selectable occurrence returns its own contextual Korean gloss', () => {
  const ids = new Set();
  for (const record of AIRPORT_CASES) {
    assert(!ids.has(record.id));
    ids.add(record.id);
    const parts = parseAirportLine(record.line);
    for (const [index, part] of parts.entries()) {
      if (!part.meaning) {
        assert.doesNotMatch(part.text, /[\p{L}\p{N}\p{M}\[\]|]/u, record.id);
        continue;
      }
      assert.match(part.meaning, /[가-힣]/u, record.id);
      assert.doesNotMatch(part.text + part.meaning, /[\[\]|]/u, record.id);
      const game = gameStartingWith(record);
      assert.equal(game.record.id, record.id);
      assert(game.lookup(index));
      assert.equal(game.lookups.get(part.key).meaning, part.meaning);
    }
  }
});

test('Repeated spelling shows the selected meaning and never uses another lookup', () => {
  let alternateSenses = 0;
  for (const record of AIRPORT_CASES) {
    const game = gameStartingWith(record);
    const seen = new Map();
    for (const index of game.words) {
      const part = game.parts[index];
      const previous = seen.get(part.key);
      if (previous && previous.meaning !== part.meaning) {
        const trial = gameStartingWith(record);
        assert(trial.lookup(previous.index));
        const others = trial.words.filter(i => trial.parts[i].key !== part.key);
        for (const i of others) {
          trial.lookup(i);
          if (trial.lookups.size === 3) break;
        }
        assert(trial.flash());
        assert(trial.lookup(index));
        assert.equal(trial.lookups.get(part.key).meaning, part.meaning);
        assert.equal(trial.lookups.size, 3);
        assert.equal(trial.flashes, 3);
        assert(trial.passArmed);
        alternateSenses++;
      }
      seen.set(part.key, {index, meaning: part.meaning});
    }
  }
  assert(alternateSenses > 0);
});

test('Time alone never ends a visit and the pass opens exactly one fourth spelling', () => {
  const game = gameStartingWith(AIRPORT_CASES[0]);
  const words = [...new Map(game.words.map(i => [game.parts[i].key, i])).values()];
  game.update(600);
  assert.equal(game.round, 0);
  assert.equal(game.ended, false);
  for (const i of words.slice(0, 3)) assert(game.lookup(i));
  assert.equal(game.lookup(words[3]), false);
  assert(game.flash());
  assert(game.lookup(words[0]));
  assert.equal(game.flashes, 3);
  assert(game.lookup(words[3]));
  assert.equal(game.flashes, 2);
  assert.equal(game.lookup(words[4]), false);
});
