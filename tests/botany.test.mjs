// Botany and the hydroponics repair job. Harvest answers are rechecked by reading the numbers back
// out of the tag text, with an independent rate table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/lib/rng.js';
import { newState, save, load } from '../src/game/state.js';
import {
  harvestTask, harvest, heightAt, gradeMult, gradeCost, upgradeGrade, canUpgradeGrade, itemValue, MAX_GRADE,
  buyTray, trayCost, buyHarvester, harvesterRuns, growTrays, producePerSec, setTrayPlant,
} from '../src/game/botany.js';
import { startJob, jobProblem, answerStep } from '../src/game/restore.js';
import { simulate, settleHand, buyTier, hasStock, stockLeft, priceFor, passFor } from '../src/game/bar.js';
import { PLANT_ORDER } from '../src/content/botany.js';

const PER_SEC = { 'cm/s': 1, 'mm/s': 0.1, 'cm/min': 1 / 60 }; // independent of RATE_CM_S
const close = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${msg}: ${a} ≠ ${b}`);
const opened = () => { const s = newState(); s.botany.open = true; s.botany.trays.push({ plant: 'mint', prog: 0 }); s.owned.hydroponics = true; return s; };

test('harvest tags: the timer answer matches what the tag says', () => {
  const rng = new RNG(11);
  for (const pid of PLANT_ORDER) for (let i = 0; i < 2000; i++) {
    const t = harvestTask(pid, rng);
    const m = /^Grows ([\d.]+) (cm\/s|mm\/s|cm\/min)\. It's ([\d.]+) cm tall now\. Harvest it at ([\d.]+) cm\.$/.exec(t.text);
    assert.ok(m, `tag text: ${t.text}`);
    const want = (+m[4] - +m[3]) / (+m[1] * PER_SEC[m[2]]);
    close(t.answer, want, t.text);
    assert.ok(t.answer > 0);
    close(heightAt(t, t.answer), +m[4], 'the plant reaches the line at the answer');
  }
});

test('a harvest never yields less than the plant\'s normal yield; perfect adds the most', () => {
  const s = opened(), rng = new RNG(12), d = B.plants.mint;
  for (const f of [0.1, 0.5, 0.95, 1, 1.05, 3]) {
    const t = harvestTask('mint', rng), before = s.produce.mint;
    const r = harvest(s, t, t.answer * f);
    assert.ok(r.yield >= d.yield, `yield ${r.yield} at ×${f}`);
    assert.equal(s.produce.mint - before, r.yield);
    if (f === 1) { assert.ok(r.perfect); assert.equal(r.yield, 2 * d.yield + 1); }
    if (f === 3 || f === 0.1) assert.equal(r.yield, d.yield);
  }
});

test('auto-harvesters calibrate on good hand harvests, then grow trays idle', () => {
  const s = opened(), rng = new RNG(13);
  s.money = 1e6;
  assert.ok(buyHarvester(s, 'mint'));
  assert.ok(!harvesterRuns(s, 'mint'));
  const t0 = harvestTask('mint', rng); harvest(s, t0, t0.answer * 2); // a bad one does not count
  assert.equal(s.botany.plants.mint.made, 0);
  for (let i = 0; i < B.bar.calibrateRuns; i++) { const t = harvestTask('mint', rng); harvest(s, t, t.answer); }
  assert.ok(harvesterRuns(s, 'mint'));
  const before = s.produce.mint;
  growTrays(s, B.plants.mint.growSec * 10);
  assert.equal(s.produce.mint - before, 10 * B.plants.mint.yield);
  close(producePerSec(s, 'mint'), B.plants.mint.yield / B.plants.mint.growSec, 'rate');
});

test('tray growth: one long step equals many short ones (offline equivalence)', () => {
  const mk = () => { const s = opened(); s.money = 1e6; buyTray(s); setTrayPlant(s, 1, 'basil'); for (const p of PLANT_ORDER) { buyHarvester(s, p); s.botany.plants[p].made = B.bar.calibrateRuns; } s.money = 0; s.nextCrisisAt = 1e12; return s; };
  const a = mk(), b = mk();
  simulate(a, 3600, new RNG(1));
  for (let i = 0; i < 14400; i++) simulate(b, 0.25, new RNG(1));
  assert.deepEqual(a.produce, b.produce);
  assert.ok(a.produce.mint > 0 && a.produce.basil > 0);
});

test('trays cost money, from the list, and run out', () => {
  const s = opened();
  s.money = 1e6;
  while (trayCost(s) !== null) assert.ok(buyTray(s));
  assert.equal(s.botany.trays.length, B.botany.trays.length);
  assert.ok(!buyTray(s));
});

test('grades cost the plant itself, grow in cost, and raise item value with diminishing returns', () => {
  const s = opened();
  assert.equal(gradeMult(0), 1);
  assert.equal(gradeMult(0), 1, 'no grade, no boost');
  close(gradeMult(MAX_GRADE), 1 + B.botany.gradeBenefit, 'ω');
  assert.ok(gradeMult(1) - 1 < 0.2, `α adds ${gradeMult(1) - 1}: a gentle start`);
  for (let n = 1; n <= MAX_GRADE; n++) {
    assert.ok(gradeCost(n) >= gradeCost(n - 1));
    assert.ok(gradeMult(n) > gradeMult(n - 1));
    if (n > 1) assert.ok(gradeMult(n) - gradeMult(n - 1) <= gradeMult(n - 1) - gradeMult(n - 2) + 1e-12, 'diminishing');
  }
  s.produce.mint = gradeCost(0) - 1;
  assert.ok(!canUpgradeGrade(s, 'mint'));
  s.produce.mint = gradeCost(0); s.money = 0;
  assert.ok(upgradeGrade(s, 'mint'));
  assert.equal(s.produce.mint, 0);
  close(itemValue(s, 'cooler'), B.recipes.cooler.value * gradeMult(1), 'cooler value follows mint grade');
  close(itemValue(s, 'herbpizza'), B.recipes.herbpizza.value, 'basil is still α');
  close(itemValue(s, 'water'), B.recipes.water.value, 'water uses no plant');
});

test('produce recipes need the bay and use one plant per serving', () => {
  const s = newState();
  s.money = 1e6;
  buyTier(s, 0); buyTier(s, 1); buyTier(s, 2);
  assert.ok(!buyTier(s, 2) && !s.recipes.cooler.unlocked, 'locked until the bay is restored');
  s.owned.hydroponics = true; s.botany.open = true;
  assert.ok(buyTier(s, 2) && buyTier(s, 3));
  s.produce.mint = 0;
  assert.ok(!hasStock(s, 'cooler'));
  s.produce.mint = 3;
  assert.equal(stockLeft(s, 'cooler'), 3);
  settleHand(s, 'cooler', { accuracy: 1 });
  assert.equal(s.produce.mint, 2);
});

test('customer types: pay, pass mark and patience come from the balance table', () => {
  const s = newState();
  for (const [id, t] of Object.entries(B.customers)) {
    close(priceFor(s, 'water', id), B.recipes.water.value * t.pay, `${id} price`);
    assert.equal(passFor(id), Math.max(B.bar.goodPourAccuracy, t.pass));
  }
  const r = settleHand(s, 'water', { accuracy: 0.85, type: 'officer' });
  assert.ok(!r.good, 'an officer sends back 85%');
  const r2 = settleHand(s, 'water', { accuracy: 0.85, type: 'crew' });
  assert.ok(r2.good);
});

test('repair job: pays to start, keeps progress, opens Botany when done', () => {
  const s = newState(), rng = new RNG(14);
  s.money = 1e6;
  assert.ok(!startJob(s, 'hydroponics'), 'needs the Fizz (density) learned first');
  buyTier(s, 0); buyTier(s, 1);
  s.money = B.restore.hydroponics.cost - 1;
  assert.ok(!startJob(s, 'hydroponics'), 'needs the money');
  s.money = B.restore.hydroponics.cost;
  assert.ok(startJob(s, 'hydroponics'));
  assert.equal(s.money, 0);
  const p0 = jobProblem(s, 'hydroponics', rng);
  const miss = answerStep(s, 'hydroponics', p0, String(p0.answer * 1.5));
  assert.ok(!miss.pass); assert.equal(s.restore.hydroponics.step, 0);
  for (let k = 0; k < 3; k++) {
    const p = jobProblem(s, 'hydroponics', rng);
    assert.ok(Number.isFinite(p.answer) && p.answer > 0 && p.prompt && p.steps.length);
    const r = answerStep(s, 'hydroponics', p, String(p.answer));
    assert.ok(r.pass, `step ${k}: ${p.prompt}`);
    // progress survives a save
    const mem = new Map(), storage = { setItem: (a, b) => mem.set(a, b), getItem: a => mem.get(a) ?? null };
    save(s, storage);
    assert.equal(load(storage).restore.hydroponics.step, k + 1);
  }
  assert.ok(s.restore.hydroponics.done);
  assert.ok(s.botany.open && s.owned.hydroponics);
  assert.equal(s.botany.trays.length, 1);
  assert.equal(s.restore.hydroponics.grade, 'φ', 'one miss');
});
