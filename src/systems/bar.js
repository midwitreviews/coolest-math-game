// Bar logic shared by the minigame, automation and tests: tier unlocks, order weighting and
// order generation. Pure functions of (state, rng).
import { B } from '../balance.js';
import { jobLevel } from './jobs.js';
import { generate } from '../problems/registry.js';
import { CUSTOMERS, LIQUIDS, DENSE, drinkName } from '../content/drinks.js';

export function barState(state) {
  if (!state.bar) state.bar = { served: [] };
  if (!state.bar.served) state.bar.served = [];
  return state.bar;
}
export function tierUnlocked(state, i) {
  const t = B.bar.tiers[i];
  return !!t && jobLevel(state, 'bar') >= t.level && (!t.boss || !!state.unlocks[t.boss]);
}
export function tierLockText(state, i) {
  const t = B.bar.tiers[i];
  if (jobLevel(state, 'bar') < t.level) return `Bar level ${t.level}`;
  if (t.boss && !state.unlocks[t.boss]) return 'Defeat 1.3b The Syrup Smuggler';
  return '';
}
// Weight of each tier (0 if locked). Harder orders take over as easier ones are served well.
export function tierWeights(state) {
  const w = B.bar.weights, served = barState(state).served;
  const n = B.bar.tiers.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    if (!tierUnlocked(state, i)) { out.push(0); continue; }
    const ramp = i === 0 ? 1 : Math.max(w.minWeight, Math.min(1, (served[i - 1] ?? 0) / w.rampServes));
    const fade = tierUnlocked(state, i + 1) ? Math.max(w.fadeFloor, 1 - (served[i + 1] ?? 0) / w.fadeServes) : 1;
    out.push(ramp * fade);
  }
  return out;
}
export function pickTier(state, rng) {
  const ws = tierWeights(state);
  return rng.weighted(ws.map((x, i) => [i, x]).filter(([, x]) => x > 0))[0];
}
const DENSITY_UNITS = { 1: ['g/mL'], 2: ['g/mL', 'g/cm³'], 3: ['g/cm³', 'kg/m³'] };

// A full order: customer, drink name, and one problem per ingredient (pour order).
export function makeOrder(state, rng, tier = pickTier(state, rng)) {
  const t = B.bar.tiers[tier];
  const nIng = rng.int(t.ings[0], t.ings[1]);
  const nDense = Math.min(nIng, rng.int(t.dense[0], t.dense[1]));
  const liquids = rng.shuffle([...LIQUIDS]).slice(0, nIng - nDense);
  const denses = rng.shuffle([...DENSE]).slice(0, nDense);
  const ings = [];
  for (const name of liquids) {
    const p = generate('unit-volume', rng, t.diff, { targetML: rng.float(...B.bar.liquidML) });
    ings.push({ name, p });
  }
  for (const sub of denses) {
    const p = generate('density', rng, t.diff, { mode: 'm2v', substance: sub, rhoUnit: rng.pick(DENSITY_UNITS[t.diff]),
      massUnit: 'g', volUnit: 'mL', targetVolML: rng.float(...B.bar.denseML) });
    ings.push({ name: sub.name, p });
  }
  for (const it of ings) it.p.tol = B.bar.tol;
  return { tier, customer: rng.pick(CUSTOMERS), name: drinkName(rng), ings: rng.shuffle(ings).map(it => ({ ...it, poured: 0, secs: 0, grade: null })) };
}
// How an ingredient line reads on the order card.
export function ingText(it) {
  const q = it.p.params;
  return it.p.type === 'density' ? `${q.mass} g ${it.name} (ρ = ${q.rho} ${q.rhoUnit})` : `${q.value} ${q.from} ${it.name}`;
}
export function recordServed(state, tier, quality) {
  if (quality < B.bar.goodQuality) return;
  const s = barState(state).served;
  while (s.length <= tier) s.push(0);
  s[tier] += 1;
}
