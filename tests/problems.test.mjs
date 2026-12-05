// Every problem type: 500 seeded generations, finite answers, no NaN/undefined text,
// answer rechecked by an independent path, last step contains the answer, sane ranges.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../src/lib/rng.js';
import { PROBLEMS, TYPE_IDS } from '../src/problems/registry.js';
import { countSigFigs } from '../src/lib/grading.js';
import { NUTRIENT_TEMPLATES } from '../src/problems/nutrient.js';
import { fa, tn } from '../src/problems/common.js';
import { toHTML, plain } from '../src/lib/tex.js';
import { FERMI } from '../src/problems/data/fermi.js';
import { QTY } from '../src/problems/dimensional.js';

const N = 500;
const close = (a, b, rel = 1e-9) => Math.abs(a - b) <= rel * Math.max(1, Math.abs(a), Math.abs(b));
function angClose(a, b, tol = 1e-7) { let d = Math.abs(a - b) % 360; if (d > 180) d = 360 - d; return d < tol; }

// Independent unit tables (re-typed on purpose, from NIST definitions).
const ML = { mL: 1, cL: 10, L: 1000, 'fl oz': 3.785411784 * 1000 / 128, cup: 3.785411784 * 1000 / 16, tbsp: 3.785411784 * 1000 / 256, tsp: 3.785411784 * 1000 / 768 };
const CM = { mm: 0.1, cm: 1, m: 100, in: 2.54, ft: 12 * 2.54, yd: 36 * 2.54 };
const IND_LEN_M = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254 };
const IND_T_S = { s: 1, min: 60, h: 3600, day: 86400 };

function countSF(s) {
  s = s.replace(/^[+-]/, '').split(/e/i)[0];
  if (s.includes('.')) { const d = s.replace('.', '').replace(/^0+/, ''); return d.length; }
  return s.replace(/^0+/, '').replace(/0+$/, '').length;
}

// Nutrient labels: rebuild k's units independently (parse the key strings, add exponents by hand) and check that
// k · (right-hand side) has the units of the left-hand side; exactly one option may do that.
function keyToMap(key) { const m = {}; for (const t of key.split(' ').filter(Boolean)) { const [u, p] = t.split('^'); m[u] = Number(p); } return m; }
function nutrientOk(t, kMap) {
  const tot = {}; const add = (m, n) => { for (const [u, p] of Object.entries(m)) tot[u] = (tot[u] ?? 0) + p * n; };
  add(kMap, 1); for (const [, , un, p] of t.F) add(un, p); add(t.L[2], -1);
  return Object.values(tot).every(p => p === 0);
}
// Receipts: add the readings as exact decimal strings (no floats), round half up at the fewest decimal places.
function receiptKey(readings) {
  const D = Math.max(...readings.map(r => (r.split('.')[1] ?? '').length)), dp = Math.min(...readings.map(r => (r.split('.')[1] ?? '').length));
  const asInt = r => { const [a, b = ''] = r.split('.'); return Number(a + b.padEnd(D, '0')); };
  const sum = readings.reduce((acc, r) => acc + asInt(r), 0), drop = 10 ** (D - dp);
  const q = Math.floor(sum / drop), rem = sum % drop, rounded = rem * 2 >= drop ? q + 1 : q;
  const str = String(rounded).padStart(dp + 1, '0');
  return dp ? `${str.slice(0, -dp)}.${str.slice(-dp)}` : str;
}
const CHECKS = {
  // Lawyer's office (Ch 2-4): law of cosines; total distance vs net displacement; Galilean addition.
  displacement: (p) => {
    const { a, b, turn } = p.params, interior = 180 - turn; // the triangle's angle between the legs
    assert.ok(close(p.answer, Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(interior * Math.PI / 180)), 1e-9));
    assert.ok(p.answer < a + b, 'displacement is shorter than the distance walked');
  },
  speeding: (p) => {
    const { out, t1, back, t2, ask } = p.params;
    assert.ok(back < out && back > 0);
    const expect = ask === 'speed' ? (out + back) / (t1 + t2) : Math.abs(out - back) / (t1 + t2);
    assert.ok(close(p.answer, expect, 1e-12));
  },
  frames: (p) => {
    const { kind, u, w } = p.params;
    // position after 1 s in each frame: station frame x_S, cart/walkway frame x_C = u·1
    const xRunnerStation = kind === 'walkway' ? (u * 1) + (w * 1) : w * 1;
    const expect = kind === 'walkway' ? xRunnerStation : xRunnerStation - u * 1;
    assert.ok(close(p.answer, expect, 1e-12)); assert.ok(Math.abs(p.answer) >= 0.5);
  },
  receipt: (p) => {
    assert.equal(p.answerStr, receiptKey(p.params.readings));
    assert.equal(countSigFigs(p.answerStr), p.sigfigs);
    assert.ok(new Set(p.params.readings.map(r => (r.split('.')[1] ?? '').length)).size >= 2, 'two precisions');
    assert.ok(!/^\d*0$/.test(p.answerStr), 'no ambiguous trailing zero');
  },
  uncertainty: (p) => { assert.ok(Math.abs(p.answer - 100 * p.params.unc / p.params.mass) < 1e-12); assert.equal(p.unit, '%'); },
  nutrient: (p) => {
    const t = NUTRIENT_TEMPLATES.find(x => x.id === p.params.template);
    if (p.params.mode === 'choice') {
      assert.equal(p.choices.length, 4, 'four options');
      const ok = p.choiceKeys.map(k => nutrientOk(t, keyToMap(k)));
      assert.equal(ok.filter(Boolean).length, 1, 'exactly one right option'); assert.equal(ok.indexOf(true) + 1, p.answer);
    } else {
      // The right units satisfy consistency; vary the blank's power: only the answer works.
      const base = {}; const add = (m, n) => { for (const [u, q] of Object.entries(m)) base[u] = (base[u] ?? 0) + q * n; };
      add(t.L[2], 1); for (const [, , un, q] of t.F) add(un, -q);
      for (let n = -4; n <= 4; n++) assert.equal(nutrientOk(t, { ...base, [p.params.blank]: n }), n === p.answer, `power ${n}`);
    }
  },
  'unit-volume': (p) => {
    const { value, from, to } = p.params;
    // The game uses 6-figure factors (29.5735 mL/fl oz); allow 10 ppm vs exact NIST.
    assert.ok(close(p.answer, value * ML[from] / ML[to], 1e-5), `${value} ${from}→${to}: ${p.answer}`);
    assert.ok(p.answer > 0 && p.answer < 1e6);
  },
  density: (p) => {
    const q = p.params; // independent path: g and mL
    const rhoGml = q.rhoUnit === 'kg/m³' ? q.rho / 1000 : q.rho;
    const toMl = { mL: 1, 'cm³': 1, L: 1000 }, toG = { g: 1, kg: 1000 };
    if (q.mode === 'm2v') {
      const ml = q.mass * toG[q.massUnit] / rhoGml;
      assert.ok(close(p.answer, ml / toMl[q.volUnit], 1e-9));
    } else {
      const g = q.volume * toMl[q.volUnit] * rhoGml;
      assert.ok(close(p.answer, g / toG[q.massUnit], 1e-9));
    }
    assert.ok(p.answer > 0 && p.answer < 1e8);
  },
  'unit-length': (p) => {
    const { value, from, to } = p.params;
    assert.ok(close(p.answer, value * CM[from] / CM[to], 1e-9));
  },
  'unit-rate': (p) => {
    const q = p.params; // seconds path, in metres
    const hM = q.height * IND_LEN_M[q.hUnit];
    if (q.twoPhase) {
      const h1 = q.h1 * IND_LEN_M[q.h1Unit];
      const rA = q.rateA * IND_LEN_M[q.al] / IND_T_S[q.at], rB = q.rateB * IND_LEN_M[q.bl] / IND_T_S[q.bt];
      assert.ok(h1 > 0 && h1 < hM, 'switch height is below the ready height');
      assert.ok(close(p.answer, (h1 / rA + (hM - h1) / rB) / 60, 1e-9));
    } else {
      const h0 = q.h0 ? q.h0 * IND_LEN_M[q.h0Unit] : 0;
      assert.ok(h0 < hM, 'the seedling is shorter than the ready height');
      const rMs = q.rate * IND_LEN_M[q.rl] / IND_T_S[q.rt];
      assert.ok(close(p.answer, (hM - h0) / rMs / 60, 1e-9));
    }
    assert.ok(p.answer > 0.1 && p.answer < 1e5, `${p.answer}`);
  },
  dimensional: (p) => {
    const { L, X, Y, a } = p.params; // re-derive dims from names
    const dims = { mass: [1, 0, 0], distance: [0, 1, 0], time: [0, 0, 1], speed: [0, 1, -1], acceleration: [0, 1, -2],
      force: [1, 1, -2], energy: [1, 2, -2], area: [0, 2, 0], volume: [0, 3, 0], density: [1, -3, 0],
      power: [1, 2, -3], momentum: [1, 1, -1], frequency: [0, 0, -1] };
    const dl = dims[QTY[L][0]], dx = dims[QTY[X][0]], dy = dims[QTY[Y][0]];
    for (let i = 0; i < 3; i++) assert.equal(a * dx[i] + p.answer * dy[i], dl[i]);
    assert.ok(Number.isInteger(p.answer) && p.answer !== 0);
  },
  fermi: (p) => {
    const q = p.params;
    const ind = {
      heartbeats: () => q.crew * q.hours * 4200, breaths: () => q.crew * q.hours * 900, water: () => 2 * q.crew * q.days,
      meals: () => 3 * q.crew * q.days, steps: () => 8e3 * q.crew * q.days, hairs: () => 1e5 * q.crew,
      rice: () => q.kg * 4e4, balls: () => q.vol * 0.64e6 / 34, seconds: () => q.years * 3.15e7,
      blinks: () => q.crew * q.hours * 900, words: () => 1.6e4 * q.crew * q.days, paper: () => q.h * 1e4,
      coins: () => q.L * 1000 / 24, air: () => 1.2 * q.L * q.W * q.H, drops: () => q.L * 2e4,
      pod_km: () => q.kmh * q.days * 24, pizza: () => q.crew * 52, books: () => q.shelves * 360,
      rotation_drinks: () => 3 * q.crew * q.weeks, beer_litres: () => 0.3 * q.crew * q.days, lime_juice: () => q.L * 100 / 3,
      crate_limes: () => q.a * q.b * q.h * 6e-3, crate_berries: () => q.L * 300, coffee_cups: () => 100 * q.kg,
      wheat_grains: () => q.kg * 25000, ice_block: () => 920 * q.s * q.s * q.s, pretzels: () => 2 * q.crew * q.weeks,
      pod_trip: () => q.Mm / (3.6 * q.kms),
      oom_tank: () => q.L * q.W * q.D * 1e3, oom_seconds: () => q.d * 24 * 3600, oom_drum: () => q.L * 1e3, oom_pours: () => q.h * 3600 / q.s,
      oom_corridor: () => 2 * q.L, oom_paper: () => q.h * 10 / 0.1, oom_water: () => 2 * q.crew * q.d, oom_breaths: () => q.d * 24 * 60 * 15,
      oom_cabin: () => q.L * q.W * q.H * 100 ** 3, oom_heartbeats: () => q.h * 4200,
    }[q.template];
    assert.ok(ind, 'no independent formula for ' + q.template);
    assert.ok(close(p.answer, ind(), 1e-9), `${q.template}: ${p.answer} vs ${ind()}`);
    assert.ok(p.answer > 0);
  },
  sigfigs: (p) => {
    const { a, b, op } = p.params;
    const A = Number(a), Bv = Number(b);
    if (op === '×' || op === '÷') {
      const n = Math.min(countSF(a), countSF(b));
      const raw = op === '×' ? A * Bv : A / Bv;
      // independent rounding: scale by power of ten
      const k = n - 1 - Math.floor(Math.log10(raw));
      const r = Math.round(raw * 10 ** k) / 10 ** k;
      assert.ok(close(p.answer, r, 1e-12), `${a}${op}${b}: ${p.answer} vs ${r}`);
      assert.equal(p.sigfigs, n);
    } else {
      const dec = s => (s.split('.')[1] || '').length;
      const dp = Math.min(dec(a), dec(b));
      const raw = op === '+' ? A + Bv : A - Bv;
      const r = Math.round(raw * 10 ** dp) / 10 ** dp;
      assert.ok(close(p.answer, r, 1e-12), `${a}${op}${b}: ${p.answer} vs ${r}`);
      assert.equal(countSF(p.answerStr), p.sigfigs);
      assert.equal((p.answerStr.split('.')[1] || '').length, dp);
    }
    assert.equal(countSF(p.answerStr), p.sigfigs);
    assert.ok(p.steps.at(-1).includes(p.answerStr));
  },
};

const hasBad = s => typeof s !== 'string' || /NaN|undefined|Infinity|\[object/.test(s);

for (const id of TYPE_IDS) {
  test(`problem ${id}: ${N} seeded generations are correct`, () => {
    const P = PROBLEMS[id];
    assert.ok(P.section && P.openstax && P.par > 0 && P.title);
    assert.ok(CHECKS[id], 'missing independent check for ' + id);
    for (let seed = 1; seed <= N; seed++) {
      const rng = new RNG(seed * 7919);
      const diff = (seed % 3) + 1;
      const p = P.generate(rng, diff);
      assert.ok(Number.isFinite(p.answer), `${id} seed ${seed}: answer ${p.answer}`);
      assert.ok(p.tol > 0);
      assert.ok(!hasBad(p.prompt), `${id} prompt: ${p.prompt}`);
      assert.ok(Array.isArray(p.steps) && p.steps.length >= 2);
      for (const s of p.steps) assert.ok(!hasBad(s), `${id} step: ${s}`);
      const last = p.steps.at(-1);
      if (p.grade !== 'sigfig') assert.ok(last.includes(fa(p.answer)) || last.includes(tn(fa(p.answer))), `${id}: last step "${last}" lacks ${fa(p.answer)}`);
      // math markup must parse, and the plain-text version must not leak TeX commands
      for (const t of [p.prompt, ...p.steps]) {
        assert.doesNotThrow(() => toHTML(t), `${id}: bad math in "${t}"`);
        assert.ok(!/\\[a-z]/i.test(plain(t)), `${id}: TeX left in plain text "${plain(t)}"`);
      }
      CHECKS[id](p);
    }
  });
}

test('generators are reproducible with the same seed', () => {
  for (const id of TYPE_IDS) {
    const a = PROBLEMS[id].generate(new RNG(42), 2), b = PROBLEMS[id].generate(new RNG(42), 2);
    assert.equal(a.prompt, b.prompt); assert.equal(a.answer, b.answer);
  }
});

test('generator options used by minigames produce consistent answers', () => {
  const r = new RNG(5);
  for (let i = 0; i < 200; i++) {
    const v = PROBLEMS['unit-volume'].generate(r, 3, { targetML: r.float(10, 240) });
    assert.equal(v.unit, 'mL'); assert.notEqual(v.params.from, 'mL'); CHECKS['unit-volume'](v);
    const d = PROBLEMS.density.generate(r, 2, { mode: 'm2v', substance: { name: 'syrup', rho: 1.3 }, rhoUnit: 'g/mL', massUnit: 'g', volUnit: 'mL', targetVolML: 15 });
    CHECKS.density(d); assert.equal(d.unit, 'mL');
    const l = PROBLEMS['unit-length'].generate(r, 3, { targetCm: r.float(15, 100) }); CHECKS['unit-length'](l); assert.equal(l.unit, 'cm');
    const ur = PROBLEMS['unit-rate'].generate(r, 3, { targetMin: 3 }); CHECKS['unit-rate'](ur);
    assert.ok(Math.abs(ur.answer - 3) / 3 < 0.05, 'rounding keeps the crop near its grow time');
  }
});

// Option sets that span the generator's range: slow and fast targets, every rate/height unit.
const RATE_FIXTURES = [
  { growMin: 2, rateUnits: [['mm', 'min'], ['cm', 'min']], hUnits: ['cm'], heightCm: [20, 90] },
  { growMin: 5, rateUnits: [['cm', 'h']], hUnits: ['mm'], heightCm: [20, 80] },
  { growMin: 15, rateUnits: [['in', 'h']], hUnits: ['cm', 'in'], heightCm: [30, 120] },
  { growMin: 30, rateUnits: [['cm', 'h'], ['mm', 'min']], hUnits: ['m'], heightCm: [150, 400] },
  { growMin: 60, rateUnits: [['m', 'day']], hUnits: ['mm'], heightCm: [40, 150] },
  { growMin: 180, rateUnits: [['cm', 'day'], ['mm', 'h']], hUnits: ['m', 'cm'], heightCm: [100, 300] },
];
test('unit-rate: options (unit sets, transplants, two-phase) recheck and stay near the target time', () => {
  const r = new RNG(77);
  for (const [n, c] of RATE_FIXTURES.entries()) for (let i = 0; i < 150; i++) {
    const T = c.growMin * r.float(0.8, 1.2);
    for (const mode of [{}, { transplant: true }, { twoPhase: true }]) {
      const p = PROBLEMS['unit-rate'].generate(r, 1, { targetMin: T, rateUnits: c.rateUnits, hUnits: c.hUnits, heightCm: c.heightCm, ...mode });
      CHECKS['unit-rate'](p);
      assert.ok(Math.abs(p.answer - T) / T < 0.12, `fixture ${n} ${JSON.stringify(mode)}: ${p.answer} vs ${T}`);
      for (const [l, t] of c.rateUnits) assert.ok(IND_LEN_M[l] && IND_T_S[t]);
    }
  }
});

test('order-of-magnitude forms: every template rechecks; one-step forms only below level 2', () => {
  const r = new RNG(21);
  for (const lvl of [1, 2]) for (let i = 0; i < 300; i++) {
    const p = PROBLEMS.fermi.generate(r, 1, { oom: lvl, ship: { outpost: 'Kepler Mining', noun: 'miners', crew: r.int(40, 120) } });
    CHECKS.fermi(p); assert.ok(p.oom <= lvl); assert.ok(p.params.template.startsWith('oom_'));
    assert.ok(p.data?.length > 0, 'order-of-magnitude forms print the facts they need');
  }
  const f = PROBLEMS.fermi.generate(r, 1, { ship: { outpost: 'Kepler Mining', noun: 'miners', crew: 80 } });
  assert.equal(f.data, undefined, 'Fermi forms leave the assumptions to the player');
});

test('fermi bank: at least 20 templates, at least half about the station and its goods', () => {
  assert.ok(FERMI.length >= 20);
  const station = FERMI.filter(f => f.ship || /crew|station|module|galley|cargo/.test(f.q({ crew: 1, hours: 1, days: 1, vol: 1, L: 1, W: 1, H: 1, shelves: 1, kmh: 1, outpost: 'X', noun: 'n', weeks: 1 })));
  assert.ok(station.length * 2 >= FERMI.length, `${station.length}/${FERMI.length}`);
});
test('customs forms use only shipment templates and the contract context', () => {
  const rng = new RNG(9);
  for (let i = 0; i < 200; i++) {
    const p = PROBLEMS.fermi.generate(rng, 1, { ship: { outpost: 'Cantina Rigel', noun: 'regulars', crew: 150 } });
    CHECKS.fermi(p);
    assert.ok(FERMI.find(f => f.id === p.params.template).ship, p.params.template);
    assert.ok(p.prompt.includes('Cantina Rigel'), p.prompt);
    assert.ok(p.answer > 0 && Number.isFinite(p.answer));
  }
});
