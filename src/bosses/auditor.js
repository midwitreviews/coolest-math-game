// The Pedantic Auditor: OpenStax 1.4 dimensional analysis (#50–55, #80, #81, #88a).
import { B } from '../balance.js';
import { M, tn, D, deq, dimTex, siTex, pickN, fields, pick } from './common.js';

const L1 = D(0, 1, 0), L2 = D(0, 2, 0), L3 = D(0, 3, 0);
const V_ = D(0, 1, -1), A_ = D(0, 1, -2), T1 = D(0, 0, 1);
// Equations: lhs dimension, and the dimension of every term on the right.
const GEO = {
  given: `${M('A')} is an area, ${M('V')} a volume, and ${M('r, h, b, d')} are lengths`,
  pool: [
    ['V = \\pi r^2 h', L3, [L3]], ['A = 2\\pi r^2 + 2\\pi r h', L2, [L2, L2]], ['V = 0.5\\,b h', L3, [L2]],
    ['V = \\pi d^2', L3, [L2]], ['V = \\frac{\\pi d^3}{6}', L3, [L3]], ['A = 4\\pi r^2', L2, [L2]], ['A = \\pi r^3', L2, [L3]],
    ['V = \\frac{4}{3}\\pi r^2', L3, [L2]], ['A = \\frac{1}{2} b h', L2, [L2]], ['V = A h + \\pi r^2', L3, [L3, L2]],
    ['A = \\pi r^2 + 2 r h', L2, [L2, L2]], ['V = \\frac{1}{3} A h', L3, [L3]], ['A = \\frac{V}{h} + b', L2, [L2, L1]],
  ],
};
const KIN = {
  given: `${M('[s] = \\text{L}')}, ${M('[v] = \\text{L}\\,\\text{T}^{-1}')}, ${M('[a] = \\text{L}\\,\\text{T}^{-2}')} and ${M('[t] = \\text{T}')}`,
  pool: [
    ['v^2 = 2 a s', D(0, 2, -2), [D(0, 2, -2)]], ['s = v t^2 + 0.5\\,a t^2', L1, [D(0, 1, 1), L1]], ['v = \\frac{s}{t}', V_, [V_]],
    ['a = \\frac{v}{t}', A_, [A_]], ['s = v t + \\frac{1}{2} a t^2', L1, [L1, L1]], ['v = a t^2', V_, [L1]], ['a = \\frac{v^2}{s}', A_, [A_]],
    ['t = \\frac{v}{a}', T1, [T1]], ['s = a t', L1, [V_]], ['v = \\sqrt{2 a s}', V_, [V_]], ['v = \\frac{a}{t}', V_, [D(0, 1, -3)]],
    ['a t = v + \\frac{s}{t}', V_, [V_, V_]], ['s = \\frac{v^2}{a} + v t', L1, [L1, L1]], ['t^2 = \\frac{2 s}{a}', D(0, 0, 2), [D(0, 0, 2)]], ['v = s t', V_, [D(0, 1, 1)]],
  ],
};
const show = d => M(dimTex(d).replace(/([MLT])/g, '\\text{$1}'));

// Left-hand-side dimensions (OpenStax 52, 53, 54).
const LHS = [
  { set: 'mech', tex: 'F = m a', ask: 'F', d: D(1, 1, -2) }, { set: 'mech', tex: 'K = \\frac{1}{2} m v^2', ask: 'K', d: D(1, 2, -2) },
  { set: 'mech', tex: 'p = m v', ask: 'p', d: D(1, 1, -1) }, { set: 'mech', tex: 'W = m a s', ask: 'W', d: D(1, 2, -2) },
  { set: 'mech', tex: 'L = m v r', ask: 'L', d: D(1, 2, -1) }, { set: 'mech', tex: 'P = m a v', ask: 'P', d: D(1, 2, -3) },
  { set: 'mech', tex: 'I = m r^2', ask: 'I', d: D(1, 2, 0) }, { set: 'mech', tex: 'J = m a t', ask: 'J', d: D(1, 1, -1) },
  { set: 'calc', tex: 'X = \\int v\\,dt', ask: 'X', d: L1 }, { set: 'calc', tex: 'X = \\int a\\,dt', ask: 'X', d: V_ },
  { set: 'calc', tex: 'X = \\frac{da}{dt}', ask: 'X', d: D(0, 1, -3) }, { set: 'flow', tex: 'X = \\frac{dV}{dt}', ask: 'X', d: D(0, 3, -1) },
  { set: 'flow', tex: 'X = \\int \\rho\\,dV', ask: 'X', d: D(1, 0, 0) }, { set: 'flow', tex: 'X = \\rho\\,\\frac{dV}{dt}', ask: 'X', d: D(1, 0, -1) },
];
const GIVEN = {
  mech: `${M('[m] = \\text{M}')}, ${M('[s] = [r] = \\text{L}')}, ${M('[v] = \\text{L}\\,\\text{T}^{-1}')}, ${M('[a] = \\text{L}\\,\\text{T}^{-2}')}, ${M('[t] = \\text{T}')}`,
  calc: `${M('s')} is a length and ${M('t')} a time; ${M('v = ds/dt')} and ${M('a = dv/dt')}`,
  flow: `${M('[V] = \\text{L}^{3}')}, ${M('[\\rho] = \\text{M}\\,\\text{L}^{-3}')}, ${M('[t] = \\text{T}')}`,
};
const DIM_HINTS = [
  'Count the masses: each m (or ρ) brings one M.',
  'Count the lengths: v and a each bring one L, an area L², a volume L³, ρ brings L⁻³.',
  'Check the time exponent: v brings T⁻¹, a brings T⁻², d/dt divides by T and ∫ … dt multiplies by T.',
];

// SI units of a constant (OpenStax 80, 81).
const UNITS_K = [
  { memo: 'a tray\'s water use is', tex: 'W = k A t', where: `${M('W')} in ${M('\\unit{m³}')}, ${M('A')} in ${M('\\unit{m²}')} and ${M('t')} in ${M('\\unit{s}')}`, ask: 'k', e: { kg: 0, m: 1, s: -1 } },
  { memo: 'a tank level follows', tex: 'y = m t + b', where: `${M('y')} a length in ${M('\\unit{m}')} and ${M('t')} a time in ${M('\\unit{s}')}`, ask: 'm', e: { kg: 0, m: 1, s: -1 } },
  { memo: 'a tank level follows', tex: 'y = m t + b', where: `${M('y')} a length in ${M('\\unit{m}')} and ${M('t')} a time in ${M('\\unit{s}')}`, ask: 'b', e: { kg: 0, m: 1, s: 0 } },
  { memo: 'a cargo sled\'s position is', tex: 's = s_0 + v_0 t + \\frac{a_0 t^2}{2} + \\frac{j_0 t^3}{6} + \\frac{S_0 t^4}{24}', where: `${M('s')} in ${M('\\unit{m}')} and ${M('t')} in ${M('\\unit{s}')}`, ask: 'j_0', e: { kg: 0, m: 1, s: -3 } },
  { memo: 'a cargo sled\'s position is', tex: 's = s_0 + v_0 t + \\frac{a_0 t^2}{2} + \\frac{j_0 t^3}{6} + \\frac{S_0 t^4}{24}', where: `${M('s')} in ${M('\\unit{m}')} and ${M('t')} in ${M('\\unit{s}')}`, ask: 'S_0', e: { kg: 0, m: 1, s: -4 } },
  { memo: 'the drag on a cargo pod is', tex: 'F = k v^2', where: `${M('F')} in ${M('\\unit{kg}\\,\\unit{m}/\\unit{s}^{2}')} and ${M('v')} in ${M('\\unit{m/s}')}`, ask: 'k', e: { kg: 1, m: -1, s: 0 } },
  { memo: 'a docking spring pushes with', tex: 'F = k x', where: `${M('F')} in ${M('\\unit{kg}\\,\\unit{m}/\\unit{s}^{2}')} and ${M('x')} in ${M('\\unit{m}')}`, ask: 'k', e: { kg: 1, m: 0, s: -2 } },
  { memo: 'a fan\'s power is', tex: 'P = k v^3', where: `${M('P')} in ${M('\\unit{kg}\\,\\unit{m}^{2}/\\unit{s}^{3}')} and ${M('v')} in ${M('\\unit{m/s}')}`, ask: 'k', e: { kg: 1, m: -1, s: 0 } },
  { memo: 'a vent\'s air flow is', tex: 'Q = k A', where: `${M('Q')} in ${M('\\unit{m³}/\\unit{s}')} and ${M('A')} in ${M('\\unit{m²}')}`, ask: 'k', e: { kg: 0, m: 1, s: -1 } },
];

// Find the exponents (OpenStax 88a). vars: [name, dimension]; answers checked by an independent solver in the tests.
const EXPONENTS = [
  { story: 'The reactor vent blew a bubble of hot gas. The safety model says its radius grows as', tex: 'r = k\\,E^{a} \\rho^{b} t^{c}', lhs: ['r', L1],
    vars: [['E', D(1, 2, -2), 'energy'], ['\\rho', D(1, -3, 0), 'air density'], ['t', T1, 'time']], ans: [1 / 5, -1 / 5, 2 / 5] },
  { story: 'The Gala chandelier swings. A memo claims its period is', tex: 'T = k\\,L^{a} g^{b} m^{c}', lhs: ['T', T1],
    vars: [['L', L1, 'length'], ['g', A_, 'acceleration'], ['m', D(1, 0, 0), 'mass']], ans: [1 / 2, -1 / 2, 0] },
  { story: 'A tight cable twangs. The memo says the wave speed on it is', tex: 'v = k\\,F^{a} \\mu^{b}', lhs: ['v', V_],
    vars: [['F', D(1, 1, -2), 'force'], ['\\mu', D(1, -1, 0), 'mass per length']], ans: [1 / 2, -1 / 2] },
  { story: 'A relay satellite orbits the station\'s planet. Its period is claimed to be', tex: 'T = k\\,r^{a} (GM)^{b}', lhs: ['T', T1],
    vars: [['r', L1, 'orbit radius'], ['GM', D(0, 3, -2), 'gravity strength']], ans: [3 / 2, -1 / 2] },
  { story: 'A cargo pod falls through a gas giant\'s air. Its top speed is claimed to be', tex: 'v = k\\,F^{a} \\rho^{b} A^{c}', lhs: ['v', V_],
    vars: [['F', D(1, 1, -2), 'weight'], ['\\rho', D(1, -3, 0), 'air density'], ['A', L2, 'area']], ans: [1 / 2, -1 / 2, -1 / 2] },
  { story: 'A dropped wrench in the spin ring takes a time', tex: 't = k\\,h^{a} g^{b}', lhs: ['t', T1],
    vars: [['h', L1, 'height'], ['g', A_, 'acceleration']], ans: [1 / 2, -1 / 2] },
  { story: 'A docking clamp bounces on its spring with period', tex: 'T = k\\,m^{a} \\kappa^{b}', lhs: ['T', T1],
    vars: [['m', D(1, 0, 0), 'mass'], ['\\kappa', D(1, 0, -2), 'spring stiffness']], ans: [1 / 2, -1 / 2] },
];
const FRAC = { 0.2: '1/5', '-0.2': '−1/5', 0.4: '2/5', 0.5: '1/2', '-0.5': '−1/2', 1.5: '3/2', 0: '0' };

export default [
  {
    id: 'auditor.consistent', title: 'Which formulas pass?', openstax: 'problems 50, 51',
    generate(rng) {
      const set = rng.pick([GEO, KIN]);
      let eqs;
      do { eqs = pickN(rng, set.pool, 5); } while (eqs.every(e => e[2].every(t => deq(t, e[1]))) || eqs.every(e => !e[2].every(t => deq(t, e[1]))));
      const options = eqs.map(([tex, lhs, terms]) => {
        const ok = terms.every(t => deq(t, lhs));
        const why = ok ? `${M(tex)}: every term is ${show(lhs)}, so it is consistent.`
          : `${M(tex)}: the left side is ${show(lhs)} but the right side has ${terms.map(show).join(' + ')}, so it is not consistent.`;
        return { tex, ok, why };
      });
      return {
        intro: `The auditor has red-penned the station handbook. In every formula below, ${set.given}. Constants like ${M('\\pi')} and ${M('\\frac{1}{2}')} have no dimension.`,
        params: { eqs: eqs.map(e => e[0]), set: set === GEO ? 'geo' : 'kin' },
        parts: [pick(options, ['A formula is dimensionally consistent when every term on both sides has the same dimension.', ...options.map(o => o.why)],
          { q: 'Tick every formula that is dimensionally consistent.' })],
      };
    },
  },
  {
    id: 'auditor.dims', title: 'Dimensions of the left side', openstax: 'problems 52, 53, 54',
    generate(rng) {
      const e = rng.pick(LHS);
      return {
        intro: `The auditor wants the dimension of ${M(e.ask)} in ${M(e.tex)}, assuming the formula is dimensionally consistent. Here ${GIVEN[e.set]}.`,
        params: { tex: e.tex, d: e.d },
        parts: [fields([{ label: 'M', answer: e.d.M, tolAbs: 0.01 }, { label: 'L', answer: e.d.L, tolAbs: 0.01 }, { label: 'T', answer: e.d.T, tolAbs: 0.01 }],
          [`Replace each symbol on the right by its dimension and multiply, adding exponents.`,
            ...(e.set === 'calc' || e.set === 'flow' ? ['A derivative d/dt divides by the dimension of t; an integral ∫ … dt multiplies by it.'] : []),
            `So ${M(`[${e.ask}] = ${dimTex(e.d).replace(/([MLT])/g, '\\text{$1}')}`)}.`],
          { q: `Enter the exponents of M, L and T in ${M(`[${e.ask}]`)} (0 if it doesn't appear).`, layout: 'dims', fieldHints: DIM_HINTS, maxTries: B.boss.maxTriesGuessable,
            answerText: show(e.d) })],
      };
    },
  },
  {
    id: 'auditor.units', title: 'Units of the constant', openstax: 'problems 80, 81',
    generate(rng) {
      const e = rng.pick(UNITS_K);
      return {
        intro: `An auditor's memo says ${e.memo} ${M(e.tex)}, with ${e.where}. The memo is rejected because nobody wrote down the units of ${M(e.ask)}.`,
        params: { tex: e.tex, ask: e.ask, e: e.e },
        parts: [fields([{ label: 'kg', answer: e.e.kg, tolAbs: 0.01 }, { label: 'm', answer: e.e.m, tolAbs: 0.01 }, { label: 's', answer: e.e.s, tolAbs: 0.01 }],
          ['Every term in a sum has the same units as the left side. Write the units of the term that contains the constant, then solve for the constant\'s units.',
            `So ${M(e.ask)} is in ${M(siTex(e.e))}.`],
          { q: `Enter the exponents of kg, m and s in the units of ${M(e.ask)} (0 if it doesn't appear).`, layout: 'dims', maxTries: B.boss.maxTriesGuessable,
            fieldHints: ['Count the kilograms on each side.', 'Count the metres on each side.', 'Count the seconds: a t² term needs s⁻² in front of it to come out as metres.'],
            answerText: M(siTex(e.e)) })],
      };
    },
  },
  {
    id: 'auditor.exponents', title: 'Find the exponents', openstax: 'problem 88(a)',
    generate(rng) {
      const e = rng.pick(EXPONENTS);
      const letters = ['a', 'b', 'c'].slice(0, e.vars.length);
      return {
        intro: `${e.story} ${M(e.tex)}, where ${M('k')} is a dimensionless number, ${M(e.lhs[0])} has dimension ${show(e.lhs[1])}, and ${e.vars.map(([n, d, what]) => `${M(n)} (${what}) has ${show(d)}`).join(', ')}.`,
        params: { tex: e.tex, lhs: e.lhs[1], vars: e.vars.map(v => v[1]) },
        parts: [fields(letters.map((l, i) => ({ label: l, answer: e.ans[i], tolAbs: 0.01 })),
          [`Write the dimension equation: ${M(`${dimTex(e.lhs[1]).replace(/([MLT])/g, '\\text{$1}')} = ${e.vars.map(([, d], i) => `(${dimTex(d).replace(/([MLT])/g, '\\text{$1}')})^{${letters[i]}}`).join('')}`)}.`,
            'Match the exponents of M, L and T on both sides: that gives one equation each. Solve them together.',
            `${letters.map((l, i) => `${M(`${l} = ${FRAC[e.ans[i]] ?? tn(e.ans[i])}`)}`).join(', ')}.`],
          { q: `Find the exponents. Fractions like 1/5 or decimals like 0.2 are both fine.`,
            fieldHints: letters.map(() => 'Write the dimensions of each factor, then match the M, L and T exponents on both sides one at a time.'),
            answerText: letters.map((l, i) => `${M(`${l} = ${FRAC[e.ans[i]] ?? tn(e.ans[i])}`)}`).join(', ') })],
      };
    },
  },
];
export { GEO, KIN, LHS, UNITS_K, EXPONENTS };
