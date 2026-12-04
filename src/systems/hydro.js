// Hydroponics (SPEC §5): pick a seed, answer "minutes until harvest", graded at once; the crop then grows in real
// time (also offline) and waits, ripe, for a click. Trays come from the Greenhouse tier; fixtures and Strains use the
// §9.3 grade curve. Timestamp-based, pure functions of (state, rng, now).
import { B } from '../balance.js';
import { CROPS } from '../content/crops.js';
import { jobLevel, addXp } from './jobs.js';
import { add, remove, count } from './inventory.js';
import { store } from './storage.js';
import { recordSolve } from './mastery.js';
import { emit } from '../events.js';
import { accuracyFromError } from './grading.js';
import { ch1TolMult, gearBonus } from './stats.js';
import { gradeCurve, gradeCost } from './grades.js';
import { generate } from '../problems/registry.js';

export const GH_FIXTURE_IDS = Object.keys(B.ghFixtures);
export function hydroState(state) {
  state.hydro ??= {};
  const h = state.hydro;
  h.trays ??= []; h.tier ??= 0; h.cropPoints ??= {}; h.strains ??= {}; h.replant ??= false;
  h.fixtures ??= {}; for (const f of GH_FIXTURE_IDS) h.fixtures[f] ??= 0;
  return h;
}

// --- tiers and fixtures --------------------------------------------------------------
export const ghTier = state => B.ghTiers[hydroState(state).tier];
export const nextGhTier = state => B.ghTiers[hydroState(state).tier + 1] ?? null;
export function trayCount(state) { return ghTier(state).trays; }
export function ensureTrays(state) {
  const h = hydroState(state), n = trayCount(state);
  while (h.trays.length < n) h.trays.push(null);
  return h.trays;
}
export const ghGrade = (state, id) => hydroState(state).fixtures[id] ?? 0;
export const ghEffect = (state, id, g = ghGrade(state, id)) => B.ghFixtures[id].A * gradeCurve(g);
export const ghCost = (state, id) => gradeCost(B.ghFixtures[id].base, ghGrade(state, id) + 1);
export const ghMaxed = (state, id) => ghGrade(state, id) >= ghTier(state).maxGrade;
export const canBuyGh = (state, id) => !ghMaxed(state, id) && state.money >= ghCost(state, id);
export function buyGh(state, id) {
  if (!canBuyGh(state, id)) return false;
  state.money -= ghCost(state, id);
  hydroState(state).fixtures[id]++;
  return true;
}
export function ghRenovationReady(state) { const t = nextGhTier(state); return !!t && !t.later && GH_FIXTURE_IDS.every(f => ghMaxed(state, f)); }
export function canGhRenovate(state) { return ghRenovationReady(state) && state.money >= nextGhTier(state).cost; }
export function ghRenovate(state) {
  if (!canGhRenovate(state)) return false;
  state.money -= nextGhTier(state).cost;
  hydroState(state).tier++;
  ensureTrays(state);
  return true;
}
export const lampSpeed = state => 1 + ghEffect(state, 'lamps') + gearBonus(state, 'growSpeed'); // Sun Visor

// --- crops ---------------------------------------------------------------------------
export function cropUnlocked(state, crop) {
  const c = B.crops[crop];
  if (crop === 'mutant_starfruit') return (state.inv.seed_mutant_starfruit ?? 0) > 0; // rare seed: plantable while you hold one
  return jobLevel(state, 'hydro') >= c.level && (!c.lock || !!state.unlocks[c.lock]);
}
export function cropLockText(state, crop) {
  const c = B.crops[crop];
  if (jobLevel(state, 'hydro') < c.level) return `Hydroponics level ${c.level}`;
  if (c.lock && !state.unlocks[c.lock]) return 'Needs the Overgrown Lab';
  return '';
}
export const cropFill = (state, crop) => Math.min(1, (hydroState(state).cropPoints[crop] ?? 0) / B.hydro.cropPoints);
export const cropMastered = (state, crop) => cropFill(state, crop) >= 1 - 1e-9;
// Permanent Mass from crop stars (stats.js adds it).
export function cropMass(state) {
  let m = 0;
  for (const [id, c] of Object.entries(B.crops)) m += (c.mass ?? 0) * cropFill(state, id);
  return m;
}
export function problemTypeFor() { return 'unit-rate'; }
// A fresh packet for a crop: the twist comes from the level, the grow time from the crop and the Grow Lamps.
export function cropProblem(state, crop, rng, { targetMin = null, mode = null } = {}) {
  const c = B.crops[crop], H = B.hydro, L = jobLevel(state, 'hydro');
  const T = targetMin ?? c.growMin * rng.float(1 - H.growJitter, 1 + H.growJitter) / lampSpeed(state);
  const m = mode ?? (L >= H.twoPhaseLevel && rng.chance(H.twoPhaseChance) ? 'twoPhase'
    : L >= H.transplantLevel && rng.chance(H.transplantChance) ? 'transplant' : 'plain');
  const noun = CROPS[crop].noun ?? CROPS[crop].name.toLowerCase();
  const who = m === 'transplant' ? `This ${noun}` : `The ${noun}`; // singular nouns: "The berry bush grows …"
  return generate('unit-rate', rng, 1, { targetMin: T, crop: who, rateUnits: c.rateUnits, hUnits: c.hUnits, heightCm: c.heightCm,
    transplant: m === 'transplant', twoPhase: m === 'twoPhase', tol: H.tol });
}
// Rejects impossible grow times: returns a hint string, or '' if the entry is fine.
export function growTimeProblem(crop, enteredMin, trueMin) {
  const name = CROPS[crop]?.name?.toLowerCase() ?? 'crop';
  if (!(enteredMin > 0) || !isFinite(enteredMin)) return 'Enter a positive number of minutes.';
  if (enteredMin > B.hydro.maxGrowFactor * trueMin) return `That's longer than any ${name} has ever grown.`;
  return '';
}
export function bandFor(err) { return B.hydro.yieldBands.find(b => err <= b.maxErr); }

// Take a seed and open the packet on tray idx. A ★5 crop's Auto-Timer plants it at once with the right minutes.
export function startPlanting(state, idx, crop, rng, now, problem = null) {
  const trays = ensureTrays(state);
  if (trays[idx] || !cropUnlocked(state, crop) || !remove(state, CROPS[crop].seed, 1)) return null;
  const p = problem ?? cropProblem(state, crop, rng);
  trays[idx] = { stage: 'ask', crop, problem: p, shownAt: now, bag: rollBag(state, rng) };
  if (cropMastered(state, crop)) return answer(state, idx, p.answer, now, { auto: true });
  return { asked: true };
}
// Nutrient Lab (SPEC §5.2, after the Overgrown Lab): a planting can come with a nutrient bag whose label asks for the
// units of a formula's constant. Answer it while the crop grows; right → ×nutrientYield on that harvest.
export function rollBag(state, rng) {
  const H = B.hydro;
  if (!state.unlocks.nutrientLab || !rng.chance(H.nutrientChance)) return null;
  const typed = jobLevel(state, 'hydro') >= H.nutrientExpLevel && rng.chance(H.nutrientExpShare);
  return { problem: generate('nutrient', rng, typed ? 3 : 1), done: false, ok: false, shownAt: null };
}
export function answerBag(state, idx, value, now = Date.now()) {
  const t = hydroState(state).trays[idx];
  if (!t || t.stage !== 'grow' || !t.bag || t.bag.done) return null;
  const p = t.bag.problem, ok = Math.abs(Number(value) - p.answer) < p.tol;
  t.bag.done = true; t.bag.ok = ok; t.bag.given = value;
  recordSolve(state, p.type, ok ? 1 : 0, (now - (t.bag.shownAt ?? t.plantedAt)) / 1000, now);
  if (ok) addXp(state, 'hydro', B.hydro.nutrientXp);
  emit(ok ? 'good' : 'info', ok ? `Nutrient bag mixed right: ×${B.hydro.nutrientYield} produce from tray ${idx + 1}.` : 'The nutrient bag was mixed wrong; the tray grows as normal.');
  return { ok, problem: p };
}
// Put the seed back.
export function cancelPlanting(state, idx) {
  const t = hydroState(state).trays[idx];
  if (!t || t.stage !== 'ask') return false;
  add(state, CROPS[t.crop].seed, 1, { silent: true });
  state.hydro.trays[idx] = null;
  return true;
}
// Grade a timer at once. The crop grows for its TRUE time; the error sets the yield.
export function answer(state, idx, enteredMin, now, { auto = false, secs = null } = {}) {
  const t = hydroState(state).trays[idx];
  if (!t || t.stage !== 'ask') return null;
  const p = t.problem, crop = t.crop;
  if (growTimeProblem(crop, enteredMin, p.answer)) return null;
  const err = Math.abs(enteredMin - p.answer) / p.answer;
  const band = bandFor(err);
  const acc = accuracyFromError(err, B.hydro.tol * ch1TolMult(state));
  const c = B.crops[crop], H = hydroState(state);
  let xp = 0, star = false;
  if (!auto) {
    recordSolve(state, p.type, acc, secs ?? (now - t.shownAt) / 1000, now);
    if (band.mult > 0) { xp = Math.round(c.xp * Math.max(0.25, acc)); addXp(state, 'hydro', xp); }
    if (band.label === 'perfect' || band.label === 'good') {
      const before = H.cropPoints[crop] ?? 0;
      H.cropPoints[crop] = Math.min(B.hydro.cropPoints, before + 1);
      star = H.cropPoints[crop] > before;
      if (before < B.hydro.cropPoints && H.cropPoints[crop] >= B.hydro.cropPoints)
        emit('recipe', `${CROPS[crop].name} is mastered (★5): +${c.mass} kg Mass for good, and its Auto-Timer plants it for you.`, { rare: true });
    }
  }
  const twoPhase = !!p.params?.twoPhase;
  const mult = band.mult * (twoPhase ? B.hydro.twoPhaseYield : 1);
  const res = { crop, band: band.label, err, enteredMin, trueMin: p.answer, mult, xp, star, auto, problem: p, twoPhase };
  if (band.mult === 0) { H.trays[idx] = null; return res; } // withered: nothing grows, the seed is gone
  H.trays[idx] = { stage: 'grow', crop, plantedAt: now, harvestAt: now + p.answer * B.time.MIN, trueMin: p.answer, enteredMin,
    band: band.label, mult, twoPhase, auto, prompt: p.prompt, problem: p, bag: t.bag ?? null };
  return res;
}
// One step for tests and the tutorial tray: take the seed and answer.
export function plant(state, idx, crop, problem, enteredMin, secs, now = Date.now()) {
  const trays = ensureTrays(state);
  if (trays[idx] || growTimeProblem(crop, enteredMin, problem.answer)) return false;
  if (!remove(state, CROPS[crop].seed, 1)) return false;
  trays[idx] = { stage: 'ask', crop, problem, shownAt: now };
  return !!answer(state, idx, enteredMin, now, { secs });
}

export const isRipe = (t, now = Date.now()) => !!t && t.stage === 'grow' && t.harvestAt <= now;
export const isGrowing = t => !!t && t.stage === 'grow';
// Empties a tray; the seed is lost (an unanswered packet gives its seed back).
export function discard(state, idx) {
  const t = hydroState(state).trays[idx];
  if (!t) return false;
  if (t.stage === 'ask') return cancelPlanting(state, idx);
  state.hydro.trays[idx] = null;
  return true;
}
// Harvest by click only. Returns null if the tray is not ripe yet.
export function harvest(state, idx, rng, now = Date.now()) {
  const H = hydroState(state), t = H.trays[idx];
  if (!isRipe(t, now)) return null;
  const c = B.crops[t.crop], meta = CROPS[t.crop];
  const band = B.hydro.yieldBands.find(b => b.label === t.band) ?? B.hydro.yieldBands[1];
  const bagMult = t.bag?.ok ? B.hydro.nutrientYield : 1;
  const n = Math.max(1, Math.round(c.yield * t.mult * bagMult * (1 + ghEffect(state, 'soil')))) + (t.band === 'perfect' ? gearBonus(state, 'perfectProduce') : 0); // Watering Pack
  store(state, meta.produce, n);
  let seeds = rng.int(band.seeds[0], band.seeds[1]);
  const bank = rng.chance(ghEffect(state, 'seedbank') + gearBonus(state, 'bonusSeed')); // Green Thumb Gloves
  if (bank) seeds++;
  add(state, meta.seed, seeds, { silent: true });
  let mutant = false;
  if (t.twoPhase && t.band === 'perfect' && jobLevel(state, 'hydro') >= B.hydro.mutationLevel && rng.chance(B.hydro.mutationChance)) {
    add(state, 'seed_mutant_starfruit', 1); mutant = true;
    emit('rare', 'A Mutant Starfruit seed! 🌟', { rare: true });
  }
  state.stats.harvests = (state.stats.harvests ?? 0) + 1;
  H.trays[idx] = null;
  H.lastCrop ??= {}; H.lastCrop[idx] = t.crop;
  emit('harvest', `Harvested ${n} ${meta.name} (${t.band}) +${seeds} seed${seeds === 1 ? '' : 's'}.`);
  return { crop: t.crop, n, seeds, bank, mutant, band: t.band, bag: !!t.bag?.ok };
}
// Harvest All + Replant (a one-off): every ripe tray is harvested, then the same crop is replanted with NEW numbers
// (★5 crops plant themselves). Returns { harvested, replanted, asked }.
export function buyReplant(state) {
  const H = hydroState(state);
  if (H.replant || state.money < B.hydro.replantPrice) return false;
  state.money -= B.hydro.replantPrice; H.replant = true;
  return true;
}
export function harvestAll(state, rng, now) {
  const H = hydroState(state), out = { harvested: [], replanted: 0, asked: 0 };
  if (!H.replant) return out;
  H.trays.forEach((t, i) => {
    if (!isRipe(t, now)) return;
    const r = harvest(state, i, rng, now); out.harvested.push(r);
    const crop = r.crop;
    if (!cropUnlocked(state, crop) || !(state.inv[CROPS[crop].seed] > 0)) return;
    const s = startPlanting(state, i, crop, rng, now);
    if (s?.asked) out.asked++; else if (s) out.replanted++;
  });
  return out;
}

// --- Strains (SPEC §9.3): breed a crop by burning its produce --------------------------
export const strainGrade = (state, crop) => hydroState(state).strains[crop] ?? 0;
export const strainEffect = (state, crop, g = strainGrade(state, crop)) => B.hydro.strainA * gradeCurve(g);
export const strainCost = (state, crop) => gradeCost(B.hydro.strainBase * B.crops[crop].yield, strainGrade(state, crop) + 1);
export const strainCrops = state => Object.keys(B.crops).filter(c => c !== 'mutant_starfruit' && cropUnlocked(state, c));
export const canBreed = (state, crop) => strainGrade(state, crop) < B.grades.max && (state.inv[CROPS[crop].produce] ?? 0) >= strainCost(state, crop);
export function breed(state, crop) {
  if (!canBreed(state, crop)) return false;
  remove(state, CROPS[crop].produce, strainCost(state, crop));
  hydroState(state).strains[crop] = strainGrade(state, crop) + 1;
  return true;
}
// The pay bonus a drink or snack ingredient gives (Mutant Starfruit counts as starfruit).
export function produceStrainBonus(state, produce) {
  const crop = Object.keys(CROPS).find(c => CROPS[c].produce === produce);
  if (!crop) return 0;
  return strainEffect(state, crop === 'mutant_starfruit' ? 'starfruit' : crop);
}

// Ripe trays wait for a click.
export function tickHydro(state) { ensureTrays(state); }
export function readyCount(state, now = Date.now()) { return hydroState(state).trays.filter(t => isRipe(t, now)).length; }
export function emptyTrays(state) { return ensureTrays(state).map((t, i) => t ? -1 : i).filter(i => i >= 0); }
export { count };
