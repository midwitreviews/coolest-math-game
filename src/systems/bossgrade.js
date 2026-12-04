// Grading one part of a boss word problem (SPEC §7). Pure: used by the game and the tests.
// Returns { valid, correct, hint, precisionMult, msg }. `hint` is the diagnosis for a wrong answer.
import { B } from '../balance.js';
import { parseNumber, countSigFigs } from './grading.js';

export const GENERIC_HINT = 'Not quite. Check your units and each conversion step.';

// Numbers, plus simple fractions like "1/5" or "-3/2" (for exponents).
export function parseNum(str) {
  const v = parseNumber(str);
  if (v !== null) return v;
  const m = /^\s*([+-−]?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/.exec(String(str ?? ''));
  if (!m) return null;
  const d = Number(m[2]);
  return d ? Number(m[1].replace('−', '-')) / d : null;
}
const relErr = (v, a) => (a === 0 ? Math.abs(v) : Math.abs(v - a) / Math.abs(a));
// Does v match target a under a tolerance spec { tol (relative) | tolAbs, alts }?
export function within(v, a, spec) {
  const ok = x => (spec.tolAbs !== undefined ? Math.abs(v - x) <= spec.tolAbs + 1e-12 : relErr(v, x) <= (spec.tol ?? B.boss.tolerance) + 1e-12);
  return ok(a) || (spec.alts ?? []).some(x => Math.abs(v - x) <= 1e-9 * Math.max(1, Math.abs(x)));
}
function precisionFor(e, on) {
  if (!on) return 1;
  for (const row of B.boss.precision) if (e <= row.within) return row.mult;
  return 1;
}

export function gradePart(part, input, precisionOn = false) {
  switch (part.kind) {
    case 'num': {
      const v = parseNum(input);
      if (v === null) return { valid: false, msg: 'Enter a number (decimals, negatives and 3.2e4 are fine).' };
      if (within(v, part.answer, part)) return { valid: true, correct: true, precisionMult: part.tolAbs === undefined ? precisionFor(relErr(v, part.answer), precisionOn) : 1 };
      const m = part.mistakes.find(x => within(v, x.v, { tol: part.tol, tolAbs: part.tolAbs }));
      return { valid: true, correct: false, hint: m?.hint ?? GENERIC_HINT };
    }
    case 'sig': {
      const v = parseNumber(input);
      if (v === null) return { valid: false, msg: 'Enter a number (3.2e4 style is fine).' };
      const valueOk = Math.abs(v - part.answer) <= 1e-9 * Math.max(1, Math.abs(part.answer));
      const sfOk = countSigFigs(input) === part.sigfigs;
      if (valueOk && sfOk) return { valid: true, correct: true, precisionMult: 1 };
      if (valueOk) return { valid: true, correct: false, hint: `Right value, wrong number of significant figures: you wrote ${countSigFigs(input)}. Which input limits the precision?` };
      const close = relErr(v, part.answer) < 0.05;
      const m = part.mistakes.find(x => relErr(v, x.v) < 0.01);
      if (m) return { valid: true, correct: false, hint: m.hint };
      return { valid: true, correct: false, hint: close ? 'Close: check how you rounded, and how many significant figures each input has.' : GENERIC_HINT };
    }
    case 'log': {
      const v = parseNumber(input);
      if (v === null || v <= 0) return { valid: false, msg: 'Enter a positive estimate (3e5 style is fine).' };
      const e = Math.abs(Math.log10(v / part.answer));
      if (e <= Math.log10(B.boss.fermiFactor) + 1e-12) return { valid: true, correct: true, precisionMult: 1 };
      return { valid: true, correct: false, hint: e > 1 ? 'Off by more than a factor of 10: check a unit conversion or a missing step (per day vs per year, mL vs L).'
        : 'In the right ballpark, but not within a factor of 2. Revisit your biggest assumption.' };
    }
    case 'qty': {
      const v = parseNumber(input?.value);
      const u = part.units.find(x => x.u === input?.unit);
      if (v === null || !u) return { valid: false, msg: 'Type a number and pick a unit.' };
      const base = v * u.f;
      if (u.u === part.answerUnit && within(base, part.answer, {})) return { valid: true, correct: true, precisionMult: precisionFor(relErr(base, part.answer), precisionOn) };
      if (within(base, part.answer, {})) return { valid: true, correct: false, hint: `${v} ${u.u} is the same quantity, but the number has to be between 1 and 1000. Pick the prefix that makes it so.` };
      const m = part.mistakes.find(x => within(base, x.v, {}));
      return { valid: true, correct: false, hint: m?.hint ?? GENERIC_HINT };
    }
    case 'fields': {
      const vals = (input ?? []).map(parseNum);
      if (vals.length !== part.fields.length || vals.some(x => x === null)) return { valid: false, msg: 'Fill in every box with a number.' };
      const oks = part.fields.map((f, i) => within(vals[i], f.answer, f));
      if (oks.every(Boolean)) return { valid: true, correct: true, precisionMult: 1 };
      const m = part.mistakes.find(x => x.vals.every((t, i) => t === null || within(vals[i], t, part.fields[i])));
      if (m) return { valid: true, correct: false, hint: m.hint };
      const i = oks.indexOf(false);
      return { valid: true, correct: false, hint: part.fieldHints[i] ?? (oks.length > 1 ? `${part.fields[i].label} isn't right yet. ${GENERIC_HINT}` : GENERIC_HINT) };
    }
    case 'pick': {
      const set = new Set(input ?? []);
      const wrong = part.options.findIndex((o, i) => o.ok !== set.has(i));
      if (wrong < 0) return { valid: true, correct: true, precisionMult: 1 };
      const nWrong = part.options.filter((o, i) => o.ok !== set.has(i)).length;
      return { valid: true, correct: false, hint: `${nWrong} of your choices ${nWrong === 1 ? 'is' : 'are'} off. Look again at ${M_(part.options[wrong].tex)}: write the dimension of every term.` };
    }
    default: throw new Error('Unknown part kind ' + part.kind);
  }
}
const M_ = s => `\\(${s}\\)`;
export function maxTriesOf(part) { return part.maxTries ?? B.boss.maxTries; }

// An input that answers the part correctly (debug panel, autoplay, tests).
export function correctInput(part) {
  switch (part.kind) {
    case 'num': case 'log': return String(part.answer);
    case 'sig': return part.answerStr;
    case 'qty': { const u = part.units.find(x => x.u === part.answerUnit); return { value: String(part.answer / u.f), unit: u.u }; }
    case 'fields': return part.fields.map(f => String(f.answer));
    case 'pick': return part.options.map((o, i) => (o.ok ? i : -1)).filter(i => i >= 0);
    default: return null;
  }
}
