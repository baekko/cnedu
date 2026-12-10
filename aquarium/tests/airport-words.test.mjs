import test from 'node:test';
import assert from 'node:assert/strict';
import {AIRPORT_CASES, LANGUAGES} from '../js/airport-data.js';
import {airportEnglishLine} from '../js/airport-english.js';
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

test('Confirming a repeated spelling shows the selected meaning and costs another credit', () => {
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
        assert.equal(trial.credits, 42);
        assert(trial.lookup(index));
        assert.equal(trial.lookups.get(part.key).meaning, part.meaning);
        assert.equal(trial.lookups.size, 3);
        assert.equal(trial.credits, 41);
        assert.equal(trial.flashes, 1);
        alternateSenses++;
      }
      seen.set(part.key, {index, meaning: part.meaning});
    }
  }
  assert(alternateSenses > 0);
});

test('Each confirmed lookup costs one credit and time alone never ends a visit', () => {
  const game = gameStartingWith(AIRPORT_CASES[0]);
  const words = [...new Map(game.words.map(i => [game.parts[i].key, i])).values()];
  game.update(600);
  assert.equal(game.round, 0);
  assert.equal(game.ended, false);
  for (const i of words.slice(0, 5)) assert(game.lookup(i));
  assert.equal(game.credits, 40);
  assert(game.lookup(words[0]));
  assert.equal(game.credits, 39);
  game.credits = 1;
  assert(game.lookup(words[5]));
  assert.equal(game.credits, 0);
  assert.equal(game.ended, false);
  assert(game.lookups.has(game.parts[words[5]].key));
  assert.equal(game.lookup(words[6]), false);
  game.update(2);
  assert.equal(game.ended, true);
  assert.equal(game.handbacks, 0);
});

test('English changes the current matched report once without spending credits', () => {
  for (const record of AIRPORT_CASES) {
    const game = gameStartingWith(record);
    if (record.lang === 'en') {
      assert.equal(game.flash(), false);
      assert.equal(game.flashes, 1);
      continue;
    }
    const shelf = game.shelf;
    const guest = game.guest;
    assert(game.lookup(game.words[0]));
    assert(game.flash());
    assert.equal(game.displayLanguage, 'en');
    assert.deepEqual(game.parts, parseAirportLine(airportEnglishLine(record)));
    assert.equal(game.shelf, shelf);
    assert.equal(game.guest, guest);
    assert.equal(game.credits, 44);
    assert.equal(game.flashes, 0);
    assert.equal(game.flash(), false);
    assert(game.lookup(game.words[0]));
    assert.equal(game.credits, 43);
    assert(game.examine(record.target));
    assert(game.act());
    assert.equal(game.guestReply, LANGUAGES[record.lang].thanks);
    game.update(2);
    assert.equal(game.round, 1);
    assert.equal(game.displayLanguage, game.guest.lang);
    assert.equal(game.flashes, 0);
  }
});
