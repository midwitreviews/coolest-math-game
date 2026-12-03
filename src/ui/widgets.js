// Shared widgets: mastery panel for minigame views.
import { h, bar } from './dom.js';
import { G } from '../game.js';
import { nextRankInfo } from '../systems/mastery.js';
import { PROBLEMS } from '../problems/registry.js';
import { jobLevel, xpForLevel, JOB_NAMES } from '../systems/jobs.js';
import { pct, fmtNum } from '../format.js';
import { isAutomated } from '../systems/modifiers.js';
import { B } from '../balance.js';

export function masteryPanel(types, job) {
  const s = G.state;
  const rows = types.map(t => {
    const i = nextRankInfo(s, t);
    const nx = i.next;
    let prog = 'Max rank.';
    if (nx) {
      const parts = [`${Math.min(i.n, nx.minSolves)}/${nx.minSolves} solves`, `mean ${pct(i.mean)} / ${pct(nx.meanAcc)}`];
      if (nx.speed) parts.push(`median ${fmtNum(i.med, 3)} s / ${fmtNum(nx.speed * i.par, 3)} s`);
      prog = `Next ★${i.peak + 1}: ${parts.join(' · ')}`;
    }
    return h('tr', h('td', PROBLEMS[t].title), h('td', '★'.repeat(i.peak) + '☆'.repeat(5 - i.peak)), h('td.small.dim', prog),
      isAutomated(s, t) ? h('td.small.warn', `Automated: manual pays ×${B.automation.manualRewardMult}`) : h('td'));
  });
  let jobRow = null;
  if (job) {
    const L = jobLevel(s, job), xp = s.jobs[job].xp, a = xpForLevel(L), b = xpForLevel(L + 1);
    jobRow = h('div.row', h('span.small', `${JOB_NAMES[job]} Lv ${L}`), h('div', { style: { flex: 1 } }, bar((xp - a) / Math.max(1, b - a), `${Math.floor(xp)} / ${b} xp`, 'xp')));
  }
  return h('div.panel', h('h3', 'Mastery'), jobRow, h('table.t', rows));
}
