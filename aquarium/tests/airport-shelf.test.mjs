import test from 'node:test';
import assert from 'node:assert/strict';
import {AIRPORT_CASES} from '../js/airport-data.js';
import {itemLabel} from '../js/airport-items.js';
import {makeAirportShelf, restoreAirportShelf, shelfPatterns} from '../js/airport-shelf.js';

test('Every report has a unique answer among eight items of two or three kinds', () => {
  for (const record of AIRPORT_CASES) {
    for (const pattern of shelfPatterns) {
      const shelf = makeAirportShelf(record, pattern, () => 0.37);
      const kinds = new Set(shelf.map(item => item.kind));
      const labels = new Set(shelf.map(item => itemLabel(item.kind, item.variant)));
      const sameKind = shelf.filter(item => item.kind === record.kind);
      assert.equal(shelf.length, 8);
      assert.equal(labels.size, 8, record.id);
      assert([2, 3].includes(kinds.size), record.id);
      assert(sameKind.length >= 2 && sameKind.length <= 4, record.id);
      assert.deepEqual(shelf[record.target], {kind: record.kind, variant: record.target});
      assert(shelf.some(item => item.kind !== record.kind && item.variant === record.target), record.id);
    }
  }
});

test('Reopening an older numeric-only shelf gives the same mixed candidates', () => {
  const record = AIRPORT_CASES.find(c => c.id === 'en-cap');
  const entry = {caseId: record.id, guestId: 'en-maya', order: [7,6,5,4,3,2,1,0]};
  const first = restoreAirportShelf(entry, record, 0);
  const reopened = restoreAirportShelf(structuredClone(entry), record, 0);
  assert.deepEqual(reopened, first);
  assert.deepEqual(reopened[entry.order[0]], {kind: record.kind, variant: record.target});
  assert.deepEqual(restoreAirportShelf({...entry, shelf: first}, record, 0), first);
});
