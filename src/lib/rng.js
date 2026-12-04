// Seeded RNG (mulberry32) and helpers. Use everywhere randomness matters.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class RNG {
  constructor(seed = Date.now()) { this.seed = seed >>> 0; this.next = mulberry32(this.seed); }
  float(min = 0, max = 1) { return min + (max - min) * this.next(); }
  int(min, max) { return Math.floor(this.float(min, max + 1)); } // inclusive
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
  sign() { return this.next() < 0.5 ? -1 : 1; }
  // weighted: [[value, weight], ...]
  weighted(entries) {
    const total = entries.reduce((s, e) => s + e[1], 0);
    let r = this.next() * total;
    for (const e of entries) { r -= e[1]; if (r < 0) return e; }
    return entries[entries.length - 1];
  }
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // a "nice" number: rounded to `sig` significant figures
  nice(min, max, sig = 2) { return roundSig(this.float(min, max), sig); }
  // a random seed for a child RNG
  fork() { return new RNG(Math.floor(this.next() * 4294967296)); }
}

export function roundSig(x, sig) {
  if (x === 0 || !isFinite(x)) return x;
  const p = Math.pow(10, sig - Math.ceil(Math.log10(Math.abs(x))));
  return Math.round(x * p) / p;
}
export function roundTo(x, dp) { const p = Math.pow(10, dp); return Math.round(x * p) / p; }
