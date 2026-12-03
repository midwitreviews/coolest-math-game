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
export function save() { if (G.state && !G.resetting) { G.state.lastSeen = now(); saveLocal(G.state); } }
export function setProblem(p) { G.currentProblem = p; G.ui.debugRefresh?.(); if (p) G.ui.onProblem?.(p); }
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
// Problems on screen are stored in the save until answered, so reloading or switching tabs
// shows the same numbers instead of a fresh (possibly easier) roll. `tag` invalidates a stored
// entry when its context changed (e.g. a different boss phase or engine).
export function pending(key, make, tag = '') {
  const st = G.state;
  st.pending = st.pending || {};
  const cur = st.pending[key];
  if (cur && cur.tag === tag) return cur.value;
  const value = make();
  st.pending[key] = { tag, value };
  save();
  return value;
}
export function clearPending(key) { if (G.state.pending) delete G.state.pending[key]; }
export function hasPending(key) { return !!G.state.pending?.[key]; }
export function difficulty(job) { return difficultyFor(G.state, job); }
export { B, emit };
