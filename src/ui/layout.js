// Stat bar, sidebar and view switching.
import { h, mount, bar, btn } from './dom.js';
import { G, now, markDirty, save } from '../game.js';
import { TABS, DEPTS, tabById } from './tabs.js';
import { computeStats } from '../systems/stats.js';
import { currentBoss, bossMaxHP, ensureBoss, bossWaitText, damageFor, hitsToKill, bossMinHits } from '../systems/boss.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { recipeName } from '../content/recipes.js';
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
  sb = { force: val(), mass: val(), accel: val(), money: val(), bossSig: null, prev: null, prevHits: null };
  sb.massWrap = h('span.stat', h('span.k', 'Mass'), sb.mass);
  sb.accelWrap = h('span.stat', h('span.k', 'Accel'), sb.accel);
  sb.strip = h('div.bossstrip', { title: 'Open the boss tab', on: { click: () => showTab('boss') } });
  mount(el,
    h('span.stat.title', h('b', 'FORCE STATION'), h('small', 'HALCYON RELAY · DECK 3')),
    h('span.stat.force', { title: 'Force (N, newtons) = Mass × Accel. Each correct boss answer deals your Force as damage.' }, h('span.k', 'Force'), sb.force),
    sb.massWrap, sb.accelWrap,
    h('span.stat.money', { title: 'Money: earned by serving customers at the Bar.' }, sb.money),
    sb.strip);
}
const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };
const setTitle = (el, t) => { if (el.title !== t) el.title = t; };
// Hover breakdowns.
export function massBreakdown(s, st) {
  const gear = st.gearParts.map(([id, p]) => `${itemDef(id).name} +${fmtNum(p * 100, 3)}%`).join(', ');
  return `Mass ${fmtSI(st.mass, 'kg')} = (${B.stats.baseMass} base + ${fmtNum(st.food, 4)} food) × ${fmtNum(1 + st.gearPct, 4)} gear` +
    (gear ? `\nGear: ${gear}` : '\nNo Mass gear equipped yet (Cargo).') + '\nSnacks served add permanent food Mass.';
}
export function accelBreakdown(s, st) {
  const parts = st.recipeParts.map(([rid, b]) => `${recipeName(rid)} ${fmtNum(b, 3)}${b >= B.recipes[rid].accel - 1e-12 ? ' (full)' : ''}`).join(', ');
  return `Accel ${fmtNum(st.accel, 4)} m/s² = ${B.stats.baseAccel} base + recipes` + (parts ? `\nRecipes: ${parts}` : '\nServe drinks to fill each recipe\'s Accel bonus.');
}
function pop(anchor, text) {
  const r = anchor.getBoundingClientRect();
  const p = h('div.statpop', text);
  p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.bottom - 6) + 'px';
  document.body.appendChild(p);
  setTimeout(() => p.remove(), 1600);
}
export function renderStatbar() {
  if (!sb) buildStatbar();
  const s = G.state, t = now();
  const st = computeStats(s, t);
  setText(sb.force, fmtSI(st.force, 'N'));
  setText(sb.mass, fmtSI(st.mass, 'kg'));
  setText(sb.accel, fmtNum(st.accel, 4) + ' m/s²');
  setText(sb.money, fmtMoney(s.money));
  setTitle(sb.massWrap, massBreakdown(s, st));
  setTitle(sb.accelWrap, accelBreakdown(s, st));
  // live pops when Mass or Accel grow (snacks and drinks served)
  if (sb.prev) {
    const dm = st.mass - sb.prev.mass, da = st.accel - sb.prev.accel;
    if (dm > 1e-6) pop(sb.massWrap, `+${fmtNum(dm, 2)} kg`);
    if (da > 1e-9) pop(sb.accelWrap, `+${fmtNum(da, 2)} m/s²`);
    const dc = s.money - sb.prev.money;
    if (dc >= 1) pop(sb.money, `+${fmtMoney(dc)}`);
  }
  sb.prev = { mass: st.mass, accel: st.accel, money: s.money };
  renderBossStrip(s, st.force);
}
// Boss strip on every tab: HP bar, yellow Force bar at the same scale, hits to kill.
function renderBossStrip(s, force) {
  const boss = ensureBoss(s);
  const wait = boss ? bossWaitText(s, boss) : '';
  const sig = boss ? `${boss.id}:${wait ? 'w' : ''}` : 'done';
  if (sig !== sb.bossSig) {
    sb.bossSig = sig; sb.prevHits = null;
    if (!boss) { sb.hp = null; mount(sb.strip, h('span.good', 'Chapter 1 complete. Chapter 2 coming soon.')); return; }
    sb.hp = bar(1, '', 'hp'); sb.dmg = bar(0, '', 'force'); sb.hits = h('b.hits');
    mount(sb.strip, h('span.bs-name', h('span.k', 'Boss: '), `${boss.icon} ${boss.name}`),
      wait ? h('span.bs-wait', wait) : h('div.bs-bars', sb.hp, sb.dmg),
      wait ? null : h('span.bs-hits', 'hits to kill: ', sb.hits));
  }
  if (!boss || wait) return;
  const max = bossMaxHP(boss), hp = Math.max(0, s.boss.hp);
  const mh = bossMinHits(boss);
  const dmg = damageFor(force, max, 1, mh);
  const setW = (b, f) => { const w = (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%'; if (b.firstChild.style.width !== w) b.firstChild.style.width = w; };
  setW(sb.hp, hp / max); setText(sb.hp.lastChild, `${fmtSI(hp, 'N')} / ${fmtSI(max, 'N')}`);
  setW(sb.dmg, dmg / max); setText(sb.dmg.lastChild, `one hit: ${fmtSI(dmg, 'N')}${dmg >= max / mh - 1e-9 ? ' (cap)' : ''}`);
  const hits = hitsToKill(hp, force, max, mh);
  setText(sb.hits, String(hits));
  if (sb.prevHits !== null && hits < sb.prevHits) { sb.hits.classList.remove('flash'); void sb.hits.offsetWidth; sb.hits.classList.add('flash'); }
  sb.prevHits = hits;
}

let sideSig = '';
export function renderSidebar() {
  const s = G.state, t = now();
  const force = computeStats(s, t).force;
  // Locked tabs are hidden, not greyed; the boss strip and roadmaps say what's next.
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
    return h('button.tab.d-' + tab.dept + (G.tab === tab.id ? '.active' : '') + (ok ? '' : '.locked') + (tab.pinned ? '.pinned' : ''), {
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
