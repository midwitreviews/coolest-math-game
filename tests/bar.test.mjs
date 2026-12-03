import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { defaultState } from '../src/state.js';
import { xpForLevel } from '../src/systems/jobs.js';
import { computeStats } from '../src/systems/stats.js';
import { barState, tickBar, seatCount, accept, turnAway, serve, drinkLines, snackProblem, needs, canAccept, menu, newCustomer, streakCap } from '../src/systems/bar.js';
import { store, shelfCap, holdTotal, holdCap, takeForExport, available } from '../src/systems/storage.js';
import { catchUp } from '../src/systems/tick.js';
import { VOL_ML } from '../src/problems/unit-volume.js';
import { LEN_CM } from '../src/problems/unit-length.js';
import { initHooks } from '../src/systems/hooks.js';
initHooks();

const level = (s, job, L) => { s.jobs[job].xp = xpForLevel(L, job); };

test('every drink recipe fits the glass (500 seeded orders per recipe, tourists too)', () => {
  const cap = B.bar.glassFill * B.bar.glassMl;
  for (const rid of Object.keys(B.recipes)) for (const tourist of [false, true]) {
    const rng = new RNG(rid.length * 1000 + (tourist ? 7 : 1));
    for (let i = 0; i < 500; i++) {
      const lines = drinkLines(rid, rng, { tourist });
      const sum = lines.reduce((a, l) => a + l.p.answer, 0);
      assert.ok(sum <= cap + 1e-9, `${rid}${tourist ? ' (tourist)' : ''}: ${sum.toFixed(1)} mL > ${cap}`);
      for (const l of lines) {
        assert.equal(l.p.unit, 'mL');
        assert.ok(l.p.answer > 0 && Number.isFinite(l.p.answer));
        // independent recheck of each line's answer
        const q = l.p.params;
        const expect = l.p.type === 'density' ? q.mass / (q.rhoUnit === 'kg/m³' ? q.rho / 1000 : q.rho) : q.value * VOL_ML[q.from];
        assert.ok(Math.abs(expect - l.p.answer) / expect < 1e-9, `${rid}: ${l.name} ${expect} vs ${l.p.answer}`);
        if (tourist && l.p.type === 'unit-volume') assert.ok(B.touristUnits.includes(q.from), q.from);
        if (!tourist && l.p.type === 'unit-volume') assert.ok(B.recipes[rid].units.includes(q.from), `${rid}: ${q.from}`);
      }
      const r = B.recipes[rid];
      if (r.massLines) { const m = lines.filter(l => l.p.type === 'density').length; assert.ok(m >= r.massLines[0] && m <= r.massLines[1], `${rid} mass lines ${m}`); }
    }
  }
});
test('snack problems: lengths in the snack range, answers in cm', () => {
  const rng = new RNG(3);
  for (const sid of Object.keys(B.snacks)) for (let i = 0; i < 200; i++) {
    const p = snackProblem(sid, rng);
    assert.equal(p.unit, 'cm');
    assert.ok(Math.abs(p.params.value * LEN_CM[p.params.from] - p.answer) < 1e-9);
    assert.ok(p.answer > B.snacks[sid].cm[0] * 0.9 && p.answer < B.snacks[sid].cm[1] * 1.1, `${sid} ${p.answer}`);
    assert.ok(p.answer < B.extruder.rulerMaxCm);
  }
});
test('storage: shelf caps, overflow to the hold, compost when the hold is full', () => {
  const s = defaultState(0);
  s.inv = {};
  assert.equal(shelfCap(s, 'lime'), B.storage.shelfBase);
  let r = store(s, 'lime', 14, { log: false });
  assert.deepEqual(r, { shelf: 10, hold: 4, compost: 0 });
  r = store(s, 'wheat', B.storage.holdBase + 20, { log: false });
  assert.equal(r.shelf, 10); assert.equal(r.hold, B.storage.holdBase - 4); assert.equal(r.compost, 20 + 4 - 10 + 10 - 10);
  assert.equal(holdTotal(s), holdCap(s));
  s.storage.shelving = 2;
  assert.equal(shelfCap(s, 'lime'), B.storage.shelfBase + 2 * B.storage.shelvingStep);
  level(s, 'bar', 4); assert.equal(shelfCap(s, 'ice'), B.storage.shelfBase + 2 * B.storage.shelvingStep + 5);
  level(s, 'hydro', 9); assert.equal(shelfCap(s, 'lime') - shelfCap(s, 'ice'), 5, 'Hydroponics Lv 9: produce only');
  level(s, 'shipping', 7); assert.equal(holdCap(s), Math.round(B.storage.holdBase * 1.5));
  // export takes from the hold first
  assert.equal(available(s, 'lime'), 14);
  assert.ok(takeForExport(s, 'lime', 6));
  assert.equal(s.storage.hold.lime, undefined); assert.equal(s.inv.lime, 8);
  assert.equal(takeForExport(s, 'lime', 99), false);
});
test('seats and arrivals: one seat at Lv 1, every arrivalSec, offline too; seats wait when full', () => {
  const s = defaultState(0); const rng = new RNG(5);
  s.lastTick = 0;
  tickBar(s, rng, 0);
  assert.equal(seatCount(s), 1); assert.equal(barState(s).seats[0], null);
  tickBar(s, rng, B.bar.arrivalSec * 1000);
  assert.equal(barState(s).seats[0].id, 'wheat_beer');
  level(s, 'bar', 7); assert.equal(seatCount(s), 3);
  catchUp(s, rng, 2 * B.time.HOUR); // offline: every seat fills
  assert.ok(barState(s).seats.every(Boolean));
  // nobody leaves on their own; after turning one away the next arrives arrivalSec later
  const t = 2 * B.time.HOUR;
  assert.ok(turnAway(s, 1, t));
  tickBar(s, rng, t + 1000); assert.equal(barState(s).seats[1], null);
  tickBar(s, rng, t + B.bar.arrivalSec * 1000); assert.ok(barState(s).seats[1]);
});
test('ordering: recipes by level, imports only with the Shipping Desk, rare only while held, snacks after 1.3a', () => {
  const s = defaultState(0);
  assert.deepEqual(menu(s), { drinks: ['wheat_beer'], snacks: [] });
  s.unlocks.snacks = true; level(s, 'bar', 10);
  let m = menu(s);
  assert.ok(m.drinks.includes('starfruit_sling') === false && !m.drinks.includes('irish_coffee'), 'imports wait for the Shipping Desk');
  assert.ok(!m.drinks.includes('sugar_rush'), 'Sugar Rush needs the Overgrown Lab');
  assert.deepEqual(m.snacks, ['pretzel', 'hotdog', 'sandwich', 'sub']);
  s.unlocks.shipping = true; s.unlocks.greenhouse = true;
  m = menu(s);
  for (const r of ['wheat_beer', 'margarita', 'berry_smash', 'sugar_rush', 'irish_coffee', 'starfruit_sling']) assert.ok(m.drinks.includes(r), r);
  assert.ok(!m.drinks.includes('comet_cooler'));
  s.bar.rareKnown = { comet_cooler: true, lunar_pretzel: true }; s.inv.comet_ice = 1;
  assert.ok(menu(s).drinks.includes('comet_cooler'));
  assert.ok(!menu(s).snacks.includes('lunar_pretzel'));
  s.inv.moon_salt = 1; assert.ok(menu(s).snacks.includes('lunar_pretzel'));
  delete s.inv.comet_ice; assert.ok(!menu(s).drinks.includes('comet_cooler'));
  // tourists only after 1.3b
  const rng = new RNG(1); let tourists = 0;
  for (let i = 0; i < 200; i++) tourists += newCustomer(s, rng)?.tourist ? 1 : 0;
  assert.equal(tourists, 0);
  s.unlocks.tourists = true;
  for (let i = 0; i < 400; i++) tourists += newCustomer(s, rng)?.tourist ? 1 : 0;
  assert.ok(tourists > 20, `${tourists}`);
});
test('accept consumes one of each ingredient (water free); one order at a time', () => {
  const s = defaultState(0); const rng = new RNG(2);
  s.inv = { wheat: 2 };
  const b = barState(s);
  b.seats = [{ kind: 'drink', id: 'wheat_beer', name: 'x', tourist: false, regular: false }, null];
  assert.deepEqual(needs(s, b.seats[0]), [{ id: 'wheat', need: 1, have: 2 }]);
  const o = accept(s, 0, rng, 0);
  assert.ok(o && o.lines.length === 2); assert.equal(s.inv.wheat, 1); assert.equal(b.seats[0], null);
  b.seats[0] = { kind: 'drink', id: 'wheat_beer', name: 'y' };
  assert.equal(canAccept(s, 0), false, 'an order is already open');
  s.inv = {}; b.order = null;
  assert.equal(canAccept(s, 0), false, 'missing wheat');
});
test('serve: pay, XP, recipe fill, snack Mass, streak step/cap/reset', () => {
  const s = defaultState(0); const rng = new RNG(4);
  const b = barState(s);
  const open = (kind, id) => { b.order = { kind, id, name: 'z', tourist: false, regular: false, lines: [], problem: null }; };
  open('drink', 'wheat_beer');
  let r = serve(s, 1, false, rng, 0);
  assert.equal(r.pay, B.recipes.wheat_beer.price); assert.equal(r.tip, B.recipes.wheat_beer.price * B.bar.tipFrac);
  assert.equal(s.bar.recipePoints.wheat_beer, 1); assert.equal(b.streak, 1 + B.bar.streakStep);
  assert.ok(Math.abs(computeStats(s, 0).accel - (1 + B.recipes.wheat_beer.accel / B.bar.recipePoints)) < 1e-12);
  // streak multiplies money; caps at ×1.25 below Lv 5
  for (let i = 0; i < 20; i++) { open('drink', 'wheat_beer'); r = serve(s, 1, false, rng, 0); s.jobs.bar.xp = 0; } // stay below Lv 5
  assert.equal(b.streak, B.bar.streakCap); assert.equal(streakCap(s), B.bar.streakCap);
  assert.ok(Math.abs(r.pay - B.recipes.wheat_beer.price * B.bar.streakCap) < 1e-9);
  assert.equal(s.bar.recipePoints.wheat_beer, B.bar.recipePoints, 'recipe points cap at full');
  assert.ok(Math.abs(computeStats(s, 0).accel - (1 + B.recipes.wheat_beer.accel)) < 1e-12);
  level(s, 'bar', 5); assert.equal(streakCap(s), B.bar.streakCapHigh);
  // a poor serve: no recipe progress, pays ×1, resets the streak
  open('drink', 'margarita'); r = serve(s, 0.6, false, rng, 0);
  assert.equal(b.streak, 1); assert.equal(s.bar.recipePoints.margarita, undefined); assert.ok(Math.abs(r.pay - 0.6 * B.recipes.margarita.price) < 1e-9);
  // snack Mass × quality × streak
  b.streak = 1.2; open('snack', 'hotdog'); r = serve(s, 0.8, false, rng, 0);
  assert.ok(Math.abs(s.permMass.food - B.snacks.hotdog.mass * 0.8 * 1.2) < 1e-12);
  // turning away resets
  b.streak = 1.2; b.seats = [{ kind: 'drink', id: 'wheat_beer', name: 'q' }];
  turnAway(s, 0, 0); assert.equal(b.streak, 1);
  // tourists and regulars tip double each
  b.order = { kind: 'drink', id: 'wheat_beer', name: 'z', tourist: true, regular: true, lines: [] };
  r = serve(s, 1, false, rng, 0);
  assert.ok(Math.abs(r.tip - B.recipes.wheat_beer.price * B.bar.tipFrac * 4) < 1e-9);
});
