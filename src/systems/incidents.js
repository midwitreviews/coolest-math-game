// Incidents: optional mixed-chapter bosses (SPEC §6.4).
import { B } from '../balance.js';
import { BOSSES } from '../content/bosses.js';
import { emit } from '../events.js';
import { generate } from '../problems/registry.js';
import { gradeBoss } from './grading.js';
import { computeStats } from './stats.js';
import { damageFor, grantDrops } from './boss.js';
import { roll } from './loot.js';

export const INCIDENTS = [
  { id: 'hull_breach', name: 'Hull Breach', types: ['unit-volume', 'vec-add'], blurb: 'Air is venting from a cargo bay. Measure the sealant, then plot the patch drone\'s path.' },
  { id: 'galley_fire', name: 'Galley Fire', types: ['density', 'vec-components'], blurb: 'The galley is on fire again. Weigh the suppressant foam and aim the nozzles.' },
  { id: 'meteor_swarm', name: 'Meteor Swarm', types: ['vec-angle', 'kinematics'], needs: 'ch3', blurb: 'Pebbles at orbital speed. Aim the turrets and brake the cargo trains.' },
];
export function incidentHP(state) {
  const b = BOSSES[Math.min(state.boss.idx, BOSSES.length - 1)];
  return B.incidents.hpMult * B.bossHP[b.id];
}
export function spawnIncident(state, rng, now = Date.now()) {
  const pool = INCIDENTS.filter(i => !i.needs || state.unlocks[i.needs]);
  const inc = rng.pick(pool);
  const hp = incidentHP(state);
  state.incidents.active = { id: inc.id, hp, max: hp, expiresAt: now + B.incidents.visibleMs, attempts: 0 };
  emit('incident', `INCIDENT: ${inc.name}! It will resolve itself (badly) in 45 minutes.`, { rare: true });
}
export function tickIncidents(state, rng, now = Date.now()) {
  const s = state.incidents;
  if (s.active && s.active.expiresAt <= now) { s.active = null; emit('incident', 'The incident resolved itself. Repair costs have been deducted from morale.'); }
  if (!state.unlocks.incidents) { s.lastCheck = now; return; }
  let guard = 0;
  while (now - s.lastCheck >= B.time.HOUR && guard++ < 24) {
    s.lastCheck += B.time.HOUR;
    if (!s.active && rng.chance(B.incidents.chancePerHour)) spawnIncident(state, rng, Math.min(now, s.lastCheck));
  }
}
export function incidentDef(state) { return state.incidents.active ? INCIDENTS.find(i => i.id === state.incidents.active.id) : null; }
export function incidentProblem(state, rng) {
  const d = incidentDef(state); if (!d) return null;
  return generate(d.types[state.incidents.active.attempts % d.types.length], rng, 2);
}
export function attemptIncident(state, problem, input, rng, now = Date.now()) {
  const a = state.incidents.active; if (!a) return { valid: false };
  const g = gradeBoss(problem, input, !!state.unlocks.precision);
  if (!g.valid) return { valid: false };
  a.attempts++;
  if (!g.correct) return { valid: true, correct: false };
  const dmg = damageFor(computeStats(state, now).force, a.max, g.precisionMult);
  a.hp -= dmg;
  if (a.hp > 1e-9) return { valid: true, correct: true, dmg };
  const lines = grantDrops(state, roll('incident', rng, { extraRolls: B.incidents.lootRolls - 1 }));
  state.incidents.active = null; state.incidents.cleared = (state.incidents.cleared ?? 0) + 1;
  emit('incident', `Incident resolved! Loot: ${lines.join(', ')}.`, { rare: true });
  return { valid: true, correct: true, dmg, defeated: true, lines };
}
