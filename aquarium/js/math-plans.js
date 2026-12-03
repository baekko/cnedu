import {MATH_BANK} from './math-bank.js';

export const mathProblems = new Map(MATH_BANK.map(problem => [problem.id, problem]));
const bands = [0, 1, 2].map(band => MATH_BANK.filter(problem => problem.band === band));

function shuffle(values, random) {
  const result = values.slice();
  for (let last = result.length - 1; last > 0; last--) {
    const next = Math.floor(random() * (last + 1));
    [result[last], result[next]] = [result[next], result[last]];
  }
  return result;
}

export function makeMathPlan(random = Math.random) {
  const chosen = bands.flatMap(group => shuffle(group, random).slice(0, 3).map(problem => problem.id));
  return shuffle(chosen, random);
}

export function normalizeMathPlan(plan) {
  if (!Array.isArray(plan) || plan.length !== 9 || new Set(plan).size !== 9) return null;
  const counts = [0, 0, 0];
  for (const id of plan) {
    const problem = mathProblems.get(id);
    if (!problem) return null;
    counts[problem.band]++;
  }
  return counts.every(count => count === 3) ? [...plan] : null;
}
