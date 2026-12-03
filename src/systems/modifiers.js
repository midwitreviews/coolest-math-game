// Cross-system modifiers: gear tolerances, manual-reward reduction, overclock.
import { B } from '../balance.js';
import { gearBonus } from './stats.js';

export function ch1TolMult(state) { return 1 + gearBonus(state, 'ch1Tol'); }
export function moduleForType(type) { return Object.entries(B.modules).find(([, m]) => m.type === type)?.[0] ?? null; }
export function isAutomated(state, type) {
  const mod = moduleForType(type);
  return !!mod && (state.automation?.slots ?? []).includes(mod);
}
// After automation, manual rounds of that type pay 0.2× and 50% XP.
export function manualMult(state, type) {
  return isAutomated(state, type) ? { reward: B.automation.manualRewardMult, xp: B.automation.manualXpMult } : { reward: 1, xp: 1 };
}
export function overclockStacks(state, type, now = Date.now()) {
  const arr = state.automation?.overclock?.[type] ?? [];
  return arr.filter(t => t > now).length;
}
export function overclockMult(state, type, now = Date.now()) {
  return 1 + B.automation.overclock.bonus * overclockStacks(state, type, now);
}
