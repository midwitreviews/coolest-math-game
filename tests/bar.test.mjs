// The Bar's rules, shifts and the simulation step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/lib/rng.js';
import { newState, save, load } from '../src/game/state.js';
import {
  simulate, buyMachine, buyRecipe, buyShop, buyStock, setMenu, running, calibrated, automated, startCrisis,
  tipFor, incomePerSec, hasStock, settleHand, serveCrisis, recordRun, qualityMult, machineValue, setTraining,
} from '../src/game/bar.js';
import { startShift, tickShift, serveCustomer, pickRecipe, handlerOf, streakMult, endShift } from '../src/game/shift.js';

const rich = (s, m = 1e6) => { s.money = m; return s; };
const pourAll = o => { for (const l of o.lines) l.poured = l.ml; };
const calibrate = (s, rid, acc = 1) => { while (!calibrated(s, rid)) settleHand(s, rid, { accuracy: acc }); };
// Run a shift in small steps; serve hand orders perfectly unless told otherwise. Returns all events.
function runShift(s, rng, { serve = true, steps = 4000, dt = 0.25 } = {}) {
  const ev = [];
  startShift(s);
  for (let i = 0; i < steps && s.shift; i++) {
    ev.push(...tickShift(s, dt, rng));
    if (serve && s.shift) for (const o of s.shift.seats) if (o && handlerOf(s, o) === 'hand' && hasStock(s, o.rid)) { pourAll(o); serveCustomer(s, o.id); }
  }
  return ev;
}

test('tips are small and fall with inaccuracy and impatience', () => {
  const v = 10;
  assert.equal(tipFor(v, 1, 1), v * B.bar.tipMax);
  assert.ok(tipFor(v, 0.5, 1) < tipFor(v, 1, 1));
  assert.ok(Math.abs(tipFor(v, 1, 0) - v * B.bar.tipMax * B.bar.tipSlowFloor) < 1e-12);
  assert.equal(tipFor(v, 0, 1), 0);
});

test('bad pours: sent back, pay nothing, never calibrate', () => {
  const s = newState();
  for (let i = 0; i < 20; i++) assert.equal(settleHand(s, 'water', { accuracy: B.bar.goodPourAccuracy - 0.01 }).pay, 0);
  assert.equal(s.recipes.water.made, 0); assert.equal(s.money, 0);
  const res = settleHand(s, 'water', { accuracy: B.bar.goodPourAccuracy });
  assert.ok(res.good && res.pay >= B.recipes.water.value);
});

test('machine quality: set by the best N good runs in a row, only ever rises', () => {
  const s = newState(), N = B.bar.calibrateRuns;
  for (let i = 0; i < N - 1; i++) recordRun(s, 'water', 0.8);
  assert.equal(s.recipes.water.quality, 0, 'not calibrated yet');
  assert.ok(recordRun(s, 'water', 0.8).calibratedNow);
  assert.ok(Math.abs(s.recipes.water.quality - 0.8) < 1e-12);
  for (let i = 0; i < N; i++) recordRun(s, 'water', 0.75);
  assert.ok(Math.abs(s.recipes.water.quality - 0.8) < 1e-12, 'worse runs never lower it');
  for (let i = 0; i < N; i++) recordRun(s, 'water', 1);
  assert.equal(s.recipes.water.quality, 1);
  assert.equal(qualityMult(B.bar.goodPourAccuracy), B.bar.qualityFloor);
  assert.equal(qualityMult(1), 1);
  assert.ok(qualityMult(0.85) > qualityMult(0.8));
});

test('calibration: runs before buying the machine count; a bought machine waits for N', () => {
  const s = rich(newState());
  buyMachine(s, 'water');
  assert.ok(!running(s, 'water'));
  const m = s.money; simulate(s, 600, new RNG(1)); assert.equal(s.money, m, 'an uncalibrated machine earns nothing');
  calibrate(s, 'water');
  assert.ok(running(s, 'water'));
  const t = newState(); calibrate(t, 'water'); rich(t); buyMachine(t, 'water');
  assert.ok(running(t, 'water'), 'already calibrated: runs at once');
});

test('menu: machines earn their quality value while stocked and stall when out', () => {
  const s = rich(newState()), rng = new RNG(4);
  buyShop(s, 'glasses'); buyRecipe(s, 'coffee'); buyMachine(s, 'coffee');
  calibrate(s, 'coffee', 0.85);
  s.nextCrisisAt = 1e12;
  const start0 = s.stock['coffee concentrate'];
  buyStock(s, 'coffee');
  const pack = start0 + B.stock.coffee.pack, start = s.money;
  simulate(s, B.bar.machineSec * pack * 3, rng);
  assert.equal(s.stock['coffee concentrate'], 0);
  assert.equal(s.stats.menuServed, pack);
  assert.ok(Math.abs(s.money - start - pack * machineValue(s, 'coffee')) < 1e-9);
  assert.ok(machineValue(s, 'coffee') < B.recipes.coffee.value, 'trained at 85%: worth less than full');
  assert.ok(!running(s, 'coffee'));
  buyStock(s, 'coffee'); assert.ok(running(s, 'coffee'));
});

test('menu: only drinks with a machine, each at most once', () => {
  const s = rich(newState());
  assert.ok(!setMenu(s, 0, 'water'));
  buyMachine(s, 'water');
  assert.ok(!setMenu(s, 1, 'water'));
  assert.ok(setMenu(s, 0, null) && setMenu(s, 1, 'water'));
  buyShop(s, 'slot3'); assert.equal(s.menu.length, B.bar.startSlots + 1);
});

test('simulation: one long step equals many short ones (offline progress)', () => {
  const mk = () => { const s = rich(newState(), 100); calibrate(s, 'water', 0.9); buyMachine(s, 'water'); s.nextCrisisAt = 1e12; return s; };
  const a = mk(), b = mk();
  simulate(a, 3600, new RNG(5));
  for (let i = 0; i < 14400; i++) simulate(b, 0.25, new RNG(5));
  assert.ok(Math.abs(a.money - b.money) < 1e-6, `${a.money} vs ${b.money}`);
  assert.ok(Math.abs(incomePerSec(a) - machineValue(a, 'water') / B.bar.machineSec) < 1e-12);
});

test('save and load round-trip; a shift in progress is dropped on load', () => {
  const store = new Map(); const storage = { setItem: (k, v) => store.set(k, v), getItem: k => store.get(k) ?? null };
  const s = newState(); s.money = 42; startShift(s); save(s, storage);
  const l = load(storage);
  assert.equal(l.money, 42); assert.equal(l.shift, null);
});

test('shift: customers fill the counter, doors close, the shift ends when the counter is empty', () => {
  const s = newState(), rng = new RNG(6);
  startShift(s);
  let maxSeated = 0, arrivals = 0, lastArrive = 0;
  for (let i = 0; i < 4000 && s.shift; i++) {
    for (const e of tickShift(s, 0.25, rng)) if (e.type === 'arrive') { arrivals++; lastArrive = s.shift.t; }
    if (s.shift) maxSeated = Math.max(maxSeated, s.shift.seats.filter(Boolean).length);
  }
  assert.equal(s.shift, null, 'ended');
  assert.equal(maxSeated, B.shift.seats);
  assert.ok(lastArrive < B.shift.sec, 'no one sits down after the doors close');
  assert.equal(s.lastShift.walkouts, arrivals, 'nobody served: everyone walks out');
  assert.equal(s.lastShift.served, 0);
});

test('shift: hand serving pays, builds the streak, and calibrates', () => {
  const s = newState(), rng = new RNG(7);
  runShift(s, rng);
  const L = s.lastShift;
  assert.ok(L.served > 5, `served ${L.served}`);
  assert.equal(L.walkouts, 0); assert.equal(L.best, L.served, 'an unbroken streak');
  assert.ok(calibrated(s, 'water'));
  assert.ok(L.earned > L.served * B.recipes.water.value, 'streak and tips pay extra');
  assert.ok(Math.abs(s.money - L.earned) < 1e-9);
  assert.equal(streakMult(1e6), B.shift.streakMax);
});

test('shift: a sent-back drink resets the streak', () => {
  const s = newState(), rng = new RNG(8);
  startShift(s);
  while (!s.shift.seats.some(Boolean)) tickShift(s, 0.25, rng);
  let o = s.shift.seats.find(Boolean); pourAll(o); serveCustomer(s, o.id);
  assert.equal(s.shift.streak, 1);
  while (!s.shift.seats.some(Boolean)) tickShift(s, 0.25, rng);
  o = s.shift.seats.find(Boolean);
  const res = serveCustomer(s, o.id); // nothing poured
  assert.equal(res.good, false); assert.equal(s.shift.streak, 0); assert.equal(s.shift.sentBack, 1);
});

test('shift: machines on the menu pour their drinks; a crisis or retraining hands them back', () => {
  const s = rich(newState()), rng = new RNG(9);
  calibrate(s, 'water', 0.9); buyMachine(s, 'water'); s.nextCrisisAt = 1e12;
  const ev = runShift(s, rng, { serve: false });
  assert.ok(ev.filter(e => e.type === 'machine').length > 5, 'the dispenser served the counter');
  assert.equal(s.lastShift.walkouts, 0, 'a machine keeps up with water alone');
  // a blocked machine hands its orders back
  startShift(s);
  while (!s.shift.seats.some(Boolean)) tickShift(s, 0.25, rng);
  const o = s.shift.seats.find(Boolean);
  assert.equal(handlerOf(s, o), 'machine');
  startCrisis(s, rng, 'firmware');
  assert.equal(handlerOf(s, o), 'hand');
  endShift(s);
  // retraining sends new orders to the player
  const t = rich(newState()); calibrate(t, 'water', 0.8); buyMachine(t, 'water'); t.nextCrisisAt = 1e12;
  assert.ok(setTraining(t, 'water', true));
  runShift(t, new RNG(10));
  assert.equal(t.lastShift.byMachine, 0);
  assert.equal(t.recipes.water.quality, 1, 'perfect retraining raised quality');
});

test('shift: orders mix every known recipe, newest more often, never the same twice in a row', () => {
  const s = rich(newState()), rng = new RNG(11);
  buyShop(s, 'glasses'); buyRecipe(s, 'coffee'); buyRecipe(s, 'juice');
  const n = { water: 0, coffee: 0, juice: 0 };
  let last = null;
  for (let i = 0; i < 3000; i++) { const r = pickRecipe(s, rng, last); assert.notEqual(r, last); n[r]++; last = r; }
  assert.ok(n.juice > n.water && n.juice > n.coffee && n.water > 300, JSON.stringify(n));
});

test('crises: start after a machine runs, block it, and resolve at the seat with a reward', () => {
  const s = rich(newState()), rng = new RNG(12);
  calibrate(s, 'water'); buyMachine(s, 'water');
  simulate(s, 1, rng);
  assert.ok(s.nextCrisisAt !== null);
  simulate(s, B.crisis.firstAfterSec + 1, rng);
  assert.ok(s.crisis); assert.equal(s.crisis.id, 'firmware', 'no Purist before fluid ounces');
  assert.ok(!running(s, 'water'));
  const m = s.money; simulate(s, 600, rng); assert.equal(s.money, m, 'nothing earned while blocked');
  const o = s.seat.order;
  assert.equal(o.kind, 'crisis');
  serveCrisis(s, { accuracy: 0.3 });
  assert.ok(s.crisis, 'a bad pour does not fix it');
  simulate(s, 0, rng);
  assert.notEqual(s.seat.order.id, o.id, 'it comes back with new numbers');
  const speed = s.recipes.water.speed;
  serveCrisis(s, { accuracy: 0.9 });
  assert.equal(s.crisis, null); assert.ok(s.recipes.water.speed < speed); assert.ok(running(s, 'water'));
});

test('crises: the Purist pays a bonus', () => {
  const s = rich(newState()), rng = new RNG(13);
  calibrate(s, 'water'); buyMachine(s, 'water'); s.recipes.fizz.made = 1;
  assert.ok(startCrisis(s, rng, 'purist'));
  simulate(s, 0, rng);
  assert.ok(s.seat.order.lines.every(l => l.shown.endsWith('fl oz')));
  const res = serveCrisis(s, { accuracy: 1 });
  assert.equal(res.bonus, B.recipes.water.value * B.crisis.puristTipMult);
});

test('crises never start without an automated drink on the menu', () => {
  const s = newState(), rng = new RNG(14);
  simulate(s, 1e5, rng);
  assert.equal(s.crisis, null); assert.ok(!startCrisis(s, rng));
  assert.ok(!automated(s, 'water'));
});
