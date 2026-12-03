import { OS } from './common.js';
import { countSigFigs } from '../systems/grading.js';

// Make a number string with exactly `sf` significant figures, value in [lo, hi).
function operand(rng, lo, hi, sf) {
  for (let i = 0; i < 50; i++) {
    const v = rng.float(lo, hi);
    const s = v.toPrecision(sf);
    if (s.includes('e')) continue;
    if (countSigFigs(s) !== sf) continue;
    return s;
  }
  return null;
}
function decimals(s) { return s.includes('.') ? s.split('.')[1].length : 0; }
// tie check: is x·10^k within 1e-7 of .5?
function nearTie(x, k) { const y = Math.abs(x) * Math.pow(10, k); const f = y - Math.floor(y); return Math.abs(f - 0.5) < 1e-6; }

export default {
  id: 'sigfigs', title: 'Significant figures', section: '1.6',
  openstax: OS + '1-6-significant-figures', par: 35,
  generate(rng, difficulty = 1) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const op = rng.pick(difficulty === 1 ? ['×', '+'] : ['×', '÷', '+', '−']);
      let a, b, answerStr, sigfigs, raw, rule, unit, ctx;
      if (op === '×' || op === '÷') {
        const sa = rng.int(2, 4), sb = rng.int(2, 4);
        a = operand(rng, 1.05, 99, sa); b = operand(rng, 1.05, 99, sb);
        if (!a || !b) continue;
        raw = op === '×' ? Number(a) * Number(b) : Number(a) / Number(b);
        sigfigs = Math.min(sa, sb);
        const mag = Math.floor(Math.log10(Math.abs(raw)));
        if (nearTie(raw, sigfigs - 1 - mag)) continue;
        answerStr = raw.toPrecision(sigfigs);
        if (answerStr.includes('e') || countSigFigs(answerStr) !== sigfigs) continue;
        rule = `For × and ÷, keep as many significant figures as the least precise input: ${a} has ${sa}, ${b} has ${sb}, so keep ${sigfigs}.`;
        unit = op === '×' ? 'm²' : 'm/s';
        ctx = op === '×' ? `A deck panel measures ${a} m by ${b} m. Find its area` : `A drone covers ${a} m in ${b} s. Find its average speed`;
      } else {
        const da = rng.int(0, 3), db = rng.int(0, 3);
        a = rng.float(5, 900).toFixed(da); b = rng.float(1, 400).toFixed(db);
        if (op === '−' && Number(b) >= Number(a)) [a, b] = [b, a];
        if (Number(a) === Number(b)) continue;
        if ((da === 0 && /0$/.test(a)) || (db === 0 && /0$/.test(b))) continue;
        const D = Math.max(decimals(a), decimals(b));
        const ia = Math.round(Number(a) * 10 ** D), ib = Math.round(Number(b) * 10 ** D);
        const exact = op === '+' ? ia + ib : ia - ib; // integer, in units of 10^-D
        const dp = Math.min(decimals(a), decimals(b));
        const drop = D - dp;
        const scaled = exact / 10 ** drop;
        if (Math.abs(scaled - Math.trunc(scaled)) === 0.5) continue; // avoid ties
        const rounded = Math.round(scaled); // units of 10^-dp
        raw = exact / 10 ** D;
        if (rounded <= 0) continue;
        answerStr = (rounded / 10 ** dp).toFixed(dp);
        if (dp === 0 && /0$/.test(answerStr)) continue; // ambiguous trailing zero
        sigfigs = countSigFigs(answerStr);
        rule = `For + and −, keep the fewest decimal places of any input: ${a} has ${decimals(a)}, ${b} has ${decimals(b)}, so keep ${dp}.`;
        unit = 'm';
        ctx = op === '+' ? `Two cable lengths, ${a} m and ${b} m, are joined. Find the total length` : `A ${a} m cable has ${b} m cut off. Find what's left`;
      }
      const answer = Number(answerStr);
      const steps = [rule, `Raw result: ${a} ${op} ${b} = ${parseFloat(raw.toPrecision(10))}.`, `Rounded: ${answerStr} (${sigfigs} significant figure${sigfigs > 1 ? 's' : ''}).`, `Answer: ${answerStr} ${unit}.`];
      return { type: 'sigfigs', prompt: `${ctx}, written with the correct significant figures.`,
        params: { a, b, op }, answer, answerStr, sigfigs, unit, tol: 0.01, grade: 'sigfig', steps };
    }
    throw new Error('sigfigs: generation failed');
  },
};
