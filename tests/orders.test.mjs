// Orders: every target is rechecked by reading the numbers back out of the text the player sees
// (order text and shown amounts), with an independent unit table. A wrong answer key is the worst bug.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/lib/rng.js';
import { makeOrder, firmwareOrder, puristOrder, gradeLine, gradeOrder, capOf } from '../src/game/orders.js';

// Independent of src/problems/unit-volume.js.
const ML = { mL: 1, cL: 10, L: 1000, 'fl oz': 29.5735, mm: 0.1, cm: 1, m: 100, in: 2.54, ft: 12 * 2.54, 'cm³': 1, 'dm³': 1000, 'm³': 100 ** 3, 'cm²': 1, 'm²': 100 * 100 };
const WORDS = { 'A third': 1 / 3, Half: 1 / 2, 'Two-thirds': 2 / 3, 'Three-quarters': 3 / 4 };
const close = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${msg}: ${a} ≠ ${b}`);
const amount = shown => { const m = /^([\d.]+) (mL|cL|L|fl oz|mm|cm|m|in|ft|cm²|m²)$/.exec(shown); assert.ok(m, `bad amount "${shown}"`); return Number(m[1]) * ML[m[2]]; };

// "2.35 × 10⁻¹ m" or a plain "30 cm³", in base units.
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function sciAmount(shown) {
  const m = /^([\d.]+)(?: × 10(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))? (mm|cm|m|cm³|dm³|m³)$/.exec(shown);
  assert.ok(m, `bad amount "${shown}"`);
  const exp = m[2] ? (m[2][0] === '⁻' ? -1 : 1) * Number([...m[2].replace('⁻', '')].map(c => SUPS.indexOf(c)).join('')) : 0;
  return Number(m[1]) * 10 ** exp * ML[m[3]];
}

function expected(o) {
  const t = o.text;
  switch (o.rid) {
    case 'water': {
      const m = /^(A third|Half|Two-thirds|Three-quarters) of a glass, please\.$/.exec(t);
      return [m ? WORDS[m[1]] * B.vessels.glass.max : amount(o.lines[0].shown)];
    }
    case 'coffee': {
      const m = /^(\d+) parts? concentrate to (\d+) parts hot water, ([\d.]+) cL in total\.$/.exec(t);
      assert.ok(m, `coffee text: ${t}`);
      const a = +m[1], b = +m[2], total = +m[3] * 10;
      return [total * a / (a + b), total * b / (a + b)];
    }
    case 'cordial': case 'breadstick': case 'pizza': case 'licorice': return o.lines.map(l => amount(l.shown));
    case 'firestick': return [sciAmount(o.lines[0].shown)];
    case 'tea': {
      const m = /^Tea extract first, then hot water up to ([\d.]+) (cm³|dm³) in total\.$/.exec(t);
      assert.ok(m, `tea text: ${t}`);
      const V = sciAmount(o.lines[0].shown), total = +m[1] * ML[m[2]];
      return [V, total - V];
    }
    case 'fizz': case 'cooler': {
      const m = /^([\d.]+) g of (soda|mint) syrup \(ρ = ([\d.]+) (g\/mL|kg\/m³)\), topped up with (water|soda water) to ([\d.]+) mL\.$/.exec(t);
      assert.ok(m, `${o.rid} text: ${t}`);
      const gPerML = m[4] === 'g/mL' ? +m[3] : +m[3] / 1000; // 1 g/mL = 1000 kg/m³
      const V = +m[1] / gPerML;
      return [V, +m[6] - V];
    }
    case 'tonic': {
      const m = /^The tonic tap runs at ([\d.]+) (mL\/s|cL\/s)\. Pour for ([\d.]+) s\.$/.exec(t);
      assert.ok(m, `tonic text: ${t}`);
      return [+m[1] * (m[2] === 'cL/s' ? 10 : 1) * +m[3]];
    }
    case 'herbpizza': {
      const m = /^A square herb pizza with the same area as a ([\d.]+) (mm|cm) × ([\d.]+) (mm|cm) tray\.$/.exec(t);
      assert.ok(m, `herbpizza text: ${t}`);
      return [+m[1] * ML[m[2]] * +m[3] * ML[m[4]]];
    }
  }
  throw new Error(o.rid);
}

test('drink orders: targets match what the player is told, and fit the vessel', () => {
  const rng = new RNG(1);
  for (const rid of Object.keys(B.recipes)) for (let i = 0; i < 2000; i++) {
    const o = makeOrder(rid, rng);
    assert.equal(o.vessel, B.recipes[rid].vessel);
    const exp = expected(o);
    assert.equal(exp.length, o.lines.length);
    o.lines.forEach((l, k) => { close(l.target, exp[k], `${rid} line ${k} (${o.text})`); assert.ok(l.target > 0); });
    const total = o.lines.reduce((a, l) => a + l.target, 0);
    assert.ok(total <= capOf(o.vessel) + 1e-9, `${rid}: ${total} mL overflows`);
    assert.ok(o.units.includes(B.vessels[o.vessel].unit));
    if (rid === 'coffee') assert.ok(total >= B.recipes.coffee.minTotalCL * 10 - 1e-9, `coffee too small: ${o.text}`);
    if (rid === 'pizza') { const side = Math.sqrt(o.lines[0].target); assert.ok(Number.isInteger(Math.round(side * 1e6) / 1e6), `pizza side ${side}`); }
    if (rid === 'herbpizza') { const side = Math.sqrt(o.lines[0].target); assert.ok(Math.abs(side - Math.round(side)) < 1e-9, `herb pizza side ${side}`); }
  }
});

test('drink orders: each recipe uses its own move', () => {
  const rng = new RNG(2);
  const seen = { fraction: 0, plain: 0 };
  for (let i = 0; i < 400; i++) seen[makeOrder('water', rng).lines[0].shown ? 'plain' : 'fraction']++;
  assert.ok(seen.fraction > 50 && seen.plain > 50, 'water: both amounts and fractions');
  assert.ok(makeOrder('coffee', rng).lines.every(l => l.shown === null), 'coffee: worked out from parts');
  assert.ok(makeOrder('fizz', rng).text.includes('g/mL'), 'fizz: density in g/mL');
  assert.ok(makeOrder('cooler', rng).text.includes('kg/m³'), 'cooler: density in kg/m³');
  const lic = new Set(); for (let i = 0; i < 200; i++) lic.add(makeOrder('licorice', rng).lines[0].shown.split(' ')[1]);
  assert.deepEqual([...lic].sort(), ['ft', 'in'], 'licorice: inches and feet');
  for (let i = 0; i < 200; i++) {
    const f = makeOrder('firestick', rng).lines[0].shown;
    assert.match(f, /^[1-9](\.\d+)? × 10⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+ (mm|cm|m)$/, `fire stick in scientific notation: ${f}`);
    const t = makeOrder('tea', rng);
    assert.ok(!(t.lines[0].shown.endsWith('cm³') && t.text.includes(' cm³')), 'tea: at least one unit that needs converting');
  }
  assert.equal(B.vessels[makeOrder('cordial', rng).vessel].unit, 'fl oz', 'cordial: poured in fl oz');
  assert.equal(B.vessels[makeOrder('coffee', rng).vessel].unit, 'cL', 'coffee: the mug is in cL');
  const units = new Set(), areas = new Set();
  for (let i = 0; i < 400; i++) { units.add(makeOrder('breadstick', rng).lines[0].shown.split(' ')[1]); areas.add(makeOrder('pizza', rng).lines[0].shown.split(' ')[1]); }
  assert.deepEqual([...units].sort(), ['cm', 'm', 'mm'], 'breadsticks: metric prefixes');
  assert.deepEqual([...areas].sort(), ['cm²', 'm²'], 'pizza: area in cm² and m²');
  assert.equal(B.vessels[makeOrder('pizza', rng).vessel].kind, 'press');
  assert.equal(B.vessels[makeOrder('breadstick', rng).vessel].kind, 'extrude');
});

test('crisis orders: amounts read back correctly', () => {
  const rng = new RNG(3);
  for (const rid of Object.keys(B.recipes)) for (let i = 0; i < 300; i++) {
    const f = firmwareOrder(rid, rng);
    const kind = B.vessels[B.recipes[rid].vessel].kind;
    const want = { pour: ['L', 'cL', 'mL'], extrude: ['cm', 'm', 'mm'], press: ['cm²', 'cm²', 'm²'] }[kind];
    assert.deepEqual(f.lines.map(l => l.shown.split(' ').slice(1).join(' ')).sort(), want);
    const both = [f];
    if (kind === 'pour') { const p = puristOrder(rid, rng); assert.ok(p.lines.every(l => l.shown.endsWith(' fl oz'))); both.push(p); }
    for (const o of both) {
      for (const l of o.lines) close(l.target, amount(l.shown), `${rid} ${o.crisis ?? ''} ${l.shown}`);
      // a vessel holds all its lines at once; sticks and pizzas are made one at a time
      if (B.vessels[o.vessel].kind === 'pour') assert.ok(o.lines.reduce((a, l) => a + l.target, 0) <= capOf(o.vessel) + 1e-9);
      else assert.ok(o.lines.every(l => l.target <= capOf(o.vessel) + 1e-9));
    }
  }
});

test('grading: accuracy falls linearly to zero at lineTol; perfect within perfectErr', () => {
  assert.equal(gradeLine(200, 200).acc, 1);
  assert.ok(gradeLine(200, 200 * (1 + B.bar.perfectErr)).perfect);
  assert.ok(!gradeLine(200, 200 * (1 + B.bar.perfectErr * 1.5)).perfect);
  close(gradeLine(200, 200 * (1 + B.bar.lineTol / 2)).acc, 0.5, 'half tolerance');
  assert.equal(gradeLine(200, 0).acc, 0);
  const o = makeOrder('coffee', new RNG(4));
  o.lines[0].poured = o.lines[0].target; o.lines[1].poured = 0;
  const g = gradeOrder(o);
  close(g.accuracy, 0.5, 'average of lines'); assert.equal(g.perfect, false);
});

test('the press grades area with twice the tolerance (area error ≈ 2 × side error)', () => {
  const o = makeOrder('pizza', new RNG(5));
  const side = Math.sqrt(o.lines[0].target);
  o.lines[0].poured = (side * 1.03) ** 2; // the side 3% too long
  const g = gradeOrder(o);
  assert.ok(g.accuracy > 0.75 && g.accuracy < 0.85, `accuracy ${g.accuracy}`);
});
