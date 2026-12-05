// Shifts (DESIGN.md §7.6.1): an optional rush at the counter. Customers sit down one after another,
// each with a patience timer, and order anything you know. Every counter order is made by hand;
// machines only run the idle menu. A good counter run of an automated item still trains its machine
// (raising its quality). Serving customers in a row builds a streak that multiplies pay; a walkout or
// a sent-back order resets it. After the doors close, the customers still seated can be served; then
// the shift ends. Pure functions of (state, rng); the live tick calls tickShift. Never runs offline.
import { B } from '../balance.js';
import { RECIPE_ORDER, CUSTOMERS } from '../content/bar.js';
import { hasStock, settleHand, log } from './bar.js';
import { makeOrder, gradeOrder } from './orders.js';

export const streakMult = streak => Math.min(B.shift.streakMax, 1 + B.shift.streakStep * streak);
export const doorsOpen = sh => sh.t < B.shift.sec;
export const seated = s => (s.shift?.seats ?? []).filter(Boolean);

export function startShift(s) {
  if (s.shift) return false;
  s.shift = {
    t: 0, seats: Array(B.shift.seats).fill(null), nextArrival: B.shift.firstAfterSec, lastRid: null,
    served: 0, walkouts: 0, sentBack: 0, perfect: 0, earned: 0, streak: 0, best: 0,
  };
  s.stats.shifts++;
  return true;
}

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

function seatCustomer(s, rng, i) {
  const sh = s.shift, rid = pickRecipe(s, rng, sh.lastRid);
  const o = makeOrder(rid, rng);
  Object.assign(o, {
    id: ++s.orderSeq, who: rng.pick(CUSTOMERS), waited: 0,
    patience: B.shift.patienceBase + B.shift.patiencePerLine * o.lines.length,
  });
  sh.seats[i] = o; sh.lastRid = rid;
  return o;
}

// Advance the shift by dt seconds. Returns events for the UI: {type: 'arrive'|'walkout'|'end', ...}.
export function tickShift(s, dt, rng) {
  const sh = s.shift, ev = [];
  if (!sh) return ev;
  sh.t += dt;
  for (const [i, o] of sh.seats.entries()) {
    if (!o) continue;
    o.waited += dt;
    if (o.waited >= o.patience) {
      sh.seats[i] = null; sh.walkouts++; sh.streak = 0;
      ev.push({ type: 'walkout', order: o });
    }
  }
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

// Serve a counter order. Returns the settlement (see settleHand) or null.
export function serveCustomer(s, id) {
  const sh = s.shift;
  const i = sh?.seats.findIndex(o => o?.id === id) ?? -1;
  if (i < 0) return null;
  const o = sh.seats[i];
  if (!hasStock(s, o.rid)) return null;
  const { accuracy, perfect } = gradeOrder(o);
  const res = settleHand(s, o.rid, { accuracy, perfect, patienceLeft: 1 - o.waited / o.patience, mult: streakMult(sh.streak) });
  if (res.good) {
    sh.served++; sh.earned += res.pay; sh.streak++; sh.best = Math.max(sh.best, sh.streak);
    if (res.perfect) sh.perfect++;
  } else { sh.streak = 0; sh.sentBack++; }
  sh.seats[i] = null;
  return res;
}

export function endShift(s) {
  const sh = s.shift;
  if (!sh) return null;
  const summary = { served: sh.served, walkouts: sh.walkouts, sentBack: sh.sentBack, perfect: sh.perfect, earned: sh.earned, best: sh.best };
  s.lastShift = summary; s.shift = null;
  log(s, `Shift over: ${summary.served} served, ${summary.walkouts} walked out, $${summary.earned.toFixed(2)}.`);
  return summary;
}
