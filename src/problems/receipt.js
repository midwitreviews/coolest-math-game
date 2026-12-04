// Bar receipts (SPEC §4.2, OpenStax 1.6): the volumes you poured, each read on a measure with its own precision.
// Write the total with the right significant figures: for a sum, keep the fewest decimal places of any reading.
import { OS, M, Q } from './common.js';
import { countSigFigs } from '../systems/grading.js';

export const MEASURES = [
  { name: 'pipette', dp: 2 }, { name: 'jigger', dp: 1 }, { name: 'measuring cup', dp: 0 },
];
const dps = s => (s.includes('.') ? s.split('.')[1].length : 0);

export default {
  id: 'receipt', title: 'Receipts: adding measurements', section: '1.6',
  openstax: OS + '1-6-significant-figures', par: 30,
  // opts.amounts: the poured volumes in mL (one per line); opts.names: the line names.
  generate(rng, difficulty = 1, opts = {}) {
    const amounts = opts.amounts ?? Array.from({ length: rng.int(2, 3) }, () => rng.float(8, 160));
    const names = opts.names ?? amounts.map((_, i) => `line ${i + 1}`);
    for (let attempt = 0; attempt < 60; attempt++) {
      // a different measure for at least two lines, so the rule matters
      let ms = amounts.map(() => rng.pick(MEASURES));
      if (new Set(ms.map(m => m.dp)).size < 2) ms[rng.int(0, ms.length - 1)] = MEASURES[(MEASURES.indexOf(ms[0]) + 1) % MEASURES.length];
      // after a few tries, avoid a whole-number total that ends in 0 (its sig figs would be ambiguous): no measuring cup
      if (attempt > 30) {
        ms = ms.map(m => (m.dp === 0 ? MEASURES[1] : m));
        if (new Set(ms.map(m => m.dp)).size < 2) ms[0] = ms[0] === MEASURES[0] ? MEASURES[1] : MEASURES[0];
      }
      const readings = amounts.map((a, i) => Math.max(a, 1.5).toFixed(ms[i].dp));
      const D = Math.max(...readings.map(dps)), dp = Math.min(...readings.map(dps));
      const total = () => readings.reduce((acc, r) => acc + Math.round(Number(r) * 10 ** D), 0); // integer, units of 10^-D
      let exact = total();
      if (D > dp && (exact % 10 ** (D - dp)) * 2 === 10 ** (D - dp)) {
        // a tie (exactly half way): the finest measure reads one unit more, which no one could tell apart
        const i = readings.findIndex(r => dps(r) === D);
        readings[i] = (Number(readings[i]) + 10 ** -D).toFixed(D);
        exact = total();
      }
      const scaled = exact / 10 ** (D - dp);
      const answerStr = (Math.round(scaled) / 10 ** dp).toFixed(dp);
      if (dp === 0 && /0$/.test(answerStr)) continue;
      const sigfigs = countSigFigs(answerStr), raw = exact / 10 ** D;
      const list = readings.map((r, i) => `${names[i]} ${M(Q(r, 'mL'))} (${ms[i].name}, to ${ms[i].dp === 0 ? 'the nearest mL' : `${ms[i].dp} decimal place${ms[i].dp > 1 ? 's' : ''}`})`);
      return {
        type: 'receipt', prompt: `Receipt: you poured ${list.join(', ')}. Write the total volume with the correct significant figures, in ${M('\\unit{mL}')}.`,
        params: { readings, measures: ms.map(m => m.name) }, answer: Number(answerStr), answerStr, sigfigs, unit: 'mL', tol: 0.01, grade: 'sigfig',
        steps: [
          `Add the readings: ${readings.join(' + ')} = ${parseFloat(raw.toFixed(D))} mL.`,
          `For a sum, keep the fewest decimal places of any reading: ${readings.map(r => `${r} has ${dps(r)}`).join(', ')}, so keep ${dp}.`,
          `Rounded: ${answerStr} mL (${sigfigs} significant figure${sigfigs > 1 ? 's' : ''}).`,
          `Answer: ${answerStr} mL.`,
        ],
      };
    }
    throw new Error('receipt: generation failed');
  },
};
