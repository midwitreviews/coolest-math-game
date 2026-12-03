// Crew File: Force breakdown, job levels, mastery.
import { h, bar } from './dom.js';
import { G, now } from '../game.js';
import { viewTitle } from './layout.js';
import { computeStats } from '../systems/stats.js';
import { JOB_NAMES, jobLevel, xpForLevel } from '../systems/jobs.js';
import { PROBLEMS, TYPE_IDS } from '../problems/registry.js';
import { nextRankInfo } from '../systems/mastery.js';
import { fmtSI, fmtNum, fmtTime, pct } from '../format.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';

export const crewView = {
  render(root) {
    const s = G.state, st = computeStats(s, now());
    const jobs = Object.keys(JOB_NAMES).map(j => {
      const L = jobLevel(s, j), xp = s.jobs[j].xp, a = xpForLevel(L), b = xpForLevel(L + 1);
      return h('tr', h('td', JOB_NAMES[j]), h('td', `Lv ${L}`), h('td', L >= B.jobs.maxLevel ? 'max' : bar((xp - a) / (b - a), `${Math.floor(xp)} / ${b} xp`, 'xp')));
    });
    const mast = TYPE_IDS.map(t => {
      const i = nextRankInfo(s, t);
      return h('tr', h('td', `${PROBLEMS[t].section} ${PROBLEMS[t].title}`), h('td', `★${i.peak}`),
        h('td.small.dim', i.n ? `${i.n} solves · mean ${pct(i.mean)} · median ${fmtNum(i.med, 3)} s (par ${i.par} s)` : 'no practice yet'));
    });
    root.append(viewTitle('crew', '💳 Crew File'),
      h('div.grid2',
        h('div.panel', h('h3', 'Force'), h('table.t',
          h('tr', h('td', 'Mass'), h('td', `${B.stats.baseMass} base + ${fmtNum(st.gearMass, 4)} gear + ${Math.min(s.permMass.food, B.stats.foodMassCap).toFixed(2)} food + ${s.permMass.exotic} exotic = ${fmtSI(st.mass, 'kg')}`)),
          h('tr', h('td', 'Accel'), h('td', `(${B.stats.baseAccel} + ${fmtNum(st.gearAccel, 3)}) × (1 + 0.01 × ${st.ranks} ranks) × (1 + ${fmtNum(st.drink, 3)} drink) = ${fmtNum(st.accel, 4)} m/s²`)),
          h('tr', h('td', 'Multipliers'), h('td', `×${fmtNum(st.mult, 4)}`)),
          h('tr', h('td', h('b', 'Force')), h('td', h('b', fmtSI(st.force, 'N')))),
          h('tr', h('td', 'Play time'), h('td', fmtTime(s.playMs))),
          h('tr', h('td', 'Rares found'), h('td', s.rares.map(r => itemDef(r).icon).join(' ') || 'none')))),
        h('div.panel', h('h3', 'Jobs'), h('table.t', jobs))),
      h('div.panel', h('h3', 'Mastery (rolling window of the last 20 manual solves; peak rank kept)'), h('table.t', mast),
        h('p.small.dim', 'Ranks: 1 = 5 solves ≥50% · 2 = 10 ≥70% · 3 = 15 ≥80% (unlocks automation blueprint) · 4 = 20 ≥88% and median ≤ par · 5 = 20 ≥95% and median ≤ 0.7 par. Each rank: +1% Accel.')));
  },
};
