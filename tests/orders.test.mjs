// Orders: every target is rechecked by reading the numbers back out of the text the player sees
// (order text and shown amounts), with an independent unit table. A wrong answer key is the worst bug.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/lib/rng.js';
import { drinkOrder, firmwareOrder, puristOrder, gradeLine, gradeOrder } from '../src/game/orders.js';

// Independent of src/problems/unit-volume.js.
const ML = { mL: 1, cL: 10, L: 1000, 'fl oz': 29.5735 };
const WORDS = { 'A third': 1 / 3, Half: 1 / 2, 'Two-thirds': 2 / 3, 'Three-quarters': 3 / 4 };
const close = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${msg}: ${a} ≠ ${b}`);
const amount = shown => { const m = /^([\d.]+) (mL|cL|L|fl oz)$/.exec(shown); assert.ok(m, `bad amount "${shown}"`); return Number(m[1]) * ML[m[2]]; };

function expected(o) {
  const t = o.text;
  switch (o.rid) {
    case 'water': {
      const m = /^(A third|Half|Two-thirds|Three-quarters) of a glass, please\.$/.exec(t);
      return [m ? WORDS[m[1]] * B.vessels.glass.ml : amount(o.lines[0].shown)];
    }
    case 'coffee': {
      const m = /^(\d+) parts? concentrate to (\d+) parts hot water, ([\d.]+) cL in total\.$/.exec(t);
      assert.ok(m, `coffee text: ${t}`);
      const a = +m[1], b = +m[2], total = +m[3] * 10;
      return [total * a / (a + b), total * b / (a + b)];
    }
    case 'juice': {
      const m = /^(\d+)× concentrate: 1 part makes (\d+) parts of juice\. Make ([\d.]+) (cL|L)\.$/.exec(t);
      assert.ok(m, `juice text: ${t}`); assert.equal(m[1], m[2]);
      const V = +m[3] * ML[m[4]];
      return [V / +m[1], V - V / +m[1]];
    }
    case 'fizz': return o.lines.map(l => amount(l.shown));
  }
  throw new Error(o.rid);
}

test('drink orders: targets match what the player is told, and fit the vessel', () => {
  const rng = new RNG(1);
  for (const rid of Object.keys(B.recipes)) for (let i = 0; i < 2000; i++) {
    const o = drinkOrder(rid, rng);
    assert.equal(o.vessel, B.recipes[rid].vessel);
    const exp = expected(o);
    assert.equal(exp.length, o.lines.length);
    o.lines.forEach((l, k) => { close(l.ml, exp[k], `${rid} line ${k} (${o.text})`); assert.ok(l.ml > 0); });
    const total = o.lines.reduce((a, l) => a + l.ml, 0);
    assert.ok(total <= B.bar.fillMax * B.vessels[o.vessel].ml + 1e-9, `${rid}: ${total} mL overflows`);
    assert.ok(o.units.includes(B.vessels[o.vessel].unit));
    if (rid === 'coffee') assert.ok(total >= B.recipes.coffee.minTotalCL * 10 - 1e-9, `coffee too small: ${o.text}`);
    if (rid === 'juice') assert.ok(total >= B.recipes.juice.minML - 1e-9, `juice too small: ${o.text}`);
  }
});

test('drink orders: each recipe uses its own move', () => {
  const rng = new RNG(2);
  const seen = { fraction: 0, plain: 0 };
  for (let i = 0; i < 400; i++) seen[drinkOrder('water', rng).lines[0].shown ? 'plain' : 'fraction']++;
  assert.ok(seen.fraction > 50 && seen.plain > 50, 'water: both amounts and fractions');
  assert.ok(drinkOrder('coffee', rng).lines.every(l => l.shown === null), 'coffee: worked out from parts');
  assert.ok(drinkOrder('juice', rng).lines.every(l => l.shown === null), 'juice: worked out from strength');
  assert.equal(B.vessels[drinkOrder('fizz', rng).vessel].unit, 'fl oz', 'fizz: poured in fl oz');
  assert.equal(B.vessels[drinkOrder('coffee', rng).vessel].unit, 'cL', 'coffee: the mug is in cL');
});

test('crisis orders: amounts read back correctly', () => {
  const rng = new RNG(3);
  for (const rid of Object.keys(B.recipes)) for (let i = 0; i < 300; i++) {
    const f = firmwareOrder(rid, rng);
    assert.deepEqual(f.lines.map(l => l.shown.split(' ').slice(1).join(' ')).sort(), ['L', 'cL', 'mL']);
    const p = puristOrder(rid, rng);
    assert.ok(p.lines.every(l => l.shown.endsWith(' fl oz')));
    for (const o of [f, p]) {
      for (const l of o.lines) close(l.ml, amount(l.shown), `${rid} ${o.crisis ?? ''} ${l.shown}`);
      assert.ok(o.lines.reduce((a, l) => a + l.ml, 0) <= B.bar.fillMax * B.vessels[o.vessel].ml + 1e-9);
    }
  }
});

test('grading: accuracy falls linearly to zero at lineTol; perfect within perfectErr', () => {
  assert.equal(gradeLine(200, 200).acc, 1);
  assert.ok(gradeLine(200, 200 * (1 + B.bar.perfectErr)).perfect);
  assert.ok(!gradeLine(200, 200 * (1 + B.bar.perfectErr * 1.5)).perfect);
  close(gradeLine(200, 200 * (1 + B.bar.lineTol / 2)).acc, 0.5, 'half tolerance');
  assert.equal(gradeLine(200, 0).acc, 0);
  const o = drinkOrder('coffee', new RNG(4));
  o.lines[0].poured = o.lines[0].ml; o.lines[1].poured = 0;
  const g = gradeOrder(o);
  close(g.accuracy, 0.5, 'average of lines'); assert.equal(g.perfect, false);
});
