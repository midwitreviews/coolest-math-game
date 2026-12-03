// Every problem type: 500 seeded generations, finite answers, no NaN/undefined text,
// answer rechecked by an independent path, last step contains the answer, sane ranges.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../src/rng.js';
import { PROBLEMS, TYPE_IDS } from '../src/problems/registry.js';
import { fa, tn } from '../src/problems/common.js';
import { toHTML, plain } from '../src/tex.js';
import { FERMI } from '../src/content/fermi.js';
import { QTY } from '../src/problems/dimensional.js';

const N = 500;
const close = (a, b, rel = 1e-9) => Math.abs(a - b) <= rel * Math.max(1, Math.abs(a), Math.abs(b));
const D2R = Math.PI / 180;
// Independent angle: via acos instead of atan2.
function angleAcos(x, y) { const r = Math.hypot(x, y); let t = Math.acos(x / r) / D2R; if (y < 0) t = 360 - t; return t % 360; }
function angClose(a, b, tol = 1e-7) { let d = Math.abs(a - b) % 360; if (d > 180) d = 360 - d; return d < tol; }

// Independent unit tables (re-typed on purpose, from NIST definitions).
const ML = { mL: 1, cL: 10, L: 1000, 'fl oz': 3.785411784 * 1000 / 128, cup: 3.785411784 * 1000 / 16, tbsp: 3.785411784 * 1000 / 256, tsp: 3.785411784 * 1000 / 768 };
const CM = { mm: 0.1, cm: 1, m: 100, in: 2.54, ft: 12 * 2.54, yd: 36 * 2.54 };
const IND_LEN_M = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254 };
const IND_T_S = { s: 1, min: 60, h: 3600 };

function countSF(s) {
  s = s.replace(/^[+-]/, '').split(/e/i)[0];
  if (s.includes('.')) { const d = s.replace('.', '').replace(/^0+/, ''); return d.length; }
  return s.replace(/^0+/, '').replace(/0+$/, '').length;
}

const CHECKS = {
  'unit-volume': (p) => {
    const { value, from, to } = p.params;
    // The game uses the SPEC's 6-figure factors (29.5735 mL/fl oz); allow 10 ppm vs exact NIST.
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
    const q = p.params; // seconds path
    const hM = q.height * IND_LEN_M[q.hUnit];
    const rMs = q.rate * IND_LEN_M[q.rl] / IND_T_S[q.rt];
    assert.ok(close(p.answer, hM / rMs / 60, 1e-9));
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
  'vec-angle': (p) => {
    assert.ok(angClose(p.answer, angleAcos(p.params.x, p.params.y)));
    assert.ok(p.answer >= 0 && p.answer < 360);
  },
  'vec-components': (p) => {
    const q = p.params;
    if (q.mode === 'mag') assert.ok(close(p.answer, Math.sqrt(q.x ** 2 + q.y ** 2)));
    else if (q.mode === 'x') assert.ok(close(p.answer, q.A * Math.sin((90 - q.th) * D2R), 1e-9));
    else assert.ok(close(p.answer, q.A * Math.cos((90 - q.th) * D2R), 1e-9));
  },
  'vec-add': (p) => {
    const q = p.params;
    if (q.mode === 'aim') { assert.ok(angClose(p.answer, angleAcos(q.T.x - q.P.x, q.T.y - q.P.y))); return; }
    if (q.polar && q.mode !== 'angle') { // law of cosines
      const s = q.mode === 'diffmag' ? -1 : 1;
      const m2 = q.A ** 2 + q.B ** 2 + 2 * s * q.A * q.B * Math.cos((q.tb - q.ta) * D2R);
      assert.ok(close(p.answer, Math.sqrt(m2), 1e-9));
      return;
    }
    const s = q.mode === 'diffmag' ? -1 : 1;
    const rx = q.ax + s * q.bx, ry = q.ay + s * q.by;
    if (q.mode === 'angle') assert.ok(angClose(p.answer, angleAcos(rx, ry)));
    else assert.ok(close(p.answer, Math.sqrt(rx * rx + ry * ry)));
  },
  'dot-product': (p) => {
    const q = p.params;
    if (q.mode === 'comp') { // polar path
      const A = Math.hypot(q.ax, q.ay), Bm = Math.hypot(q.bx, q.by);
      const phi = Math.atan2(q.ay, q.ax) - Math.atan2(q.by, q.bx);
      assert.ok(close(p.answer, A * Bm * Math.cos(phi), 1e-9));
    } else if (q.mode === 'polar') { // component path: A on x-axis, B at phi
      assert.ok(close(p.answer, q.A * q.B * Math.cos(q.phi * D2R) * 1 + 0, 1e-12));
      const bx = q.B * Math.cos(q.phi * D2R), by = q.B * Math.sin(q.phi * D2R);
      assert.ok(close(p.answer, q.A * bx + 0 * by, 1e-9));
    } else if (q.mode === 'proj') { // rotate frame by -th, take x-component
      const c = Math.cos(-q.th * D2R), s = Math.sin(-q.th * D2R);
      assert.ok(close(p.answer, q.vx * c - q.vy * s, 1e-9));
    } else { // angle via atan2(cross, dot)
      const cross = q.ax * q.by - q.ay * q.bx, dot = q.ax * q.bx + q.ay * q.by;
      assert.ok(Math.abs(p.answer - Math.abs(Math.atan2(cross, dot)) / D2R) < 1e-7);
    }
    assert.ok(Math.abs(p.answer) > 1e-6);
  },
  'const-velocity': (p) => {
    const q = p.params;
    const dm = q.dUnit === 'km' ? q.dist * 1000 : q.dist;
    const vms = q.vUnit === 'km/h' ? q.v * 1000 / 3600 : q.v;
    assert.ok(close(p.answer, dm / vms, 1e-9));
    assert.ok(p.answer > 0 && p.answer < 1e6);
  },
  'avg-velocity': (p) => {
    const q = p.params; let x = 0, dist = 0, t = 0;
    for (const l of q.legs) { const nx = x + l.dx; dist += Math.abs(nx - x); x = nx; t += l.dt; }
    assert.ok(close(p.answer, (q.mode === 'vel' ? x : dist) / t, 1e-12));
  },
  'inst-velocity': (p) => {
    const [c3, c2, c1, c0] = p.params.c, t = p.params.t;
    const x = s => c3 * s ** 3 + c2 * s ** 2 + c1 * s + c0;
    const h = 1e-4, num = (x(t + h) - x(t - h)) / (2 * h);
    assert.ok(Math.abs(p.answer - num) < 1e-5 * Math.max(1, Math.abs(num)), `${p.answer} vs ${num}`);
  },
  kinematics: (p) => {
    const q = p.params;
    if (q.variant === 'flip') { // simulate the burn-flip-brake profile numerically
      const tf = p.answer; let x = 0, v = 0; const n = 20000, dt = 2 * tf / n;
      for (let i = 0; i < n; i++) { const tm = (i + 0.5) * dt; const acc = tm < tf ? q.a : -q.a; x += v * dt + 0.5 * acc * dt * dt; v += acc * dt; }
      assert.ok(Math.abs(x - q.d) < 1e-6 * q.d && Math.abs(v) < 1e-6 * q.a * tf);
    } else if (q.variant === 'brake') { const t = q.v0 / q.a; assert.ok(close(p.answer, q.v0 * t - 0.5 * q.a * t * t, 1e-9)); }
    else if (q.variant === 'distance') { const vf = q.a * q.t; assert.ok(close(p.answer, vf * q.t / 2, 1e-12)); }
    else { const t = (-q.v0 + Math.sqrt(q.v0 ** 2 + 2 * q.a * q.x)) / q.a; assert.ok(close(p.answer, q.v0 + q.a * t, 1e-9)); }
    assert.ok(p.answer > 0);
  },
  'free-fall': (p) => {
    const q = p.params; const g = q.gUnit === 'ft/s²' ? q.g * 12 * 0.0254 : q.g;
    if (q.variant === 'height') assert.ok(close(p.answer, g * q.t * q.t / 2, 1e-12));
    else {
      const tf = q.variant === 'time' ? p.answer : q.T - p.answer;
      assert.ok(close(0.5 * g * tf * tf, q.h, 1e-9), 'fall height check');
      if (q.variant === 'delay') assert.ok(p.answer > 0);
    }
  },
  'integrate-accel': (p) => {
    const q = p.params;
    const simpson = (f, a, b, n = 200) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; };
    if (q.variant === 'grow') assert.ok(Math.abs(simpson(t => q.a + q.b * t, 0, p.answer) - q.H) < 1e-7 * q.H);
    else if (q.variant === 'vel') assert.ok(close(p.answer, q.v0 + simpson(t => q.a0 + q.j * t, 0, q.T), 1e-9));
    else assert.ok(close(p.answer, simpson(s => simpson(t => q.a0 + q.j * t, 0, s, 20), 0, q.T, 40), 1e-6));
    assert.ok(p.answer > 0);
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
    const k = PROBLEMS.kinematics.generate(r, 2, { variant: 'flip', a: 6, d: 1200 }); CHECKS.kinematics(k);
    const ff = PROBLEMS['free-fall'].generate(r, 2, { variant: 'delay' }); CHECKS['free-fall'](ff);
    const g = PROBLEMS['integrate-accel'].generate(r, 2, { variant: 'grow', targetMin: 12 }); CHECKS['integrate-accel'](g);
    const aim = PROBLEMS['vec-add'].generate(r, 2, { mode: 'aim', turret: { x: 100, y: -50 }, target: { x: -300, y: 200 } }); CHECKS['vec-add'](aim);
    const pr = PROBLEMS['dot-product'].generate(r, 2, { mode: 'proj' }); CHECKS['dot-product'](pr);
  }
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
