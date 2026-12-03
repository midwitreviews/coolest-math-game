// "Chapter 2: coming soon" screen after The Gala (SPEC §1.1), with run stats.
import { h } from './dom.js';
import { G, now } from '../game.js';
import { modal } from './modal.js';
import { computeStats } from '../systems/stats.js';
import { fmtSI, fmtTime } from '../format.js';
import { itemDef } from '../content/items.js';
import { B } from '../balance.js';

export function recipesMastered(s) {
  return Object.values(s.bar?.recipePoints ?? {}).filter(p => p >= B.bar.recipePoints).length;
}
export function gearFound(s) {
  const ids = new Set([...Object.keys(s.inv).filter(id => s.inv[id] > 0), ...Object.values(s.equip).filter(Boolean)]);
  return [...ids].filter(id => itemDef(id).type === 'gear');
}
export function showEnding() {
  const s = G.state, st = computeStats(s, now());
  const gear = gearFound(s);
  modal('Chapter 2: coming soon', h('div',
    h('p.cassie', 'CASSIE: The Gala went off without a single unit error. Corporate is suspicious. I have upgraded your file to "adequate". Do not frame it.'),
    h('table.t',
      h('tr', h('td', 'Time played'), h('td', fmtTime(s.playMs))),
      h('tr', h('td', 'Force'), h('td', fmtSI(st.force, 'N'))),
      h('tr', h('td', 'Recipes mastered'), h('td', String(recipesMastered(s)))),
      h('tr', h('td', 'Gear found'), h('td', gear.length ? gear.map(id => itemDef(id).icon + ' ' + itemDef(id).name).join(', ') : 'none'))),
    h('p', h('b', 'Chapter 2 (vectors) is coming soon.'), ' The station stays open: keep filling recipes, chasing rare gear and growing your Force.')), [{ label: 'Keep playing' }]);
}
