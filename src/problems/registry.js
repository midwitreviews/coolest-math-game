import unitVolume from './unit-volume.js';
import density from './density.js';
import unitLength from './unit-length.js';
import unitRate from './unit-rate.js';
import dimensional from './dimensional.js';
import fermi from './fermi.js';
import sigfigs from './sigfigs.js';

export const PROBLEMS = {};
for (const p of [unitVolume, density, unitLength, unitRate, dimensional, fermi, sigfigs]) PROBLEMS[p.id] = p;
export const TYPE_IDS = Object.keys(PROBLEMS);
export function generate(type, rng, difficulty = 1, opts = {}) {
  const p = PROBLEMS[type];
  if (!p) throw new Error('Unknown problem type ' + type);
  return p.generate(rng, difficulty, opts);
}
