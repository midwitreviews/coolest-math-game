// App shell: header, menu, recipes and machines, shop, log, debug panel. Each panel re-renders
// only when its signature changes; live numbers (money, progress bars) update every tick.
import { B } from '../balance.js';
import { G } from '../game/context.js';
import { save, clearSave, newState } from '../game/state.js';
import {
  incomePerSec, running, automated, calibrated, blocked, hasStock, stockItem, stockLeft, buyable, machinePeriod, setMenu, awayRate, avgPay,
  unlockOpen, unlockRecipe, unlockPrice, canBuyMachine, buyMachine, canBuyStock, buyStock,
  startCrisis, simulate, machineValue, qualityMult, itemValue, RECIPE_ORDER,
} from '../game/bar.js';
import { gradeBadge, gradeLine, gradedName } from './hydro.js';
import { barShop, barShopSig, hydroShop, hydroShopSig } from './shops.js';
import { cargoPanel, cargoSig, holdPanel, holdSig, cargoShop, cargoShopSig, cargoDebugSolve } from './cargo.js';
import { MATERIALS, TWISTS, twistOpen, unlockTwist } from '../game/cargo.js';
import { MATERIAL_INFO } from '../content/cargo.js';
import { ownsPlant, ownedPlants, nextPlant, buyPlant, plantCost, fromCargo } from '../game/botany.js';
import { seated, seatFor } from '../game/counter.js';
import { PLANTS, PLANT_ORDER } from '../content/botany.js';
import { debugSolve, hydroPanel, hydroSig, plantsPanel, plantsSig } from './hydro.js';
import { prefs, savePrefs } from './prefs.js';
import { RECIPES, MACHINES, CRISES } from '../content/bar.js';
import { h, mount, btn } from './dom.js';
import { initTools } from './tools.js';
import { seatPanel, seatSig, seatKeys, perfectPour, stopHold } from './seat.js';
import { pct } from '../lib/format.js';
import { fmtNum, fmtTime } from '../lib/format.js';
import { gradeName } from '../game/botany.js';
import { office, officePanel, officeSig, officeSide, officeSideSig, officeShop, officeShopSig, officeNotices, permitText } from './office.js';
import { juice, rollingMoney } from './juice.js';
import { sfx } from './sfx.js';

export const cash = x => (Math.abs(x) < 1000 ? `$${x.toFixed(2)}` : `$${fmtNum(x, 4)}`);
const panels = [];
let pendingNote = null;
// Which department is on screen. The counter keeps running on the other tab: customers still wait.
export const ui = { tab: 'bar' };
export function showTab(tab) {
  if (ui.tab === tab) return;
  stopHold(); ui.tab = tab; document.body.dataset.tab = tab; sfx('tab'); refresh(true);
  // each department slides in with its own look (css/themes.css)
  for (const id of ['play', 'middle']) { const el = document.getElementById(id); el?.classList.remove('tab-enter'); void el?.offsetWidth; el?.classList.add('tab-enter'); }
  }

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
  const top = document.getElementById('top'), seat = document.getElementById('seat'), side = document.getElementById('playside'), mid = document.getElementById('middle');
  initTools();
  const money = h('b.money'), rate = h('span.rate');
  const mute = btn(prefs.sound ? '🔊' : '🔇', () => { prefs.sound = !prefs.sound; savePrefs(); mute.textContent = prefs.sound ? '🔊' : '🔇'; }, 'small icon', { title: 'Sound on/off' });
  const barTab = h('button.tab', { type: 'button', on: { click: () => showTab('bar') } });
  const hydroTab = h('button.tab', { type: 'button', on: { click: () => showTab('hydro') } });
  const cargoTab = h('button.tab', { type: 'button', on: { click: () => showTab('cargo') } });
  const officeTab = h('button.tab', { type: 'button', on: { click: () => showTab('office') } });
  const permits = h('span.chip.permit-chip', { title: 'Permits, from the Lawyer\'s office' });
  const produce = h('div.produce'), mats = h('div.produce.mats-top');
  mount(top, h('div.brand', h('span.logo', '🛰️'), h('div', h('div.title', 'Derelict Station'), h('div.sub', 'one department at a time'))),
    h('nav.tabs', barTab, cargoTab, hydroTab, officeTab), h('div.cash', produce, mats, permits, h('div.money-box', money, rate), mute));
  const setMoney = rollingMoney(money, cash, () => money);
  top.live = () => {
    const s = G.s, waiting = seated(s).length;
    setMoney(s.money); rate.textContent = `+${cash(incomePerSec(s))}/s while away`;
    mount(barTab, '🍸 Bar', waiting && ui.tab !== 'bar' ? h('span.badge', String(waiting)) : null);
    // Cargo is dark until its repair; Hydroponics shows as ??? until Cargo is open, then dark until its own.
    mount(cargoTab, s.cargo.open ? '📦 Cargo' : '🌑 Cargo', s.cargo.open ? (s.cargo.pending.length ? h('span.badge', String(s.cargo.pending.length)) : null) : h('span.small.dim', ' dark'));
    if (!s.cargo.open) { mount(hydroTab, h('span.shadow', '🌱'), ' ???'); hydroTab.disabled = true; hydroTab.classList.add('mystery-tab'); }
    else { mount(hydroTab, s.botany.open ? '🌱 Hydroponics' : '🌑 Hydroponics', s.botany.open ? null : h('span.small.dim', ' dark')); hydroTab.disabled = false; hydroTab.classList.remove('mystery-tab'); }
    // The office shows as ??? until the first crisis is resolved.
    const o = s.office;
    if (!o.open) { mount(officeTab, h('span.shadow', '⚖️'), ' ???'); officeTab.disabled = true; officeTab.classList.add('mystery-tab'); officeTab.title = 'Another department, still dark'; }
    else { mount(officeTab, '⚖️ Office', o.docket.length && ui.tab !== 'office' ? h('span.badge', String(o.docket.length)) : null); officeTab.disabled = false; officeTab.classList.remove('mystery-tab'); officeTab.title = ''; }
    const pt = o.open ? permitText(o.permits) : '';
    if (permits.textContent !== pt) { if (permits.textContent && pt) juice.bump(permits); permits.textContent = pt; }
    permits.hidden = !o.open;
    officeNotices();
    barTab.classList.toggle('on', ui.tab === 'bar'); hydroTab.classList.toggle('on', ui.tab === 'hydro'); cargoTab.classList.toggle('on', ui.tab === 'cargo'); officeTab.classList.toggle('on', ui.tab === 'office');
    mount(mats, s.cargo.open ? MATERIALS.map(m => h('span.chip.mat-chip', { title: MATERIAL_INFO[m].name }, `${MATERIAL_INFO[m].icon} ${s.cargo.materials[m]}`)) : null);
    mount(produce, s.botany.open ? ownedPlants(s).map(p => {
      const n = s.botany.plants[p].grade;
      return h('span.chip', { title: `${PLANTS[p].name}, grade ${gradeName(n)}` }, `${PLANTS[p].icon} `, gradedName(p, n, String(Math.floor(s.produce[p]))), n ? [' ', gradeBadge(n)] : null);
    }) : null);
  };
  document.body.dataset.tab = ui.tab;

  // Each department: a play area (left: the counter or the trays, then its working panels) and an
  // upgrades window (right: its shop).
  const menuEl = h('div.panel'), recipesEl = h('div.panel'), logEl = h('div.panel.log'), barShopEl = h('div.shop.shop-bar');
  const plantsEl = h('div.panel'), log2El = h('div.panel.log'), hydroShopEl = h('div.shop.shop-hydro');
  const holdEl = h('div.panel'), log3El = h('div.panel.log'), cargoShopEl = h('div.shop.shop-cargo');
  const precEl = h('div.panel'), log4El = h('div.panel.log'), officeShopEl = h('div.shop.shop-office');
  mount(side, h('div.dept.dept-bar', menuEl, recipesEl, logEl), h('div.dept.dept-hydro', plantsEl, log2El), h('div.dept.dept-cargo', holdEl, log3El), h('div.dept.dept-office', precEl, log4El));
  mount(mid, h('div.dept.dept-bar', barShopEl), h('div.dept.dept-hydro', hydroShopEl), h('div.dept.dept-cargo', cargoShopEl), h('div.dept.dept-office', officeShopEl));
  const VIEW = { bar: [seatSig, seatPanel], hydro: [hydroSig, hydroPanel], cargo: [cargoSig, cargoPanel], office: [officeSig, officePanel] };
  panel(seat, () => ui.tab + VIEW[ui.tab][0](), () => VIEW[ui.tab][1]());
  panel(holdEl, holdSig, holdPanel);
  panel(cargoShopEl, cargoShopSig, cargoShop);
  panel(log3El, () => G.s.log.length + ':' + (G.s.log[0]?.t ?? ''), logPanel);
  panel(menuEl, menuSig, menuPanel);
  panel(recipesEl, recipesSig, recipesPanel);
  panel(barShopEl, barShopSig, barShop);
  panel(hydroShopEl, hydroShopSig, hydroShop);
  panel(logEl, () => G.s.log.length + ':' + (G.s.log[0]?.t ?? ''), logPanel);
  panel(plantsEl, plantsSig, plantsPanel);
  panel(precEl, officeSideSig, officeSide);
  panel(officeShopEl, officeShopSig, officeShop);
  panel(log4El, () => G.s.log.length + ':' + (G.s.log[0]?.t ?? ''), logPanel);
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
  if (!hasStock(s, rid)) return h('span.warn', `Out of ${stockItem(rid)}. `, buyable(rid, s) ? stockBtn(rid)
    : B.stock[rid] ? btn('Fill a Cargo order', () => showTab('cargo'), 'small') : btn('Harvest more in Hydroponics', () => showTab('hydro'), 'small'));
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
  return JSON.stringify([RECIPE_ORDER.map(r => [s.recipes[r].unlocked, s.recipes[r].machine, s.recipes[r].made, s.recipes[r].quality, itemValue(s, r)]), s.owned, s.botany.plants, Object.values(s.stock).map(Math.floor)]);
}
function recipeRow(rid) {
  const s = G.s, r = s.recipes[rid], d = B.recipes[rid], c = RECIPES[rid];
  const cal = Math.min(r.made, B.bar.calibrateRuns), q = calibrated(s, rid) ? pct(r.quality) : null;
  const qline = q ? `quality ${q} (worth ${pct(qualityMult(r.quality, s))} of the price; your best ${B.bar.calibrateRuns} in a row)` : '';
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
  const seen = new Set(), stocked = known.filter(r => B.stock[r] && !seen.has(B.stock[r].item) && seen.add(B.stock[r].item));
  return [h('h3', '🍸 Recipes & machines ', h('span.small.dim', '(new recipes are in the shops)')), known.map(recipeRow),
    stocked.length ? h('h4', 'Ingredients') : null,
    stocked.length && s.cargo.open ? h('p.small.dim', 'Cargo\'s crates bring these now.') : null,
    stocked.map(r => h('div.shopitem', h('div', `${B.stock[r].item}: `, h('b', String(Math.floor(s.stock[B.stock[r].item])))), buyable(r, s) ? stockBtn(r) : null))];
}

// ---- ingredients --------------------------------------------------------------------------
function stockBtn(rid) {
  const d = B.stock[rid];
  return costBtn(`+${d.pack} ${d.item}`, d.cost, st => buyStock(st, rid), 'small');
}

function logPanel() {
  return [h('h3', '📜 Station log'), G.s.log.slice(0, 8).map(l => h('div.small', h('span.dim', `${fmtTime(l.t * 1000)} `), l.text))];
}

// ---- debug ------------------------------------------------------------------------------
// Type the open case's answer into its box.
function officeDebugSolve() {
  const c = G.s.office.docket.find(x => x.id === office.caseId), box = document.querySelector('.case input.ans');
  if (!c || !box) return toast('Open a case first.');
  box.value = c.problem.grade === 'sigfig' ? c.problem.answerStr : String(c.problem.answer);
}
function initDebug() {
  const el = document.getElementById('debug');
  const skip = sec => () => { simulate(G.s, sec, G.rng); save(G.s); refresh(true); toast(`Skipped ${fmtTime(sec * 1000)}.`); };
  const body = h('div.debug-body',
    btn('Skip 1 min', skip(60), 'small'), btn('Skip 10 min', skip(600), 'small'), btn('Skip 1 h', skip(3600), 'small'),
    btn('+$100', () => act(s => { s.money += 100; }), 'small'), btn('+$10k', () => act(s => { s.money += 1e4; }), 'small'),
    btn('Perfect pour', () => perfectPour(), 'small'),
    btn('Solve (hydro)', () => debugSolve(), 'small'),
    btn('Solve (cargo)', () => cargoDebugSolve(), 'small'),
    btn('Solve (case)', () => officeDebugSolve(), 'small'),
    btn('+10 permits', () => act(s => { s.office.permits += 10; }), 'small'),
    btn('+10 produce', () => act(s => { for (const k of Object.keys(s.produce)) s.produce[k] += 10; if (s.cargo.open) for (const r of RECIPE_ORDER) if (s.recipes[r].unlocked) s.cargo.pantry[r] = (s.cargo.pantry[r] ?? 0) + 20; }), 'small', { title: 'Also packs 20 of every Bar dish for Cargo' }),
    btn('Unlock all', () => act(s => {
      for (let k = 0; k < 20; k++) {
        const np = s.botany.open && nextPlant(s);
        if (np && fromCargo(np)) { if (s.cargo.ch4) s.botany.plants[np].owned = true; } else if (np) { s.money += plantCost(np); buyPlant(s, np); }
        for (const r of RECIPE_ORDER) if (unlockOpen(s, r)) { const pr = unlockPrice(r); if (pr.plant) s.produce[pr.plant] += pr.n; else if (pr.mats) for (const [m, n] of Object.entries(pr.mats)) s.cargo.materials[m] += n; else s.money += pr.money; unlockRecipe(s, r); }
        for (const t of TWISTS) if (twistOpen(s, t)) { const u = B.cargo.twists[t].unlock; if (u.plant) s.produce[u.plant] += u.n; else s.money += u.money; unlockTwist(s, t); }
      }
    }), 'small'),
    btn('Calibrate all (90%)', () => act(s => { for (const r of RECIPE_ORDER) if (s.recipes[r].unlocked) { s.recipes[r].made = Math.max(s.recipes[r].made, B.bar.calibrateRuns); s.recipes[r].quality = Math.max(s.recipes[r].quality, 0.9); } }), 'small'),
    btn('Trigger crisis', () => act(s => { if (!startCrisis(s, G.rng)) toast('Needs an automated drink on the menu.'); }), 'small'),
    h('select.small', { 'aria-label': 'seat a customer for', on: { change: e => { const r = e.target.value; e.target.value = ''; if (r) act(s => { if (!s.recipes[r].unlocked || !seatFor(s, G.rng, r)) toast('Not learned yet, or every seat is busy.'); }); } } },
      h('option', { value: '' }, 'Seat a customer for…'), RECIPE_ORDER.map(r => h('option', { value: r }, `${RECIPES[r].icon} ${RECIPES[r].name}`))),
    btn('Reset game', () => { if (confirm('Delete the save and start over?')) { clearSave(); G.s = newState(); simulate(G.s, 0, G.rng); save(G.s); location.reload(); } }, 'small danger'));
  const toggle = () => el.classList.toggle('open');
  mount(el, h('button.debug-toggle', { type: 'button', on: { click: toggle }, title: 'Debug panel (`)' }, '🛠'), body);
  document.addEventListener('keydown', e => { if (e.key === '`' && !e.target.matches?.('input, textarea')) toggle(); });
}
