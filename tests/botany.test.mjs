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
import { simulate, settleHand, unlockRecipe, hasStock, stockLeft, priceFor, passFor } from '../src/game/bar.js';
import { PLANT_ORDER } from '../src/content/botany.js';

const PER_SEC = { 'cm/s': 1, 'mm/s': 0.1, 'cm/min': 1 / 60 }; // independent of RATE_CM_S
const close = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${msg}: ${a} ≠ ${b}`);
const opened = () => { const s = newState(); s.botany.open = true; s.botany.trays.push({ plant: 'mint', prog: 0 }); s.owned.hydroponics = true; for (const p of PLANT_ORDER) s.botany.plants[p].owned = true; return s; };

// Read the tag back, independently of botany.js, and work out the timer.
function tagAnswer(text) {
  let m = /^Grows ([\d.]+) (cm\/s|mm\/s|cm\/min)\. It's ([\d.]+) cm tall now\. Harvest it at ([\d.]+) cm\.$/.exec(text);
  if (m) return { H: +m[4], t: (+m[4] - +m[3]) / (+m[1] * PER_SEC[m[2]]) };
  m = /^It was ([\d.]+) cm tall ([\d.]+) (s|min) ago and is ([\d.]+) cm now\. Harvest it at ([\d.]+) cm\.$/.exec(text);
  if (m) {
    const v = (+m[4] - +m[1]) / (+m[2] * (m[3] === 'min' ? 60 : 1)); // average velocity, cm/s
    return { H: +m[5], t: (+m[5] - +m[4]) / v };
  }
  m = /^Climbs its trellis at ([\d.]+) mm\/s; the trellis leans ([\d.]+)° from (upright|the floor)\. It's ([\d.]+) cm tall\. Harvest it at ([\d.]+) cm\.$/.exec(text);
  if (m) {
    // only the vertical component counts: from upright that's v·cos θ, from the floor v·sin θ
    const th = +m[2] * Math.PI / 180, up = +m[1] / 10 * (m[3] === 'upright' ? Math.cos(th) : Math.sin(th));
    return { H: +m[5], t: (+m[5] - +m[4]) / up };
  }
  m = /^Fertilized: it (?:starts from rest|grows ([\d.]+) cm\/s now) and speeds up by ([\d.]+) cm\/s²\. It's ([\d.]+) cm tall\. Harvest it at ([\d.]+) cm\.$/.exec(text);
  if (m) {
    const v0 = m[1] ? +m[1] : 0, a = +m[2], dh = +m[4] - +m[3];
    // ½·a·t² + v0·t − dh = 0, by the quadratic formula; from rest it is t = √(2·dh/a)
    const t = v0 === 0 ? Math.sqrt(2 * dh / a) : (-v0 + Math.sqrt(v0 ** 2 + 2 * a * dh)) / a;
    return { H: +m[4], t };
  }
  m = /^Growth graph: \(0 s, ([\d.]+) cm\) → \(([\d.]+) s, ([\d.]+) cm\) → \(([\d.]+) s, ([\d.]+) cm\)\. Harvest it at ([\d.]+) cm\.$/.exec(text);
  if (m) {
    const [t1, h1, t2, h2, H] = [+m[2], +m[3], +m[4], +m[5], +m[6]];
    assert.ok(H > h1 && H < h2, `harvest on the second piece: ${text}`);
    return { H, t: t1 + (H - h1) * (t2 - t1) / (h2 - h1) };
  }
  // a pod: seeds fired sideways fall like dropped ones, t = √(2h/g); or sideways, t = d ÷ v
  m = /^Its pod is ([\d.]+) cm up and fires seeds sideways at ([\d.]+) cm\/s\. (?:Spin gravity here is ([\d.]+) cm\/s²|They land ([\d.]+) cm away)\. Catch them when they land\.$/.exec(text);
  if (m) return { H: 0, t: m[3] ? Math.sqrt(2 * m[1] / m[3]) : m[4] / m[2] };
  assert.fail(`tag text: ${text}`);
}

test('harvest tags: the timer answer matches what the tag says', () => {
  const rng = new RNG(11), kinds = new Set();
  for (const pid of PLANT_ORDER) for (let i = 0; i < 2000; i++) {
    const t = harvestTask(pid, rng), want = tagAnswer(t.text);
    kinds.add(t.kind);
    close(t.answer, want.t, t.text);
    assert.ok(t.answer > 0 && Number.isFinite(t.answer));
    close(heightAt(t, t.answer), want.H, `the plant reaches the line at the answer (${t.text})`);
    assert.ok(want.H <= 50, 'fits the tray ruler');
  }
  assert.deepEqual([...kinds].sort(), ['accel', 'avg', 'graph', 'pod', 'steady', 'vine']);
});

test('fertilized plants speed up; graph plants change rate at the kink', () => {
  const rng = new RNG(16);
  const a = harvestTask('chili', rng);
  assert.ok(heightAt(a, 2) - heightAt(a, 1) < heightAt(a, 3) - heightAt(a, 2), 'accelerating');
  const g = harvestTask('tea', rng), [[, h0], [t1, h1], [t2, h2]] = g.pts;
  close(heightAt(g, 0), h0, 'start'); close(heightAt(g, t1), h1, 'kink'); close(heightAt(g, t2), h2, 'end');
  let fromRest = 0;
  for (let i = 0; i < 400; i++) if (harvestTask('chili', rng).v0 === 0) fromRest++;
  assert.ok(fromRest > 100 && fromRest < 300, `some fertilized tags start from rest (${fromRest}/400)`);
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
  for (const r of ['coffee', 'fizz']) assert.ok(unlockRecipe(s, r));
  s.produce.berry = s.produce.mint = 1000;
  assert.ok(!unlockRecipe(s, 'cordial') && !s.recipes.cordial.unlocked, 'locked until berries grow');
  s.owned.hydroponics = true; s.botany.open = true; s.botany.plants.mint.owned = s.botany.plants.berry.owned = true;
  assert.ok(unlockRecipe(s, 'cordial') && unlockRecipe(s, 'cooler'));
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
  assert.ok(!startJob(s, 'hydroponics'), 'needs Cargo\'s drift launches first (the exam is on vectors)');
  s.cargo.open = true; s.cargo.twists.relay = true; s.cargo.twists.drift = true;
  s.money = B.restore.hydroponics.cost - 1;
  assert.ok(!startJob(s, 'hydroponics'), 'needs the money');
  s.money = B.restore.hydroponics.cost;
  assert.ok(startJob(s, 'hydroponics'));
  assert.equal(s.money, 0);
  const p0 = jobProblem(s, 'hydroponics', rng);
  const miss = answerStep(s, 'hydroponics', p0, String(p0.answer * 1.5));
  assert.ok(!miss.pass); assert.equal(s.restore.hydroponics.step, 0);
  for (let k = 0; k < 6; k++) {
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
