// The counter (DESIGN.md §7.6.1): customers keep sitting down while you're playing, each with a
// patience timer, and order anything you know. Ignore one too long and they wander off. Every counter
// order is made by hand; machines only run the idle menu, though a good counter run of an automated
// item still trains its machine (raising its quality). Serving customers without losing one or
// botching an order builds a streak that multiplies pay.
// Pure functions of (state, rng). The live tick calls tickCounter only while the page is visible;
// the counter never runs offline, and its customers are gone after a reload.
import { B } from '../balance.js';
import { RECIPE_ORDER, CUSTOMERS } from '../content/bar.js';
import { hasStock, settleHand } from './bar.js';
import { makeOrder, gradeOrder } from './orders.js';

export const streakMult = streak => Math.min(B.counter.streakMax, 1 + B.counter.streakStep * streak);
export const seated = s => s.counter.seats.filter(Boolean);

export function newCounter() {
  return { seats: Array(B.counter.seats).fill(null), nextArrival: B.counter.firstAfterSec, t: 0, lastRid: null, streak: 0, best: 0 };
}
// After a reload the counter starts empty; the best streak is kept.
export function resetCounter(s) { s.counter = { ...newCounter(), best: s.counter?.best ?? 0 }; }

// What the next customer orders: anything you know, the newest more likely, not the same as the
// last customer's when there's a choice.
export function pickRecipe(s, rng, last = null) {
  const known = RECIPE_ORDER.filter(r => s.recipes[r].unlocked);
  const c = known.length > 1 ? known.filter(r => r !== last) : known;
  const newest = known.at(-1), w = c.map(r => (r === newest ? B.bar.newestWeight : 1));
  let x = rng.float(0, w.reduce((a, b) => a + b, 0));
  for (const [i, r] of c.entries()) { x -= w[i]; if (x < 0) return r; }
  return c.at(-1);
}

// Who sits down: a customer type, by how often each turns up (DESIGN.md §7.6.2).
export function pickType(rng) {
  const e = Object.entries(B.customers), total = e.reduce((a, [, t]) => a + t.w, 0);
  let x = rng.float(0, total);
  for (const [id, t] of e) { x -= t.w; if (x < 0) return id; }
  return e.at(-1)[0];
}

function seatCustomer(s, rng, i) {
  const c = s.counter, rid = pickRecipe(s, rng, c.lastRid);
  const o = makeOrder(rid, rng), type = pickType(rng);
  Object.assign(o, {
    id: ++s.orderSeq, who: rng.pick(CUSTOMERS), type, waited: 0,
    patience: (B.counter.patienceBase + B.counter.patiencePerLine * o.lines.length) * B.customers[type].patience,
  });
  c.seats[i] = o; c.lastRid = rid;
  return o;
}

// Advance the counter by dt seconds. Returns events for the UI: {type: 'arrive'|'walkout', order}.
export function tickCounter(s, dt, rng) {
  const c = s.counter, ev = [];
  c.t += dt;
  for (const [i, o] of c.seats.entries()) {
    if (!o) continue;
    o.waited += dt;
    if (o.waited >= o.patience) {
      c.seats[i] = null; c.streak = 0; s.stats.walkouts++;
      ev.push({ type: 'walkout', order: o });
    }
  }
  if (c.t >= c.nextArrival) {
    const free = c.seats.indexOf(null);
    if (free >= 0) {
      ev.push({ type: 'arrive', order: seatCustomer(s, rng, free) });
      c.nextArrival = c.t + rng.float(...B.counter.arriveSec);
    }
  }
  return ev;
}

// Serve a counter order. Returns the settlement (see settleHand) or null.
export function serveCustomer(s, id) {
  const c = s.counter;
  const i = c.seats.findIndex(o => o?.id === id);
  if (i < 0) return null;
  const o = c.seats[i];
  if (!hasStock(s, o.rid)) return null;
  const { accuracy, perfect } = gradeOrder(o);
  const res = settleHand(s, o.rid, { accuracy, perfect, patienceLeft: 1 - o.waited / o.patience, mult: streakMult(c.streak), type: o.type });
  if (res.good) { c.streak++; c.best = Math.max(c.best, c.streak); } else c.streak = 0;
  c.seats[i] = null;
  return res;
}
