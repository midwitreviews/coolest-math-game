import { h } from './dom.js';
import { G, now } from '../game.js';
import { modal } from './modal.js';
import { computeStats } from '../systems/stats.js';
import { fmtSI, fmtTime } from '../format.js';
import { itemDef } from '../content/items.js';
import { PROBLEMS } from '../problems/registry.js';

export function showEnding() {
  const s = G.state, st = computeStats(s, now());
  const ranks = Object.entries(s.mastery).filter(([, m]) => m.peak > 0);
  modal('Demo complete: Halcyon Relay thanks you', h('div',
    h('p.cassie', 'CASSIE: Three chapters, eighteen evaluations, and the station is still mostly in one piece. I have upgraded your file to "acceptable". Do not frame it.'),
    h('table.t',
      h('tr', h('td', 'Time played'), h('td', fmtTime(s.playMs))),
      h('tr', h('td', 'Force'), h('td', fmtSI(st.force, 'N'))),
      h('tr', h('td', 'Bosses cleared'), h('td', String(s.stats.bossesCleared ?? 0))),
      h('tr', h('td', 'Mastery ranks'), h('td', ranks.length ? ranks.map(([t, m]) => `${PROBLEMS[t]?.title ?? t}: ${m.peak}`).join('; ') : 'none')),
      h('tr', h('td', 'Rares found'), h('td', s.rares.length ? s.rares.map(r => itemDef(r).icon + ' ' + itemDef(r).name).join(', ') : 'none yet'))),
    h('p', h('b', 'Chapter 4 coming soon.'), ' The game stays playable: keep chasing rares, mastery ranks and Force.')), [{ label: 'Keep playing' }]);
}
