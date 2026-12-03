// Snack Extruder logic shared by the minigame and automation: random orders from unlocked snacks.
import { B } from '../balance.js';
import { jobLevel, difficultyFor } from './jobs.js';
import { generate } from '../problems/registry.js';
import { CUSTOMERS } from '../content/drinks.js';

export function snackAvailable(s, sn) { const d = B.snacks[sn]; return jobLevel(s, 'kitchen') >= d.level && (!d.unlock || !!s.unlocks[d.unlock]); }
export function makeSnackOrder(s, rng, startedAt = Date.now()) {
  const sn = rng.pick(Object.keys(B.snacks).filter(x => snackAvailable(s, x)));
  const [lo, hi] = B.snacks[sn].cm;
  const problem = generate('unit-length', rng, difficultyFor(s, 'kitchen'), { targetCm: rng.float(lo, hi) });
  problem.tol = B.extruder.tol;
  return { snack: sn, customer: rng.pick(CUSTOMERS), problem, startedAt };
}
