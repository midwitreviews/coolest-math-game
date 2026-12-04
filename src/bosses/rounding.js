// The Rounding Error: OpenStax 1.6 significant figures and uncertainty (#67–79, #82–87), plus rates.
import { M, Q, MQ, MU, FR, tn, w, rnd, num, sig, fields } from './common.js';
import { countSigFigs } from '../systems/grading.js';

// x as a string with exactly sf significant figures ("7.6e7", "22.9", "1.00e2").
export function sigStr(x, sf) {
  let s = x.toPrecision(sf).replace('e+', 'e');
  if (countSigFigs(s) !== sf) { const [m, e] = x.toExponential(sf - 1).split('e'); s = `${m}e${Number(e)}`; }
  return s;
}
// true when x sits on a rounding tie at sf significant figures (avoid: textbooks disagree on ties)
function nearTie(x, sf) {
  const mag = Math.floor(Math.log10(Math.abs(x)));
  const y = Math.abs(x) * Math.pow(10, sf - 1 - mag);
  return Math.abs(y - Math.floor(y) - 0.5) < 1e-6;
}
const decimalsOf = s => (s.includes('.') ? s.split('.')[1].length : 0);
const pct = x => `${w(x * 100)}\\,\\%`;
// Uncertainty answers: within 20% of the exact sum-of-percents value, or that value rounded to 1 figure.
const uncField = (u, label = '±') => ({ label, answer: u, tol: 0.2, alts: [rnd(u, 1)] });

export default [
  {
    id: 'rounding.rate', title: 'Rate and its uncertainty', openstax: 'problem 76',
    generate(rng) {
      const heart = rng.chance(0.5);
      let n, dn, t, dt, per, what, perUnit;
      if (heart) { n = rng.int(30, 55); dn = 1; t = 30.0; dt = 0.5; per = 60; what = 'beats'; perUnit = 'beats/min'; }
      else { n = rng.int(25, 70); dn = rng.pick([1, 2]); t = rng.int(20, 45); dt = 0.5; per = 60; what = 'pours'; perUnit = 'pours/h'; }
      const rate = n / t * per;
      const fr = dn / n + dt / t;
      const u = rate * fr;
      const tStr = t.toFixed(1);
      const intro = heart
        ? `The Rounding Error claims the medic's records are too precise. Check one yourself: you count ${M(`${n} \\pm ${dn}`)} heartbeats in ${M(`${tStr} \\pm ${dt}\\,\\unit{s}`)}.`
        : `The Rounding Error is auditing the Bar's throughput. You count ${M(`${n} \\pm ${dn}`)} pours in ${M(`${tStr} \\pm ${dt}\\,\\unit{min}`)}.`;
      return {
        intro, params: { n, dn, t, dt, per },
        parts: [fields([{ label: 'rate', answer: rate }, uncField(u)], [
          `Rate: ${M(`${FR(n, tStr)} \\times 60 = ${w(rate)}`)} ${perUnit}.`,
          `Percent uncertainties: count ${M(`${FR(dn, n)} = ${pct(dn / n)}`)}, time ${M(`${FR(dt, tStr)} = ${pct(dt / t)}`)}.`,
          `For a quotient, add the percent uncertainties: ${M(pct(fr))}. ${M(`${pct(fr)} \\times ${w(rate)} = ${w(u)}`)}, so about ${M(`\\pm ${tn(rnd(u, 1))}`)} ${perUnit}.`],
        { q: `What is the rate in ${perUnit}, and its uncertainty (±)?`, unit: perUnit,
          answerText: `${M(`${w(rate)} \\pm ${tn(rnd(u, 1))}`)} ${perUnit}`,
          mistakes: [
            { vals: [rate, rate * dn / n], hint: 'Both measurements are uncertain. For a quotient, add the percent uncertainties of the count and the time.' },
            { vals: [rate, rate * dt / t], hint: 'Both measurements are uncertain. For a quotient, add the percent uncertainties of the count and the time.' },
            { vals: [rate, Math.abs(rate * (dn / n - dt / t))], hint: 'Percent uncertainties add, even when you divide.' },
            { vals: [rate, dn + dt], hint: 'Add the percent (fractional) uncertainties, not the raw ± values.' }].filter(m => Math.abs(m.vals[1] - u) > 0.25 * u) })],
      };
    },
  },
  {
    id: 'rounding.area', title: 'Measured and multiplied', openstax: 'problems 84, 86, 87',
    generate(rng) {
      const kind = rng.pick(['room', 'box', 'piston']);
      if (kind === 'room') {
        const a = rnd(rng.float(2.5, 6), 4), b = rnd(rng.float(2.5, 6), 4), da = 0.005, db = 0.005;
        const A = a * b, fr = da / a + db / b, u = A * fr;
        return {
          intro: `The Rounding Error re-measures your cabin: ${M(`${a.toFixed(3)} \\pm ${da}\\,\\unit{m}`)} by ${M(`${b.toFixed(3)} \\pm ${db}\\,\\unit{m}`)}.`,
          params: { kind, a, b, da, db },
          parts: [fields([{ label: 'area', answer: A }, uncField(u)], [
            `Area: ${M(`${a.toFixed(3)} \\times ${b.toFixed(3)} = ${w(A)}\\,\\unit{m²}`)}.`,
            `Percent uncertainties add for a product: ${M(`${FR(da, a.toFixed(3))} + ${FR(db, b.toFixed(3))} = ${pct(fr)}`)}.`,
            `${M(`${pct(fr)} \\times ${w(A)} = ${w(u)}\\,\\unit{m²}`)}.`],
          { q: `What is the floor area, in ${MU('m²')}, and its uncertainty (±)?`, unit: 'm²',
            answerText: `${M(`${w(A)} \\pm ${tn(rnd(u, 1))}\\,\\unit{m²}`)}`,
            mistakes: [{ vals: [A, da * db], hint: 'Don\'t multiply the uncertainties. For a product, add the percent uncertainties.' },
              { vals: [A, da + db], hint: 'Add the percent uncertainties, not the raw ± values (they are in m, the area is in m²).' }].filter(m => Math.abs(m.vals[1] - u) > 0.25 * u) })],
        };
      }
      if (kind === 'box') {
        const s = [rnd(rng.float(1.5, 4), 3), rnd(rng.float(1.5, 4), 3), rnd(rng.float(1.5, 4), 2)];
        const ds = [0.1, 0.02, 0.1];
        const V = s[0] * s[1] * s[2], fr = ds[0] / s[0] + ds[1] / s[1] + ds[2] / s[2], u = V * fr;
        const shown = [s[0].toFixed(2), s[1].toFixed(2), s[2].toFixed(1)];
        return {
          intro: `A suspicious sugar cube from the Bar measures ${shown.map((x, i) => M(`${x} \\pm ${ds[i]}\\,\\unit{cm}`)).join(', ')}.`,
          params: { kind, s, ds },
          parts: [fields([{ label: 'volume', answer: V }, uncField(u)], [
            `Volume: ${M(`${shown.join(' \\times ')} = ${w(V)}\\,\\unit{cm³}`)}.`,
            `Add the percent uncertainties: ${M(shown.map((x, i) => FR(ds[i], x)).join(' + ') + ` = ${pct(fr)}`)}.`,
            `${M(`${pct(fr)} \\times ${w(V)} = ${w(u)}\\,\\unit{cm³}`)}.`],
          { q: `What is its volume, in ${MU('cm³')}, and the uncertainty (±)?`, unit: 'cm³',
            answerText: `${M(`${w(V)} \\pm ${tn(rnd(u, 1))}\\,\\unit{cm³}`)}`,
            mistakes: [{ vals: [V, ds[0] + ds[1] + ds[2]], hint: 'Add the percent uncertainties, then turn the total back into cm³.' }].filter(m => Math.abs(m.vals[1] - u) > 0.25 * u) })],
        };
      }
      const d = rnd(rng.float(5, 9.5), 4), L = rnd(rng.float(2, 5), 4), dd = 0.002, dL = 0.001;
      const V = Math.PI * d * d / 4 * L, fr = 2 * dd / d + dL / L, u = V * fr;
      return {
        intro: `An airlock piston, diameter ${M(`${d.toFixed(3)} \\pm ${dd}\\,\\unit{cm}`)}, moves ${M(`${L.toFixed(3)} \\pm ${dL}\\,\\unit{cm}`)} and squeezes the gas in front of it.`,
        params: { kind, d, L, dd, dL },
        parts: [fields([{ label: 'volume', answer: V }, uncField(u)], [
          `Volume swept: ${M(`\\pi \\left(${FR(d.toFixed(3), 2)}\\right)^2 \\times ${L.toFixed(3)} = ${w(V)}\\,\\unit{cm³}`)}.`,
          `${M('d')} is squared, so its percent uncertainty counts twice: ${M(`2 \\times ${FR(dd, d.toFixed(3))} + ${FR(dL, L.toFixed(3))} = ${pct(fr)}`)}.`,
          `${M(`${pct(fr)} \\times ${w(V)} = ${w(u)}\\,\\unit{cm³}`)}.`],
        { q: `By how much does the gas volume drop, in ${MU('cm³')}, and with what uncertainty (±)?`, unit: 'cm³',
          answerText: `${M(`${w(V)} \\pm ${tn(rnd(u, 1))}\\,\\unit{cm³}`)}`,
          mistakes: [
            { vals: [V, V * (dd / d + dL / L)], hint: 'The diameter is squared, so its percent uncertainty counts twice.' },
            { vals: [Math.PI * d * d * L, null], hint: 'The area of a circle is πr², and r is half the diameter.' }].filter(m => m.vals[1] === null || Math.abs(m.vals[1] - u) > 0.25 * u) })],
      };
    },
  },
  {
    id: 'rounding.sigfigs', title: 'Report it properly', openstax: 'problems 70, 77, 79',
    generate(rng) {
      for (;;) {
        const kind = rng.pick(['circle', 'beats', 'sum', 'force']);
        if (kind === 'circle') {
          const dStr = rnd(rng.float(1.2, 9.8), 4).toFixed(3), d = Number(dStr);
          const A = Math.PI * d * d / 4;
          if (nearTie(A, 4)) continue;
          const ans = sigStr(A, 4);
          return { intro: `The Rounding Error demands the area of a sensor lens ${MQ(dStr, 'cm')} across, reported with the correct number of significant figures.`, params: { kind, d: dStr },
            parts: [sig(ans, 4, 'cm²', [`${M(`A = \\pi \\left(${FR('d', 2)}\\right)^2 = \\pi \\left(${FR(dStr, 2)}\\right)^2 = ${tn(A.toPrecision(8))}\\,\\unit{cm²}`)}.`,
              `${dStr} has 4 significant figures (π is exact enough), so keep 4.`],
            { q: `What is the area, in ${MU('cm²')}?`, mistakes: [{ v: Math.PI * d * d, hint: 'Use the radius: A = πr² with r = d/2.' }] })] };
        }
        if (kind === 'beats') {
          const rate = rng.pick(['62.0', '68.5', '72.0', '75.5', '80.0', '84.5']);
          const sfY = rng.int(2, 4);
          const yrs = (rng.int(10, 90) / 10).toFixed(sfY - 1);
          const raw = Number(rate) * 60 * 24 * 365.25 * Number(yrs);
          const sf = Math.min(3, sfY);
          if (nearTie(raw, sf)) continue;
          const ans = sigStr(raw, sf);
          return { intro: `A medic's heart monitor averages ${M(`${rate}\\,\\text{beats/min}`)}. How many beats is that in ${M(`${yrs}\\,\\text{years}`)}? Use ${M('1\\,\\text{yr} = 365.25\\,\\text{days}')} (exact), and report with the correct significant figures.`,
            params: { kind, rate, yrs },
            parts: [sig(ans, sf, 'beats', [`${M(`${rate} \\times 60 \\times 24 \\times 365.25 \\times ${yrs} = ${tn(raw.toPrecision(7).replace('e+', 'e'))}`)}.`,
              `${rate} has 3 significant figures and ${yrs} has ${sfY}; the conversion factors are exact. Keep ${sf}.`],
            { q: 'How many beats? (Scientific notation like 7.6e7 is fine.)' })] };
        }
        if (kind === 'sum') {
          const ds = rng.shuffle([rng.int(0, 1), 2, 3]);
          const vals = ds.map(dp => (rng.float(0.3, 40)).toFixed(dp));
          const dp = Math.min(...ds);
          const raw = vals.reduce((s, v) => s + Number(v), 0);
          const scaled = raw * Math.pow(10, dp);
          if (Math.abs(scaled - Math.floor(scaled) - 0.5) < 1e-6) continue;
          const ansStr = (Math.round(scaled) / Math.pow(10, dp)).toFixed(dp);
          if (dp === 0 && /0$/.test(ansStr)) continue;
          if (vals.some(v => decimalsOf(v) === 0 && /0$/.test(v))) continue;
          const sf = countSigFigs(ansStr);
          return { intro: `Three bags of synthflour go on the cargo scale's log: ${vals.map(v => MQ(v, 'kg')).join(', ')}. Report the total mass with the correct significant figures.`,
            params: { kind, vals },
            parts: [sig(ansStr, sf, 'kg', [`${M(`${vals.join(' + ')} = ${tn(Number(raw.toFixed(6)))}`)}.`,
              `When adding, keep the fewest decimal places of any term: ${dp}.`],
            { q: `What is the total mass, in ${MU('kg')}?` })] };
        }
        const m = rng.int(12, 95);
        if (m % 10 === 0) continue;
        const a = rnd(rng.float(0.0105, 0.0995), 3);
        const raw = m * a;
        if (nearTie(raw, 2)) continue;
        const ans = sigStr(raw, 2);
        return { intro: `A ${MQ(m, 'kg')} cargo sled accelerates at ${MQ(a, 'm/s²')}. Using ${M('F = ma')}, what force acts on it? Report with the correct significant figures.`,
          params: { kind, m, a },
          parts: [sig(ans, 2, 'N', [`${M(`F = ${m}\\,\\unit{kg} \\times ${tn(a)}\\,\\unit{m/s²} = ${tn(Number(raw.toPrecision(8)))}\\,\\unit{N}`)}.`,
            `${m} has 2 significant figures and ${tn(a)} has 3. Keep 2.`],
          { q: `What is the force, in ${MU('N')}?` })] };
      }
    },
  },
  {
    id: 'rounding.percent', title: 'Percent uncertainty', openstax: 'problems 67, 68, 74, 75',
    generate(rng) {
      const kind = rng.pick(['scale', 'tape', 'speedo']);
      if (kind === 'scale') {
        const m = rng.int(45, 120), p = rng.pick([2, 3, 4, 5]);
        const answer = m * p / 100;
        return { intro: `The medical bay scale reads ${MQ(m, 'kg')}, and its manual says it has a ${p}% uncertainty.`, params: { kind, m, p },
          parts: [num(answer, 'kg', [`${M(`${p}\\,\\% \\times ${m}\\,\\unit{kg} = ${FR(p, 100)} \\times ${m} = ${w(answer)}\\,\\unit{kg}`)}.`],
          { q: `What is the uncertainty of that reading, in ${MU('kg')}?`, tol: 0.05, alts: [rnd(answer, 2)],
            mistakes: [{ v: m / p, hint: 'p% of a value means (p/100) × the value.' }, { v: m * p, hint: 'Remember the /100 in a percentage.' }] })] };
      }
      if (kind === 'tape') {
        const off = rng.pick([0.20, 0.25, 0.40, 0.50, 0.75, 1.0]), L = rng.pick([10, 15, 20, 25, 30, 50]);
        const answer = off / (L * 100) * 100;
        return { intro: `A measuring tape from the salvage bin is off by ${MQ(off.toFixed(2), 'cm')} over its full length of ${MQ(L, 'm')}.`, params: { kind, off, L },
          parts: [num(answer, '%', [`Same units: ${M(`${L}\\,\\unit{m} = ${L * 100}\\,\\unit{cm}`)}.`, `${M(`${FR(off.toFixed(2), L * 100)} \\times 100\\,\\% = ${w(answer)}\\,\\%`)}.`],
          { q: 'What is its percent uncertainty?', tol: 0.02, mistakes: [
            { v: off / L * 100, hint: 'Put both lengths in the same unit before dividing: 1 m = 100 cm.' },
            { v: off / (L * 100), hint: 'That is the fraction. Multiply by 100 for a percent.' }] })] };
      }
      const v = rng.pick([80, 90, 100, 120]), dv = rng.pick([1.5, 2.0, 2.5, 3.0]), v2 = rng.pick([40, 50, 60, 70]);
      const answer = dv / v * v2;
      return { intro: `A cargo cart's speedometer reads ${MQ(v, 'km/h')} with an uncertainty of ${MQ(dv.toFixed(1), 'km/h')}.`, params: { kind, v, dv, v2 },
        parts: [num(answer, 'km/h', [`Percent uncertainty: ${M(`${FR(dv.toFixed(1), v)} = ${pct(dv / v)}`)}.`,
          `At ${MQ(v2, 'km/h')}: ${M(`${pct(dv / v)} \\times ${v2} = ${w(answer)}\\,\\unit{km/h}`)}.`],
        { q: `If the percent uncertainty stays the same, what is the uncertainty (±) when it reads ${MQ(v2, 'km/h')}?`, tol: 0.05, alts: [rnd(answer, 2)],
          mistakes: [{ v: dv, hint: 'The percent stays the same, so the ± in km/h changes with the reading.' }, { v: dv / v * 100, hint: 'That is the percent. Apply it to the new reading.' }] })] };
    },
  },
];
