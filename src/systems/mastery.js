// Mastery per problem type (SPEC §2.4).
import { B } from '../balance.js';
import { PROBLEMS } from '../problems/registry.js';
import { emit } from '../events.js';

export function median(arr) {
  if (!arr.length) return Infinity;
  const s = arr.slice().sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export function getM(state, type) {
  if (!state.mastery[type]) state.mastery[type] = { window: [], peak: 0, lastManual: 0, streak: 0, total: 0 };
  return state.mastery[type];
}
// Rank from a window of {acc, sec}.
export function rankOf(window, par) {
  let rank = 0;
  const n = window.length;
  const mean = n ? window.reduce((s, w) => s + w.acc, 0) / n : 0;
  const med = median(window.map(w => w.sec));
  B.mastery.ranks.forEach((r, i) => {
    if (n >= r.minSolves && mean >= r.meanAcc && (r.speed === null || med <= r.speed * par)) rank = i + 1;
  });
  return rank;
}
// Progress toward the next rank, for display.
export function nextRankInfo(state, type) {
  const m = getM(state, type), par = PROBLEMS[type]?.par ?? 30;
  const next = B.mastery.ranks[m.peak];
  const n = m.window.length;
  const mean = n ? m.window.reduce((s, w) => s + w.acc, 0) / n : 0;
  const med = median(m.window.map(w => w.sec));
  return { peak: m.peak, current: rankOf(m.window, par), next, n, mean, med, par };
}
export function recordSolve(state, type, acc, sec, now = Date.now()) {
  const m = getM(state, type);
  m.window.push({ acc: Math.max(0, Math.min(1, acc)), sec: Math.max(0, sec) });
  if (m.window.length > B.mastery.window) m.window.splice(0, m.window.length - B.mastery.window);
  m.lastManual = now; m.total = (m.total ?? 0) + 1;
  m.streak = acc >= B.automation.overclock.minAcc ? (m.streak ?? 0) + 1 : 0;
  if (m.streak >= B.automation.overclock.streak) { m.streak = 0; onStreak?.(state, type, now); }
  const r = rankOf(m.window, PROBLEMS[type]?.par ?? 30);
  if (r > m.peak) {
    m.peak = r;
    emit('mastery', `Mastery: ${PROBLEMS[type]?.title ?? type} reached rank ${r}.`, { type, rank: r });
    if (r >= B.mastery.blueprintRank) onRank3?.(state, type);
  }
  return m;
}
let onRank3 = null, onStreak = null;
export function setRank3Hook(fn) { onRank3 = fn; }
export function setStreakHook(fn) { onStreak = fn; }
export function totalRanks(state) { return Object.values(state.mastery).reduce((s, m) => s + (m.peak || 0), 0); }
export function peakRank(state, type) { return state.mastery[type]?.peak ?? 0; }
