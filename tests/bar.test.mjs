import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { defaultState } from '../src/state.js';
import { xpForLevel } from '../src/systems/jobs.js';
import { computeStats } from '../src/systems/stats.js';
import {
  barState, tickBar, seatCount, accept, dismiss, serve, drinkLines, snackProblem, needs, canAccept, menu, newCustomer, streakCap, orderLines,
  gradeCurve, gradeCost, fixtureEffect, fixtureCost, buyFixture, canRenovate, renovate, renovationReady, FIXTURE_IDS, quote, priceOf,
  signatureLevel, canMuscleMemory, muscleMemory, miseDrop, miseAuto, shortfall, buyShortfall, buySpeedRail, payMult, typeWeights, pouredValue,
} from '../src/systems/bar.js';
import { store, takeForExport, available } from '../src/systems/storage.js';
import { roundLine, shakenLines, shooterLines, splitPercent } from '../src/problems/bar-twists.js';
import { generate } from '../src/problems/registry.js';
import { BOTTLES } from '../src/content/recipes.js';
import { GRADE_LETTERS } from '../src/ui/grades.js';
import { onRollAccel } from '../src/systems/stats.js';
import { VOL_ML } from '../src/problems/unit-volume.js';
import { LEN_CM } from '../src/problems/unit-length.js';

const level = (s, job, L) => { s.jobs[job].xp = xpForLevel(L, job); };

test('every drink recipe fits the glass (500 seeded orders per recipe, tourists too)', () => {
  const cap = B.bar.glassFill * B.bar.vessels.glass.ml;
  for (const rid of Object.keys(B.recipes).filter(r => !B.recipes[r].shooter)) for (const tourist of [false, true]) {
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

// --- independent rechecks of the twists (SPEC §13.4: never trust the generator's own arithmetic) ---
const ML = { mL: 1, cL: 10, L: 1000, 'fl oz': 29.5735, cup: 236.588, tbsp: 14.7868, tsp: 4.92892 };
const RHO = { 'g/mL': 1, 'g/cm³': 1, 'kg/m³': 0.001 }; // to g/mL
const lineML = p => (p.type === 'density' ? p.params.mass / (p.params.rho * RHO[p.params.rhoUnit]) : p.params.value * ML[p.params.from]);
const close = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${msg}: ${a} vs ${b}`);

test('rounds: the pitcher wants n × one drink, in litres, and the whole round fits the pitcher', () => {
  const s = defaultState(0); level(s, 'bar', 10); s.unlocks.greenhouse = true;
  const rng = new RNG(31);
  for (const rid of Object.keys(B.recipes).filter(r => !B.recipes[r].shooter)) for (let i = 0; i < 300; i++) {
    const n = 2 + (i % 3);
    const { lines, vessel } = orderLines(s, { kind: 'drink', id: rid, type: 'table', twist: 'round', n, name: 'x' }, rng);
    assert.equal(vessel, 'pitcher');
    let sum = 0;
    for (const l of lines) {
      assert.equal(l.p.unit, 'L'); assert.equal(l.p.twist, 'round'); assert.equal(l.p.params.n, n);
      close(l.p.answer, n * lineML(l.p) / 1000, `${rid} ${l.name}`);
      assert.match(l.p.steps.at(-1), /Answer/);
      sum += l.p.answer * 1000;
    }
    assert.ok(sum <= B.bar.glassFill * B.bar.vessels.pitcher.ml + 1e-9, `${rid} round of ${n}: ${sum} mL`);
  }
});
test('shaken: line = pct × V / (1 + melt); percentages sum to 100; the poured total fits the glass', () => {
  const rng = new RNG(32);
  for (let i = 0; i < 2000; i++) {
    const k = 2 + (i % 3);
    const p = splitPercent(rng, k);
    assert.equal(p.reduce((a, x) => a + x, 0), 100); assert.ok(p.every(x => x >= 10 && x % 5 === 0), p.join(','));
  }
  const s = defaultState(0); level(s, 'bar', 10); s.unlocks.greenhouse = true;
  for (const rid of Object.keys(B.recipes).filter(r => !B.recipes[r].shooter)) for (let i = 0; i < 300; i++) {
    const { lines, vessel } = orderLines(s, { kind: 'drink', id: rid, type: 'crew', twist: 'shaken', name: 'x' }, rng);
    assert.equal(vessel, 'glass');
    const { V, unit } = lines[0].p.params;
    const finished = V * ML[unit];
    let pctSum = 0, poured = 0;
    for (const l of lines) {
      assert.equal(l.p.params.V, V);
      pctSum += l.p.params.pct;
      close(l.p.answer, l.p.params.pct / 100 * finished / (1 + B.bar.meltFrac), `${rid} ${l.name}`);
      poured += l.p.answer;
    }
    assert.equal(pctSum, 100);
    close(poured * (1 + B.bar.meltFrac), finished, 'poured + meltwater = the finished drink');
    assert.ok(poured <= B.bar.glassFill * B.bar.vessels.glass.ml + 1e-9, `${rid}: ${poured}`);
  }
});
test('layered shooter: three layers by mass, berry purée always, distinct densities, fits the shot glass', () => {
  const s = defaultState(0); level(s, 'bar', 7);
  const rng = new RNG(33), r = B.recipes.layered_shooter;
  const pool = Object.fromEntries([...r.lines, ...r.pool].map(x => [x.name, x.rho]));
  for (let i = 0; i < 500; i++) {
    const { lines, vessel } = orderLines(s, { kind: 'drink', id: 'layered_shooter', type: 'vip', name: 'x' }, rng);
    assert.equal(vessel, 'shot'); assert.equal(lines.length, r.layers);
    assert.ok(lines.some(l => l.name === 'berry purée'));
    assert.equal(new Set(lines.map(l => l.name)).size, lines.length);
    for (const l of lines) {
      assert.equal(l.p.type, 'density'); assert.equal(l.p.unit, 'mL');
      close(l.p.params.rho * RHO[l.p.params.rhoUnit], pool[l.name], `${l.name} density on the card`);
      close(l.p.answer, lineML(l.p), l.name);
    }
    assert.ok(lines.reduce((a, l) => a + l.p.answer, 0) <= B.bar.glassFill * B.bar.vessels.shot.ml + 1e-9);
  }
  // densities in the pool differ by enough to order them at 3 significant figures
  const rhos = Object.values(pool).sort((a, b) => a - b);
  for (let i = 1; i < rhos.length; i++) assert.ok(rhos[i] - rhos[i - 1] >= 0.03, `${rhos[i - 1]} vs ${rhos[i]}`);
});
test('mise en place: look-alikes are refused; shooters are poured in drop order and mix when it is wrong', () => {
  const s = defaultState(0); level(s, 'bar', 5); const rng = new RNG(34); const b = barState(s);
  for (const name of Object.keys(BOTTLES)) assert.notEqual(BOTTLES[name].twin.name, name);
  for (const r of Object.values(B.recipes)) for (const l of [...r.lines, ...(r.pool ?? [])]) {
    assert.ok(BOTTLES[l.name], `bottle for ${l.name}`);
    if (l.canMass) assert.ok(BOTTLES[l.canMass.name], `bottle for ${l.canMass.name}`);
  }
  s.inv = { wheat: 3 };
  b.seats = [{ kind: 'drink', id: 'wheat_beer', type: 'crew', name: 'x' }, { kind: 'drink', id: 'wheat_beer', type: 'crew', name: 'y' }];
  const o = accept(s, 0, rng, 0);
  assert.equal(o.stage, 'mise'); assert.ok(b.seats[0], 'the seat refills at once');
  assert.equal(miseDrop(s, 'barley mash').ok, false, 'look-alike refused');
  assert.equal(miseDrop(s, 'wheat mash').ok, true);
  assert.equal(miseDrop(s, 'wheat mash').ok, false, 'no doubles');
  assert.equal(miseDrop(s, 'station water').done, true); assert.equal(o.stage, 'pour');
  // Speed Rail does it for plain drinks
  b.order = null; s.money = 100; assert.ok(buySpeedRail(s));
  const o2 = accept(s, 1, rng, 0); assert.ok(o2.stage === 'pour', 'speed rail skips mise en place');
  // shooters: the order is the player's (even with the Speed Rail)
  b.order = null; s.inv = { berries: 2, liqueur_set: 2 };
  b.seats[0] = { kind: 'drink', id: 'layered_shooter', type: 'vip', name: 'v' };
  const sh = accept(s, 0, rng, 0);
  assert.equal(sh.stage, 'mise'); assert.equal(miseAuto(s), false);
  const byRho = sh.lines.slice().sort((x, y) => y.p.params.rho * RHO[y.p.params.rhoUnit] - x.p.params.rho * RHO[x.p.params.rhoUnit]).map(l => l.name);
  for (const n of byRho.slice().reverse()) miseDrop(s, n); // lightest first: wrong
  assert.equal(sh.mixed, true); assert.deepEqual(sh.lines.map(l => l.name), byRho.slice().reverse());
  let r = serve(s, 1, true, rng, 0);
  assert.equal(r.quality, B.bar.shooterMixMult); assert.equal(r.perfect, false); assert.equal(r.mixed, true);
  b.seats[0] = { kind: 'drink', id: 'layered_shooter', type: 'vip', name: 'w' };
  const sh2 = accept(s, 0, rng, 0);
  const order2 = sh2.lines.slice().sort((x, y) => y.p.params.rho * RHO[y.p.params.rhoUnit] - x.p.params.rho * RHO[x.p.params.rhoUnit]).map(l => l.name);
  for (const n of order2) miseDrop(s, n);
  assert.equal(sh2.mixed, false);
  r = serve(s, 1, true, rng, 0); assert.equal(r.quality, 1);
});
test('seats are always full: count by tier; serving or dismissing refills at once; dismiss resets the streak', () => {
  const s = defaultState(0); const rng = new RNG(5); const b = barState(s);
  tickBar(s, rng);
  assert.equal(seatCount(s), B.barTiers[0].seats); assert.ok(b.seats.length === seatCount(s) && b.seats.every(Boolean));
  b.streak = 1.2;
  assert.ok(dismiss(s, 1, rng)); assert.ok(b.seats[1]); assert.equal(b.streak, 1);
  b.tier = 1; tickBar(s, rng); assert.equal(b.seats.length, B.barTiers[1].seats); assert.ok(b.seats.every(Boolean));
});
test('customer types unlock by level; interns want the simplest recipe; VIPs the hardest twist; tourists US units', () => {
  const s = defaultState(0); const rng = new RNG(6);
  assert.deepEqual(Object.keys(typeWeights(s)).sort(), ['crew', 'intern']);
  level(s, 'bar', 9); s.unlocks.greenhouse = true;
  assert.deepEqual(Object.keys(typeWeights(s)).sort(), ['crew', 'intern', 'table', 'tourist', 'vip']);
  const seen = {};
  for (let i = 0; i < 3000; i++) {
    const c = newCustomer(s, rng);
    seen[c.type] = (seen[c.type] ?? 0) + 1;
    if (c.type === 'intern') assert.equal(c.id, 'wheat_beer');
    if (c.type === 'vip') assert.ok(B.recipes[c.id].shooter || c.twist === 'shaken', JSON.stringify(c));
    if (c.type === 'table') { assert.equal(c.twist, 'round'); assert.ok(c.n >= 2 && c.n <= 4); assert.ok(!B.recipes[c.id].shooter); }
    if (c.type === 'tourist') {
      assert.ok(c.tourist);
      for (const l of orderLines(s, c, rng).lines) if (l.p.type === 'unit-volume') assert.ok(B.touristUnits.includes(l.p.params.from), l.p.params.from);
    }
  }
  for (const t of Object.keys(B.bar.types)) assert.ok(seen[t] > 50, `${t}: ${seen[t]}`);
  // the Neon Sign raises the good types' odds
  const w0 = typeWeights(s); s.bar.fixtures.neon = 6; const w1 = typeWeights(s);
  for (const t of B.bar.neonTypes) close(w1[t], w0[t] * (1 + fixtureEffect(s, 'neon')), t);
  close(w1.crew, w0.crew, 'crew unchanged');
});
test('ordering: recipes by level and boss locks; rare snacks only while you hold the rare ingredient', () => {
  const s = defaultState(0);
  assert.deepEqual(menu(s), { drinks: ['wheat_beer'], snacks: [] });
  s.unlocks.snacks = true; level(s, 'bar', 10);
  let m = menu(s);
  assert.ok(!m.drinks.includes('sugar_rush') && !m.drinks.includes('irish_coffee'), 'cane syrup needs the Overgrown Lab');
  assert.deepEqual(m.snacks, ['pretzel', 'hotdog', 'sandwich', 'sub']);
  s.unlocks.greenhouse = true; m = menu(s);
  for (const r of Object.keys(B.recipes)) assert.ok(m.drinks.includes(r), r);
  s.inv.moon_salt = 1; assert.ok(menu(s).snacks.includes('lunar_pretzel'));
});
test('accept consumes one of each ingredient per drink (water free); a round needs n; basics can be bought on the card', () => {
  const s = defaultState(0); const rng = new RNG(2);
  s.inv = { wheat: 2 };
  const b = barState(s);
  b.seats = [{ kind: 'drink', id: 'wheat_beer', type: 'crew', name: 'x' }, { kind: 'drink', id: 'wheat_beer', type: 'table', twist: 'round', n: 3, name: 't' }];
  assert.deepEqual(needs(s, b.seats[0]).map(x => [x.id, x.need, x.have]), [['wheat', 1, 2]]);
  assert.equal(canAccept(s, 1), false, 'a round of 3 needs 3 wheat');
  assert.equal(shortfall(s, b.seats[1]), null, 'produce cannot be bought');
  const o = accept(s, 0, rng, 0);
  assert.ok(o && o.lines.length === 2); assert.equal(s.inv.wheat, 1);
  assert.equal(canAccept(s, 1), false, 'an order is already open');
  b.order = null;
  b.seats[0] = { kind: 'drink', id: 'margarita', type: 'crew', name: 'm' };
  s.inv = { lime: 1 }; s.money = 0;
  const sf = shortfall(s, b.seats[0]);
  assert.deepEqual(sf.items, { ice: 1 }); assert.equal(sf.cost, B.prices.ice.buy);
  assert.equal(buyShortfall(s, b.seats[0]), false, 'no money');
  s.money = 10; assert.ok(buyShortfall(s, b.seats[0])); assert.ok(canAccept(s, 0)); assert.equal(s.money, 10 - B.prices.ice.buy);
});
test('serve: pay = price × type × fixtures × tier × quality × streak; stars, streak cap from the Chalkboard', () => {
  const s = defaultState(0); const rng = new RNG(4);
  const b = barState(s);
  const open = (o = {}) => { b.order = { kind: 'drink', id: 'wheat_beer', type: 'crew', name: 'z', lines: [], ...o }; };
  const P = B.recipes.wheat_beer.price;
  open(); let r = serve(s, 1, false, rng, 0);
  close(r.pay, P); close(r.tip, P * B.bar.tipFrac, 'tip');
  assert.equal(b.recipePoints.wheat_beer, 1); assert.equal(b.streak, 1 + B.bar.streakStep);
  for (let i = 0; i < 20; i++) { open(); r = serve(s, 1, false, rng, 0); b.good = {}; } // no signature price rise here
  assert.equal(b.streak, B.bar.streakCapBase); close(streakCap(s), B.bar.streakCapBase, 'no chalkboard');
  close(r.pay, P * B.bar.streakCapBase, 'streak multiplies pay');
  assert.equal(b.recipePoints.wheat_beer, B.bar.recipePoints, 'stars cap at ★5');
  b.fixtures.chalkboard = 24; close(streakCap(s), B.bar.streakCapBase + B.fixtures.chalkboard.A, 'ω chalkboard'); b.fixtures.chalkboard = 0;
  // types: intern ×0.6, table pays for n, VIP ×3 pay and ×2 stars, tourist tips ×2
  b.streak = 1;
  open({ type: 'intern' }); r = serve(s, 1, false, rng, 0); close(r.pay, P * 0.6, 'intern');
  b.streak = 1; open({ type: 'table', twist: 'round', n: 3 }); r = serve(s, 1, false, rng, 0); close(r.pay, 3 * P, 'table of 3');
  b.streak = 1; open({ id: 'margarita', type: 'vip' }); r = serve(s, 0.8, false, rng, 0);
  close(r.pay, 3 * 0.8 * B.recipes.margarita.price, 'vip'); close(b.recipePoints.margarita, 1.6, 'double stars');
  b.streak = 1; open({ type: 'tourist', tourist: true }); r = serve(s, 1, false, rng, 0); close(r.tip, P * B.bar.tipFrac * 2, 'tourist tip');
  // fixtures and the tier
  b.streak = 1; b.fixtures.glassware = 6; b.fixtures.tipjar = 6; b.tier = 1;
  open(); r = serve(s, 1, false, rng, 0);
  const g = B.fixtures.glassware.A * Math.log(7) / Math.log(25), t = B.fixtures.tipjar.A * Math.log(7) / Math.log(25);
  close(r.pay, P * 1.25 * (1 + g), 'glassware + lounge'); close(r.tip, P * B.bar.tipFrac * (1 + t), 'tip jar');
  // a poor serve: no stars, pays ×1 streak, resets it
  b.streak = 1.2; open({ id: 'berry_smash' }); r = serve(s, 0.6, false, rng, 0);
  assert.equal(b.streak, 1); assert.equal(b.recipePoints.berry_smash, undefined);
  // snack Mass × quality × streak
  b.streak = 1.2; b.order = { kind: 'snack', id: 'hotdog', type: 'crew', name: 'h' }; serve(s, 0.8, false, rng, 0);
  close(s.permMass.food, B.snacks.hotdog.mass * 0.8 * 1.2, 'snack mass');
});
test('grades: cost base × 1.3^n, benefit A × ln(1+n)/ln 25; fixtures stop at the tier cap; renovation', () => {
  close(gradeCurve(24), 1, 'ω'); assert.equal(gradeCurve(0), 0);
  for (const [n, share] of [[1, 0.22], [5, 0.56], [10, 0.74], [18, 0.92]]) assert.ok(Math.abs(gradeCurve(n) - share) < 0.006, `grade ${n}`);
  assert.equal(gradeCost(10, 3), Math.round(10 * 1.3 ** 3));
  assert.equal(GRADE_LETTERS.length, 24); assert.equal(GRADE_LETTERS[23], 'ω'); assert.equal(GRADE_LETTERS[11], 'μ');
  const s = defaultState(0); const rng = new RNG(9); const b = barState(s);
  s.money = 1e6;
  for (const f of FIXTURE_IDS) {
    for (let n = 1; n <= B.barTiers[0].maxGrade; n++) {
      const c = fixtureCost(s, f); assert.equal(c, Math.round(B.fixtures[f].base * 1.3 ** n));
      assert.ok(buyFixture(s, f));
    }
    assert.equal(buyFixture(s, f), false, `${f} stops at ζ in the Dive Bar`);
    if (f !== FIXTURE_IDS.at(-1)) assert.equal(renovationReady(s), false);
  }
  assert.ok(renovationReady(s) && canRenovate(s));
  const m = s.money; assert.ok(renovate(s, rng));
  assert.equal(s.money, m - B.barTiers[1].cost); assert.equal(b.tier, 1);
  assert.equal(b.seats.filter(Boolean).length, B.barTiers[1].seats);
  close(payMult(s), 1.25 * (1 + fixtureEffect(s, 'glassware')), 'lounge pays +25%');
  assert.ok(buyFixture(s, 'press'), 'the next grades open');
  assert.equal(canRenovate(s), false, 'the Cocktail Bar is a later chapter');
});
test('Signature milestones raise the price; Muscle Memory serves ★5 plain orders at 60%, no XP', () => {
  const s = defaultState(0); const rng = new RNG(10); const b = barState(s);
  const P = B.recipes.wheat_beer.price;
  for (let i = 0; i < 100; i++) {
    b.order = { kind: 'drink', id: 'wheat_beer', type: 'crew', name: 'z', lines: [] };
    serve(s, 1, false, rng, 0);
    const k = B.bar.signatureAt.filter(x => i + 1 >= x).length;
    assert.equal(signatureLevel(s, 'wheat_beer'), k); close(priceOf(s, 'drink', 'wheat_beer'), P * 1.5 ** k, `after ${i + 1}`);
  }
  close(priceOf(s, 'drink', 'wheat_beer'), P * 1.5 ** 4, '×5 by the 100th');
  b.recipePoints.margarita = 4.9; b.streak = 1;
  s.inv = { wheat: 5, lime: 5, ice: 5 };
  b.seats = [{ kind: 'drink', id: 'wheat_beer', type: 'crew', name: 'a' }, { kind: 'drink', id: 'margarita', type: 'crew', name: 'b' }];
  assert.ok(canMuscleMemory(s, 0)); assert.equal(canMuscleMemory(s, 1), false, 'not mastered');
  b.seats[1] = { kind: 'drink', id: 'wheat_beer', type: 'table', twist: 'round', n: 2, name: 'c' };
  assert.equal(canMuscleMemory(s, 1), false, 'twists still ask the maths');
  const xp = s.jobs.bar.xp, money = s.money, good = b.good.wheat_beer;
  const expect = quote(s, b.seats[0]).total * B.bar.muscleMemoryPay;
  const r = muscleMemory(s, 0, rng);
  close(r.pay, expect, 'pay'); close(s.money, money + expect, 'money');
  assert.equal(s.jobs.bar.xp, xp, 'no XP'); assert.equal(b.good.wheat_beer, good, 'no signature progress'); assert.equal(s.inv.wheat, 4);
  assert.ok(b.seats[0], 'seat refilled');
});
test('On a Roll: Accel from the streak, fading over 10 minutes; job levels add Accel', () => {
  const s = defaultState(0); const rng = new RNG(11); const b = barState(s);
  const a0 = computeStats(s, 0).accel;
  b.streak = 1.2;
  b.order = { kind: 'drink', id: 'wheat_beer', type: 'crew', name: 'z', lines: [] };
  serve(s, 1, false, rng, 1000);
  const roll = 0.25 * B.bar.onRollPerStreak;
  close(onRollAccel(s, 1000), roll, 'right after');
  close(onRollAccel(s, 1000 + 5 * B.time.MIN), roll / 2, 'half way');
  assert.equal(onRollAccel(s, 1000 + 10 * B.time.MIN), 0);
  level(s, 'hydro', 3);
  const st = computeStats(s, 1000 + 10 * B.time.MIN);
  close(st.levelAccel, 2 * B.stats.levelAccel + (computeStats(s, 0).levelAccel - 2 * B.stats.levelAccel), 'levels');
  assert.ok(st.accel > a0);
});
test('storage has no caps (SPEC §10); export takes from an old hold first', () => {
  const s = defaultState(0); s.inv = {};
  store(s, 'lime', 500); assert.equal(s.inv.lime, 500);
  s.storage.hold = { lime: 4 };
  assert.equal(available(s, 'lime'), 504);
  assert.ok(takeForExport(s, 'lime', 6)); assert.equal(s.storage.hold.lime, undefined); assert.equal(s.inv.lime, 498);
  assert.equal(takeForExport(s, 'lime', 9999), false);
});
test('pouredValue reads the pitcher in litres', () => {
  assert.equal(pouredValue({ vessel: 'pitcher' }, { poured: 750 }), 0.75);
  assert.equal(pouredValue({ vessel: 'glass' }, { poured: 75 }), 75);
});
