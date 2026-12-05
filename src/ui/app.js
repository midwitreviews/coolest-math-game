// App shell: header, menu, recipes and machines, shop, log, debug panel. Each panel re-renders
// only when its signature changes; live numbers (money, progress bars) update every tick.
import { B } from '../balance.js';
import { G } from '../game/context.js';
import { save, clearSave, newState } from '../game/state.js';
import {
  incomePerSec, running, automated, calibrated, blocked, hasStock, stockItem, stockLeft, buyable, machinePeriod, setMenu, awayRate, avgPay,
  canBuyTier, buyTier, tierLearned, tierOpen, canBuyMachine, buyMachine, canBuyShop, buyShop, canBuyStock, buyStock,
  startCrisis, simulate, machineValue, qualityMult, itemValue, RECIPE_ORDER,
} from '../game/bar.js';
import { gradeBadge, gradeLine } from './hydro.js';
import { seated } from '../game/counter.js';
import { PLANTS, PLANT_ORDER } from '../content/botany.js';
import { debugSolve, hydroPanel, hydroSig, plantsPanel, plantsSig, traysPanel, traysSig } from './hydro.js';
import { prefs, savePrefs } from './prefs.js';
import { RECIPES, MACHINES, SHOP, CRISES } from '../content/bar.js';
import { h, mount, btn } from './dom.js';
import { initTools } from './tools.js';
import { seatPanel, seatSig, seatKeys, perfectPour, stopHold } from './seat.js';
import { pct } from '../lib/format.js';
import { fmtNum, fmtTime } from '../lib/format.js';

export const cash = x => (Math.abs(x) < 1000 ? `$${x.toFixed(2)}` : `$${fmtNum(x, 4)}`);
const panels = [];
let pendingNote = null;
// Which department is on screen. The counter keeps running on the other tab: customers still wait.
export const ui = { tab: 'bar' };
export function showTab(tab) { if (ui.tab === tab) return; stopHold(); ui.tab = tab; document.body.dataset.tab = tab; refresh(true); }

// Run a game action, then save and redraw.
export function act(fn) {
  const r = fn(G.s);
  save(G.s);
  refresh(true);
  return r;
}

// Fading notes stacked in the bottom-right corner, over the page, so nothing else moves.
export function toast(content, cls = '', ms = 3000) {
  let box = document.getElementById('toasts');
  if (!box) { box = h('div#toasts', { 'aria-live': 'polite' }); document.body.append(box); }
  const el = h('div.toast' + (cls ? '.' + cls : ''), content);
  box.append(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 600);
}

export function awayNote(sec, earned, drinks) { pendingNote = { sec, earned, drinks }; }

function panel(el, sig, render) { panels.push({ el, sig, render, last: null }); }

export function initApp() {
  const top = document.getElementById('top'), seat = document.getElementById('seat'), mid = document.getElementById('middle');
  initTools();
  const money = h('b.money'), rate = h('span.rate');
  const mute = btn(prefs.sound ? '🔊' : '🔇', () => { prefs.sound = !prefs.sound; savePrefs(); mute.textContent = prefs.sound ? '🔊' : '🔇'; }, 'small icon', { title: 'Sound on/off' });
  const barTab = h('button.tab', { type: 'button', on: { click: () => showTab('bar') } });
  const hydroTab = h('button.tab', { type: 'button', on: { click: () => showTab('hydro') } });
  const produce = h('div.produce');
  mount(top, h('div.brand', h('span.logo', '🛰️'), h('div', h('div.title', 'Derelict Station'), h('div.sub', 'one department at a time'))),
    h('nav.tabs', barTab, hydroTab), h('div.cash', produce, h('div.money-box', money, rate), mute));
  top.live = () => {
    const s = G.s, waiting = seated(s).length;
    money.textContent = cash(s.money); rate.textContent = `+${cash(incomePerSec(s))}/s while away`;
    mount(barTab, '🍸 Bar', waiting && ui.tab !== 'bar' ? h('span.badge', String(waiting)) : null);
    mount(hydroTab, s.botany.open ? '🌱 Hydroponics' : '🌑 Hydroponics', s.botany.open ? null : h('span.small.dim', ' dark'));
    barTab.classList.toggle('on', ui.tab === 'bar'); hydroTab.classList.toggle('on', ui.tab === 'hydro');
    mount(produce, s.botany.open ? PLANT_ORDER.map(p => h('span.chip', { title: PLANTS[p].name }, `${PLANTS[p].icon} ${Math.floor(s.produce[p])}`)) : null);
  };
  document.body.dataset.tab = ui.tab;

  const menuEl = h('div.panel'), recipesEl = h('div.panel'), shopEl = h('div.panel'), logEl = h('div.panel.log');
  const plantsEl = h('div.panel'), traysEl = h('div.panel'), log2El = h('div.panel.log');
  mount(mid, h('div.dept.dept-bar', menuEl, recipesEl, shopEl, logEl), h('div.dept.dept-hydro', plantsEl, traysEl, log2El));
  panel(seat, () => ui.tab + (ui.tab === 'bar' ? seatSig() : hydroSig()), () => (ui.tab === 'bar' ? seatPanel() : hydroPanel()));
  panel(menuEl, menuSig, menuPanel);
  panel(recipesEl, recipesSig, recipesPanel);
  panel(shopEl, shopSig, shopPanel);
  panel(logEl, () => G.s.log.length + ':' + (G.s.log[0]?.t ?? ''), logPanel);
  panel(plantsEl, plantsSig, plantsPanel);
  panel(traysEl, traysSig, traysPanel);
  panel(log2El, () => G.s.log.length + ':' + (G.s.log[0]?.t ?? ''), logPanel);
  initDebug();
  document.addEventListener('keydown', e => { if (ui.tab === 'bar') seatKeys(e); });
  document.addEventListener('keyup', seatKeys);
  refresh(true);
  if (pendingNote) {
    const n = pendingNote; pendingNote = null;
    toast(`Welcome back. While you were away (${fmtTime(n.sec * 1000)}), your machines served ${n.drinks} customers for ${cash(n.earned)}.`, 'good');
  }
}

export function refresh(force = false) {
  for (const p of panels) {
    const sg = p.sig();
    if (force || sg !== p.last) { p.last = sg; mount(p.el, p.render()); }
    p.el.querySelectorAll?.('[data-live]').forEach(n => n.live?.());
  }
  document.getElementById('top').live?.();
  for (const b of document.querySelectorAll('button[data-cost]')) b.disabled = G.s.money < Number(b.dataset.cost) || b.dataset.locked === '1';
}

// ---- menu ---------------------------------------------------------------------------
// A slot's machine serves the customers at the counter who order its recipe.
function slotStatus(rid) {
  const s = G.s;
  if (!rid) return h('span.dim', 'Empty slot');
  if (blocked(s, rid)) return h('span.bad', `⚠ Offline: ${CRISES[s.crisis.id].name}. Fix it at the counter.`);
  if (!calibrated(s, rid)) return h('span.warn', `Calibrating: ${s.recipes[rid].made}/${B.bar.calibrateRuns} good ones made by hand. Make it at the counter.`);
  if (!hasStock(s, rid)) return h('span.warn', `Out of ${stockItem(rid)}. `, buyable(rid) ? stockBtn(rid) : btn('Harvest more in Hydroponics', () => showTab('hydro'), 'small'));
  const it = stockItem(rid);
  return h('span.small', h('span.ok', '✓ Serving customers who order it. '),
    h('span.dim', `${cash(machineValue(s, rid))} each (quality ${pct(s.recipes[rid].quality)}), one every ${fmtNum(machinePeriod(s, rid), 3)} s${it ? ` · ${Math.floor(stockLeft(s, rid))} ${it} left` : ''}`));
}
function menuSig() {
  const s = G.s;
  return JSON.stringify([s.menu, s.crisis, s.menu.map(r => r && [automated(s, r), s.recipes[r].made, hasStock(s, r), Math.floor(Math.min(1e9, stockLeft(s, r))), s.recipes[r].speed, s.recipes[r].quality, itemValue(s, r)]),
    RECIPE_ORDER.map(r => s.recipes[r].machine)]);
}
function menuPanel() {
  const s = G.s;
  const machines = RECIPE_ORDER.filter(r => s.recipes[r].machine);
  return [h('h3', '📋 Menu ', h('span.small.dim', '(machines on the menu serve the customers who order them, even while you\'re away)')),
    s.menu.map((rid, i) => {
      const sel = h('select', { 'aria-label': `menu slot ${i + 1}`, on: { change: e => act(st => setMenu(st, i, e.target.value || null)) } },
        h('option', { value: '' }, '— empty —'),
        machines.filter(r => r === rid || !s.menu.includes(r)).map(r => h('option', { value: r, selected: r === rid }, `${RECIPES[r].icon} ${RECIPES[r].name}`)));
      return h('div.slot', h('div.slot-head', h('b', `Slot ${i + 1}`), sel), h('div.slot-status', slotStatus(rid)));
    }),
    machines.length ? null : h('p.small.dim', 'Buy a machine for a recipe to put it on the menu. Customers who order anything else wait for you.')];
}

// ---- recipes and machines -----------------------------------------------------------------
export function costBtn(label, cost, fn, cls = '', locked = false) {
  const b = btn(`${label} · ${cash(cost)}`, () => act(fn), cls, { 'data-cost': cost, 'data-locked': locked ? '1' : '0' });
  b.disabled = G.s.money < cost || locked;
  return b;
}
function recipesSig() {
  const s = G.s;
  return JSON.stringify([RECIPE_ORDER.map(r => [s.recipes[r].unlocked, s.recipes[r].machine, s.recipes[r].made, s.recipes[r].quality, itemValue(s, r)]), s.owned, s.botany.plants]);
}
function recipeRow(rid) {
  const s = G.s, r = s.recipes[rid], d = B.recipes[rid], c = RECIPES[rid];
  const cal = Math.min(r.made, B.bar.calibrateRuns), q = calibrated(s, rid) ? pct(r.quality) : null;
  const qline = q ? `quality ${q} (worth ${pct(qualityMult(r.quality))} of the price; your best ${B.bar.calibrateRuns} in a row)` : '';
  return h('div.recipe',
    h('div', h('b', `${c.icon} ${c.name}`), h('span.small.dim', ` · ${cash(itemValue(s, rid))} each`),
      d.plant ? gradeLine(s, d.plant) : null,
      h('div.small.dim', c.blurb),
      h('div.small', r.machine
        ? (calibrated(s, rid) ? `✓ ${MACHINES[rid]}: ${qline}` : `${MACHINES[rid]}: calibrating ${cal}/${B.bar.calibrateRuns}`)
        : `Good ones made by hand: ${r.made}${q ? ` · a machine would start at ${qline}` : ` (a machine needs ${B.bar.calibrateRuns} to calibrate)`}`)),
    r.machine ? null : costBtn(`Buy ${MACHINES[rid].toLowerCase()}`, d.machine, st => buyMachine(st, rid), 'primary'));
}
function recipesPanel() {
  const s = G.s;
  const known = RECIPE_ORDER.filter(r => s.recipes[r].unlocked);
  const tiers = B.tiers.map((t, i) => i).filter(i => !tierLearned(s, i));
  return [h('h3', '🍸 Recipes & machines'), known.map(recipeRow),
    tiers.length ? h('h4', 'New recipes') : null,
    tiers.map(i => {
      const t = B.tiers[i], open = tierOpen(s, i);
      const why = open ? null : t.needs ? `Restore the ${SHOP[t.needs].name.toLowerCase()} first.` : 'Learn the recipes above first.';
      return h('div.recipe.locked.tier', h('div', t.recipes.map(rid => h('div', h('b', `${RECIPES[rid].icon} ${RECIPES[rid].name}`), h('div.small.dim', RECIPES[rid].blurb)))),
        why ? h('span.small.dim', why) : costBtn('Learn both', t.cost, st => buyTier(st, i), 'primary'));
    })];
}

// ---- shop -------------------------------------------------------------------------------
function stockBtn(rid) {
  const d = B.stock[rid];
  return costBtn(`+${d.pack} ${d.item}`, d.cost, st => buyStock(st, rid), 'small');
}
function shopSig() {
  const s = G.s;
  return JSON.stringify([s.owned, RECIPE_ORDER.map(r => s.recipes[r].unlocked), Object.values(s.stock).map(Math.floor)]);
}
function shopPanel() {
  const s = G.s;
  const items = Object.keys(B.shop).filter(id => !s.owned[id] && (!B.shop[id].needs || s.owned[B.shop[id].needs]));
  const seen = new Set(), stocked = RECIPE_ORDER.filter(r => B.stock[r] && s.recipes[r].unlocked && !seen.has(B.stock[r].item) && seen.add(B.stock[r].item));
  return [h('h3', '🛒 Shop'),
    items.map(id => h('div.shopitem', h('div', h('b', `${SHOP[id].icon} ${SHOP[id].name}`), h('div.small.dim', SHOP[id].blurb)),
      costBtn('Buy', B.shop[id].cost, st => buyShop(st, id)))),
    stocked.length ? h('h4', 'Ingredients') : null,
    stocked.map(r => h('div.shopitem', h('div', `${B.stock[r].item}: `, h('b', String(Math.floor(s.stock[B.stock[r].item])))), stockBtn(r))),
    items.length || stocked.length ? null : h('p.small.dim', 'Nothing for sale right now.')];
}

function logPanel() {
  return [h('h3', '📜 Station log'), G.s.log.slice(0, 8).map(l => h('div.small', h('span.dim', `${fmtTime(l.t * 1000)} `), l.text))];
}

// ---- debug ------------------------------------------------------------------------------
function initDebug() {
  const el = document.getElementById('debug');
  const skip = sec => () => { simulate(G.s, sec, G.rng); save(G.s); refresh(true); toast(`Skipped ${fmtTime(sec * 1000)}.`); };
  const body = h('div.debug-body',
    btn('Skip 1 min', skip(60), 'small'), btn('Skip 10 min', skip(600), 'small'), btn('Skip 1 h', skip(3600), 'small'),
    btn('+$100', () => act(s => { s.money += 100; }), 'small'), btn('+$10k', () => act(s => { s.money += 1e4; }), 'small'),
    btn('Perfect pour', () => perfectPour(), 'small'),
    btn('Solve (hydro)', () => debugSolve(), 'small'),
    btn('+10 produce', () => act(s => { for (const k of Object.keys(s.produce)) s.produce[k] += 10; }), 'small'),
    btn('Learn all tiers', () => act(s => { for (const [i] of B.tiers.entries()) { if (!tierOpen(s, i)) continue; s.money += B.tiers[i].cost; buyTier(s, i); } }), 'small'),
    btn('Calibrate all (90%)', () => act(s => { for (const r of RECIPE_ORDER) if (s.recipes[r].unlocked) { s.recipes[r].made = Math.max(s.recipes[r].made, B.bar.calibrateRuns); s.recipes[r].quality = Math.max(s.recipes[r].quality, 0.9); } }), 'small'),
    btn('Trigger crisis', () => act(s => { if (!startCrisis(s, G.rng)) toast('Needs an automated drink on the menu.'); }), 'small'),
    btn('Reset game', () => { if (confirm('Delete the save and start over?')) { clearSave(); G.s = newState(); simulate(G.s, 0, G.rng); save(G.s); location.reload(); } }, 'small danger'));
  const toggle = () => el.classList.toggle('open');
  mount(el, h('button.debug-toggle', { type: 'button', on: { click: toggle }, title: 'Debug panel (`)' }, '🛠'), body);
  document.addEventListener('keydown', e => { if (e.key === '`' && !e.target.matches?.('input, textarea')) toggle(); });
}
