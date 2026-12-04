// The Bar's rules and the simulation step (milestones 1 and 2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/lib/rng.js';
import { newState, save, load } from '../src/game/state.js';
import { VOL_ML } from '../src/problems/unit-volume.js';
import {
  makeOrder, serve, simulate, frontier, buyMachine, buyRecipe, buyShop, buyStock, setMenu, running,
  calibrated, startCrisis, pickRecipe, seatRecipes, tipFor, incomePerSec, hasStock,
} from '../src/game/bar.js';

const rich = (s, m = 1e6) => { s.money = m; return s; };
// Serve the seat's current order with the given accuracy.
function serveSeat(s, rng, accuracy = 1, seconds = 5) {
  if (!s.seat.order) simulate(s, B.bar.customerDelaySec, rng);
  return serve(s, { accuracy, seconds });
}
function calibrate(s, rid, rng) {
  while (!calibrated(s, rid)) { assert.equal(frontier(s), rid); serveSeat(s, rng); }
}

test('new game: water is known, nothing automated, the seat orders water', () => {
  const s = newState(), rng = new RNG(1);
  assert.equal(frontier(s), 'water');
  simulate(s, 0, rng);
  assert.equal(s.seat.order.rid, 'water');
  assert.equal(s.menu.length, B.bar.startSlots);
});

test('orders: every line converts back to its target and fits the glass', () => {
  const rng = new RNG(7);
  for (const rid of Object.keys(B.recipes)) for (let i = 0; i < 300; i++) {
    const s = newState(); s.recipes[rid].unlocked = true;
    for (const r of Object.keys(B.recipes)) if (r !== rid) s.recipes[r].unlocked = false;
    const o = makeOrder(s, rng);
    assert.equal(o.rid, rid);
    let total = 0;
    for (const [k, l] of o.lines.entries()) {
      const allowed = B.recipes[rid].lines[k][3];
      assert.ok(allowed.includes(l.unit), `${rid}: unit ${l.unit} not in ${allowed}`);
      // independent recheck: amount × (mL per unit) = target mL
      const ml = l.amount * VOL_ML[l.unit];
      assert.ok(Math.abs(ml - l.ml) < 1e-9 * Math.max(1, ml), `${rid}: ${l.amount} ${l.unit} ≠ ${l.ml} mL`);
      total += l.ml;
    }
    assert.ok(total <= B.bar.vessel.ml, `${rid}: ${total} mL overflows the glass`);
  }
});

test('tips are small and fall with slowness and inaccuracy', () => {
  const v = 10;
  assert.equal(tipFor(v, 1, 1, 1), v * B.bar.tipMax);
  assert.ok(tipFor(v, 0.5, 1, 1) < tipFor(v, 1, 1, 1));
  assert.ok(tipFor(v, 1, 1000, 1) < tipFor(v, 1, 1, 1));
  assert.ok(Math.abs(tipFor(v, 1, 1000, 1) - v * B.bar.tipMax * B.bar.tipSlowFloor) < 1e-12);
  assert.equal(tipFor(v, 0, 1, 1), 0);
});

test('calibration: hand-made runs before buying the machine count', () => {
  const s = newState(), rng = new RNG(2);
  for (let i = 0; i < B.bar.calibrateRuns; i++) serveSeat(s, rng);
  assert.ok(calibrated(s, 'water'));
  assert.equal(frontier(s), 'water', 'still the frontier until the machine is bought');
  rich(s); assert.ok(buyMachine(s, 'water'));
  assert.equal(s.menu[0], 'water', 'a new machine goes onto a free slot');
  assert.ok(running(s, 'water'));
  assert.equal(frontier(s), null, 'everything automated: the seat stays empty');
});

test('calibration: a machine bought first runs only after N hand-made runs', () => {
  const s = rich(newState()), rng = new RNG(3);
  buyMachine(s, 'water');
  assert.ok(!running(s, 'water'));
  const before = s.money;
  simulate(s, 600, rng);
  assert.ok(s.money === before, 'an uncalibrated machine earns nothing');
  calibrate(s, 'water', rng);
  assert.ok(running(s, 'water'));
});

test('menu: machines earn while stocked and stall (without losing anything) when out', () => {
  const s = rich(newState()), rng = new RNG(4);
  buyShop(s, 'glasses'); buyRecipe(s, 'coffee'); buyMachine(s, 'coffee');
  s.recipes.coffee.made = B.bar.calibrateRuns;
  s.nextCrisisAt = 1e12; // keep crises out of this test
  assert.equal(s.stock['coffee concentrate'], B.stock.coffee.starter, 'learning a recipe comes with a starter pack');
  buyStock(s, 'coffee');
  const pack = B.stock.coffee.pack + B.stock.coffee.starter, start = s.money;
  simulate(s, B.bar.machineSec * pack * 3, rng);
  assert.equal(s.stock['coffee concentrate'], 0);
  assert.equal(s.stats.menuServed, pack, 'exactly one drink per serving of stock');
  assert.ok(Math.abs(s.money - start - pack * B.recipes.coffee.value) < 1e-9);
  assert.ok(!running(s, 'coffee') && !hasStock(s, 'coffee'));
  buyStock(s, 'coffee');
  assert.ok(running(s, 'coffee'), 'restocking restarts it');
});

test('menu: only drinks with a machine, each at most once', () => {
  const s = rich(newState());
  assert.ok(!setMenu(s, 0, 'water'), 'no machine yet');
  buyMachine(s, 'water');
  assert.ok(!setMenu(s, 1, 'water'), 'already on the menu');
  assert.ok(setMenu(s, 0, null) && setMenu(s, 1, 'water'));
  buyShop(s, 'slot3'); assert.equal(s.menu.length, B.bar.startSlots + 1);
});

test('simulation: one long step equals many short ones (offline progress)', () => {
  const mk = () => {
    const s = rich(newState(), 100); buyMachine(s, 'water'); s.recipes.water.made = B.bar.calibrateRuns;
    s.nextCrisisAt = 1e12; // keep crises out of this comparison
    return s;
  };
  const a = mk(), b = mk();
  simulate(a, 3600, new RNG(5));
  for (let i = 0; i < 14400; i++) simulate(b, 0.25, new RNG(5));
  assert.ok(Math.abs(a.money - b.money) < 1e-6, `${a.money} vs ${b.money}`);
  assert.ok(Math.abs(incomePerSec(a) - B.recipes.water.value / B.bar.machineSec) < 1e-12);
});

test('save and load round-trip', () => {
  const store = new Map(); const storage = { setItem: (k, v) => store.set(k, v), getItem: k => store.get(k) ?? null };
  const s = newState(); s.money = 42; save(s, storage);
  assert.equal(load(storage).money, 42);
});

test('crises: start after a machine runs, block it, take the seat, and resolve with a reward', () => {
  const s = rich(newState()), rng = new RNG(6);
  calibrate(s, 'water', rng); buyMachine(s, 'water');
  simulate(s, 1, rng);
  assert.ok(s.nextCrisisAt !== null, 'scheduled once a machine runs');
  simulate(s, B.crisis.firstAfterSec + 1, rng);
  assert.ok(s.crisis, 'started on schedule');
  assert.equal(s.crisis.rid, 'water'); assert.equal(s.crisis.id, 'firmware', 'no Purist before fluid ounces');
  assert.ok(!running(s, 'water'), 'its machine is offline');
  const m = s.money; simulate(s, 600, rng); assert.equal(s.money, m, 'nothing earned while blocked');
  assert.equal(s.seat.order.kind, 'crisis');
  const units = s.seat.order.lines.map(l => l.unit).sort();
  assert.deepEqual(units, ['L', 'cL', 'mL'], 'three samples in three units');
  const speed = s.recipes.water.speed;
  serve(s, { accuracy: 0.3, seconds: 30 });
  assert.ok(s.crisis, 'a bad pour does not fix it');
  simulate(s, B.bar.customerDelaySec, rng);
  assert.equal(s.seat.order.kind, 'crisis', 'the crisis comes back with new numbers');
  serve(s, { accuracy: 0.9, seconds: 30 });
  assert.equal(s.crisis, null);
  assert.ok(s.recipes.water.speed < speed, 'reward: that machine is faster');
  assert.ok(running(s, 'water'));
  simulate(s, 1, rng); assert.ok(s.nextCrisisAt > s.time, 'the next one is scheduled');
});

test('crises: the Purist orders in fluid ounces once they have been met, and pays a bonus', () => {
  const s = rich(newState()), rng = new RNG(8);
  calibrate(s, 'water', rng); buyMachine(s, 'water');
  s.recipes.fizz.made = 1;
  assert.ok(startCrisis(s, rng, 'purist'));
  simulate(s, B.bar.customerDelaySec, rng);
  const o = s.seat.order;
  assert.equal(o.crisis, 'purist');
  assert.ok(o.lines.every(l => l.unit === 'fl oz'));
  const m = s.money, res = serve(s, { accuracy: 1, seconds: 5 });
  assert.equal(res.bonus, B.recipes.water.value * B.crisis.puristTipMult);
  assert.ok(Math.abs(s.money - m - res.pay) < 1e-9);
});

test('crises never start without an automated drink on the menu', () => {
  const s = newState(), rng = new RNG(9);
  simulate(s, 1e5, rng);
  assert.equal(s.crisis, null); assert.equal(s.nextCrisisAt, null);
  assert.ok(!startCrisis(s, rng));
});

test('bad pours: sent back, pay nothing, and never count toward calibration', () => {
  const s = newState(), rng = new RNG(10);
  for (let i = 0; i < 20; i++) {
    const res = serveSeat(s, rng, B.bar.goodPourAccuracy - 0.01);
    assert.equal(res.pay, 0); assert.equal(res.good, false);
  }
  assert.equal(s.recipes.water.made, 0);
  assert.equal(s.money, 0);
  const res = serveSeat(s, rng, B.bar.goodPourAccuracy);
  assert.ok(res.good && res.pay >= B.recipes.water.value);
  assert.equal(s.recipes.water.made, 1);
});

test('the seat mixes every unautomated recipe, newest more often, never the same twice in a row', () => {
  const s = rich(newState()), rng = new RNG(11);
  buyShop(s, 'glasses'); buyRecipe(s, 'coffee'); buyRecipe(s, 'juice');
  assert.deepEqual(seatRecipes(s), ['water', 'coffee', 'juice']);
  const n = { water: 0, coffee: 0, juice: 0 };
  let last = null;
  for (let i = 0; i < 3000; i++) {
    s.seat.lastRid = last;
    const r = pickRecipe(s, rng);
    assert.notEqual(r, last); n[r]++; last = r;
  }
  assert.ok(n.juice > n.water && n.juice > n.coffee, JSON.stringify(n));
  assert.ok(n.water > 300 && n.coffee > 300, JSON.stringify(n));
  // automated recipes leave the seat
  s.recipes.water.made = B.bar.calibrateRuns; buyMachine(s, 'water');
  assert.deepEqual(seatRecipes(s), ['coffee', 'juice']);
});
