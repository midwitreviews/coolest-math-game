// Cargo: the repair exams, contracts, launches, crates, autopilots and the Cargo shop.
// Exam answers and launch angles are rechecked from the numbers in their text, by independent
// formulas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/lib/rng.js';
import { newState, save, load } from '../src/game/state.js';
import { plain } from '../src/lib/tex.js';
import kinematics, { KINEMATICS_KINDS } from '../src/problems/kinematics.js';
import vectors, { VECTOR_KINDS } from '../src/problems/vectors.js';
import { startJob, jobProblem, answerStep, jobReady } from '../src/game/restore.js';
import {
  launchTask, gradeLaunch, fillContract, canFill, launch, autoLaunch, buyLauncher, autopilotRuns, rarityOdds, rollRarity, openCrate,
  unlockTwist, canBuyUpgrade, buyUpgrade, openCargo, MATERIALS,
} from '../src/game/cargo.js';
import { openBotany, buyPlant, growTrays } from '../src/game/botany.js';
import { simulate, machinePeriod, buyable, canBuyStock, unlockRecipe, qualityMult, buyMachine } from '../src/game/bar.js';

const close = (a, b, msg, rel = 1e-9) => assert.ok(Math.abs(a - b) <= rel * Math.max(1, Math.abs(b)), `${msg}: ${a} ≠ ${b}`);
const nums = text => (plain(text).replace(/−/g, '-').match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const DEG = Math.PI / 180;

// ---- the cargo hold exam ------------------------------------------------------------------
// Each kind's answer worked out again from the numbers in the prompt (in the order they appear).
const RECHECK = {
  rate: (p, n) => n[1] / (/cm\/s/.test(plain(p.prompt)) ? n[0] / 100 : n[0]),
  avg: (p, [t1, x1, t2, x2]) => (x2 - x1) / (t2 - t1),
  components: (p, [L, th]) => (/How high/.test(p.prompt) ? L * Math.sin(th * DEG) : L * Math.cos(th * DEG)),
  accel: (p, [v1, v2, t]) => (v2 - v1) / t,
  // from rest: x = ½at²; otherwise the average of start and end speed × time (end speed v0 + at)
  kinematics: (p, n) => (/from rest/.test(p.prompt) ? 0.5 * n[0] * n[1] ** 2 : (n[0] + (n[0] + n[1] * n[2])) / 2 * n[2]),
  // the line through two points, evaluated at t3 (interpolation form)
  graph: (p, [t1, x1, t2, x2, t3]) => x2 + (x2 - x1) * (t3 - t2) / (t2 - t1),
};

// The hydroponics exam (Chapter 2, vectors), rechecked with the law of cosines and atan2.
const VRECHECK = {
  components: (p, [A, th]) => (/How high/.test(p.prompt) ? A * Math.sin(th * DEG) : A * Math.cos(th * DEG)),
  magnitude: (p, [x, y]) => Math.sqrt(x * x + y * y),
  direction: (p, [x, y]) => Math.atan2(y, x) / DEG,
  // |A + B|² = A² + B² + 2AB cos(angle between them)
  addition: (p, [A, a, B, b]) => Math.sqrt(A * A + B * B + 2 * A * B * Math.cos((b - a) * DEG)),
  subtraction: (p, [x1, y1, x2, y2]) => Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2),
  heading: (p, [ax, ay, bx, by]) => Math.atan2(ay + by, ax + bx) / DEG,
};
test('hydroponics exam: every vector kind\'s answer matches its prompt, worked out another way', () => {
  const rng = new RNG(30);
  for (const kind of VECTOR_KINDS) for (let i = 0; i < 500; i++) {
    const p = vectors.generate(rng, 1, { kind });
    assert.ok(Number.isFinite(p.answer) && p.answer > 0, `${kind}: ${p.answer}`);
    close(p.answer, VRECHECK[kind](p, nums(p.prompt)), `${kind}: ${plain(p.prompt)}`, 1e-6);
    assert.ok(p.steps.length >= 3 && !/undefined|NaN/.test(p.prompt + p.steps.join('')));
  }
});

test('launch tower exam: every kind\'s answer matches its prompt, worked out another way', () => {
  const rng = new RNG(31);
  for (const kind of KINEMATICS_KINDS) for (let i = 0; i < 500; i++) {
    const p = kinematics.generate(rng, 1, { kind });
    assert.ok(Number.isFinite(p.answer) && p.answer > 0, `${kind}: ${p.answer}`);
    close(p.answer, RECHECK[kind](p, nums(p.prompt)), `${kind}: ${plain(p.prompt)}`);
    assert.ok(p.steps.length >= 3 && !/undefined|NaN/.test(p.prompt + p.steps.join('')));
  }
});

test('the cargo hold repair needs the Fizz (density), then four Chapter 1 steps open Cargo', () => {
  const s = newState(), rng = new RNG(32);
  s.money = 1e6;
  assert.ok(!jobReady(s, 'cargo') && !startJob(s, 'cargo'), 'the Fizz first: the exam asks about density');
  unlockRecipe(s, 'coffee'); unlockRecipe(s, 'fizz');
  assert.ok(startJob(s, 'cargo'));
  for (let k = 0; k < 4; k++) {
    const p = jobProblem(s, 'cargo', rng);
    assert.ok(answerStep(s, 'cargo', p, String(p.answer), rng).pass, `step ${k}`);
  }
  assert.ok(s.cargo.open && s.restore.cargo.done);
  assert.ok(s.cargo.twists.fixed, 'the Courier run is open');
});

test('the launch tower needs Tea, then six Chapter 3 steps open the Chapter 4 launches', () => {
  const s = newState(), rng = new RNG(38);
  s.money = 1e6; openCargo(s);
  assert.ok(!startJob(s, 'tower'), 'Tea first: the exam asks about every plant');
  openBotany(s); for (const p of ['basil', 'berry', 'chili', 'tea']) buyPlant(s, p);
  assert.ok(!buyPlant(s, 'puffball'), 'puffball needs the tower');
  assert.ok(startJob(s, 'tower'));
  for (let k = 0; k < 6; k++) { const p = jobProblem(s, 'tower', rng); assert.ok(answerStep(s, 'tower', p, String(p.answer), rng).pass); }
  assert.ok(s.cargo.ch4);
  assert.ok(!buyPlant(s, 'puffball'), 'Puffball seeds come from the Rendezvous contract, not the shop');
});

// ---- launches ---------------------------------------------------------------------------
// Read the launch text back and add up the vectors independently.
function aim(text) {
  let m = /^The receiving ship is ([\d.]+) km east and ([\d.]+) km north of the station\.$/.exec(text);
  if (m) return [+m[1], +m[2]];
  m = /^It goes by the relay buoy: from the station, ([\d.]+) km (east|west) and ([\d.]+) km north to the buoy; from the buoy, ([\d.]+) km (east|west) and ([\d.]+) km north to the ship\.$/.exec(text);
  if (m) { const sx = d => (d === 'west' ? -1 : 1); return [sx(m[2]) * m[1] + sx(m[5]) * m[4], +m[3] + +m[6]]; }
  m = /^The ship is ([\d.]+) km east and ([\d.]+) km north\. During the flight the station drifts ([\d.]+) km east and ([\d.]+) km north, and the package keeps that drift\.$/.exec(text);
  if (m) return [m[1] - m[3], m[2] - m[4]];
  m = /^The ship is ([\d.]+) km east and ([\d.]+) km north, flying (east|north) at ([\d.]+) km\/s\. The package takes ([\d.]+) s to get there: aim at where the ship will be\.$/.exec(text);
  if (m) { const d = m[4] * m[5]; return m[3] === 'east' ? [+m[1] + d, +m[2]] : [+m[1], +m[2] + d]; }
  assert.fail(`launch text: ${text}`);
}

test('launch angles match the text, for every twist', () => {
  const rng = new RNG(33);
  for (const t of ['fixed', 'relay', 'drift']) for (let i = 0; i < 1000; i++) {
    const task = launchTask(t, rng), [x, y] = aim(task.text);
    assert.ok(x > 0 && y > 0, 'the ship is ahead, to the north-east');
    // angle from east toward north, from the tangent (both legs positive here)
    close(task.answer, Math.atan(y / x) / DEG, task.text);
    assert.ok(task.answer > 0 && task.answer < 90);
  }
  for (let i = 0; i < 1000; i++) {
    const task = launchTask('moving', rng), [x, y] = aim(task.text);
    close(task.answer, Math.atan(y / x) / DEG, task.text);
  }
  // against a current: the heading's northward part cancels the drift, sin θ = w ÷ v
  for (let i = 0; i < 1000; i++) {
    const task = launchTask('current', rng);
    const m = /^The ship is ([\d.]+) km due east\. The package flies at ([\d.]+) km\/s relative to the station, and the station is drifting south at ([\d.]+) km\/s, carrying the package with it\. Aim north of east so it goes straight to the ship\.$/.exec(task.text);
    assert.ok(m, task.text);
    close(task.answer, Math.asin(m[3] / m[2]) / DEG, task.text);
  }
  const t = launchTask('fixed', rng);
  assert.ok(gradeLaunch(t, t.answer).perfect);
  assert.equal(gradeLaunch(t, t.answer + B.cargo.launchTolDeg).acc, 0);
});

const cargoState = () => {
  const s = newState(); s.money = 1e6;
  openBotany(s); for (const p of ['basil', 'berry', 'chili', 'tea']) buyPlant(s, p);
  for (const p of Object.keys(s.produce)) s.produce[p] = 1e4;
  openCargo(s);
  for (const r of ['water', 'coffee', 'fizz', 'breadstick']) { s.recipes[r].unlocked = true; s.cargo.pantry[r] = 200; }
  return s;
};

test('contracts: fixed terms, paid up front; dishes come from the pantry, named ones first', () => {
  const s = cargoState();
  const m = s.money, c = B.cargo.twists.relay.cost;
  assert.ok(!canFill(s, 'relay'), 'Relay freight is not unlocked yet');
  s.cargo.twists.relay = true;
  const coffee = s.cargo.pantry.coffee, total = Object.values(s.cargo.pantry).reduce((a, n) => a + n, 0);
  assert.ok(fillContract(s, 'relay'));
  assert.equal(m - s.money, c.money);
  assert.ok(coffee - s.cargo.pantry.coffee >= c.dishes.coffee);
  assert.equal(total - Object.values(s.cargo.pantry).reduce((a, n) => a + n, 0), c.dishes.coffee + c.dishes.any);
  assert.equal(s.cargo.pending.length, 1, 'waiting to launch');
  assert.equal(s.cargo.shipped.relay, 1);
  assert.deepEqual(B.cargo.twists.relay.cost, c, 'the terms never change');
  const poor = cargoState(); poor.money = 0;
  assert.ok(!fillContract(poor, 'fixed'), 'needs the money');
  const empty = cargoState(); empty.cargo.pantry = { water: 5 };
  assert.ok(!canFill(empty, 'fixed'), 'needs the dishes');
});

test('crates: each contract brings its own goods; rarity is random, tilted by grade; accuracy scales the haul', () => {
  const s = cargoState(), rng = new RNG(35);
  fillContract(s, 'fixed');
  const dough = s.stock['snack dough'], task = launchTask('fixed', rng);
  const r = launch(s, task, task.answer + 30, rng); // way off: still a crate
  assert.equal(r.acc, 0);
  const got = s.stock['snack dough'] - dough, base = B.cargo.twists.fixed.brings.stock['snack dough'];
  assert.equal(got, Math.round(base * B.cargo.rarity[r.crate.rarity].mult * B.cargo.accFloor), 'a wide launch brings accFloor of it');
  assert.equal(s.stock['soda syrup'] ?? 0, B.stock.fizz.starter * 0, 'no soda syrup on a Courier run');
  for (const m of MATERIALS) if (r.crate.materials[m]) assert.ok(B.cargo.twists.fixed.brings.kinds.includes(m), m);
  // odds: always a distribution; graded goods shift it toward rarer crates; the roll follows it
  for (const g of [0, 0.5, 1]) close(rarityOdds(g).reduce((a, b) => a + b, 0), 1, 'odds sum to 1');
  assert.ok(rarityOdds(1)[3] > rarityOdds(0)[3] && rarityOdds(1)[0] < rarityOdds(0)[0]);
  const roll = new RNG(5), n = 20000, seen = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) seen[rollRarity(0, roll)]++;
  rarityOdds(0).forEach((p, i) => assert.ok(Math.abs(seen[i] / n - p) < 0.015, `tier ${i}: ${seen[i] / n} vs ${p}`));
});

test('the Rendezvous brings Puffball seeds: the only way to get the plant', () => {
  const s = cargoState(), rng = new RNG(41);
  s.cargo.ch4 = true; s.cargo.twists.moving = true;
  assert.ok(!buyPlant(s, 'puffball'), 'not sold for money');
  for (const p of ['berry', 'basil']) s.produce[p] = 1000;
  assert.ok(fillContract(s, 'moving'));
  const t = launchTask('moving', rng), r = launch(s, t, t.answer, rng);
  assert.equal(r.crate.seeds, 'puffball');
  assert.ok(s.botany.plants.puffball.owned && s.produce.puffball > 0);
});

test('once Cargo is open, the Bar stops buying ingredients', () => {
  const s = newState(); s.money = 1e6; unlockRecipe(s, 'coffee');
  assert.ok(buyable('coffee', s) && canBuyStock(s, 'coffee'));
  openCargo(s);
  assert.ok(!buyable('coffee', s) && !canBuyStock(s, 'coffee'));
});

test('autopilots calibrate on good hand launches, then launch their twist on their own', () => {
  const s = cargoState(), rng = new RNG(36);
  assert.ok(buyLauncher(s, 'fixed'));
  assert.ok(!buyLauncher(s, 'relay'), 'relay is not open yet');
  for (let k = 0; k < B.bar.calibrateRuns; k++) {
    s.cargo.pending.push({ id: -k, twist: 'fixed', gradeShare: 0 });
    const t = launchTask('fixed', rng); launch(s, t, t.answer, rng);
  }
  assert.ok(autopilotRuns(s, 'fixed'));
  s.cargo.pending.push({ id: 99, twist: 'fixed', gradeShare: 0 });
  const crates = s.cargo.crates;
  assert.equal(autoLaunch(s, rng).length, 1);
  assert.equal(s.cargo.crates, crates + 1);
  assert.equal(s.cargo.pending.length, 0);
});

test('contracts are unlocked in order (money, then plants for Chapter 4)', () => {
  const s = cargoState();
  assert.ok(!unlockTwist(s, 'drift'), 'relay first');
  const money = s.money;
  assert.ok(unlockTwist(s, 'relay'));
  assert.equal(money - s.money, B.cargo.twists.relay.unlock.money);
  assert.ok(unlockTwist(s, 'drift'));
  assert.ok(!unlockTwist(s, 'moving'), 'Chapter 4 contracts need the launch tower');
  s.cargo.ch4 = true;
  const berries = s.produce.berry;
  assert.ok(unlockTwist(s, 'moving'));
  assert.equal(berries - s.produce.berry, B.cargo.twists.moving.unlock.n);
});

test('Cargo shop upgrades cost materials and make other departments better', () => {
  const s = cargoState();
  assert.ok(!canBuyUpgrade(s, 'servos'));
  Object.assign(s.cargo.materials, { scrap: 100, wire: 100, gears: 100, circuits: 100, cells: 100 });
  s.recipes.water.made = 3; s.recipes.water.quality = 0.7;
  const period = machinePeriod(s, 'water'), q = qualityMult(0.7, s);
  for (const id of Object.keys(B.cargoShop)) assert.ok(buyUpgrade(s, id), id);
  close(machinePeriod(s, 'water'), period * B.cargoShop.servos.machineSpeed, 'faster machines');
  close(qualityMult(0.7, s), q + B.cargoShop.coldtap.qualityFloor, 'a higher quality floor');
  s.botany.plants.mint.harvester = true; s.botany.plants.mint.made = 3;
  const before = s.produce.mint;
  growTrays(s, B.plants.mint.growSec * B.cargoShop.foil.growSpeed * 10);
  assert.equal(s.produce.mint - before, 10 * (B.plants.mint.yield + B.cargoShop.hopper.autoYield));
});

test('cargo state survives a save', () => {
  const s = cargoState();
  const mem = new Map(), storage = { setItem: (a, b) => mem.set(a, b), getItem: a => mem.get(a) ?? null };
  save(s, storage);
  assert.deepEqual(load(storage).cargo, s.cargo);
});

test('no soft-lock: the Courier run takes any dishes, so water alone keeps crates coming', () => {
  const s = newState(), rng = new RNG(40);
  s.money = 1e6; buyMachine(s, 'water'); s.recipes.water.made = B.bar.calibrateRuns;
  openCargo(s);
  for (const k of Object.keys(s.stock)) s.stock[k] = 0;
  s.nextCrisisAt = 1e12;
  simulate(s, 3600, rng); // the water dispenser packs in its spare time while away
  assert.ok(canFill(s, 'fixed'), `pantry: ${JSON.stringify(s.cargo.pantry)}`);
  fillContract(s, 'fixed'); const t = launchTask('fixed', rng); launch(s, t, t.answer, rng);
  assert.ok(s.stock['coffee concentrate'] > 0, 'the crate restocks the Bar');
});
