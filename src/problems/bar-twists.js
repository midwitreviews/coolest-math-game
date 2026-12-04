// Bar twists (SPEC §4.2): problems built on top of the plain pour lines.
//   Round (Lv 3):   a table of n orders one drink each; pour the whole round into a pitcher that reads L.
//   Shaken (Lv 9):  the card gives the FINISHED drink; shaking adds meltwater, so pour less.
//   Shooter (Lv 5): every layer by mass, poured densest first (the order is graded by the Bar, not here).
// Each line keeps the mastery type of the skill it drills ('unit-volume' or 'density') and adds `twist`.
import { B } from '../balance.js';
import { roundSig } from '../rng.js';
import { M, U, Q, MQ, MU, FR, ANS } from './common.js';
import { fmtVal } from '../format.js';
import { VOL_ML } from './unit-volume.js';
import { generate } from './registry.js';

const fv = x => fmtVal(x, 6);

// A round: `base` is one drink's line (answer in mL). The pitcher wants the table's total in L.
export function roundLine(base, n) {
  const perML = base.answer, totalML = n * perML, answer = totalML / 1000;
  const steps = base.steps.slice(0, -1);
  steps.push(`One drink takes ${MQ(fv(perML), 'mL')}. The table ordered ${n}: ${M(`${n} \\times ${Q(fv(perML), 'mL')} = ${Q(fv(totalML), 'mL')}`)}.`);
  steps.push(`The pitcher reads litres, and ${M(`1\\,${U('L')} = ${Q(1000, 'mL')}`)}: ${M(`${Q(fv(totalML), 'mL')} \\times ${FR(Q(1, 'L'), Q(1000, 'mL'))} = ${Q(fv(answer), 'L')}`)}.`);
  steps.push(ANS(answer, 'L'));
  return {
    type: base.type, twist: 'round', prompt: `A table of ${n}: ${base.prompt} Pour all ${n} into the pitcher. How much is that, in ${MU('L')}?`,
    params: { ...base.params, n, perML }, answer, unit: 'L', tol: base.tol, grade: 'rel', steps, display: base.display,
  };
}

// Whole-number percentages, multiples of `step`, each at least `min`, summing to 100.
export function splitPercent(rng, k, step = 5, min = 10) {
  for (;;) {
    const w = Array.from({ length: k }, () => rng.float(1, 3));
    const sum = w.reduce((a, x) => a + x, 0);
    const p = w.map(x => Math.max(min, Math.round(x / sum * 100 / step) * step));
    p[p.length - 1] += 100 - p.reduce((a, x) => a + x, 0);
    if (p.every(x => x >= min)) return p;
  }
}

// A shaken drink: lines are [{ ing, name }]. The finished drink is V (in `unit`), split by percent.
// Shaking adds meltFrac × what you poured, so poured total P = V / (1 + meltFrac), and line i = pct_i × P.
export function shakenLines(rng, defs, units, { budgetMl, melt = B.bar.meltFrac } = {}) {
  const pool = units.filter(u => ['mL', 'cL', 'L'].includes(u));
  const unit = rng.pick(pool.length ? pool : ['cL']);
  const targetV = rng.float(0.55, 1) * budgetMl * (1 + melt) * 0.98;
  const V = roundSig(targetV / VOL_ML[unit], 2), Vml = V * VOL_ML[unit];
  const P = Vml / (1 + melt);
  const pcts = splitPercent(rng, defs.length);
  return defs.map((d, i) => {
    const answer = pcts[i] / 100 * P;
    const steps = [];
    if (unit !== 'mL') steps.push(`The finished drink in mL: ${M(`${Q(V, unit)} \\times ${FR(Q(VOL_ML[unit], 'mL'), Q(1, unit))} = ${Q(fv(Vml), 'mL')}`)}.`);
    steps.push(`Shaking adds ${Math.round(melt * 100)}% of what you pour as meltwater, so the finished drink is ${M(`${fmtVal(1 + melt, 4)}\\,P`)}, where ${M('P')} is what you pour: ${M(`P = ${FR(Q(fv(Vml), 'mL'), fmtVal(1 + melt, 4))} = ${Q(fv(P), 'mL')}`)}.`);
    steps.push(`${d.name} is ${pcts[i]}% of what you pour: ${M(`${fmtVal(pcts[i] / 100, 4)} \\times ${Q(fv(P), 'mL')} = ${Q(fv(answer), 'mL')}`)}.`);
    steps.push(ANS(answer, 'mL'));
    return {
      ing: d.ing, name: d.name, poured: 0, grade: null,
      p: { type: 'unit-volume', twist: 'shaken', prompt: `Shaken: the finished drink is ${MQ(V, unit)}, ${pcts[i]}% ${d.name}, and shaking adds ${Math.round(melt * 100)}% meltwater. Pour how many ${MU('mL')} of ${d.name}?`,
        params: { V, unit, pct: pcts[i], melt }, answer, unit: 'mL', tol: B.bar.tol, grade: 'rel', steps, display: `${pcts[i]}% ${d.name}` },
    };
  });
}

// A layered shooter: `layers` = [{ ing, name, rho }] (rho in g/mL), each given by mass. Shuffled for the card.
export function shooterLines(rng, layers, { ml, rhoUnits }) {
  const lines = layers.map(d => {
    const p = generate('density', rng, 1, { mode: 'm2v', substance: { name: d.name, rho: d.rho }, rhoUnit: rng.pick(rhoUnits), massUnit: 'g', volUnit: 'mL',
      targetVolML: rng.float(ml[0], ml[1]) });
    p.tol = B.bar.tol; p.twist = 'shooter';
    return { ing: d.ing, name: d.name, rho: d.rho, p, poured: 0, grade: null };
  });
  return rng.shuffle(lines);
}
// A density written on a card, in g/mL (for comparing layers).
export function rhoGml(params) { return params.rhoUnit === 'kg/m³' ? params.rho / 1000 : params.rho; }
