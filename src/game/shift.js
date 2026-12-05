// Shifts (DESIGN.md §7.4): an optional rush at the counter. Customers sit down one after another,
// each with a patience timer, and order any recipe you know. Drinks whose machine is on the menu
// are poured by that machine, one at a time per machine; everything else is yours to pour. Serving
// customers in a row builds a streak that multiplies pay; a walkout or a sent-back drink resets it.
// After the doors close, the customers still seated can be served; then the shift ends.
// Pure functions of (state, rng); the live tick calls tickShift. Shifts never run offline.
import { B } from '../balance.js';
import { RECIPE_ORDER, CUSTOMERS } from '../content/bar.js';
import { automated, blocked, onMenu, hasStock, stockItem, machineValue, settleHand, log } from './bar.js';
import { drinkOrder, gradeOrder } from './orders.js';

export const streakMult = streak => Math.min(B.shift.streakMax, 1 + B.shift.streakStep * streak);
export const doorsOpen = sh => sh.t < B.shift.sec;
export const machineSecFor = (s, rid) => B.shift.machineSec * s.recipes[rid].speed;

export function startShift(s) {
  if (s.shift) return false;
  s.shift = {
    t: 0, seats: Array(B.shift.seats).fill(null), nextArrival: B.shift.firstAfterSec, lastRid: null,
    mprog: {}, served: 0, byMachine: 0, walkouts: 0, sentBack: 0, perfect: 0, earned: 0, streak: 0, best: 0,
  };
  s.stats.shifts++;
  return true;
}

// Can this drink's machine pour counter orders right now? (On the menu, calibrated, not blocked by
// a crisis, not being retrained.)
export function machineServes(s, rid) {
  const r = s.recipes[rid];
  return automated(s, rid) && onMenu(s, rid) && !blocked(s, rid) && !r.training;
}
// Who pours this order. A machine order falls back to you if its machine stops serving.
export function handlerOf(s, o) {
  if (o.handler === 'machine' && !machineServes(s, o.rid)) o.handler = 'hand';
  return o.handler;
}
export const handOrders = s => (s.shift?.seats ?? []).filter(o => o && handlerOf(s, o) === 'hand');

// What the next customer orders: any recipe you know, the newest more likely, not the same as the
// last customer's when there's a choice.
export function pickRecipe(s, rng, last = null) {
  const known = RECIPE_ORDER.filter(r => s.recipes[r].unlocked);
  let c = known.length > 1 ? known.filter(r => r !== last) : known;
  const newest = known.at(-1), w = c.map(r => (r === newest ? B.bar.newestWeight : 1));
  let x = rng.float(0, w.reduce((a, b) => a + b, 0));
  for (const [i, r] of c.entries()) { x -= w[i]; if (x < 0) return r; }
  return c.at(-1);
}

function seatCustomer(s, rng, i) {
  const sh = s.shift, rid = pickRecipe(s, rng, sh.lastRid);
  const o = drinkOrder(rid, rng);
  Object.assign(o, {
    id: ++s.orderSeq, who: rng.pick(CUSTOMERS), waited: 0,
    patience: B.shift.patienceBase + B.shift.patiencePerLine * o.lines.length,
    handler: machineServes(s, rid) ? 'machine' : 'hand',
  });
  sh.seats[i] = o; sh.lastRid = rid;
  return o;
}

function award(sh, pay) { sh.served++; sh.earned += pay; sh.streak++; sh.best = Math.max(sh.best, sh.streak); }

// Advance the shift by dt seconds. Returns events for the UI: {type: 'arrive'|'machine'|'walkout'|'end', ...}.
export function tickShift(s, dt, rng) {
  const sh = s.shift, ev = [];
  if (!sh) return ev;
  sh.t += dt;
  // Machines: each pours its oldest waiting order.
  for (const rid of RECIPE_ORDER) {
    const queue = sh.seats.filter(o => o && o.rid === rid && handlerOf(s, o) === 'machine').sort((a, b) => a.id - b.id);
    if (!queue.length) { sh.mprog[rid] = 0; continue; }
    const period = machineSecFor(s, rid);
    sh.mprog[rid] = Math.min(period, (sh.mprog[rid] ?? 0) + dt);
    if (sh.mprog[rid] >= period - 1e-9 && hasStock(s, rid)) {
      const o = queue[0], it = stockItem(rid);
      if (it) s.stock[it] -= 1;
      const pay = machineValue(s, rid) * streakMult(sh.streak);
      s.money += pay; s.stats.menuServed++; s.stats.menuEarned += pay;
      award(sh, pay); sh.byMachine++;
      sh.seats[sh.seats.indexOf(o)] = null; sh.mprog[rid] = 0;
      ev.push({ type: 'machine', order: o, pay });
    }
  }
  // Patience.
  for (const [i, o] of sh.seats.entries()) {
    if (!o) continue;
    o.waited += dt;
    if (o.waited >= o.patience) {
      sh.seats[i] = null; sh.walkouts++; sh.streak = 0;
      ev.push({ type: 'walkout', order: o });
    }
  }
  // Arrivals, while the doors are open.
  if (doorsOpen(sh) && sh.t >= sh.nextArrival) {
    const free = sh.seats.indexOf(null);
    if (free >= 0) {
      ev.push({ type: 'arrive', order: seatCustomer(s, rng, free) });
      sh.nextArrival = sh.t + rng.float(...B.shift.arriveSec);
    }
  }
  if (!doorsOpen(sh) && sh.seats.every(o => !o)) ev.push({ type: 'end', summary: endShift(s) });
  return ev;
}

// Serve a hand-poured counter order. Returns the settlement (see settleHand) or null.
export function serveCustomer(s, id) {
  const sh = s.shift;
  const i = sh?.seats.findIndex(o => o?.id === id) ?? -1;
  if (i < 0) return null;
  const o = sh.seats[i];
  if (handlerOf(s, o) !== 'hand' || !hasStock(s, o.rid)) return null;
  const { accuracy, perfect } = gradeOrder(o);
  const res = settleHand(s, o.rid, { accuracy, perfect, patienceLeft: 1 - o.waited / o.patience, mult: streakMult(sh.streak) });
  if (res.good) { award(sh, res.pay); if (res.perfect) sh.perfect++; } else { sh.streak = 0; sh.sentBack++; }
  sh.seats[i] = null;
  return res;
}

export function endShift(s) {
  const sh = s.shift;
  if (!sh) return null;
  const summary = { served: sh.served, byMachine: sh.byMachine, walkouts: sh.walkouts, sentBack: sh.sentBack, perfect: sh.perfect, earned: sh.earned, best: sh.best };
  s.lastShift = summary; s.shift = null;
  log(s, `Shift over: ${summary.served} served, ${summary.walkouts} walked out, $${summary.earned.toFixed(2)}.`);
  return summary;
}
