// Restoration repair jobs (DESIGN.md §11.2): each solved step brings a system back online; progress
// is kept; every attempt gets fresh numbers; a miss shows the worked solution. Pure (state, rng).
//
// The hydroponics bay (§11.3) is the tutorial-sized first job: three Chapter 1 steps.
import { B } from '../balance.js';
import { PROBLEMS } from '../problems/registry.js';
import { gradeMinigame } from '../lib/grading.js';
import { GRADES } from '../content/botany.js';
import { openBotany } from './botany.js';
import { openCargo, refillOrders as refill } from './cargo.js';
import kinematics from '../problems/kinematics.js';

const HYDRO_STEPS = [
  rng => PROBLEMS['unit-volume'].generate(rng, 2),               // fill the reservoir
  rng => PROBLEMS.density.generate(rng, 1, { mode: 'm2v' }),       // dose nutrients by mass
  rng => PROBLEMS['unit-length'].generate(rng, 2),               // size a replacement pipe
];
// The cargo hold (§11.3) tests what Botany taught, one word problem per move (DESIGN.md §8.5).
const CARGO_STEPS = ['rate', 'avg', 'components', 'accel', 'kinematics', 'graph'].map(kind => rng => kinematics.generate(rng, 1, { kind }));
export const JOBS = {
  hydroponics: { steps: HYDRO_STEPS, cost: () => B.restore.hydroponics.cost },
  cargo: { steps: CARGO_STEPS, cost: () => B.restore.cargo.cost },
};

const newJob = () => ({ paid: false, step: 0, misses: 0, done: false, grade: null });
export function newRestore() { return { hydroponics: newJob(), cargo: newJob() }; }

// A job can need a recipe learned first, so its problems use ideas met at the bar (the bay's doser
// works by density: the Cordial teaches it).
// The cargo hold asks about every plant's move, so it needs the last plant (Tea) growing.
export const jobReady = (s, id) => {
  const { needs, needsPlant } = B.restore[id];
  return (!needs || s.recipes[needs].unlocked) && (!needsPlant || !!s.botany.plants[needsPlant].owned);
};
export function canStartJob(s, id) { const j = s.restore[id]; return !j.paid && !j.done && jobReady(s, id) && s.money >= JOBS[id].cost(); }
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
    if (id === 'cargo') { openCargo(s); if (rng) refill(s, rng); }
  }
  return { pass, g, done: j.done };
}
