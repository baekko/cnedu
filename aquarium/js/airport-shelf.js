import {airportItemKinds, similarItemVariants} from './airport-items.js';
import {samplePool} from './random-pool.js';

const variants = [0, 1, 2, 3, 4, 5, 6, 7];
const luggage = new Set(['suitcase', 'backpack', 'pouch', 'wallet']);

// Each row describes one shelf. The first count belongs to the requested kind.
export const shelfPatterns = [
  [4, 4], [3, 3, 2], [3, 5], [2, 3, 3], [4, 2, 2],
  [4, 4], [3, 2, 3], [3, 5], [3, 3, 2],
];

export function makeAirportShelf(record, counts, random) {
  const {kind, target} = record;
  const targetVariants = similarItemVariants(target, samplePool(variants, 8, random));
  const candidates = targetVariants.slice(1, counts[0]).map(variant => ({kind, variant}));
  // A report may simply say "small bag". Give that family of items distinctly
  // different distractor silhouettes when their markings are identical.
  const alternatives = airportItemKinds.filter(other =>
    other !== kind && !(luggage.has(kind) && luggage.has(other))
  );
  const otherKinds = samplePool(alternatives, counts.length - 1, random);
  otherKinds.forEach((other, index) => {
    const count = counts[index + 1];
    // A different kind can carry precisely the right color and motif; knowing
    // the noun is useful even when the guest describes those features.
    const marks = index === 0
      ? [target, ...samplePool(variants.filter(v => v !== target), count - 1, random)]
      : samplePool(variants, count, random);
    candidates.push(...marks.map(variant => ({kind: other, variant})));
  });
  // Keep the established numeric answer ID and its position in the saved order.
  const shelf = samplePool(candidates, candidates.length, random);
  shelf.splice(target, 0, {kind, variant: target});
  return shelf;
}

function validShelf(shelf, record) {
  if (!Array.isArray(shelf) || shelf.length !== variants.length) return false;
  const answer = shelf[record.target];
  if (answer?.kind !== record.kind || answer.variant !== record.target) return false;
  const pictures = new Set(), counts = new Map();
  for (const item of shelf) {
    if (!item || !airportItemKinds.includes(item.kind) || !variants.includes(item.variant)) return false;
    pictures.add(item.kind + ':' + item.variant);
    counts.set(item.kind, (counts.get(item.kind) || 0) + 1);
  }
  return pictures.size === shelf.length && counts.size >= 2 && counts.size <= 3 &&
    counts.get(record.kind) <= 4 && [...counts.values()].every(count => count >= 2);
}

export function restoreAirportShelf(entry, record, round) {
  if (validShelf(entry.shelf, record)) return entry.shelf.map(item => ({...item}));
  // Old saves only stored the permutation. Derive the same mixed artwork each
  // time the old save is opened, without disturbing its questions or positions.
  let seed = 0;
  for (const c of entry.caseId + '/' + entry.guestId + '/' + entry.order.join('')) {
    seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  }
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return makeAirportShelf(record, shelfPatterns[round], random);
}
