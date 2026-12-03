// Boss system (SPEC §2.3): HP in newtons, each correct answer deals min(Force × precision, HP_max / minHits).
// Also used by the shelved Incidents.
import { B } from '../balance.js';
import { BOSSES } from '../content/bosses.js';
import { generate } from '../problems/registry.js';
import { gradeBoss } from './grading.js';
import { computeStats } from './stats.js';
import { roll, merge } from './loot.js';
import { add, addMoney } from './inventory.js';
import { emit } from '../events.js';
import { itemDef } from '../content/items.js';
import { chapterOn, itemOn } from './content.js';
import { jobLevel, JOB_NAMES } from './jobs.js';

export function currentBoss(state) { const b = BOSSES[state.boss.idx]; return b && chapterOn(b.ch) ? b : null; }
export function activeBosses() { return BOSSES.filter(b => chapterOn(b.ch)); }
export function bossMaxHP(boss) { return B.bossHP[boss.id]; }
// A boss whose maths is taught by a job level waits for it (SPEC §2.3). Returns '' when it's here.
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
export function bossType(boss, state) {
  if (boss.cert) return boss.phases[state.boss.phase];
  return boss.types[(state.boss.attempts ?? 0) % boss.types.length];
}
export function bossProblem(state, rng) {
  const b = ensureBoss(state);
  if (!b) return null;
  return generate(bossType(b, state), rng, b.cert ? B.boss.certDifficulty : B.boss.difficulty);
}
// Damage of one correct answer: no floor; capped so no boss falls in fewer than minHits answers.
export function damageFor(force, hpMax, precisionMult = 1) {
  return Math.min(force * precisionMult, hpMax / B.boss.minHits);
}
export function hitsToKill(hp, force, hpMax) {
  const d = damageFor(force, hpMax);
  return d > 0 ? Math.max(1, Math.ceil(hp / d - 1e-9)) : Infinity;
}
export function isBossDefeated(state, id) { return BOSSES.findIndex(b => b.id === id) < state.boss.idx; }

// Apply rewards. Returns a list of reward strings.
export function grantReward(state, reward) {
  const lines = [];
  if (reward['§']) { addMoney(state, reward['§']); lines.push(`$${reward['§']}`); }
  for (const [id, n] of Object.entries(reward.items ?? {})) {
    if (!itemOn(id)) continue;
    add(state, id, n, { silent: true }); lines.push(`${itemDef(id).icon} ${itemDef(id).name}${n > 1 ? ' ×' + n : ''}`);
    // a better ID card is equipped straight away (it sets automation slots)
    const d = itemDef(id);
    if (d.slot === 'id' && (d.bonus?.autoSlots ?? 0) > (itemDef(state.equip.id ?? 'id_assistant').bonus?.autoSlots ?? 0)) {
      const prev = state.equip.id; state.inv[id] -= 1; if (!state.inv[id]) delete state.inv[id];
      state.equip.id = id; if (prev) add(state, prev, 1, { silent: true });
    }
  }
  for (const f of reward.unlock ?? []) state.unlocks[f] = true;
  for (const r of reward.blueprints ?? []) { state.blueprints[r] = true; lines.push(`Blueprint: ${itemDef(r).name}`); }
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

// One boss attempt. Every attempt (right or wrong) should be followed by a new problem.
export function attemptBoss(state, problem, input, rng, now = Date.now()) {
  const boss = ensureBoss(state);
  if (!boss || bossWaiting(state)) return { valid: false };
  const g = gradeBoss(problem, input, !!state.unlocks.precision);
  if (!g.valid) return { valid: false };
  state.boss.attempts = (state.boss.attempts ?? 0) + 1;
  if (!g.correct) return { valid: true, correct: false };
  const max = bossMaxHP(boss);
  const force = computeStats(state, now).force;
  const dmg = damageFor(force, max, g.precisionMult);
  state.boss.hp -= dmg;
  const res = { valid: true, correct: true, dmg, precisionMult: g.precisionMult, defeated: false, phaseCleared: false };
  if (state.boss.hp > 1e-9) return res;
  if (boss.cert && state.boss.phase < boss.phases.length - 1) {
    state.boss.phase += 1; state.boss.hp = max; res.phaseCleared = true;
    emit('boss', `${boss.name}: phase ${state.boss.phase} cleared.`);
    return res;
  }
  res.defeated = true;
  res.rewardLines = grantReward(state, boss.reward);
  state.boss.idx += 1; state.boss.phase = 0; state.boss.hp = null; state.boss.attempts = 0;
  state.stats.bossesCleared = (state.stats.bossesCleared ?? 0) + 1;
  emit('boss', `BOSS DEFEATED: ${boss.name}. Unlocked: ${boss.unlockText}.`, { rare: true, boss: boss.id });
  ensureBoss(state);
  return res;
}
