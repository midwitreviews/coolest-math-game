// Global game handle shared by UI modules.
import { B } from './balance.js';
import { RNG } from './rng.js';
import { now as clockNow, advance } from './clock.js';
import { saveLocal } from './state.js';
import { emit } from './events.js';
import { addXp, difficultyFor } from './systems/jobs.js';
import { recordSolve } from './systems/mastery.js';
import { manualMult } from './systems/modifiers.js';

export const G = {
  state: null, rng: new RNG(Date.now()), tab: 'bar', view: null, currentProblem: null,
  dirty: new Set(), debug: false, ui: {},
};
export const now = clockNow;
export function markDirty(...keys) { for (const k of keys) G.dirty.add(k); }
export function save() { if (G.state) { G.state.lastSeen = now(); saveLocal(G.state); } }
export function setProblem(p) { G.currentProblem = p; G.ui.debugRefresh?.(); }
export function fastForward(ms) { advance(ms); G.ui.onFastForward?.(ms); }

// Standard bookkeeping for a manual minigame solve.
export function manualSolve(type, job, accuracy, seconds, baseXp) {
  const st = G.state;
  const mm = manualMult(st, type);
  recordSolve(st, type, accuracy, seconds, now());
  if (baseXp) addXp(st, job, Math.round(baseXp * mm.xp));
  markDirty('stats', 'side');
  return mm;
}
export function difficulty(job) { return difficultyFor(G.state, job); }
export { B, emit };
