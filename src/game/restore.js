// Restoration repair jobs (DESIGN.md §11.2): each solved step brings a system back online; progress
// is kept; every attempt gets fresh numbers; a miss shows the worked solution. Pure (state, rng).
//
// A job tests what the departments before it taught (§11.3), and opens the next stage:
//   cargo       — the cargo hold: Chapter 1, tutorial size (the Bar)            → Cargo
//   hydroponics — the bay: Chapter 2, vectors (Cargo's launches)                  → Botany
//   tower       — Cargo's launch tower: Chapter 3, motion along a line (Botany)   → Cargo's Chapter 4 launches
import { B } from '../balance.js';
import { PROBLEMS } from '../problems/registry.js';
import { gradeMinigame } from '../lib/grading.js';
import { GRADES } from '../content/botany.js';
import { openBotany } from './botany.js';
import { openCargo } from './cargo.js';
import kinematics from '../problems/kinematics.js';
import vectors from '../problems/vectors.js';
import { permitOk } from './office.js';

const CARGO_STEPS = [
  rng => PROBLEMS['unit-volume'].generate(rng, 2),               // fill the ballast tanks
  rng => PROBLEMS.density.generate(rng, 1, { mode: 'm2v' }),       // mix the fuel by mass
  rng => PROBLEMS['unit-length'].generate(rng, 2),               // fit the docking clamps
  rng => PROBLEMS.density.generate(rng, 1, { mode: 'v2m' }),       // weigh the counterweights
];
const HYDRO_STEPS = ['components', 'magnitude', 'direction', 'addition', 'subtraction', 'heading'].map(kind => rng => vectors.generate(rng, 1, { kind }));
const TOWER_STEPS = ['rate', 'avg', 'components', 'accel', 'kinematics', 'graph'].map(kind => rng => kinematics.generate(rng, 1, { kind }));
export const JOB_IDS = ['cargo', 'hydroponics', 'tower'];
export const JOBS = {
  cargo: { steps: CARGO_STEPS, cost: () => B.restore.cargo.cost },
  hydroponics: { steps: HYDRO_STEPS, cost: () => B.restore.hydroponics.cost },
  tower: { steps: TOWER_STEPS, cost: () => B.restore.tower.cost },
};

const newJob = () => ({ paid: false, step: 0, misses: 0, done: false, grade: null });
export function newRestore() { return Object.fromEntries(JOB_IDS.map(id => [id, newJob()])); }

// What a job needs first, so its problems only use ideas already met (B.restore[id]):
// needs: a Bar recipe (density: the Fizz); needsTwist: a Cargo launch twist; needsPlant: a plant growing.
export const jobReady = (s, id) => {
  const { needs, needsTwist, needsPlant } = B.restore[id];
  return (!needs || s.recipes[needs].unlocked) && (!needsTwist || !!s.cargo.twists[needsTwist])
    && (!needsPlant || !!s.botany.plants[needsPlant].owned);
};
export function canStartJob(s, id) { const j = s.restore[id]; return !j.paid && !j.done && jobReady(s, id) && permitOk(s, id) && s.money >= JOBS[id].cost(); }
export function startJob(s, id) {
  if (!canStartJob(s, id)) return false;
  s.money -= JOBS[id].cost(); s.restore[id].paid = true;
  return true;
}
export const jobProblem = (s, id, rng) => JOBS[id].steps[s.restore[id].step](rng);

// Check an answer to the current step. A step passes within passErr relative error.
export function answerStep(s, id, problem, input, rng = null) {
  const j = s.restore[id];
  if (!j.paid || j.done) return null;
  const g = gradeMinigame(problem, input);
  const pass = g.valid && g.e <= B.restore[id].passErr;
  if (!pass) { j.misses++; return { pass, g }; }
  j.step++;
  if (j.step >= JOBS[id].steps.length) {
    j.done = true;
    j.grade = GRADES[Math.round((GRADES.length - 1) * Math.max(0, 1 - 0.15 * j.misses))];
    if (id === 'hydroponics') { openBotany(s); s.owned.hydroponics = true; }
    if (id === 'cargo') openCargo(s);
    if (id === 'tower') s.cargo.ch4 = true;
  }
  return { pass, g, done: j.done };
}
