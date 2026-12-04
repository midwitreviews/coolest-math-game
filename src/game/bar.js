// The Bar's rules (DESIGN.md §6, §7): seat orders, serving, machines, the menu, crises, and the
// simulation step. Pure functions of (state, rng); no DOM. The UI calls these and re-renders.
import { B } from '../balance.js';
import { RECIPES, RECIPE_ORDER, CUSTOMERS, MACHINES, CRISES } from '../content/bar.js';
import { PROBLEMS } from '../problems/registry.js';
import { clamp } from '../lib/grading.js';

const volume = PROBLEMS['unit-volume'];

// ---- small queries ---------------------------------------------------------------
export const slotCount = s => s.menu.length;
export const stockItem = rid => B.stock[rid]?.item ?? null;
export const hasStock = (s, rid) => { const it = stockItem(rid); return !it || s.stock[it] >= 1; };
export const calibrated = (s, rid) => s.recipes[rid].made >= B.bar.calibrateRuns;
export const automated = (s, rid) => s.recipes[rid].machine && calibrated(s, rid);
export const blocked = (s, rid) => s.crisis?.rid === rid;
export const onMenu = (s, rid) => s.menu.includes(rid);
// A menu drink is making money right now.
export const running = (s, rid) => onMenu(s, rid) && automated(s, rid) && !blocked(s, rid) && hasStock(s, rid);
export const machinePeriod = (s, rid) => B.bar.machineSec * s.recipes[rid].speed;
export const incomePerSec = s => s.menu.filter(rid => rid && running(s, rid))
  .reduce((a, rid) => a + B.recipes[rid].value / machinePeriod(s, rid), 0);

export function log(s, text) {
  s.log.unshift({ t: s.time, text });
  s.log.length = Math.min(s.log.length, 40);
}

// Recipes a customer may order: unlocked and not automated yet (the seat is for what's new,
// DESIGN.md §7.3). Empty when everything unlocked is automated.
export const seatRecipes = s => RECIPE_ORDER.filter(rid => s.recipes[rid].unlocked && !automated(s, rid));
// The newest of those, or null.
export function frontier(s) { return seatRecipes(s).at(-1) ?? null; }
// What the next customer orders: any of seatRecipes, the newest more likely, and not the same
// drink as last time when there's a choice.
export function pickRecipe(s, rng) {
  let c = seatRecipes(s);
  if (c.length > 1) c = c.filter(r => r !== s.seat.lastRid);
  if (!c.length) return null;
  const newest = frontier(s), w = c.map(r => (r === newest ? B.bar.newestWeight : 1));
  let x = rng.float(0, w.reduce((a, b) => a + b, 0));
  for (const [i, r] of c.entries()) { x -= w[i]; if (x < 0) return r; }
  return c.at(-1);
}
export const goodPour = accuracy => accuracy >= B.bar.goodPourAccuracy;

// ---- orders ------------------------------------------------------------------------
const round5 = x => Math.max(5, Math.round(x / 5) * 5);

function makeLines(rng, defs) {
  const cap = B.bar.fillMax * B.bar.vessel.ml;
  for (let attempt = 0; ; attempt++) {
    const lines = defs.map(([ing, lo, hi, units]) => {
      const p = volume.generate(rng, 1, { targetML: round5(rng.float(lo, hi)), units });
      return { ing, amount: p.params.value, unit: p.params.from, ml: p.answer, p, poured: 0 };
    });
    if (lines.reduce((a, l) => a + l.ml, 0) <= cap || attempt > 50) return lines;
  }
}

export function makeOrder(s, rng) {
  const o = s.crisis ? crisisOrder(s, rng) : drinkOrder(s, rng);
  if (o) o.id = ++s.orderSeq;
  return o;
}
function drinkOrder(s, rng) {
  const rid = pickRecipe(s, rng);
  if (!rid) return null;
  return { kind: 'drink', rid, who: rng.pick(CUSTOMERS), lines: makeLines(rng, B.recipes[rid].lines), cur: 0 };
}

function crisisOrder(s, rng) {
  const { id, rid } = s.crisis;
  if (id === 'firmware') {
    const ing = B.recipes[rid].lines[0][0];
    const units = rng.shuffle([['cL'], ['L'], ['mL']]);
    return { kind: 'crisis', crisis: id, rid, who: `the ${MACHINES[rid].toLowerCase()}`,
      lines: makeLines(rng, units.map(u => [ing, 40, 90, u])), cur: 0 };
  }
  // The Purist: the blocked recipe, every line in fluid ounces.
  return { kind: 'crisis', crisis: id, rid, who: 'the Purist',
    lines: makeLines(rng, B.recipes[rid].lines.map(([ing, lo, hi]) => [ing, lo, hi, ['fl oz']])), cur: 0 };
}

// Can the seat's order be made right now? (A normal drink needs one serving of its stock.)
export function orderBlockedBy(s, order) {
  if (!order || order.kind !== 'drink' || hasStock(s, order.rid)) return null;
  return stockItem(order.rid);
}

// ---- serving -----------------------------------------------------------------------
// The tip: up to tipMax of the drink's value, scaled by accuracy (0–1) and speed.
export function tipFor(value, accuracy, seconds, lines) {
  const par = B.bar.tipParSecPerLine * lines;
  const slow = clamp((seconds / par - 1) / (B.bar.tipSlowAtPar - 1), 0, 1);
  const speed = 1 - slow * (1 - B.bar.tipSlowFloor);
  return value * B.bar.tipMax * clamp(accuracy, 0, 1) * speed;
}

// Serve the seat's order. accuracy: average line accuracy (0–1); seconds: time spent pouring.
export function serve(s, { accuracy, seconds }) {
  const o = s.seat.order;
  if (!o) return null;
  const r = s.recipes[o.rid];
  const value = B.recipes[o.rid].value;
  const good = goodPour(accuracy);
  const res = { rid: o.rid, kind: o.kind, crisis: o.crisis ?? null, accuracy, good, value: good ? value : 0, tip: 0, bonus: 0, calibratedNow: false };
  const countsAsRun = o.kind === 'drink' || o.crisis === 'purist';
  if (countsAsRun) {
    const it = stockItem(o.rid);
    if (it) s.stock[it] = Math.max(0, s.stock[it] - 1); // a sent-back drink still used its ingredients
  }
  if (countsAsRun && good) {
    res.tip = tipFor(value, accuracy, seconds, o.lines.length);
    const was = calibrated(s, o.rid);
    r.made++;
    res.calibratedNow = !was && calibrated(s, o.rid);
  }
  if (o.kind === 'crisis' && good) {
    if (o.crisis === 'firmware') { r.speed *= B.crisis.firmwareSpeedup; res.value = 0; }
    if (o.crisis === 'purist') res.bonus = value * B.crisis.puristTipMult;
    endCrisis(s);
  }
  res.pay = res.value + res.tip + res.bonus;
  s.money += res.pay;
  s.stats.handServed++; s.stats.handEarned += res.pay;
  if (o.kind === 'drink') s.seat.lastRid = o.rid;
  s.seat.order = null; // a failed crisis comes back with new numbers (s.crisis is still set)
  s.seat.readyAt = s.time + B.bar.customerDelaySec;
  return res;
}

// ---- buying ------------------------------------------------------------------------
export function canBuyRecipe(s, rid) {
  const d = B.recipes[rid];
  return !s.recipes[rid].unlocked && (!d.needs || s.owned[d.needs]) && s.money >= d.unlock;
}
export function buyRecipe(s, rid) {
  if (!canBuyRecipe(s, rid)) return false;
  s.money -= B.recipes[rid].unlock; s.recipes[rid].unlocked = true;
  if (B.stock[rid]) s.stock[B.stock[rid].item] += B.stock[rid].starter;
  log(s, `New recipe: ${RECIPES[rid].name}.`);
  return true;
}
export function canBuyMachine(s, rid) {
  return s.recipes[rid].unlocked && !s.recipes[rid].machine && s.money >= B.recipes[rid].machine;
}
export function buyMachine(s, rid) {
  if (!canBuyMachine(s, rid)) return false;
  s.money -= B.recipes[rid].machine; s.recipes[rid].machine = true;
  const free = s.menu.indexOf(null);
  if (free >= 0 && !onMenu(s, rid)) s.menu[free] = rid; // a new machine goes straight onto a free slot
  log(s, `Bought the ${MACHINES[rid].toLowerCase()}.`);
  return true;
}
export function canBuyShop(s, id) {
  const d = B.shop[id];
  return !s.owned[id] && (!d.needs || s.owned[d.needs]) && s.money >= d.cost;
}
export function buyShop(s, id) {
  if (!canBuyShop(s, id)) return false;
  s.money -= B.shop[id].cost; s.owned[id] = true;
  if (id === 'slot3' || id === 'slot4') s.menu.push(null);
  return true;
}
export function canBuyStock(s, rid) { return !!B.stock[rid] && s.recipes[rid].unlocked && s.money >= B.stock[rid].cost; }
export function buyStock(s, rid) {
  if (!canBuyStock(s, rid)) return false;
  const d = B.stock[rid];
  s.money -= d.cost; s.stock[d.item] += d.pack;
  return true;
}

// ---- the menu ----------------------------------------------------------------------
// Only drinks with a machine can go on the menu (DESIGN.md §7.3).
export function setMenu(s, slot, rid) {
  if (slot < 0 || slot >= s.menu.length) return false;
  if (rid !== null && (!s.recipes[rid]?.machine || onMenu(s, rid))) return false;
  s.menu[slot] = rid;
  return true;
}

// ---- crises ------------------------------------------------------------------------
export function crisisCandidates(s) {
  return s.menu.filter(rid => rid && automated(s, rid));
}
export function startCrisis(s, rng, id = null) {
  if (s.crisis) return false;
  const cands = crisisCandidates(s);
  if (!cands.length) return false;
  const rid = rng.pick(cands);
  // The Purist orders in fluid ounces, so he only turns up once the player has met them (Ration Fizz).
  const puristOk = s.recipes.fizz.made > 0;
  s.crisis = { id: id ?? (puristOk && rng.chance(0.5) ? 'purist' : 'firmware'), rid };
  // Take over the seat unless an order is already being poured.
  const o = s.seat.order;
  if (o && o.kind === 'drink' && o.cur === 0 && o.lines.every(l => l.poured === 0)) s.seat.order = null;
  s.nextCrisisAt = null;
  log(s, `⚠ Crisis: ${CRISES[s.crisis.id].name} (${MACHINES[rid]} offline).`);
  return true;
}
function endCrisis(s) {
  s.crisis = null;
  s.crisisCount++;
  log(s, 'Crisis resolved.');
}
function scheduleCrisis(s, rng) {
  if (s.crisis || s.nextCrisisAt !== null || !crisisCandidates(s).length) return;
  const gap = s.crisisCount === 0 ? B.crisis.firstAfterSec
    : rng.float(...B.crisis.gapSec) * Math.pow(B.crisis.gapGrowth, s.crisisCount - 1);
  s.nextCrisisAt = s.time + gap;
}

// ---- simulation --------------------------------------------------------------------
// Machines on the menu make drinks: ingredients in, money out (DESIGN.md §7.3). A drink that runs
// out of stock stalls; nothing is lost.
function produce(s, dt) {
  for (const rid of s.menu) {
    if (!rid || !automated(s, rid) || blocked(s, rid)) continue;
    const period = machinePeriod(s, rid);
    let prog = (s.progress[rid] ?? 0) + dt;
    let n = Math.floor(prog / period);
    const it = stockItem(rid);
    if (it) n = Math.min(n, Math.floor(s.stock[it]));
    if (n > 0) {
      if (it) s.stock[it] -= n;
      const earned = n * B.recipes[rid].value;
      s.money += earned;
      s.stats.menuServed += n; s.stats.menuEarned += earned;
      prog -= n * period;
    }
    if (!hasStock(s, rid)) prog = Math.min(prog, period); // stalled: hold at "ready"
    s.progress[rid] = prog;
  }
}

// Advance the game by dt seconds. Used for the live tick and for offline progress.
export function simulate(s, dt, rng) {
  while (dt > 1e-9) {
    scheduleCrisis(s, rng);
    let step = dt;
    if (!s.crisis && s.nextCrisisAt !== null) step = Math.min(step, Math.max(0, s.nextCrisisAt - s.time));
    produce(s, step);
    s.time += step; dt -= step;
    if (!s.crisis && s.nextCrisisAt !== null && s.time >= s.nextCrisisAt - 1e-9) {
      if (!startCrisis(s, rng)) s.nextCrisisAt = null;
    }
  }
  if (!s.seat.order && s.time >= s.seat.readyAt) s.seat.order = makeOrder(s, rng);
}

export { RECIPE_ORDER };
