// Job XP and levels: RuneScape-style curve, scaled (SPEC §2.5).
import { B } from '../balance.js';
import { emit } from '../events.js';

const TABLE = [0, 0]; // TABLE[L] = xp needed for level L
{
  let pts = 0;
  for (let l = 1; l < B.jobs.maxLevel; l++) {
    pts += Math.floor(l + 300 * Math.pow(2, l / 7));
    TABLE[l + 1] = Math.floor(Math.floor(pts / 4) * B.jobs.xpScale);
  }
}
// Chapter 1 jobs use their own 10-level table (B.jobs.xpTables); shelved jobs the old curve.
export function maxLevelOf(job) { return B.jobs.xpTables[job]?.length ?? B.jobs.maxLevel; }
export function xpForLevel(L, job = 'bar') {
  const t = B.jobs.xpTables[job];
  if (t) return t[Math.min(Math.max(L, 1), t.length) - 1];
  return TABLE[Math.min(Math.max(L, 1), B.jobs.maxLevel)];
}
export function levelFromXp(xp, job = 'bar') {
  let L = 1;
  const max = maxLevelOf(job);
  while (L < max && xp >= xpForLevel(L + 1, job)) L++;
  return L;
}
export function jobLevel(state, job) { return levelFromXp(state.jobs[job]?.xp ?? 0, job); }
export const JOB_NAMES = { bar: 'Bar', kitchen: 'Kitchen', quartermaster: 'Quartermaster', hydro: 'Hydroponics', shipping: 'Shipping Desk', refinery: 'Refinery', turret: 'Point Defense', courier: 'Courier' };

export function addXp(state, job, amount) {
  if (!state.jobs[job]) state.jobs[job] = { xp: 0 };
  const before = jobLevel(state, job);
  state.jobs[job].xp += Math.max(0, amount);
  const after = jobLevel(state, job);
  for (let L = before + 1; L <= after; L++) emit('levelup', `${JOB_NAMES[job]} reached level ${L}.`, { job, level: L });
  return after > before;
}
export function difficultyFor(state, job) {
  const L = jobLevel(state, job);
  let d = 1;
  for (const [min, diff] of B.jobs.difficultyByLevel) if (L >= min) d = diff;
  return d;
}
