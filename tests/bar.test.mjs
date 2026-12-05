// The Bar's rules, the counter and the simulation step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/lib/rng.js';
import { newState, save, load } from '../src/game/state.js';
import {
  simulate, buyMachine, unlockRecipe, canUnlock, unlockOpen, soldIn, buyShop, buyStock, setMenu, running, calibrated, automated, startCrisis,
  tipFor, incomePerSec, hasStock, settleHand, serveCrisis, recordRun, qualityMult, machineValue, awayRate, avgPay, arrivalsPerSec, machinePeriod,
} from '../src/game/bar.js';
import { tickCounter, serveCustomer, pickRecipe, streakMult, machinePay } from '../src/game/counter.js';
import { openBotany, buyPlant } from '../src/game/botany.js';
import { openCargo } from '../src/game/cargo.js';
import { RECIPE_ORDER } from '../src/content/bar.js';

const rich = (s, m = 1e6) => { s.money = m; return s; };
const close = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${msg}: ${a} ≠ ${b}`);
const learn = (s, ...rids) => { for (const r of rids) assert.ok(unlockRecipe(s, r), `learn ${r}`); };
const pourAll = o => { for (const l of o.lines) l.poured = l.target; };
const calibrate = (s, rid, acc = 1) => { while (!calibrated(s, rid)) settleHand(s, rid, { accuracy: acc }); };
// Run the counter for a while; serve every order perfectly unless told otherwise. Returns all events.
function runCounter(s, rng, { serve = true, sec = 120, dt = 0.25 } = {}) {
  const ev = [];
  for (let t = 0; t < sec; t += dt) {
    ev.push(...tickCounter(s, dt, rng));
    if (serve) for (const o of s.counter.seats) if (o && hasStock(s, o.rid)) { pourAll(o); serveCustomer(s, o.id); }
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

test('away: machines on the menu serve their share of customers while stocked, and stall when out', () => {
  const s = rich(newState()), rng = new RNG(4);
  learn(s, 'breadstick', 'coffee'); buyMachine(s, 'coffee');
  calibrate(s, 'coffee', 0.85);
  s.nextCrisisAt = 1e12;
  buyStock(s, 'coffee');
  const pack = s.stock['coffee concentrate'], start = s.money;
  // coffee's share of arrivals: the two newest recipes are twice as likely (water 1, breadstick 2, coffee 2)
  const rate = Math.min(arrivalsPerSec() * 2 / 5, 1 / machinePeriod(s, 'coffee'));
  assert.ok(Math.abs(awayRate(s, 'coffee') - rate) < 1e-12);
  simulate(s, pack / rate * 2, rng);
  assert.equal(s.stock['coffee concentrate'], 0);
  assert.equal(s.stats.machineServed, pack);
  assert.ok(Math.abs(s.money - start - pack * machineValue(s, 'coffee') * avgPay()) < 1e-9);
  assert.ok(machineValue(s, 'coffee') < B.recipes.coffee.value, 'trained at 85%: worth less than full');
  assert.ok(!running(s, 'coffee'));
  buyStock(s, 'coffee'); assert.ok(running(s, 'coffee'));
  setMenu(s, s.menu.indexOf('coffee'), null);
  assert.ok(!running(s, 'coffee'), 'off the menu: the machine serves nobody');
  assert.equal(awayRate(s, 'coffee'), 0);
});

test('menu: only recipes with a machine, each at most once; slots from the shop', () => {
  const s = rich(newState());
  assert.ok(!setMenu(s, 0, 'water'));
  buyMachine(s, 'water');
  assert.equal(s.menu[0], 'water', 'a new machine takes a free slot');
  assert.ok(!setMenu(s, 1, 'water'));
  assert.ok(setMenu(s, 0, null) && setMenu(s, 1, 'water'));
  buyShop(s, 'slot3'); assert.equal(s.menu.length, B.bar.startSlots + 1);
});

test('recipe paths: one per machine, each recipe after the one before, paid by the right department', () => {
  const s = rich(newState());
  assert.deepEqual(RECIPE_ORDER.filter(r => s.recipes[r].unlocked), ['water'], 'only water at the start');
  for (const [p, list] of Object.entries(B.paths)) for (const r of list) {
    const pour = B.vessels[B.recipes[r].vessel].kind === 'pour';
    assert.equal(pour, p === 'drink', `${r} is on the ${p} path`);
  }
  assert.deepEqual(RECIPE_ORDER.filter(r => soldIn(r) === 'bar' && B.unlocks[r]).sort(), ['breadstick', 'coffee', 'fizz'], 'only the first few cost money');
  assert.ok(!canUnlock(s, 'fizz'), 'fizz comes after coffee');
  learn(s, 'coffee', 'fizz', 'breadstick');
  assert.ok(!unlockOpen(s, 'pizza'), 'pizza is paid in materials: needs the hold');
  openCargo(s);
  assert.ok(unlockOpen(s, 'pizza') && !canUnlock(s, 'pizza'), 'open, but no materials yet');
  Object.assign(s.cargo.materials, B.unlocks.pizza.mats); learn(s, 'pizza');
  assert.ok(Object.values(s.cargo.materials).every(n => n === 0), 'paid in materials');
  Object.assign(s.cargo.materials, B.unlocks.licorice.mats); learn(s, 'licorice');
  openBotany(s);
  assert.ok(!unlockOpen(s, 'cordial'), 'berry cordial needs berries growing');
  assert.ok(!unlockOpen(s, 'herbpizza'), 'herb pizza is paid in basil');
  for (const p of ['basil', 'berry', 'chili', 'tea']) assert.ok(buyPlant(s, p), p);
  for (const p of ['mint', 'basil', 'berry', 'chili', 'tea']) s.produce[p] = 1000;
  learn(s, 'herbpizza', 'firestick', 'cordial', 'cooler', 'tea', 'tonic');
  assert.ok(RECIPE_ORDER.every(r => s.recipes[r].unlocked));
});

test('plants are bought in order with money, after the bay opens', () => {
  const s = rich(newState());
  assert.ok(!buyPlant(s, 'basil'), 'no bay yet');
  openBotany(s);
  assert.ok(s.botany.plants.mint.owned, 'mint comes with the bay');
  assert.ok(!buyPlant(s, 'berry'), 'basil first');
  const m = s.money; assert.ok(buyPlant(s, 'basil')); assert.equal(m - s.money, B.botany.plantCost.basil);
});

test('off the Bar tab, only customers a machine on the menu can serve sit down', () => {
  const s = rich(newState()), rng = new RNG(21);
  learn(s, 'breadstick', 'coffee'); s.nextCrisisAt = 1e12;
  for (let t = 0; t < 120; t += 0.25) assert.ok(!tickCounter(s, 0.25, rng, null, true).some(e => e.type === 'arrive'), 'no machines: nobody comes');
  calibrate(s, 'water'); buyMachine(s, 'water');
  let n = 0;
  for (let t = 0; t < 300; t += 0.25) for (const e of tickCounter(s, 0.25, rng, null, true)) if (e.type === 'arrive') { n++; assert.equal(e.order.rid, 'water'); }
  assert.ok(n > 10);
});

test('simulation: one long step equals many short ones (offline progress)', () => {
  const mk = () => { const s = rich(newState(), 100); calibrate(s, 'water', 0.9); buyMachine(s, 'water'); s.nextCrisisAt = 1e12; return s; };
  const a = mk(), b = mk();
  simulate(a, 3600, new RNG(5));
  for (let i = 0; i < 14400; i++) simulate(b, 0.25, new RNG(5));
  assert.ok(Math.abs(a.money - b.money) < 1e-6, `${a.money} vs ${b.money}`);
  assert.ok(Math.abs(incomePerSec(a) - Math.min(arrivalsPerSec(), 1 / B.bar.machineSec) * machineValue(a, 'water') * avgPay()) < 1e-12);
});

test('counter: a machine on the menu serves the customers who order its recipe, one at a time', () => {
  const s = rich(newState()), rng = new RNG(15);
  learn(s, 'breadstick', 'coffee'); calibrate(s, 'water'); buyMachine(s, 'water'); s.nextCrisisAt = 1e12;
  const m0 = s.money;
  let served = 0, paid = 0, walk = 0;
  for (let t = 0; t < 600; t += 0.25) {
    for (const e of tickCounter(s, 0.25, rng)) {
      if (e.type === 'machine') { served++; paid += e.pay; assert.equal(e.order.rid, 'water'); assert.equal(e.pay, machinePay(s, e.order)); }
      if (e.type === 'walkout') { walk++; assert.notEqual(e.order.rid, 'water', 'water customers are served'); }
    }
    assert.ok(s.counter.seats.filter(o => o?.machine).length <= 1, 'one machine, one order at a time');
  }
  assert.ok(served > 10 && walk > 10, `${served} served, ${walk} walked out`);
  assert.ok(Math.abs(s.money - m0 - paid) < 1e-9);
  assert.equal(s.counter.streak, 0, 'machines build no streak');
});

test('save and load round-trip; the counter is emptied on load but the best streak kept', () => {
  const store = new Map(); const storage = { setItem: (k, v) => store.set(k, v), getItem: k => store.get(k) ?? null };
  const s = newState();
  runCounter(s, new RNG(1), { sec: 30 });
  s.money = 42;
  assert.ok(s.counter.best > 0);
  tickCounter(s, 1, new RNG(2));
  save(s, storage);
  const l = load(storage);
  assert.equal(l.money, 42); assert.ok(l.counter.seats.every(x => x === null));
  assert.equal(l.counter.streak, 0); assert.equal(l.counter.best, s.counter.best);
});

test('counter: customers keep coming, fill the seats, and wander off when ignored', () => {
  const s = newState(), rng = new RNG(6);
  let maxSeated = 0, arrivals = 0, walkouts = 0;
  for (let t = 0; t < 600; t += 0.25) {
    for (const e of tickCounter(s, 0.25, rng)) { if (e.type === 'arrive') arrivals++; if (e.type === 'walkout') walkouts++; }
    maxSeated = Math.max(maxSeated, s.counter.seats.filter(Boolean).length);
  }
  assert.equal(maxSeated, B.counter.seats);
  assert.ok(arrivals > 20, `${arrivals} arrivals in 10 minutes`);
  assert.ok(walkouts >= arrivals - B.counter.seats, 'ignored customers leave');
  assert.equal(s.stats.walkouts, walkouts);
  assert.equal(s.money, 0);
});

test('counter: serving pays, builds the streak, and calibrates; a walkout resets it', () => {
  const s = newState(), rng = new RNG(7);
  runCounter(s, rng);
  const c = s.counter;
  assert.ok(c.streak > 10, `streak ${c.streak}`); assert.equal(c.best, c.streak);
  assert.ok(calibrated(s, 'water'));
  assert.equal(s.stats.walkouts, 0);
  assert.equal(streakMult(1e6), B.counter.streakMax);
  runCounter(s, rng, { serve: false, sec: 200 });
  assert.equal(c.streak, 0, 'losing a customer resets the streak');
  assert.ok(c.best > 10, 'the best is remembered');
});

test('counter: a botched order resets the streak', () => {
  const s = newState(), rng = new RNG(8);
  while (!seatedOne(s)) tickCounter(s, 0.25, rng);
  let o = seatedOne(s); pourAll(o); serveCustomer(s, o.id);
  assert.equal(s.counter.streak, 1);
  while (!seatedOne(s)) tickCounter(s, 0.25, rng);
  o = seatedOne(s);
  const res = serveCustomer(s, o.id); // nothing made
  assert.equal(res.good, false); assert.equal(s.counter.streak, 0);
});
const seatedOne = s => s.counter.seats.find(Boolean);

test('counter: good hand-made orders keep training machines', () => {
  const s = rich(newState()), rng = new RNG(9);
  calibrate(s, 'water', 0.8); buyMachine(s, 'water'); setMenu(s, 0, null); s.nextCrisisAt = 1e12;
  assert.ok(Math.abs(s.recipes.water.quality - 0.8) < 1e-12);
  runCounter(s, rng, { sec: 300 });
  assert.equal(s.recipes.water.quality, 1, 'perfect counter water raised the dispenser to full quality');
});

test('counter: orders mix every known recipe, newest more often, never the same twice in a row', () => {
  const s = rich(newState()), rng = new RNG(11);
  learn(s, 'breadstick', 'coffee', 'fizz');
  const n = { water: 0, breadstick: 0, coffee: 0, fizz: 0 };
  let last = null;
  for (let i = 0; i < 4000; i++) { const r = pickRecipe(s, rng, last); assert.notEqual(r, last); n[r]++; last = r; }
  assert.ok(n.fizz > n.breadstick && n.coffee > n.water && n.water > 300, JSON.stringify(n));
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
  calibrate(s, 'water'); buyMachine(s, 'water'); s.recipes.cordial.made = 1;
  assert.ok(startCrisis(s, rng, 'purist'));
  simulate(s, 0, rng);
  assert.ok(s.seat.order.lines.every(l => l.shown.endsWith('fl oz')));
  const res = serveCrisis(s, { accuracy: 1 });
  assert.equal(res.bonus, B.recipes.water.value * B.crisis.puristTipMult);
});

test('crises never start without an automated recipe on the menu', () => {
  const s = newState(), rng = new RNG(14);
  simulate(s, 1e5, rng);
  assert.equal(s.crisis, null); assert.ok(!startCrisis(s, rng));
  assert.ok(!automated(s, 'water'));
});

test('counter: every customer has a type, and patience scales with it', () => {
  const s = newState(), rng = new RNG(21), seen = new Set();
  for (let i = 0; i < 4000; i++) {
    for (const e of tickCounter(s, 1, rng)) {
      if (e.type !== 'arrive') continue;
      const o = e.order, T = B.customers[o.type];
      assert.ok(T, `type ${o.type}`);
      seen.add(o.type);
      const base = B.counter.patienceBase + B.counter.patiencePerLine * o.lines.length;
      assert.ok(Math.abs(o.patience - base * T.patience) < 1e-9);
    }
  }
  assert.deepEqual([...seen].sort(), Object.keys(B.customers).sort());
});

test('pantry: away, a machine\'s spare time packs dishes for Cargo, up to the cap; one long step equals many short ones', () => {
  const mk = () => {
    const s = rich(newState());
    buyMachine(s, 'water'); calibrate(s, 'water', 0.9);
    s.nextCrisisAt = 1e12;
    openCargo(s);
    return s;
  };
  const a = mk(), b = mk();
  assert.equal(a.cargo.pantry.water ?? 0, 0);
  const spare = 1 / machinePeriod(a, 'water') - awayRate(a, 'water');
  assert.ok(spare > 0, 'the water dispenser has time to spare');
  simulate(a, 120, new RNG(7));
  for (let k = 0; k < 120; k++) simulate(b, 1, new RNG(7));
  close(a.cargo.pantry.water, Math.floor(spare * 120), 'packs at its spare rate');
  assert.ok(Math.abs(a.cargo.pantry.water - b.cargo.pantry.water) <= 1, `${a.cargo.pantry.water} vs ${b.cargo.pantry.water}`);
  simulate(a, 1e6, new RNG(8));
  assert.equal(a.cargo.pantry.water, B.cargo.pantryCap, 'stops at the cap');
  const c = rich(newState()); buyMachine(c, 'water'); calibrate(c, 'water', 0.9); simulate(c, 600, new RNG(9));
  assert.equal(c.cargo.pantry.water ?? 0, 0, 'no packing before the hold is open');
});
