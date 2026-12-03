// Stat bar, sidebar and view switching.
import { h, mount, bar, btn } from './dom.js';
import { G, now, markDirty, save } from '../game.js';
import { TABS, DEPTS, tabById } from './tabs.js';
import { computeStats } from '../systems/stats.js';
import { currentBoss, bossMaxHP, ensureBoss } from '../systems/boss.js';
import { jobLevel } from '../systems/jobs.js';
import { fmtSI, fmtMoney, fmtNum, fmtTime } from '../format.js';
import { drinkBuff } from '../systems/buffs.js';
import { itemDef } from '../content/items.js';
import { modal } from './modal.js';
import { TUTORIALS } from '../content/cassie.js';
import { VIEWS } from './views.js';

export function renderStatbar() {
  const s = G.state, t = now();
  const st = computeStats(s, t);
  const boss = ensureBoss(s);
  const db = drinkBuff(s, t);
  let bossEl;
  if (boss) {
    const max = bossMaxHP(boss);
    const phase = boss.cert ? ` (phase ${s.boss.phase + 1}/${boss.phases.length})` : '';
    bossEl = h('div.statbar-boss', h('span.k.dim', 'Boss:'), h('a', { href: '#', on: { click: e => { e.preventDefault(); showTab('boss'); } } }, boss.name + phase),
      bar(s.boss.hp / max, `${fmtSI(Math.max(0, s.boss.hp), 'N')} / ${fmtSI(max, 'N')}`, 'hp'));
  } else bossEl = h('div.statbar-boss', h('span.good', 'All evaluations passed. Chapter 4 coming soon.'));
  mount(document.getElementById('statbar'),
    h('span.stat.title', h('b', 'FORCE STATION')),
    h('span.stat.force', h('span.k', 'Force'), h('b', fmtSI(st.force, 'N'))),
    h('span.stat', h('span.k', 'Mass'), h('b', fmtSI(st.mass, 'kg'))),
    h('span.stat', h('span.k', 'Accel'), h('b', fmtNum(st.accel, 4) + ' m/s²')),
    st.mult > 1 ? h('span.stat', h('span.k', '×'), h('b', fmtNum(st.mult, 3))) : null,
    h('span.stat', h('span.k', 'Spacebucks'), h('b', fmtMoney(s.money))),
    db ? h('span.stat.small', `${itemDef(db.item).icon} +${Math.round(db.accel * 100)}% Accel ${fmtTime(db.expiresAt - t)}`) : null,
    bossEl);
}

export function renderSidebar() {
  const s = G.state, t = now();
  const force = computeStats(s, t).force;
  const kids = [];
  for (const d of DEPTS) {
    const tabs = TABS.filter(x => x.dept === d && VIEWS[x.id]);
    if (!tabs.length) continue;
    kids.push(h('div.dept.' + d, d));
    for (const tab of tabs) {
      const ok = tab.unlocked(s);
      const badge = ok && tab.badge?.(s, t, force);
      const el = h('button.tab' + (G.tab === tab.id ? '.active' : '') + (ok ? '' : '.locked'), {
        title: ok ? tab.name : `Locked: ${tab.lock}`, 'data-tab': tab.id,
        on: { click: () => ok ? showTab(tab.id) : modal(`${tab.icon} ${tab.name} (locked)`, h('p', `Unlocks by: ${tab.lock}.`)) } },
        h('span', ok ? tab.icon : '🔒'), h('span', tab.name),
        badge ? h('span.badge' + (tab.badgeRed ? '.red' : '')) : null,
        tab.job ? h('span.lvl', ok ? `Lv ${jobLevel(s, tab.job)}` : '') : null);
      kids.push(el);
    }
  }
  mount(document.getElementById('sidebar'), kids);
}

export function showTab(id, opts = {}) {
  const tab = tabById(id);
  if (!tab || !tab.unlocked(G.state) || !VIEWS[id]) return;
  try { G.view?.destroy?.(); } catch (e) { console.error(e); }
  G.view = null; G.tab = id; G.currentProblem = null;
  const root = document.getElementById('center');
  mount(root);
  root.scrollTop = 0;
  G.view = VIEWS[id].render(root, opts) || {};
  markDirty('side');
  if (!G.state.tutorialsSeen[id] && TUTORIALS[id]) { G.state.tutorialsSeen[id] = true; showTutorial(id); save(); }
}
export function showTutorial(id) {
  const lines = TUTORIALS[id];
  if (!lines) return;
  modal(`CASSIE: ${tabById(id)?.name ?? id}`, h('div.cassie', lines.map(l => h('p', l))), [{ label: 'Understood' }]);
}
// Standard view header with "?" button.
export function viewTitle(id, title, ...extra) {
  return h('h1.view-title', title, ...extra, h('span.help', btn('?', () => showTutorial(id), 'small', { title: 'CASSIE tutorial' })));
}
