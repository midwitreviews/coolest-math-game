// The counter (DESIGN.md §7.6.1): customers keep sitting down while you're playing, each with a
// patience timer, and order anything you know. Ignore one too long and they wander off. A
// calibrated machine on the menu serves the customers who order its recipe, one at a time (DESIGN.md
// §7.3); anyone who orders something else waits for you, then leaves. You make those by hand, and a good hand-made run still trains its machine. Serving customers
// by hand without losing one or botching an order builds a streak that multiplies your pay.
// Pure functions of (state, rng). The live tick calls tickCounter only while the page is visible;
// away from the page, machines serve customers in simulate() instead, and the counter is empty after
// a reload.
import { B } from '../balance.js';
import { CUSTOMERS } from '../content/bar.js';
import { hasStock, settleHand, running, machinePeriod, machineValue, useStock, recipeWeights, packDishes } from './bar.js';
import { RECIPE_ORDER } from '../content/bar.js';
import { makeOrder, gradeOrder } from './orders.js';
import { extraSeats, arriveMult } from './office.js';

export const streakMult = streak => Math.min(B.counter.streakMax, 1 + B.counter.streakStep * streak);
export const seated = s => s.counter.seats.filter(Boolean);

export function newCounter(seats = B.counter.seats) {
  return { seats: Array(seats).fill(null), nextArrival: B.counter.firstAfterSec, t: 0, lastRid: null, streak: 0, best: 0 };
}
// After a reload the counter starts empty; the best streak is kept.
export function resetCounter(s) { s.counter = { ...newCounter(B.counter.seats + extraSeats(s)), best: s.counter?.best ?? 0 }; }

// What the next customer orders: anything you know, the newest recipes more likely, not the same as
// the last customer's when there's a choice. onlyRunning: while you're on another tab, only what a
// machine on the menu serves (null when there's nothing).
export function pickRecipe(s, rng, last = null, onlyRunning = false) {
  const all = recipeWeights(s, onlyRunning);
  if (!all.length) return null;
  const c = all.length > 1 ? all.filter(([r]) => r !== last) : all;
  let x = rng.float(0, c.reduce((a, [, w]) => a + w, 0));
  for (const [r, w] of c) { x -= w; if (x < 0) return r; }
  return c.at(-1)[0];
}

// Who sits down: a customer type, by how often each turns up (DESIGN.md §7.6.2).
export function pickType(rng) {
  const e = Object.entries(B.customers), total = e.reduce((a, [, t]) => a + t.w, 0);
  let x = rng.float(0, total);
  for (const [id, t] of e) { x -= t.w; if (x < 0) return id; }
  return e.at(-1)[0];
}

function seatCustomer(s, rng, i, onlyRunning, want = null) {
  const c = s.counter, rid = want ?? pickRecipe(s, rng, c.lastRid, onlyRunning);
  if (!rid) return null;
  const o = makeOrder(rid, rng), type = pickType(rng);
  Object.assign(o, {
    id: ++s.orderSeq, who: rng.pick(CUSTOMERS), type, waited: 0, machine: null,
    patience: (B.counter.patienceBase + B.counter.patiencePerLine * o.lines.length) * B.customers[type].patience,
  });
  c.seats[i] = o; c.lastRid = rid;
  return o;
}

// Debug and tests: seat a customer who orders rid now, in a free seat or in place of whoever has
// waited longest without a machine on their order. Returns the order, or null if every seat is busy.
export function seatFor(s, rng, rid) {
  const c = s.counter;
  let i = c.seats.indexOf(null);
  if (i < 0) i = c.seats.findIndex(o => o && !o.machine);
  return i < 0 ? null : seatCustomer(s, rng, i, false, rid);
}

// The order a machine is making for its recipe, if any (one at a time).
const making = (s, rid) => seated(s).find(o => o.machine && o.rid === rid) ?? null;
// What a machine-made order pays: the price for this customer × the machine's quality. No tip, no
// streak: those are for hand work.
export const machinePay = (s, o) => machineValue(s, o.rid) * B.customers[o.type].pay;

// Advance the counter by dt seconds. busyId: the order the player has started making by hand (a
// machine leaves it alone). Returns events for the UI: {type: 'arrive'|'walkout'|'start'|'machine', order}
// ('start': a machine took an order; 'machine': it served it, with .pay). offTab: the player is on
// another department's tab, so only customers a machine on the menu can serve sit down.
export function tickCounter(s, dt, rng, busyId = null, offTab = false) {
  const c = s.counter, ev = [];
  c.t += dt;
  for (const [i, o] of c.seats.entries()) {
    if (!o) continue;
    if (o.machine) { // being made: the customer waits happily
      o.machine.left -= dt;
      if (o.machine.left <= 0) {
        const pay = machinePay(s, o);
        s.money += pay; s.stats.machineServed++; s.stats.machineEarned += pay;
        c.seats[i] = null;
        ev.push({ type: 'machine', order: o, pay });
      }
      continue;
    }
    o.waited += dt;
    if (o.waited >= o.patience) {
      c.seats[i] = null; c.streak = 0; s.stats.walkouts++;
      ev.push({ type: 'walkout', order: o });
    }
  }
  // Free machines take the longest-waiting customer who ordered their recipe.
  for (const o of seated(s).sort((a, b) => b.waited / b.patience - a.waited / a.patience)) {
    if (o.machine || o.id === busyId || !running(s, o.rid) || making(s, o.rid)) continue;
    useStock(s, o.rid);
    o.machine = { left: machinePeriod(s, o.rid), total: machinePeriod(s, o.rid) };
    ev.push({ type: 'start', order: o });
  }
  // Machines with nobody to serve pack their dish for Cargo (once the hold is open).
  for (const rid of RECIPE_ORDER) if (running(s, rid) && !making(s, rid)) packDishes(s, rid, dt, 1 / machinePeriod(s, rid));
  if (c.t >= c.nextArrival) {
    const free = c.seats.indexOf(null);
    if (free >= 0) {
      const o = seatCustomer(s, rng, free, offTab);
      if (o) ev.push({ type: 'arrive', order: o });
      c.nextArrival = c.t + rng.float(...B.counter.arriveSec) * arriveMult(s);
    }
  }
  return ev;
}

// Serve a counter order by hand. Returns the settlement (see settleHand) or null.
export function serveCustomer(s, id) {
  const c = s.counter;
  const i = c.seats.findIndex(o => o?.id === id);
  if (i < 0) return null;
  const o = c.seats[i];
  if (o.machine || !hasStock(s, o.rid)) return null;
  const { accuracy, perfect } = gradeOrder(o);
  const res = settleHand(s, o.rid, { accuracy, perfect, patienceLeft: 1 - o.waited / o.patience, mult: streakMult(c.streak), type: o.type });
  if (res.good) { c.streak++; c.best = Math.max(c.best, c.streak); } else c.streak = 0;
  c.seats[i] = null;
  return res;
}
