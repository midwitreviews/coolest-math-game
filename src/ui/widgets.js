// Shared widgets: mastery panel for minigame views.
import { h, bar } from './dom.js';
import { G } from '../game.js';
import { jobLevel, xpForLevel, JOB_NAMES } from '../systems/jobs.js';

// Mastery is recorded but hidden in chapter 1 (SPEC §2.4): views only show the job level bar.
export function masteryPanel(types, job) {
  const s = G.state;
  if (!job) return null;
  const L = jobLevel(s, job), xp = s.jobs[job].xp, a = xpForLevel(L), b = xpForLevel(L + 1);
  return h('div.panel', h('div.row', h('span.small', `${JOB_NAMES[job]} Lv ${L}`), h('div', { style: { flex: 1 } }, bar((xp - a) / Math.max(1, b - a), `${Math.floor(xp)} / ${b} xp`, 'xp'))));
}
