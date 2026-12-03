// Stats (SPEC §2.1):
//   Force = Mass × Accel
//   Mass  = (base + food Mass) × (1 + Σ equipped gear Mass %)     gear % add, never multiply
//   Accel = base + Σ recipe Accel bonuses                           each recipe fills to its own cap
// Mastery gives no Accel in chapter 1 (§2.4).
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';

export function gearBonus(state, key) {
  let s = 0;
  for (const id of Object.values(state.equip)) if (id) {
    const v = itemDef(id).bonus?.[key] ?? 0;
    s += Number.isInteger(v) ? v : v * starMult(gearStars(state, id)); // stars scale % effects; whole-unit bonuses stay
  }
  return s;
}
export function anyModuleRunning(state) {
  return (state.automation?.slots ?? []).some(id => id && !state.automation.modules[id]?.jammed && state.automation.modules[id]?.running !== false);
}
export function gearStars(state, id) { return Math.min(B.gear.maxStars, Math.max(1, state.gearStars?.[id] ?? 1)); }
// Effect multiplier from stars: ★1 = ×1, each star above adds starStep (★5 = ×1.5).
export function starMult(stars) { return 1 + B.gear.starStep * (Math.max(1, stars) - 1); }
// Mass % of one gear item at its current stars.
export function gearMassPct(state, id) { return (itemDef(id).massPct ?? 0) * starMult(gearStars(state, id)); }
// Accel bonus a drink recipe currently gives.
export function recipePoints(state, rid) { return state.bar?.recipePoints?.[rid] ?? 0; }
export function recipeFill(state, rid) { return Math.min(1, recipePoints(state, rid) / B.bar.recipePoints); }
export function recipeBonus(state, rid) { return (B.recipes[rid]?.accel ?? 0) * recipeFill(state, rid); }

export function computeStats(state, now = Date.now(), equipOverride = null) {
  const equip = equipOverride ?? state.equip;
  let gearPct = 0;
  const gearParts = [];
  for (const id of Object.values(equip)) {
    if (!id) continue;
    const p = gearMassPct(state, id);
    if (p) { gearPct += p; gearParts.push([id, p]); }
  }
  const food = state.permMass?.food ?? 0;
  const mass = (B.stats.baseMass + food) * (1 + gearPct);
  const recipeParts = [];
  let recipeAccel = 0;
  for (const rid of Object.keys(B.recipes)) {
    const b = recipeBonus(state, rid);
    if (b > 0) { recipeAccel += b; recipeParts.push([rid, b]); }
  }
  const accel = B.stats.baseAccel + recipeAccel;
  return { mass, accel, force: mass * accel, food, gearPct, gearParts, recipeAccel, recipeParts,
    // legacy fields read by shelved views
    mult: 1, gearMass: mass - (B.stats.baseMass + food), gearAccel: 0, ranks: 0 };
}
// ΔForce if `itemId` were equipped (in its natural slot, or `slot`).
export function deltaForce(state, itemId, slot, now = Date.now()) {
  const d = itemDef(itemId);
  if (d.type !== 'gear') return null;
  if (!slot) slot = d.slot === 'trinket' ? (!state.equip.trinket1 ? 'trinket1' : !state.equip.trinket2 ? 'trinket2' : 'trinket1') : d.slot;
  const base = computeStats(state, now).force;
  const eq = { ...state.equip, [slot]: itemId };
  return computeStats(state, now, eq).force - base;
}
