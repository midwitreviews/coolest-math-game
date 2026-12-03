import unitVolume from './unit-volume.js';
import density from './density.js';
import unitLength from './unit-length.js';
import unitRate from './unit-rate.js';
import dimensional from './dimensional.js';
import fermi from './fermi.js';
import sigfigs from './sigfigs.js';
import vecAngle from './vec-angle.js';
import vecComponents from './vec-components.js';
import vecAdd from './vec-add.js';
import dotProduct from './dot-product.js';
import constVelocity from './const-velocity.js';
import avgVelocity from './avg-velocity.js';
import instVelocity from './inst-velocity.js';
import kinematics from './kinematics.js';
import freeFall from './free-fall.js';
import integrateAccel from './integrate-accel.js';

export const PROBLEMS = {};
for (const p of [unitVolume, density, unitLength, unitRate, dimensional, fermi, sigfigs, vecAngle, vecComponents,
  vecAdd, dotProduct, constVelocity, avgVelocity, instVelocity, kinematics, freeFall, integrateAccel]) PROBLEMS[p.id] = p;
export const TYPE_IDS = Object.keys(PROBLEMS);
export function generate(type, rng, difficulty = 1, opts = {}) {
  const p = PROBLEMS[type];
  if (!p) throw new Error('Unknown problem type ' + type);
  return p.generate(rng, difficulty, opts);
}
