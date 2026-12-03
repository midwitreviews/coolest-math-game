// Hydroponics logic (SPEC §4.4). Timestamp-based so it runs offline.
import { B } from '../balance.js';
import { CROPS } from '../content/crops.js';
import { jobLevel, addXp } from './jobs.js';
import { add, remove, count } from './inventory.js';
import { store } from './storage.js';
import { gearBonus } from './stats.js';
import { recordSolve } from './mastery.js';
import { conceptBuff } from './buffs.js';
import { emit } from '../events.js';
import { accuracyFromError } from './grading.js';
import { ch1TolMult, manualMult, overclockMult } from './modifiers.js';

export function trayCount(state) {
  let n = B.hydro.trays + (state.unlocks.greenhouse ? B.hydro.greenhouseTrays : 0);
  for (const [lvl, add] of Object.entries(B.hydro.traysAtLevel)) if (jobLevel(state, 'hydro') >= +lvl) n += add;
  return n;
}
export function ensureTrays(state) {
  const n = trayCount(state);
  while (state.hydro.trays.length < n) state.hydro.trays.push(null);
  return state.hydro.trays;
}
export function cropUnlocked(state, crop) {
  const c = B.crops[crop];
  if (c.advanced) return !!state.unlocks.advancedCrops;
  if (crop === 'mutant_starfruit') return (state.inv.seed_mutant_starfruit ?? 0) > 0; // rare seed: plantable while you hold one
  return jobLevel(state, 'hydro') >= c.level && (!c.lock || !!state.unlocks[c.lock]);
}
export function cropLockText(state, crop) {
  const c = B.crops[crop];
  if (c.advanced) return 'Unlocked by the 3.6 boss';
  if (jobLevel(state, 'hydro') < c.level) return `Hydroponics level ${c.level}`;
  if (c.lock && !state.unlocks[c.lock]) return 'Needs the 1.3c boss';
  return '';
}
export function problemTypeFor(crop) { return B.crops[crop].advanced ? 'integrate-accel' : 'unit-rate'; }

// Rejects impossible grow times (SPEC §4.2): returns a hint string, or '' if the entry is fine.
export function growTimeProblem(crop, enteredMin, trueMin) {
  const name = CROPS[crop]?.name?.toLowerCase() ?? 'crop';
  if (!(enteredMin > 0) || !isFinite(enteredMin)) return 'Enter a positive number of minutes.';
  if (enteredMin > B.hydro.maxGrowFactor * trueMin) return `That's longer than any ${name} has ever grown.`;
  return '';
}
export function plant(state, idx, crop, problem, enteredMin, secs, now = Date.now(), auto = false) {
  ensureTrays(state);
  if (state.hydro.trays[idx]) return false;
  if (growTimeProblem(crop, enteredMin, problem.answer)) return false;
  if (!remove(state, CROPS[crop].seed, 1)) return false;
  state.hydro.trays[idx] = { crop, plantedAt: now, harvestAt: now + enteredMin * B.time.MIN, trueMin: problem.answer,
    enteredMin, type: problem.type, secs, auto, prompt: problem.prompt };
  return true;
}
export function bandFor(err) { return B.hydro.yieldBands.find(b => err <= b.maxErr); }

export function isRipe(t, now = Date.now()) { return !!t && t.harvestAt <= now; }
// Empties a growing or ripe tray; the seed is lost.
export function discard(state, idx) {
  if (!state.hydro.trays[idx]) return false;
  state.hydro.trays[idx] = null;
  return true;
}
// Harvest by click only (SPEC §4.2). Returns null if the tray is empty or not ripe yet.
export function harvest(state, idx, rng, now = Date.now()) {
  const t = state.hydro.trays[idx];
  if (!t || !isRipe(t, now)) return null;
  const c = B.crops[t.crop], meta = CROPS[t.crop];
  const err = t.auto ? B.hydro.tol * (1 - B.hydro.autoAccuracy) : Math.abs(t.enteredMin - t.trueMin) / t.trueMin;
  const band = bandFor(err);
  const mm = t.auto ? { reward: 1, xp: B.jobs.automatedXpMult } : manualMult(state, t.type);
  const boost = (1 + conceptBuff(state, 'hydro', now)) * (t.auto ? overclockMult(state, t.type, now) : 1);
  const high = jobLevel(state, 'hydro') >= B.hydro.perfectLevel;
  const mult = band.label === 'perfect' && high ? B.hydro.perfectMultHigh : band.mult;
  const n = mult > 0 ? Math.max(1, Math.round(c.yield * mult * boost * mm.reward)) : 0;
  const put = n ? store(state, meta.produce, n) : { shelf: 0, hold: 0, compost: 0 }; // shelf, then hold, then compost
  let seeds = rng.int(band.seeds[0], band.seeds[1]);
  const perfect = band.label === 'perfect' && !t.auto;
  if (perfect && rng.chance((high ? B.hydro.perfectSeedChanceHigh : B.hydro.perfectBonusSeedChance) + gearBonus(state, 'bonusSeed'))) seeds += 1;
  if (perfect && n) store(state, meta.produce, gearBonus(state, 'perfectProduce'), { log: false }); // Watering Pack
  if (seeds) add(state, meta.seed, seeds, { silent: true });
  if (perfect && t.crop === 'starfruit' && rng.chance(B.hydro.mutantSeedChance)) { add(state, 'seed_mutant_starfruit', 1); emit('rare', 'A Mutant Starfruit seed! 🌟', { rare: true }); }
  const acc = accuracyFromError(err, B.hydro.tol * ch1TolMult(state));
  if (n) addXp(state, 'hydro', Math.round(c.xp * Math.max(0.25, acc) * mm.xp));
  if (!t.auto) recordSolve(state, t.type, acc, t.secs ?? 30, now);
  state.stats.harvests = (state.stats.harvests ?? 0) + 1;
  state.hydro.trays[idx] = null;
  state.hydro.lastCrop = state.hydro.lastCrop || {};
  state.hydro.lastCrop[idx] = t.crop;
  const res = { crop: t.crop, n, seeds, band: band.label, err, auto: t.auto, ...put };
  emit('harvest', n
    ? `${t.auto ? '[Hydro-Timer] ' : ''}Harvested ${n} ${meta.name} (${band.label}, ${(err * 100).toFixed(1)}% off) +${seeds} seed${seeds > 1 ? 's' : ''}.`
    : `The ${meta.name.toLowerCase()} withered (${(err * 100).toFixed(1)}% off). Nothing to harvest, no seeds.`);
  return res;
}
// Ripe trays wait for a click. Only shelved Hydro-Timer trays still harvest themselves.
export function tickHydro(state, rng, now = Date.now()) {
  ensureTrays(state);
  const out = [];
  state.hydro.trays.forEach((t, i) => { if (t && t.auto && t.harvestAt <= now) out.push(harvest(state, i, rng, t.harvestAt)); });
  return out;
}
export function readyCount(state, now = Date.now()) { return state.hydro.trays.filter(t => t && t.harvestAt <= now).length; }
export function emptyTrays(state) { ensureTrays(state); return state.hydro.trays.map((t, i) => t ? -1 : i).filter(i => i >= 0); }
export { count };
