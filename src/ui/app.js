// App shell: header, menu, recipes and machines, shop, log, debug panel. Each panel re-renders
// only when its signature changes; live numbers (money, progress bars) update every tick.
import { B } from '../balance.js';
import { G } from '../game/context.js';
import { save, clearSave, newState } from '../game/state.js';
import {
  incomePerSec, running, automated, calibrated, blocked, hasStock, stockItem, machinePeriod, setMenu,
  canBuyRecipe, buyRecipe, canBuyMachine, buyMachine, canBuyShop, buyShop, canBuyStock, buyStock,
  startCrisis, simulate, machineValue, qualityMult, setTraining, RECIPE_ORDER,
} from '../game/bar.js';
import { endShift } from '../game/shift.js';
import { prefs, savePrefs } from './prefs.js';
import { RECIPES, MACHINES, SHOP, CRISES } from '../content/bar.js';
import { h, mount, btn } from './dom.js';
import { initTools } from './tools.js';
import { seatPanel, seatSig, seatKeys, perfectPour } from './seat.js';
import { pct } from '../lib/format.js';
import { fmtNum, fmtTime } from '../lib/format.js';

export const cash = x => (Math.abs(x) < 1000 ? `$${x.toFixed(2)}` : `$${fmtNum(x, 4)}`);
const panels = [];
let pendingNote = null;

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
  const money = h('b.money'), rate = h('span.dim');
  const mute = btn(prefs.sound ? '🔊' : '🔇', () => { prefs.sound = !prefs.sound; savePrefs(); mute.textContent = prefs.sound ? '🔊' : '🔇'; }, 'small', { title: 'Sound on/off' });
  mount(top, h('div.brand', '🛰️ Derelict station · the bar'), h('div.cash', money, ' ', rate, ' ', mute));
  top.live = () => { money.textContent = cash(G.s.money); rate.textContent = `(+${cash(incomePerSec(G.s))}/s from the menu)`; };

  const menuEl = h('div.panel'), recipesEl = h('div.panel'), shopEl = h('div.panel'), logEl = h('div.panel.log');
  mount(mid, menuEl, recipesEl, shopEl, logEl);
  panel(seat, seatSig, seatPanel);
  panel(menuEl, menuSig, menuPanel);
  panel(recipesEl, recipesSig, recipesPanel);
  panel(shopEl, shopSig, shopPanel);
  panel(logEl, () => G.s.log.length + ':' + (G.s.log[0]?.t ?? ''), logPanel);
  initDebug();
  document.addEventListener('keydown', seatKeys);
  document.addEventListener('keyup', seatKeys);
  refresh(true);
  if (pendingNote) {
    const n = pendingNote; pendingNote = null;
    toast(`Welcome back. While you were away (${fmtTime(n.sec * 1000)}), the menu served ${n.drinks} drinks for ${cash(n.earned)}.`, 'good');
  }
}

export function refresh(force = false) {
  for (const p of panels) {
    const sg = p.sig();
    if (force || sg !== p.last) { p.last = sg; mount(p.el, p.render()); }
    p.el.querySelectorAll?.('[data-live]').forEach(n => n.live?.());
  }
  document.getElementById('top').live?.();
  for (const n of document.querySelectorAll('.prog[data-rid]')) {
    const rid = n.dataset.rid;
    const f = running(G.s, rid) ? Math.min(1, (G.s.progress[rid] ?? 0) / machinePeriod(G.s, rid)) : 0;
    n.firstChild.style.width = (f * 100).toFixed(1) + '%';
  }
  for (const b of document.querySelectorAll('button[data-cost]')) b.disabled = G.s.money < Number(b.dataset.cost) || b.dataset.locked === '1';
}

// ---- menu ---------------------------------------------------------------------------
function slotStatus(rid) {
  const s = G.s;
  if (!rid) return h('span.dim', 'Empty slot');
  if (blocked(s, rid)) return h('span.bad', `⚠ Offline: ${CRISES[s.crisis.id].name}. Fix it at the seat.`);
  if (!calibrated(s, rid)) return h('span.warn', `Calibrating: ${s.recipes[rid].made}/${B.bar.calibrateRuns} good drinks made by hand. Pour it during a shift.`);
  if (!hasStock(s, rid)) return h('span.warn', `Out of ${stockItem(rid)}. `, stockBtn(rid));
  const it = stockItem(rid);
  return h('span', h('div.prog', { 'data-rid': rid }, h('i')),
    h('span.small.dim', `${cash(machineValue(s, rid))} (quality ${pct(s.recipes[rid].quality)}) every ${fmtNum(machinePeriod(s, rid), 3)} s${it ? ` · ${Math.floor(s.stock[it])} ${it} left` : ''}`),
    s.recipes[rid].training ? h('div.small.warn', 'Retraining: during shifts you pour this one yourself.') : null);
}
function menuSig() {
  const s = G.s;
  return JSON.stringify([s.menu, s.crisis, s.menu.map(r => r && [automated(s, r), s.recipes[r].made, hasStock(s, r), Math.floor(s.stock[stockItem(r)] ?? 0), s.recipes[r].speed]),
    RECIPE_ORDER.map(r => s.recipes[r].machine)]);
}
function menuPanel() {
  const s = G.s;
  const machines = RECIPE_ORDER.filter(r => s.recipes[r].machine);
  return [h('h3', '📋 Menu ', h('span.small.dim', '(automated drinks: ingredients in, money out)')),
    s.menu.map((rid, i) => {
      const sel = h('select', { 'aria-label': `menu slot ${i + 1}`, on: { change: e => act(st => setMenu(st, i, e.target.value || null)) } },
        h('option', { value: '' }, '— empty —'),
        machines.filter(r => r === rid || !s.menu.includes(r)).map(r => h('option', { value: r, selected: r === rid }, `${RECIPES[r].icon} ${RECIPES[r].name}`)));
      return h('div.slot', h('div.slot-head', h('b', `Slot ${i + 1}`), sel), h('div.slot-status', slotStatus(rid)));
    }),
    machines.length ? null : h('p.small.dim', 'Buy a machine for a recipe to put it on the menu.')];
}

// ---- recipes and machines -----------------------------------------------------------------
function costBtn(label, cost, fn, cls = '', locked = false) {
  const b = btn(`${label} · ${cash(cost)}`, () => act(fn), cls, { 'data-cost': cost, 'data-locked': locked ? '1' : '0' });
  b.disabled = G.s.money < cost || locked;
  return b;
}
function recipesSig() {
  const s = G.s;
  return JSON.stringify([RECIPE_ORDER.map(r => [s.recipes[r].unlocked, s.recipes[r].machine, s.recipes[r].made, s.recipes[r].quality, s.recipes[r].training]), s.owned.glasses]);
}
function recipesPanel() {
  const s = G.s;
  return [h('h3', '🍸 Recipes & machines'),
    RECIPE_ORDER.map(rid => {
      const r = s.recipes[rid], d = B.recipes[rid], c = RECIPES[rid];
      if (!r.unlocked) {
        const needs = d.needs && !s.owned[d.needs];
        return h('div.recipe.locked', h('div', h('b', `${c.icon} ${c.name}`), h('div.small.dim', c.blurb)),
          needs ? h('span.small.dim', `Needs ${SHOP[d.needs].name.toLowerCase()} first.`) : costBtn('Learn recipe', d.unlock, st => buyRecipe(st, rid), '', !canBuyRecipe({ ...s, money: Infinity }, rid)));
      }
      const cal = Math.min(r.made, B.bar.calibrateRuns), q = calibrated(s, rid) ? pct(r.quality) : null;
      const qline = q ? `machine quality ${q} (worth ${pct(qualityMult(r.quality))} of the price; your best ${B.bar.calibrateRuns} in a row)` : '';
      return h('div.recipe',
        h('div', h('b', `${c.icon} ${c.name}`), h('span.small.dim', ` · ${cash(d.value)} a drink`), h('div.small.dim', c.blurb),
          h('div.small', r.machine
            ? (calibrated(s, rid) ? `✓ ${MACHINES[rid]} running · ${qline}` : `${MACHINES[rid]}: calibrating ${cal}/${B.bar.calibrateRuns}`)
            : `Good drinks made by hand: ${r.made}${q ? ` · a machine would start at ${qline}` : ` (a machine needs ${B.bar.calibrateRuns} to calibrate)`}`)),
        r.machine
          ? (calibrated(s, rid) ? btn(r.training ? 'Stop retraining' : 'Retrain', () => act(st => setTraining(st, rid, !r.training)), 'small',
            { title: 'While retraining, counter orders for this drink come to you, and better runs raise the machine\'s quality.' }) : null)
          : costBtn(`Buy ${MACHINES[rid].toLowerCase()}`, d.machine, st => buyMachine(st, rid), 'primary'));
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
  const stocked = RECIPE_ORDER.filter(r => B.stock[r] && s.recipes[r].unlocked);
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
    btn('End shift', () => act(s => endShift(s)), 'small'),
    btn('Trigger crisis', () => act(s => { if (!startCrisis(s, G.rng)) toast('Needs an automated drink on the menu.'); }), 'small'),
    btn('Reset game', () => { if (confirm('Delete the save and start over?')) { clearSave(); G.s = newState(); simulate(G.s, 0, G.rng); save(G.s); location.reload(); } }, 'small danger'));
  const toggle = () => el.classList.toggle('open');
  mount(el, h('button.debug-toggle', { type: 'button', on: { click: toggle }, title: 'Debug panel (`)' }, '🛠'), body);
  document.addEventListener('keydown', e => { if (e.key === '`' && !e.target.matches?.('input, textarea')) toggle(); });
}
