// Boss system (SPEC §1, §7): HP in newtons; each correct part deals min(Force × precision, HP_max / minHits),
// halved after a Cheat Sheet. The problem on screen lives in state.boss.problem until it is finished.
import { B } from '../balance.js';
import { BOSSES } from '../content/bosses.js';
import { generateBossProblem } from '../bosses/index.js';
import { gradePart, maxTriesOf } from './bossgrade.js';
import { computeStats } from './stats.js';
import { merge } from './loot.js';
import { add, addMoney, remove } from './inventory.js';
import { emit } from '../events.js';
import { itemDef } from '../content/items.js';
import { jobLevel, JOB_NAMES } from './jobs.js';

export function currentBoss(state) { return BOSSES[state.boss.idx] ?? null; }
export function activeBosses() { return BOSSES; }
export function bossMaxHP(boss) { return B.bossHP[boss.id]; }
export function bossMinHits(boss) { return B.bossMinHits[boss?.id] ?? B.boss.minHits; }
// A boss whose maths is taught by a job level waits for it. Returns '' when it's here.
export function bossWaitText(state, boss = currentBoss(state)) {
  const req = boss && B.bossRequires[boss.id];
  if (!req || jobLevel(state, req.job) >= req.level) return '';
  return `${boss.name} arrives when you reach ${JOB_NAMES[req.job] ?? req.job} Lv ${req.level}.`;
}
export function bossWaiting(state) { return !!bossWaitText(state); }
export function ensureBoss(state) {
  const b = currentBoss(state);
  if (b && (state.boss.hp === null || state.boss.hp === undefined)) state.boss.hp = bossMaxHP(b);
  return b;
}
// Damage of one correct answer: no floor; capped so no boss falls in fewer than minHits answers.
export function damageFor(force, hpMax, precisionMult = 1, minHits = B.boss.minHits) {
  return Math.min(force * precisionMult, hpMax / minHits);
}
export function hitsToKill(hp, force, hpMax, minHits = B.boss.minHits) {
  const d = damageFor(force, hpMax, 1, minHits);
  return d > 0 ? Math.max(1, Math.ceil(hp / d - 1e-9)) : Infinity;
}
export function isBossDefeated(state, id) { return BOSSES.findIndex(b => b.id === id) < state.boss.idx; }

// The problem on screen for the current boss (made if there is none).
export function bossProblem(state, rng) {
  const b = ensureBoss(state);
  if (!b) return null;
  const p = state.boss.problem;
  if (p && p.boss === b.id && p.part < p.parts.length) return p;
  return newBossProblem(state, rng);
}
// Replace it with a fresh one from a different template (New problem, or after finishing one).
export function newBossProblem(state, rng) {
  const b = ensureBoss(state);
  if (!b) return null;
  const last = state.boss.problem?.boss === b.id ? state.boss.problem.template : state.boss.lastTemplate;
  state.boss.problem = generateBossProblem(b.id, rng, last);
  state.boss.lastTemplate = state.boss.problem.template;
  return state.boss.problem;
}
export function currentPart(state) { const p = state.boss.problem; return p ? p.parts[p.part] : null; }

// Cheat Sheet: the first step on a part costs one; later steps on the same part are free.
// The hit on that part then deals B.boss.cheatSheetDamage.
export function useCheatSheet(state) {
  const p = state.boss.problem, part = currentPart(state);
  if (!part) return false;
  const maxSteps = part.steps.length - 1; // never the final answer
  if (p.sheet >= maxSteps) return false;
  if (p.sheet === 0 && !remove(state, 'cheat_sheet', 1)) return false;
  p.sheet += 1;
  return true;
}

// Apply rewards. Returns a list of reward strings.
export function grantReward(state, reward) {
  const lines = [];
  if (reward['§']) { addMoney(state, reward['§']); lines.push(`$${reward['§']}`); }
  for (const [id, n] of Object.entries(reward.items ?? {})) {
    add(state, id, n, { silent: true }); lines.push(`${itemDef(id).icon} ${itemDef(id).name}${n > 1 ? ' ×' + n : ''}`);
  }
  for (const f of reward.unlock ?? []) state.unlocks[f] = true;
  return lines;
}
export function grantDrops(state, drops) {
  const lines = [];
  for (const [id, n] of Object.entries(merge(drops))) {
    if (id === '§') { addMoney(state, n); lines.push(`$${n}`); }
    else { add(state, id, n); lines.push(`${itemDef(id).icon} ${itemDef(id).name}${n > 1 ? ' ×' + n : ''}`); }
  }
  return lines;
}

// Move on from the current part (solved or revealed). Returns true when the problem is finished.
function advancePart(p, result) {
  p.results.push(result);
  p.part += 1; p.tries = 0; p.sheet = 0;
  return p.part >= p.parts.length;
}
function defeat(state, boss) {
  const rewardLines = grantReward(state, boss.reward);
  state.boss.idx += 1; state.boss.hp = null; state.boss.attempts = 0; state.boss.problem = null;
  state.stats.bossesCleared = (state.stats.bossesCleared ?? 0) + 1;
  emit('boss', `BOSS DEFEATED: ${boss.name}. Unlocked: ${boss.unlockText}.`, { rare: true, boss: boss.id });
  ensureBoss(state);
  return rewardLines;
}

// One answer to the current part. `input` depends on the part kind (see bossgrade.js).
// Returns { valid, msg, correct, hint, dmg, precisionMult, half, revealed, partIdx, problemDone, finished (the
// finished problem, for showing its solution), defeated, rewardLines }.
export function attemptBoss(state, input, rng, now = Date.now()) {
  const boss = ensureBoss(state);
  if (!boss || bossWaiting(state)) return { valid: false, msg: 'No evaluation right now.' };
  const p = bossProblem(state, rng), part = p.parts[p.part], partIdx = p.part;
  const g = gradePart(part, input, !!state.unlocks.precision);
  if (!g.valid) return { valid: false, msg: g.msg };
  state.boss.attempts = (state.boss.attempts ?? 0) + 1;
  const res = { valid: true, correct: g.correct, partIdx, part };
  if (!g.correct) {
    p.tries += 1;
    res.hint = g.hint; res.triesLeft = maxTriesOf(part) - p.tries;
    if (res.triesLeft > 0) return res;
    res.revealed = true;
    res.problemDone = advancePart(p, 'missed');
  } else {
    const max = bossMaxHP(boss);
    const half = p.sheet > 0;
    const dmg = damageFor(computeStats(state, now).force, max, g.precisionMult, bossMinHits(boss)) * (half ? B.boss.cheatSheetDamage : 1);
    state.boss.hp -= dmg;
    Object.assign(res, { dmg, half, precisionMult: g.precisionMult });
    res.problemDone = advancePart(p, half ? 'half' : 'hit');
    if (state.boss.hp <= 1e-9) {
      res.finished = p;
      res.defeated = true;
      res.rewardLines = defeat(state, boss);
      return res;
    }
  }
  if (res.problemDone) { res.finished = p; newBossProblem(state, rng); }
  return res;
}
