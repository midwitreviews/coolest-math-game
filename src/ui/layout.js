// Stat bar, sidebar and view switching.
import { h, mount, bar, btn } from './dom.js';
import { G, now, markDirty, save } from '../game.js';
import { TABS, DEPTS, tabById } from './tabs.js';
import { computeStats } from '../systems/stats.js';
import { currentBoss, bossMaxHP, ensureBoss } from '../systems/boss.js';
import { jobLevel } from '../systems/jobs.js';
import { fmtSI, fmtMoney, fmtNum, fmtTime } from '../format.js';
import { modal } from './modal.js';
import { TUTORIALS } from '../content/cassie.js';
import { VIEWS } from './views.js';

// The stat bar and sidebar are built once and then patched in place, so CSS animations
// (logo wobble, progress stripes, badge pulse) never restart on the 1 s logic tick.
let sb = null;
function buildStatbar() {
  const el = document.getElementById('statbar');
  const val = () => h('b');
  sb = { force: val(), mass: val(), accel: val(), mult: val(), money: val(), bossSig: null };
  sb.multWrap = h('span.stat', { title: 'Force multiplier from trinkets' }, h('span.k', '×'), sb.mult);
  sb.boss = h('div.statbar-boss');
  mount(el,
    h('span.stat.title', h('b', 'FORCE STATION')),
    h('span.stat.force', { title: 'Force (N, newtons) = Mass × Accel. Each correct boss answer deals your Force as damage.' }, h('span.k', 'Force'), sb.force),
    h('span.stat', { title: 'Mass in kg (kilograms): base 60 kg plus gear.' }, h('span.k', 'Mass'), sb.mass),
    h('span.stat', { title: 'Accel in m/s² (metres per second, per second). Mastery ranks raise it.' }, h('span.k', 'Accel'), sb.accel),
    sb.multWrap,
    h('span.stat', { title: 'Spacebucks: station currency.' }, h('span.k', 'Spacebucks'), sb.money),
    sb.boss);
}
const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };
export function renderStatbar() {
  if (!sb) buildStatbar();
  const s = G.state, t = now();
  const st = computeStats(s, t);
  setText(sb.force, fmtSI(st.force, 'N'));
  setText(sb.mass, fmtSI(st.mass, 'kg'));
  setText(sb.accel, fmtNum(st.accel, 4) + ' m/s²');
  setText(sb.mult, fmtNum(st.mult, 3));
  sb.multWrap.style.display = st.mult > 1 ? '' : 'none';
  setText(sb.money, fmtMoney(s.money));
  const boss = ensureBoss(s);
  const sig = boss ? `${boss.id}:${s.boss.phase}` : 'done';
  if (sig !== sb.bossSig) {
    sb.bossSig = sig;
    if (boss) {
      const phase = boss.cert ? ` (phase ${s.boss.phase + 1}/${boss.phases.length})` : '';
      sb.hp = bar(1, '', 'hp');
      mount(sb.boss, h('span.k.dim', 'Boss:'), h('a', { href: '#', on: { click: e => { e.preventDefault(); showTab('boss'); } } }, boss.name + phase), sb.hp);
    } else { sb.hp = null; mount(sb.boss, h('span.good', 'Chapter 1 complete. Chapter 2 coming soon.')); }
  }
  if (boss && sb.hp) {
    const max = bossMaxHP(boss), f = Math.max(0, Math.min(1, s.boss.hp / max));
    const w = (f * 100).toFixed(1) + '%';
    if (sb.hp.firstChild.style.width !== w) sb.hp.firstChild.style.width = w;
    setText(sb.hp.lastChild, `${fmtSI(Math.max(0, s.boss.hp), 'N')} / ${fmtSI(max, 'N')}`);
  }
}

let sideSig = '';
export function renderSidebar() {
  const s = G.state, t = now();
  const force = computeStats(s, t).force;
  // Locked tabs are hidden, not greyed (SPEC §4); the boss strip and roadmaps say what's next.
  const groups = [[null, TABS.filter(x => x.pinned && VIEWS[x.id] && x.unlocked(s))], ...DEPTS.map(d => [d, TABS.filter(x => x.dept === d && !x.pinned && VIEWS[x.id] && x.unlocked(s))])];
  const rows = [];
  for (const [d, tabs] of groups) {
    if (!tabs.length) continue;
    rows.push({ dept: d });
    for (const tab of tabs) {
      const ok = tab.unlocked(s);
      rows.push({ tab, ok, badge: !!(ok && tab.badge?.(s, t, force)), lvl: tab.job && ok ? jobLevel(s, tab.job) : null });
    }
  }
  const sig = G.tab + '|' + rows.map(r => r.dept !== undefined ? 'd' + r.dept : `${r.tab.id}${r.ok ? 1 : 0}${r.badge ? 1 : 0}${r.lvl ?? ''}`).join(',');
  if (sig === sideSig) return;
  sideSig = sig;
  const kids = rows.map(r => {
    if (r.dept !== undefined) return r.dept ? h('div.dept.' + r.dept, r.dept) : null;
    const { tab, ok, badge } = r;
    return h('button.tab' + (G.tab === tab.id ? '.active' : '') + (ok ? '' : '.locked') + (tab.pinned ? '.pinned' : ''), {
      title: ok ? tab.name : `Locked: ${tab.lock}`, 'data-tab': tab.id,
      on: { click: () => ok ? showTab(tab.id) : modal(`${tab.icon} ${tab.name} (locked)`, h('p', `Unlocks by: ${tab.lock}.`)) } },
      h('span.ic', ok ? tab.icon : '🔒'), h('span.nm' + (tab.name.split(' ').some(w => w.length > 12) ? '.long' : ''), tab.name),
      badge ? h('span.badge' + (tab.badgeRed ? '.red' : '')) : null,
      tab.job ? h('span.lvl', ok ? `Lv ${r.lvl}` : '') : null);
  });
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
