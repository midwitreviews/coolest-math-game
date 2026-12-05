// The Bar's rules (DESIGN.md §6, §7): calibration and machine quality, serving, recipe paths,
// machines, crises, and the simulation step (including machines serving customers while you're away). The counter lives in counter.js, orders in orders.js.
// Pure functions of (state, rng); no DOM. The UI calls these and re-renders.
import { B } from '../balance.js';
import { RECIPES, RECIPE_ORDER, MACHINES, CRISES } from '../content/bar.js';
import { clamp } from '../lib/grading.js';
import { firmwareOrder, puristOrder } from './orders.js';
import { itemValue, growTrays, ownsPlant } from './botany.js';
import { autoLaunch } from './cargo.js';
import { tickOffice, waiverOn, arriveMult } from './office.js';

// ---- small queries ---------------------------------------------------------------
// What an item uses up per serving: a plant from Botany (s.produce) or a bought ingredient (s.stock).
export const stockItem = rid => B.recipes[rid].plant ?? B.stock[rid]?.item ?? null;
const pool = (s, rid) => (B.recipes[rid].plant ? s.produce : s.stock);
export const stockLeft = (s, rid) => { const it = stockItem(rid); return it ? pool(s, rid)[it] : Infinity; };
export const hasStock = (s, rid) => stockLeft(s, rid) >= 1;
export function useStock(s, rid, n = 1) { const it = stockItem(rid); if (it) pool(s, rid)[it] = Math.max(0, pool(s, rid)[it] - n); }
// Ingredients are bought here until Cargo opens; then they come in crates (DESIGN.md §9).
export const buyable = (rid, s = null) => !!B.stock[rid] && !s?.cargo?.open;
export const calibrated = (s, rid) => s.recipes[rid].made >= B.bar.calibrateRuns;
export const automated = (s, rid) => s.recipes[rid].machine && calibrated(s, rid);
export const blocked = (s, rid) => s.crisis?.rid === rid;
export const onMenu = (s, rid) => s.menu.includes(rid);
// This recipe's machine is on the menu and can serve customers who order it right now.
export const running = (s, rid) => onMenu(s, rid) && automated(s, rid) && !blocked(s, rid) && hasStock(s, rid);
export const machinePeriod = (s, rid) => B.bar.machineSec * s.recipes[rid].speed * (s.owned.servos ? B.cargoShop.servos.machineSpeed : 1)
  * (waiverOn(s, 'safety') ? B.office.waivers.safety.machineSpeed : 1);
// Machine quality (DESIGN.md §6.2): a machine's drinks are worth as much as the hand-made runs it
// learned from. quality = best average accuracy over N good runs in a row; this maps it to a share of
// the drink's value, from qualityFloor (trained at the pass mark) to 1 (trained perfectly).
export function qualityMult(q, s = null) {
  const g = B.bar.goodPourAccuracy, f = B.bar.qualityFloor + (s?.owned?.coldtap ? B.cargoShop.coldtap.qualityFloor : 0);
  return f + (1 - f) * clamp((q - g) / (1 - g), 0, 1);
}
export const machineValue = (s, rid) => itemValue(s, rid) * qualityMult(s.recipes[rid].quality, s);
export { itemValue };

// ---- who orders what -------------------------------------------------------------------
// Weight of each known recipe at the counter: the two learned most recently are newestWeight times
// as likely. onlyRunning: just the recipes a machine on the menu serves (while you're on another tab).
export function recipeWeights(s, onlyRunning = false) {
  const known = RECIPE_ORDER.filter(r => s.recipes[r].unlocked && (!onlyRunning || running(s, r)));
  const newest = RECIPE_ORDER.filter(r => s.recipes[r].unlocked && s.recipes[r].learned > 0)
    .sort((a, b) => s.recipes[b].learned - s.recipes[a].learned).slice(0, 2);
  return known.map(r => [r, newest.includes(r) ? B.bar.newestWeight : 1]);
}
// Average pay multiplier over customer types, weighted by how often each turns up.
export const avgPay = () => { const t = Object.values(B.customers); return t.reduce((a, c) => a + c.w * c.pay, 0) / t.reduce((a, c) => a + c.w, 0); };
export const arrivalsPerSec = (s = null) => 2 / ((B.counter.arriveSec[0] + B.counter.arriveSec[1]) * (s ? arriveMult(s) : 1));
// While you're away, machines on the menu serve the customers who order their recipe, up to one every
// machinePeriod (everyone else gives up and leaves; nothing is lost). Orders per second, by recipe.
export function awayRate(s, rid) {
  if (!running(s, rid)) return 0;
  const w = recipeWeights(s), total = w.reduce((a, [, x]) => a + x, 0), mine = w.find(([r]) => r === rid)?.[1] ?? 0;
  return Math.min(arrivalsPerSec(s) * mine / total, 1 / machinePeriod(s, rid));
}
export const incomePerSec = s => RECIPE_ORDER.reduce((a, rid) => a + awayRate(s, rid) * machineValue(s, rid) * avgPay(), 0);

export function log(s, text) {
  s.log.unshift({ t: s.time, text });
  s.log.length = Math.min(s.log.length, 40);
}

export const goodPour = accuracy => accuracy >= B.bar.goodPourAccuracy;

// ---- hand-made drinks -----------------------------------------------------------------
// A good hand-made run teaches the machine (DESIGN.md §6.2), before and after it's bought: it counts toward calibration, and the
// best average over N runs in a row sets the machine's quality (it only ever goes up).
export function recordRun(s, rid, accuracy) {
  const r = s.recipes[rid], N = B.bar.calibrateRuns, was = calibrated(s, rid);
  r.made++;
  r.recent = [...r.recent, accuracy].slice(-N);
  let improved = false;
  if (r.recent.length >= N) {
    const q = r.recent.reduce((a, b) => a + b, 0) / N;
    if (q > r.quality + 1e-12) { improved = was && !!r.machine; r.quality = q; }
  }
  return { calibratedNow: !was && calibrated(s, rid), improved };
}

// The tip: up to tipMax of the drink's value, scaled by accuracy (0–1) and by how much of the
// customer's patience was left (0–1).
export function tipFor(value, accuracy, patienceLeft) {
  const speed = B.bar.tipSlowFloor + (1 - B.bar.tipSlowFloor) * clamp(patienceLeft, 0, 1);
  return value * B.bar.tipMax * clamp(accuracy, 0, 1) * speed;
}

// What a customer of this type pays for this item, before tip and streak.
export const priceFor = (s, rid, type = 'crew') => itemValue(s, rid) * B.customers[type].pay;
// A health-code waiver from the Lawyer's office lowers it for a while (DESIGN.md §10.5).
export const passFor = (type = 'crew', s = null) => {
  const p = Math.max(B.bar.goodPourAccuracy, B.customers[type].pass);
  return s && waiverOn(s, 'health') ? Math.min(p, B.office.waivers.health.pass) : p;
};

// Settle a hand-made order. A good one (at or above the customer type's pass mark) pays
// (price + tip) × mult and teaches the machine; a bad one is sent back and pays nothing. Either way
// it used one serving of stock.
export function settleHand(s, rid, { accuracy, perfect = false, patienceLeft = 1, mult = 1, type = 'crew' }) {
  const value = priceFor(s, rid, type), pass = passFor(type, s), good = accuracy >= pass;
  useStock(s, rid);
  const res = { rid, kind: 'drink', type, pass, accuracy, perfect: good && perfect, good, value: 0, tip: 0, bonus: 0, mult, calibratedNow: false, improved: false };
  if (good) {
    res.value = value; res.tip = tipFor(value, accuracy, patienceLeft) * B.customers[type].tip;
    Object.assign(res, recordRun(s, rid, accuracy));
  }
  res.pay = good ? (res.value + res.tip) * mult : 0;
  s.money += res.pay;
  s.stats.handServed++; s.stats.handEarned += res.pay;
  return res;
}

// Serve the crisis task (made at the counter). A good pour resolves it with its reward; a
// bad one brings it back with new numbers.
export function serveCrisis(s, { accuracy, perfect = false }) {
  const o = s.seat.order;
  if (!o || !s.crisis) return null;
  const good = goodPour(accuracy);
  const res = { rid: o.rid, kind: 'crisis', crisis: o.crisis, accuracy, perfect: good && perfect, good, value: 0, tip: 0, bonus: 0, mult: 1 };
  if (good) {
    if (o.crisis === 'firmware') s.recipes[o.rid].speed *= B.crisis.firmwareSpeedup;
    if (o.crisis === 'purist') {
      useStock(s, o.rid);
      res.value = itemValue(s, o.rid); res.bonus = res.value * B.crisis.puristTipMult;
    }
    endCrisis(s);
  }
  res.pay = res.value + res.bonus;
  s.money += res.pay;
  s.seat.order = null; // a failed task comes back with new numbers (s.crisis is still set)
  return res;
}

function crisisSeatOrder(s, rng) {
  const { id, rid } = s.crisis;
  const o = id === 'firmware' ? firmwareOrder(rid, rng) : puristOrder(rid, rng);
  o.crisis = id; o.who = id === 'firmware' ? `the ${MACHINES[rid].toLowerCase()}` : 'the Purist';
  o.id = ++s.orderSeq;
  return o;
}

// ---- buying ------------------------------------------------------------------------
// Recipes are learned along two paths, one per machine (DESIGN.md §7.2.1). Each recipe needs the one
// before it on its path. The price is money (the Bar's shop, for the first few) or plants (the
// Hydroponics shop); a produce recipe also needs its plant growing.
export const pathOf = rid => Object.keys(B.paths).find(p => B.paths[p].includes(rid));
export const prevInPath = rid => { const p = B.paths[pathOf(rid)]; return p[p.indexOf(rid) - 1] ?? null; };
export const unlockPrice = rid => B.unlocks[rid] ?? null;
// Which department's shop sells this recipe: 'bar' (money), 'hydro' (plants) or 'cargo' (materials).
export const soldIn = rid => { const pr = unlockPrice(rid); return pr?.plant ? 'hydro' : pr?.mats ? 'cargo' : 'bar'; };
export const hasSnackMachine = s => s.recipes.breadstick.unlocked;
export function unlockOpen(s, rid) {
  const r = s.recipes[rid], pr = unlockPrice(rid), prev = prevInPath(rid);
  if (r.unlocked || !pr) return false;
  if (prev && !s.recipes[prev].unlocked) return false;
  if (pr.plant && !ownsPlant(s, pr.plant)) return false;
  if (pr.mats && !s.cargo.open) return false;
  if (B.recipes[rid].plant && !ownsPlant(s, B.recipes[rid].plant)) return false;
  return true;
}
const affords = (s, pr) => (pr.plant ? s.produce[pr.plant] >= pr.n
  : pr.mats ? Object.entries(pr.mats).every(([m, n]) => s.cargo.materials[m] >= n) : s.money >= pr.money);
export const canUnlock = (s, rid) => unlockOpen(s, rid) && affords(s, unlockPrice(rid));
export function unlockRecipe(s, rid) {
  if (!canUnlock(s, rid)) return false;
  const pr = unlockPrice(rid);
  if (pr.plant) s.produce[pr.plant] -= pr.n;
  else if (pr.mats) for (const [m, n] of Object.entries(pr.mats)) s.cargo.materials[m] -= n;
  else s.money -= pr.money;
  s.recipes[rid].unlocked = true;
  s.recipes[rid].learned = ++s.learnSeq;
  if (B.stock[rid]) s.stock[B.stock[rid].item] += B.stock[rid].starter;
  log(s, rid === 'breadstick' ? 'Bought the snack machine: breadsticks are on.' : `New recipe: ${RECIPES[rid].name}.`);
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
export function canBuyStock(s, rid) { return buyable(rid, s) && s.recipes[rid].unlocked && s.money >= B.stock[rid].cost; }
export function buyStock(s, rid) {
  if (!canBuyStock(s, rid)) return false;
  const d = B.stock[rid];
  s.money -= d.cost; s.stock[d.item] += d.pack;
  return true;
}

// ---- the menu ----------------------------------------------------------------------
// Menu slots say which machines serve customers (DESIGN.md §7.3). A customer who orders something
// that isn't on the menu waits for you, or leaves.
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
  // The Purist orders in fluid ounces, so he only turns up once the player has met them (Berry Cordial).
  // He only drinks: snacks always get the Firmware Update.
  const puristOk = s.recipes.cordial.made > 0 && B.vessels[B.recipes[rid].vessel].kind === 'pour';
  s.crisis = { id: id ?? (puristOk && rng.chance(0.5) ? 'purist' : 'firmware'), rid };
  s.seat.order = null;
  s.nextCrisisAt = null;
  log(s, `⚠ Crisis: ${CRISES[s.crisis.id].name} (${MACHINES[rid]} offline).`);
  return true;
}
function endCrisis(s) {
  s.lastCrisis = s.crisis.id;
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

// ---- the pantry ----------------------------------------------------------------------
// Once Cargo is open, a machine on the menu with no customer to serve packs its dish for Cargo's
// orders (DESIGN.md §9.1), at rate orders/second, up to B.cargo.pantryCap. Packing uses stock.
// Fractions carry over in s.cargo.packProg, so one long step equals many short ones.
export function packDishes(s, rid, dt, rate) {
  const c = s.cargo;
  if (!c?.open || !running(s, rid) || rate <= 0) return 0;
  const have = c.pantry[rid] ?? 0;
  if (have >= B.cargo.pantryCap) { c.packProg[rid] = 0; return 0; }
  let prog = (c.packProg[rid] ?? 0) + dt * rate;
  const n = Math.min(Math.floor(prog + 1e-9), Math.floor(stockLeft(s, rid)), B.cargo.pantryCap - have);
  if (n > 0) { useStock(s, rid, n); c.pantry[rid] = have + n; prog -= n; }
  c.packProg[rid] = Math.min(prog, 1);
  return n;
}

// ---- simulation --------------------------------------------------------------------
// Away from the counter (page hidden or closed), machines serve the customers who order their
// recipe at awayRate. Fractions carry over in s.progress, so one long step equals many short ones.
function serveAway(s, dt) {
  for (const rid of RECIPE_ORDER) {
    const rate = awayRate(s, rid);
    if (!rate) continue;
    if (!running(s, rid)) continue;
    let prog = (s.progress[rid] ?? 0) + dt * rate;
    const n = Math.min(Math.floor(prog + 1e-9), Math.floor(stockLeft(s, rid)));
    if (n > 0) {
      useStock(s, rid, n);
      const earned = n * machineValue(s, rid) * avgPay();
      s.money += earned;
      s.stats.machineServed += n; s.stats.machineEarned += earned;
      prog -= n;
    }
    s.progress[rid] = Math.min(prog, 1);
    packDishes(s, rid, dt, 1 / machinePeriod(s, rid) - rate); // spare machine time packs dishes
  }
}

// Advance the game by dt seconds. away: nobody is at the counter (offline catch-up, a hidden page,
// a debug skip), so machines serve customers in the background; otherwise the live counter does it
// (counter.js).
export function simulate(s, dt, rng, away = true) {
  while (dt > 1e-9) {
    scheduleCrisis(s, rng);
    let step = dt;
    if (!s.crisis && s.nextCrisisAt !== null) step = Math.min(step, Math.max(0, s.nextCrisisAt - s.time));
    if (away) serveAway(s, step);
    growTrays(s, step);
    s.time += step; dt -= step;
    tickOffice(s, step, rng);
    if (!s.crisis && s.nextCrisisAt !== null && s.time >= s.nextCrisisAt - 1e-9) {
      if (!startCrisis(s, rng)) s.nextCrisisAt = null;
    }
  }
  if (s.crisis && !s.seat.order) s.seat.order = crisisSeatOrder(s, rng);
  if (s.cargo.open) autoLaunch(s, rng);
}

export { RECIPE_ORDER };
