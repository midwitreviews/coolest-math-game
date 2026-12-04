// Stats:
//   Force = Mass × Accel
//   Mass  = (base + food Mass) × (1 + Σ equipped gear Mass %)     gear % add, never multiply
//   Accel = base + Σ recipe Accel bonuses + job levels + On a Roll   each recipe fills to its own cap
import { B } from '../balance.js';
import { jobLevel } from './jobs.js';
import { itemDef } from '../content/items.js';
import { cropMass } from './hydro.js';
import { gradeCurve } from './grades.js';

// Gear tolerance bonus for chapter 1 drills (Lab Coat and the like).
export function ch1TolMult(state) { return 1 + gearBonus(state, 'ch1Tol'); }
export function gearBonus(state, key) {
  let s = 0;
  for (const id of Object.values(state.equip)) if (id) {
    const v = itemDef(id).bonus?.[key] ?? 0;
    s += Number.isInteger(v) ? v : v * starMult(gearStars(state, id)) * temperMult(state, id); // stars and Tempering scale % effects; whole units stay
  }
  return s;
}
export function gearStars(state, id) { return Math.min(B.gear.maxStars, Math.max(1, state.gearStars?.[id] ?? 1)); }
// Effect multiplier from stars: ★1 = ×1, each star above adds starStep (★5 = ×1.5).
export function starMult(stars) { return 1 + B.gear.starStep * (Math.max(1, stars) - 1); }
// Mass % of one gear item at its current stars.
export function gearMassPct(state, id) { return (itemDef(id).massPct ?? 0) * starMult(gearStars(state, id)) * temperMult(state, id); }
// Tempering (SPEC §9.3): an item's effect × (1 + A × curve(grade)).
export const temperGrade = (state, id) => state.temper?.[id] ?? 0;
export function temperMult(state, id, g = temperGrade(state, id)) { return 1 + B.temper.A * gradeCurve(g); }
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
  const food = state.permMass?.food ?? 0, crops = cropMass(state);
  const mass = (B.stats.baseMass + food + crops) * (1 + gearPct);
  const recipeParts = [];
  let recipeAccel = 0;
  for (const rid of Object.keys(B.recipes)) {
    const b = recipeBonus(state, rid);
    if (b > 0) { recipeAccel += b; recipeParts.push([rid, b]); }
  }
  const levelAccel = B.stats.levelAccel * Object.keys(B.jobs.xpTables).reduce((a, j) => a + jobLevel(state, j) - 1, 0);
  const roll = onRollAccel(state, now);
  const accel = B.stats.baseAccel + recipeAccel + levelAccel + roll;
  return { mass, accel, force: mass * accel, food, crops, gearPct, gearParts, recipeAccel, recipeParts, levelAccel, roll,
    // legacy fields read by shelved views
    mult: 1, gearMass: mass - (B.stats.baseMass + food + crops), gearAccel: 0, ranks: 0 };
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
// On a Roll (SPEC §1): an Accel buff from the Bar streak at the last good serve, fading over onRollFadeMin.
export function onRollAccel(state, now) {
  const b = state.bar;
  if (!b?.rollAt) return 0;
  const left = 1 - (now - b.rollAt) / (B.bar.onRollFadeMin * B.time.MIN);
  return left > 0 ? Math.max(0, ((b.rollStreak ?? 1) - 1) * B.bar.onRollPerStreak * left) : 0;
}
