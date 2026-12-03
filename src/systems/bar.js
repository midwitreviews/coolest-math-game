// Bar logic helpers shared by the minigame and automation.
import { B } from '../balance.js';
import { jobLevel } from './jobs.js';

export function drinkUnlocked(state, d) {
  if (jobLevel(state, 'bar') < d.level) return false;
  if (d.level >= B.bar.tier2Level && !state.unlocks.barTier2) return false;
  return true;
}
export function drinkLockText(state, d) {
  if (jobLevel(state, 'bar') < d.level) return `Bar level ${d.level}`;
  if (d.level >= B.bar.tier2Level && !state.unlocks.barTier2) return 'Needs the 1.3b boss';
  return '';
}
// Each ingredient in a recipe consumes one unit of that item.
export function drinkIngredients(d) { const r = {}; for (const i of d.ings) r[i] = (r[i] ?? 0) + 1; return r; }
