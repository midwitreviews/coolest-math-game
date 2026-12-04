// Boss word-problem templates (SPEC §7, §13.4): 500 seeded problems per template, every answer rechecked
// by an independent path from the problem's params, mistakes never accepted, text and units sane.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../src/rng.js';
import { TEMPLATES, ALL_TEMPLATES, generateBossProblem } from '../src/bosses/index.js';
import { gradePart, within, correctInput, parseNum } from '../src/systems/bossgrade.js';
import { BOSSES } from '../src/content/bosses.js';
import { toHTML, plain, unitsIn } from '../src/tex.js';
import { unitKeys, UNITS } from '../src/content/units.js';
import { countSigFigs } from '../src/systems/grading.js';

const N = 500;
const close = (a, b, rel = 1e-9) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-300);
const same = (a, b, msg) => assert.ok(close(a, b, 1e-6), `${msg}: game ${a} vs check ${b}`);
// Independently typed constants.
const POW = { P: 1e15, T: 1e12, G: 1e9, M: 1e6, k: 1e3, '': 1, c: 1e-2, m: 1e-3, 'μ': 1e-6, n: 1e-9, p: 1e-12, f: 1e-15 };
const FT3_CM3 = 30.48 ** 3;                  // 28316.846592 cm³ per ft³
const YEAR_S = 365.25 * 24 * 3600;
const sfRound = (x, sf) => Number(x.toPrecision(sf));
const decimals = s => (s.includes('.') ? s.split('.')[1].length : 0);
const sfOfStr = s => countSigFigs(s);

// ---- dimensional analysis, re-typed by hand -------------------------------------------
const CONSISTENT = {
  'V = \\pi r^2 h': true, 'A = 2\\pi r^2 + 2\\pi r h': true, 'V = 0.5\\,b h': false, 'V = \\pi d^2': false,
  'V = \\frac{\\pi d^3}{6}': true, 'A = 4\\pi r^2': true, 'A = \\pi r^3': false, 'V = \\frac{4}{3}\\pi r^2': false,
  'A = \\frac{1}{2} b h': true, 'V = A h + \\pi r^2': false, 'A = \\pi r^2 + 2 r h': true, 'V = \\frac{1}{3} A h': true,
  'A = \\frac{V}{h} + b': false,
  'v^2 = 2 a s': true, 's = v t^2 + 0.5\\,a t^2': false, 'v = \\frac{s}{t}': true, 'a = \\frac{v}{t}': true,
  's = v t + \\frac{1}{2} a t^2': true, 'v = a t^2': false, 'a = \\frac{v^2}{s}': true, 't = \\frac{v}{a}': true,
  's = a t': false, 'v = \\sqrt{2 a s}': true, 'v = \\frac{a}{t}': false, 'a t = v + \\frac{s}{t}': true,
  's = \\frac{v^2}{a} + v t': true, 't^2 = \\frac{2 s}{a}': true, 'v = s t': false,
};
const LHS_DIMS = { // [M, L, T]
  'F = m a': [1, 1, -2], 'K = \\frac{1}{2} m v^2': [1, 2, -2], 'p = m v': [1, 1, -1], 'W = m a s': [1, 2, -2],
  'L = m v r': [1, 2, -1], 'P = m a v': [1, 2, -3], 'I = m r^2': [1, 2, 0], 'J = m a t': [1, 1, -1],
  'X = \\int v\\,dt': [0, 1, 0], 'X = \\int a\\,dt': [0, 1, -1], 'X = \\frac{da}{dt}': [0, 1, -3],
  'X = \\frac{dV}{dt}': [0, 3, -1], 'X = \\int \\rho\\,dV': [1, 0, 0], 'X = \\rho\\,\\frac{dV}{dt}': [1, 0, -1],
};
const K_UNITS = { // [kg, m, s]
  'W = k A t|k': [0, 1, -1], 'y = m t + b|m': [0, 1, -1], 'y = m t + b|b': [0, 1, 0],
  's = s_0 + v_0 t + \\frac{a_0 t^2}{2} + \\frac{j_0 t^3}{6} + \\frac{S_0 t^4}{24}|j_0': [0, 1, -3],
  's = s_0 + v_0 t + \\frac{a_0 t^2}{2} + \\frac{j_0 t^3}{6} + \\frac{S_0 t^4}{24}|S_0': [0, 1, -4],
  'F = k v^2|k': [1, -1, 0], 'F = k x|k': [1, 0, -2], 'P = k v^3|k': [1, -1, 0], 'Q = k A|k': [0, 1, -1],
};
// Solve Σ_j x_j d_j = lhs for exponents x (M, L, T equations) by Gaussian elimination.
function solveExponents(lhs, vars) {
  const rows = ['M', 'L', 'T'].map(k => [...vars.map(v => v[k]), lhs[k]]);
  const n = vars.length; let r = 0;
  for (let c = 0; c < n; c++) {
    const piv = rows.findIndex((row, i) => i >= r && Math.abs(row[c]) > 1e-12);
    if (piv < 0) continue;
    [rows[r], rows[piv]] = [rows[piv], rows[r]];
    for (let i = 0; i < rows.length; i++) if (i !== r) { const f = rows[i][c] / rows[r][c]; rows[i] = rows[i].map((x, j) => x - f * rows[r][j]); }
    r++;
  }
  for (const row of rows) if (row.slice(0, n).every(x => Math.abs(x) < 1e-12)) assert.ok(Math.abs(row[n]) < 1e-12, 'inconsistent exponent system');
  return Array.from({ length: n }, (_, c) => { const row = rows.find(rw => Math.abs(rw[c]) > 1e-12 && rw.slice(0, n).filter(x => Math.abs(x) > 1e-12).length === 1); return row[n] / row[c]; });
}

// ---- independent answers per template --------------------------------------------------
const CHECK = {
  'inspector.to-si': (p, P) => same(P[0].answer, p.v * POW[p.p] * (p.base === 'g' ? 1e-3 : 1), 'to-si'),
  'inspector.prefix': (p, P) => {
    const base = Number(p.shown) * (p.unit === 'kg' ? 1000 : 1);
    same(P[0].answer, base, 'prefix base');
    const pre = P[0].answerUnit.slice(0, P[0].answerUnit.length - p.base.length);
    const n = base / POW[pre];
    assert.ok(n >= 1 && n < 1000, `prefix ${P[0].answerUnit}: ${n}`);
  },
  'inspector.room-left': (p, P, prob) => {
    same(P[0].answer, p.capMl - p.l1 - p.l2 - p.l3, 'room-left');
    assert.ok(P[0].answer > 0);
    assert.ok(prob.intro.includes(`${p.l1 / 10}\\,\\unit{cL}`) && prob.intro.includes(`${p.l3 / 1000}\\,\\unit{L}`), 'shown amounts');
  },
  'inspector.ratio': (p, P) => same(P[0].answer, p.kind === 'bacteria' ? (p.b * 1e-9) / (p.a * 1e-15) : p.d * POW[p.unit[0]] / 3e8 / 60, 'ratio'),
  'smuggler.convert': (p, P) => {
    const exp = { toSI: p.r * 1000, fromSI: p.r / 1000, lbm: p.r * FT3_CM3 / 454, exotic: p.r / 1e12 }[p.kind];
    same(P[0].answer, exp, `convert ${p.kind}`);
  },
  'smuggler.jug': (p, P) => same(P[0].answer, (p.Mk * 1000 - p.jugG) / (p.V * 1000), 'jug'),
  'smuggler.water': (p, P) => {
    const m = p.Mk - p.jug; // kg; V in L: Vw·1.00 + (V − Vw)·1.33 = m
    const Vw = (1.33 * p.V - m) / 0.33;
    same(P[0].answer, Vw / p.V * 100, 'water %');
    assert.ok(P[0].answer > 0 && P[0].answer < 100);
  },
  'smuggler.bar': (p, P) => same(P[0].answer, (p.m * 1000 / p.rho) / (p.a * p.b) * 10, 'bar thickness'),
  'overgrown.vine': (p, P) => same(P[0].answer, (p.H * 100 - p.h) * 10 / p.r / 60, 'vine hours'),
  'overgrown.creep': (p, P) => {
    const exp = { fortnight: p.v * 91.44 * 10 / (14 * 86400), nm: p.v * 1e7 / YEAR_S, myr: p.v * 1e6 / 1e5 }[p.kind];
    same(P[0].answer, exp, `creep ${p.kind}`);
  },
  'overgrown.drum': (p, P) => same(P[0].answer, p.kind === 'drum' ? 2 * Math.PI * p.r * 100 / (p.T * 60) : 2 * Math.PI * p.R / p.T * 3600 / 1.609, `drum ${p.kind}`),
  'overgrown.area': (p, P) => {
    const exp = { bed: p.a * p.b * 3.281 ** 2, tank: p.a * p.b * p.c * FT3_CM3 / 1000, reserve: p.toCm ? p.V * 1e6 : p.V / 1e9 }[p.kind];
    same(P[0].answer, exp, `area ${p.kind}`);
  },
  'auditor.consistent': (p, P) => {
    P[0].options.forEach(o => { assert.ok(o.tex in CONSISTENT, `unknown equation ${o.tex}`); assert.equal(o.ok, CONSISTENT[o.tex], o.tex); });
    assert.ok(P[0].options.some(o => o.ok) && P[0].options.some(o => !o.ok));
  },
  'auditor.dims': (p, P) => { const d = LHS_DIMS[p.tex]; assert.ok(d, p.tex); assert.deepEqual(P[0].fields.map(f => f.answer), d, p.tex); },
  'auditor.units': (p, P) => { const e = K_UNITS[`${p.tex}|${p.ask}`]; assert.ok(e, p.tex); assert.deepEqual(P[0].fields.map(f => f.answer), e, p.tex); },
  'auditor.exponents': (p, P) => {
    const x = solveExponents(p.lhs, p.vars);
    P[0].fields.forEach((f, i) => assert.ok(Math.abs(f.answer - x[i]) < 1e-9, `${p.tex}: ${f.label} ${f.answer} vs ${x[i]}`));
  },
  'requisition.beer': (p, P) => same(P[0].answer, p.N * p.days * 0.3, 'beer'),
  'requisition.air': (p, P) => same(P[0].answer, p.n * { 'crew cabins': 22.5, 'mess halls': 360, 'cargo bays': 6000 }[p.room] * 1.2, 'air'),
  'requisition.molecules': (p, P) => same(P[0].answer, p.m * 0.7 / 0.018 * 6e23 * p.crew, 'molecules'),
  'requisition.heartbeats': (p, P) => same(P[0].answer, 70 * 525600 * p.years * p.crew, 'heartbeats'),
  'requisition.pod': (p, P) => same(P[0].answer, p.crew * 70 / 1000, 'pod'),
  'rounding.rate': (p, P) => {
    const rate = p.n * p.per / p.t;
    same(P[0].fields[0].answer, rate, 'rate');
    same(P[0].fields[1].answer, rate * (p.dn / p.n + p.dt / p.t), 'rate ±');
  },
  'rounding.area': (p, P, prob) => {
    let v, u;
    if (p.kind === 'room') { v = p.a * p.b; u = v * (p.da / p.a + p.db / p.b); assert.ok(prob.intro.includes(p.a.toFixed(3)) && Number(p.a.toFixed(3)) === p.a); }
    else if (p.kind === 'box') { v = p.s[0] * p.s[1] * p.s[2]; u = v * p.s.reduce((t, x, i) => t + p.ds[i] / x, 0); assert.equal(Number(p.s[2].toFixed(1)), p.s[2]); assert.equal(Number(p.s[0].toFixed(2)), p.s[0]); }
    else { v = Math.PI * (p.d / 2) ** 2 * p.L; u = v * (2 * p.dd / p.d + p.dL / p.L); assert.equal(Number(p.d.toFixed(3)), p.d); assert.equal(Number(p.L.toFixed(3)), p.L); }
    same(P[0].fields[0].answer, v, `${p.kind} value`); same(P[0].fields[1].answer, u, `${p.kind} ±`);
  },
  'rounding.sigfigs': (p, P) => {
    const part = P[0];
    let raw, sf;
    if (p.kind === 'circle') { raw = Math.PI * Number(p.d) ** 2 / 4; sf = 4; }
    else if (p.kind === 'beats') { raw = Number(p.rate) * 60 * 24 * 365.25 * Number(p.yrs); sf = Math.min(sfOfStr(p.rate), sfOfStr(p.yrs)); }
    else if (p.kind === 'force') { raw = p.m * p.a; sf = 2; }
    if (p.kind === 'sum') {
      const dp = Math.min(...p.vals.map(decimals));
      const total = p.vals.reduce((t, v) => t + Number(v), 0);
      assert.equal(part.answer, Math.round(total * 10 ** dp) / 10 ** dp, 'sum value'); assert.equal(decimals(part.answerStr.split('e')[0]), dp);
    } else {
      assert.equal(part.answer, sfRound(raw, sf), `${p.kind} value`); assert.equal(part.sigfigs, sf, `${p.kind} sf`);
    }
    assert.equal(countSigFigs(part.answerStr), part.sigfigs, `${part.answerStr} sf`);
  },
  'rounding.percent': (p, P) => same(P[0].answer, { scale: p.m * p.p / 100, tape: p.off / p.L, speedo: p.v2 * p.dv / p.v }[p.kind], `percent ${p.kind}`),
  'gala.punch': (p, P) => {
    const VL = p.guests * Number(p.v) / 1000, m = VL * p.sPct / 100 * 1.33;
    same(P[0].answer, VL, 'punch L'); same(P[1].answer, m, 'syrup kg'); same(P[2].answer, p.dm / m * 100, 'punch %');
    assert.equal(P[3].answer, sfRound(m, 2)); assert.equal(P[3].sigfigs, 2);
  },
  'gala.run': (p, P, prob) => {
    const hh = Math.floor(p.tS / 3600), mm = Math.floor((p.tS % 3600) / 60), ss = p.tS % 60;
    assert.ok(prob.intro.includes(`${mm} min ${ss} s`) && (hh === 0 || prob.intro.includes(`${hh} h`)), 'time shown');
    const pD = p.dD / (p.Dkm * 1000) * 100, pT = 100 / p.tS, v = p.Dkm * 1000 / p.tS;
    same(P[0].answer, pD, 'run %D'); same(P[1].answer, pT, 'run %t'); same(P[2].answer, v, 'run v'); same(P[3].fields[0].answer, v * (pD + pT) / 100, 'run dv');
  },
  'gala.fireworks': (p, P) => {
    const x = solveExponents({ M: 0, L: 1, T: 0 }, [{ M: 1, L: 2, T: -2 }, { M: 1, L: -3, T: 0 }, { M: 0, L: 0, T: 1 }]);
    P[0].fields.forEach((f, i) => assert.ok(Math.abs(f.answer - x[i]) < 1e-9));
    const E = 1.20 * (p.r / 1.03) ** 5 / (p.tms * 1e-3) ** 2;
    same(P[1].answer, E, 'fireworks E'); same(P[2].answer, E / 4.2e9 * 1000, 'fireworks kg TNT');
  },
};
// Units that are counts or rates of counts, not glossary units.
const COUNTS = new Set(['bacteria', 'light-minutes', 'molecules', 'heartbeats', 'beats', 'beats/min', 'pours/h', '']);

function texts(prob) {
  const out = [prob.intro, prob.title];
  for (const pt of prob.parts) out.push(pt.q, pt.answerText, ...pt.steps, ...(pt.mistakes ?? []).map(m => m.hint), ...(pt.fieldHints ?? []), ...(pt.options ?? []).flatMap(o => [`\\(${o.tex}\\)`, o.why]));
  return out.filter(x => x !== undefined && x !== null);
}

test('every boss has 3–5 templates, unique ids, each citing OpenStax problems', () => {
  const ids = new Set();
  for (const b of BOSSES) {
    const list = TEMPLATES[b.id];
    assert.ok(list && list.length >= 3 && list.length <= 5, `${b.id}: ${list?.length} templates`);
    for (const t of list) { assert.ok(!ids.has(t.id)); ids.add(t.id); assert.match(t.openstax, /problem/); assert.ok(CHECK[t.id], `no independent check for ${t.id}`); }
  }
  assert.equal(ids.size, ALL_TEMPLATES.length);
});

for (const [bossId, list] of Object.entries(TEMPLATES)) for (const t of list) {
  test(`boss template ${t.id}: ${N} problems, answers rechecked independently`, () => {
    for (let i = 0; i < N; i++) {
      // every check runs on the problem as it comes back from a save (plain JSON)
      const prob = JSON.parse(JSON.stringify(generateBossProblem(bossId, new RNG(1000 + i * 7919), null, t.id)));
      assert.equal(prob.template, t.id);
      assert.ok(prob.intro && prob.parts.length >= 1);
      if (bossId === 'gala') assert.ok(prob.parts.length >= 3, 'Gala problems chain 3+ parts');
      for (const s of texts(prob)) {
        assert.ok(!/NaN|undefined|Infinity|\[object/.test(s), `${t.id}: bad text "${s}"`);
        assert.doesNotThrow(() => toHTML(s), `${t.id}: TeX "${s}"`);
        assert.ok(!/NaN|undefined/.test(plain(s)));
      }
      for (const part of prob.parts) {
        assert.match(part.steps[part.steps.length - 1], /^Answer: /, `${t.id}: last step states the answer`);
        if ('answer' in part) assert.ok(Number.isFinite(part.answer) && part.answer !== 0, `${t.id}: answer ${part.answer}`);
        for (const f of part.fields ?? []) assert.ok(Number.isFinite(f.answer));
        // the exact answer is accepted
        assert.ok(gradePart(part, correctInput(part), true).correct, `${t.id}: exact answer rejected`);
        // listed mistakes are never accepted, and get their own hint
        for (const m of part.mistakes ?? []) {
          if (part.kind === 'fields') {
            const inp = m.vals.map((v, k) => String(v ?? part.fields[k].answer));
            const g = gradePart(part, inp);
            assert.ok(!g.correct, `${t.id}: mistake accepted ${inp}`); assert.ok(part.mistakes.some(x => x.hint === g.hint), `${t.id}: mistake gets a listed hint`);
          } else if (part.kind === 'qty') {
            assert.ok(!within(m.v, part.answer, {}), `${t.id}: mistake ${m.v} equals answer ${part.answer}`);
          } else {
            assert.ok(!within(m.v, part.answer, part), `${t.id}: mistake ${m.v} is within tolerance of ${part.answer}`);
            const g = gradePart(part, String(m.v));
            assert.ok(!g.correct);
            if (part.kind === 'num') assert.ok(g.hint, `${t.id}: no hint`);
          }
        }
        if (part.kind === 'sig') { assert.equal(countSigFigs(part.answerStr), part.sigfigs); assert.equal(Number(part.answerStr), part.answer); }
        if (part.kind === 'pick') assert.ok(part.options.length >= 4);
        // a far-off answer is rejected
        if (part.kind === 'num' || part.kind === 'log' || part.kind === 'sig') assert.equal(gradePart(part, String(part.answer * 37)).correct, false);
      }
      CHECK[t.id](prob.params, prob.parts, prob);
      // units in the text are explained by the glossary
      for (const s of texts(prob)) for (const u of unitsIn(s)) {
        if (COUNTS.has(u)) continue;
        const ks = unitKeys(u);
        assert.ok(ks && ks.length && ks.every(k => UNITS[k]), `${t.id}: no glossary entry for unit "${u}"`);
      }
    }
  });
}

test('boss grading details: rounding, fractions, prefixes, uncertainty alternates, ticking', () => {
  const p = { kind: 'num', answer: 100, tol: 0.01, alts: [], mistakes: [{ v: 1000, hint: 'H' }] };
  assert.ok(gradePart(p, '100.9').correct); assert.ok(!gradePart(p, '101.2').correct);
  assert.equal(gradePart(p, '1000').hint, 'H'); assert.match(gradePart(p, '7').hint, /units/);
  assert.equal(gradePart(p, '100.05', true).precisionMult, 1.5); assert.equal(gradePart(p, '100.3', true).precisionMult, 1.2);
  assert.equal(gradePart(p, 'abc').valid, false);
  assert.equal(parseNum('1/5'), 0.2); assert.equal(parseNum('-1/2'), -0.5); assert.equal(parseNum('−3/2'), -1.5);
  const f = { kind: 'fields', fields: [{ label: 'a', answer: 0.2, tolAbs: 0.01, alts: [] }, { label: '±', answer: 3.33, tol: 0.2, alts: [3] }], fieldHints: ['A', 'B'], mistakes: [] };
  assert.ok(gradePart(f, ['1/5', '3']).correct); assert.ok(gradePart(f, ['0.2', '2.8']).correct); assert.equal(gradePart(f, ['0.3', '3']).hint, 'A');
  const q = { kind: 'qty', answer: 0.038, units: [{ u: 'mg', f: 1e-3 }, { u: 'g', f: 1 }, { u: 'μg', f: 1e-6 }], answerUnit: 'mg', mistakes: [] };
  assert.ok(gradePart(q, { value: '38', unit: 'mg' }).correct);
  assert.match(gradePart(q, { value: '0.038', unit: 'g' }).hint, /between 1 and 1000/);
  const s = { kind: 'sig', answer: 7.6e7, answerStr: '7.6e7', sigfigs: 2, mistakes: [] };
  assert.ok(gradePart(s, '7.6e7').correct); assert.match(gradePart(s, '7.60e7').hint, /significant/);
  const lg = { kind: 'log', answer: 1000 };
  assert.ok(gradePart(lg, '1900').correct); assert.ok(!gradePart(lg, '2100').correct); assert.match(gradePart(lg, '20000').hint, /factor of 10/);
  const pk = { kind: 'pick', options: [{ tex: 'a', ok: true }, { tex: 'b', ok: false }, { tex: 'c', ok: true }] };
  assert.ok(gradePart(pk, [0, 2]).correct); assert.ok(!gradePart(pk, [0]).correct); assert.ok(!gradePart(pk, [0, 1, 2]).correct);
});
