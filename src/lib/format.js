// SI-prefix and number formatting.
const PREFIXES = [
  [1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'],
];
let scientific = false;
export function setScientific(v) { scientific = !!v; }
export function isScientific() { return scientific; }

// fmtSI(1240, 'N') → "1.24 kN". `kg` is special-cased so mass reads "1.2 t"-free: we keep kg.
export function fmtSI(x, unit = '', digits = 3) {
  if (!isFinite(x)) return String(x);
  if (scientific) return `${x.toExponential(digits - 1)} ${unit}`.trim();
  if (unit === 'kg') { // prefixes on kg are awkward; use g-based prefixes only above 1000 kg
    if (Math.abs(x) >= 1e3) return fmtSI(x * 1000, 'g', digits);
    return `${fmtNum(x, digits)} kg`;
  }
  if (x === 0) return `0 ${unit}`.trim();
  const ax = Math.abs(x);
  for (const [f, p] of PREFIXES) {
    if (ax >= f * 0.9995) return `${fmtNum(x / f, digits)} ${p}${unit}`.trim();
  }
  return `${x.toExponential(digits - 1)} ${unit}`.trim();
}

// Plain number with up to `digits` significant figures, no trailing zeros.
export function fmtNum(x, digits = 3) {
  if (!isFinite(x)) return String(x);
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (scientific && (ax >= 1e5 || ax < 1e-3)) return x.toExponential(digits - 1);
  if (ax >= 1e6 || ax < 1e-4) return x.toExponential(digits - 1);
  if (ax >= Math.pow(10, digits)) return Math.round(x).toLocaleString('en-US');
  return String(parseFloat(x.toPrecision(digits)));
}

// Value as a problem shows it: up to `sig` significant figures, never exponent for normal sizes.
export function fmtVal(x, sig = 4) {
  if (!isFinite(x)) return String(x);
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e7 || ax < 1e-4) return x.toExponential(sig - 1);
  return String(parseFloat(x.toPrecision(sig)));
}

export function fmtMoney(x) { return `$${fmtNum(Math.floor(x), 6)}`; }

export function fmtTime(ms) {
  ms = Math.max(0, ms);
  const s = Math.ceil(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60), r = s % 60;
  if (m < 60) return `${m}m ${String(r).padStart(2, '0')}s`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h ${String(m % 60).padStart(2, '0')}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

export function pct(x, dp = 0) { return `${(x * 100).toFixed(dp)}%`; }
