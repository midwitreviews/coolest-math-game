// Shipping Desk (SPEC §6): outpost orders for your surplus → a customs form (an estimate) → a crate. Crates hold one gear
// roll from the outpost's table, imports, Scrap and sometimes a rare seed or a Cheat Sheet. Dock fixtures and tiers use
// the §9.3 grade curve. Pure functions of (state, rng, now).
import { B } from '../balance.js';
import { jobLevel, addXp } from './jobs.js';
import { itemDef } from '../content/items.js';
import { CROPS } from '../content/crops.js';
import { cropUnlocked, strainGrade } from './hydro.js';
import { available, takeForExport } from './storage.js';
import { add } from './inventory.js';
import { gearBonus, gearStars } from './stats.js';
import { gradeCurve, gradeCost } from './grades.js';
import { generate } from '../problems/registry.js';
import { recordSolve } from './mastery.js';
import { emit } from '../events.js';

export const DOCK_FIXTURE_IDS = Object.keys(B.dockFixtures);
export function shipState(state) {
  state.shipping ??= {};
  const s = state.shipping;
  s.slots ??= []; s.blockedUntil ??= []; s.seen ??= {}; s.shipped ??= 0; s.crates ??= []; s.opening ??= null;
  s.sinceNew ??= 0; s.tier ??= 0; s.fixtures ??= {}; for (const f of DOCK_FIXTURE_IDS) s.fixtures[f] ??= 0;
  return s;
}

// --- Dock tiers and fixtures ------------------------------------------------------------
export const dockTier = state => B.dockTiers[shipState(state).tier];
export const nextDockTier = state => B.dockTiers[shipState(state).tier + 1] ?? null;
export function slotCount(state) { return state.unlocks.shipping ? dockTier(state).slots : 0; }
export const dockGrade = (state, id) => shipState(state).fixtures[id] ?? 0;
export const dockEffect = (state, id, g = dockGrade(state, id)) => B.dockFixtures[id].A * gradeCurve(g);
export const dockCost = (state, id) => gradeCost(B.dockFixtures[id].base, dockGrade(state, id) + 1);
export const dockMaxed = (state, id) => dockGrade(state, id) >= dockTier(state).maxGrade;
export const canBuyDock = (state, id) => !dockMaxed(state, id) && state.money >= dockCost(state, id);
export function buyDock(state, id) {
  if (!canBuyDock(state, id)) return false;
  state.money -= dockCost(state, id); shipState(state).fixtures[id]++;
  return true;
}
export function dockRenovationReady(state) { const t = nextDockTier(state); return !!t && !t.later && DOCK_FIXTURE_IDS.every(f => dockMaxed(state, f)); }
export const canDockRenovate = state => dockRenovationReady(state) && state.money >= nextDockTier(state).cost;
export function dockRenovate(state) {
  if (!canDockRenovate(state)) return false;
  state.money -= nextDockTier(state).cost; shipState(state).tier++;
  return true;
}
// What the Scanner shows at its grade: the gear table, its odds, and two picks to choose from.
export function scanner(state) {
  const g = dockGrade(state, 'scanner');
  return { table: g >= B.scanner.table, odds: g >= B.scanner.odds, picks: g >= B.scanner.picks };
}

// --- outposts and orders -------------------------------------------------------------------
export function outpostOpen(state, id) {
  const o = B.outposts[id];
  if (!state.unlocks.shipping) return false;
  return o.lock ? !!state.unlocks[o.lock] : jobLevel(state, 'shipping') >= o.level;
}
export const openOutposts = state => Object.keys(B.outposts).filter(id => outpostOpen(state, id));
const cropOf = produce => Object.keys(CROPS).find(c => CROPS[c].produce === produce && c !== 'mutant_starfruit');
// What an outpost can ask you for: produce you can grow, imports you have received at least once.
export function wantPool(state, id) {
  return B.outposts[id].wants.filter(w => itemDef(w).type === 'import' ? !!shipState(state).seen[w] : cropUnlocked(state, cropOf(w)));
}
// The customs form: an order-of-magnitude question (1, or 2 steps from Shipping Lv 4) until the Customs Office opens,
// then a Fermi estimate.
export const formKind = state => (state.unlocks.customsOffice ? 'fermi' : 'oom');
export function newOrder(state, rng, now, outpost = null) {
  const pool = openOutposts(state).filter(id => wantPool(state, id).length);
  if (!pool.length) return null;
  const id = outpost && pool.includes(outpost) ? outpost : rng.pick(pool);
  const o = B.outposts[id], S = B.shipping, L = jobLevel(state, 'shipping');
  const customs = id === 'customs';
  const wantable = [...wantPool(state, id)];
  const maxKinds = L >= S.kindsLevel ? S.wantKinds[1] : S.wantKinds[0];
  const kinds = Math.min(customs ? maxKinds : rng.int(S.wantKinds[0], maxKinds), wantable.length);
  const wants = {};
  for (let k = 0; k < kinds; k++) {
    const w = wantable.splice(rng.int(0, wantable.length - 1), 1)[0];
    let n = S.wantBase * (1 + S.wantPerLevel * (L - 1)) * rng.float(0.75, 1.25) * (customs ? S.customsMult : 1);
    if (itemDef(w).type === 'import') n /= S.importWantDiv;
    wants[w] = Math.max(1, Math.round(n));
  }
  const rush = L >= S.rushLevel && rng.chance(S.rushChance);
  const crew = rng.int(o.crew[0], o.crew[1]);
  const kind = formKind(state);
  const problem = generate('fermi', rng, 1, { ship: { outpost: o.name, noun: o.noun, crew }, oom: kind === 'oom' ? (L >= S.twoStepLevel ? 2 : 1) : undefined });
  return { outpost: id, wants, rush, expiresAt: rush ? now + S.rushMin * B.time.MIN : null, problem, kind, at: now };
}
// Fills empty slots at once (a dismissed slot waits out its timer); Rush orders expire into a fresh order.
export function tickShipping(state, rng, now) {
  const sh = shipState(state), n = slotCount(state);
  for (let i = 0; i < n; i++) {
    const c = sh.slots[i];
    if (c?.rush && now >= c.expiresAt) {
      sh.slots[i] = null;
      emit('shipping', `Rush order from ${B.outposts[c.outpost].name} expired.`);
    }
    if (sh.slots[i]) continue;
    if ((sh.blockedUntil[i] ?? 0) > now) { sh.slots[i] = null; continue; }
    sh.slots[i] = newOrder(state, rng, now);
  }
}
export function dismissOrder(state, i, now) {
  const sh = shipState(state);
  if (!sh.slots[i]) return false;
  sh.slots[i] = null; sh.blockedUntil[i] = now + B.shipping.dismissMin * B.time.MIN;
  return true;
}
export function canShip(state, c) { return !!c && Object.entries(c.wants).every(([id, n]) => available(state, id) >= n); }
export function starsFor(score, kind = 'oom') { return (kind === 'fermi' ? B.shipping.fermiStars : B.shipping.oomStars).find(b => score <= b.max).stars; }
// The best Strain among an order's produce: its chance to lift the crate one tier.
export function strainBump(state, wants) {
  let best = 0;
  for (const id of Object.keys(wants)) { const c = cropOf(id); if (c) best = Math.max(best, gradeCurve(strainGrade(state, c))); }
  return B.shipping.strainCrateChance * best;
}
// Ship slot i with a customs-form guess. The goods go either way; the stars pick the crate.
export function ship(state, i, guess, rng, now, sec = 30) {
  const sh = shipState(state), c = sh.slots[i];
  if (!canShip(state, c) || !(guess > 0)) return null;
  const S = B.shipping;
  const score = Math.abs(Math.log10(guess / c.problem.answer));
  const stars = starsFor(score, c.kind);
  for (const [id, n] of Object.entries(c.wants)) takeForExport(state, id, n);
  let tier = B.crateTiers.indexOf(S.crateOf[stars]);
  if (c.rush && stars >= S.rushStars) tier = B.crateTiers.length - 1;
  const bumped = tier < B.crateTiers.length - 1 && rng.chance(strainBump(state, c.wants));
  if (bumped) tier++;
  const crate = { tier: B.crateTiers[tier], outpost: c.outpost, at: now };
  sh.crates.push(crate);
  const xp = S.xp[stars];
  addXp(state, 'shipping', xp);
  recordSolve(state, 'fermi', Math.max(0, 1 - score), sec, now);
  sh.shipped++;
  emit('shipping', `Shipped to ${B.outposts[c.outpost].name}: ${'★'.repeat(stars) || 'no stars'} · a ${crate.tier} crate.`);
  sh.slots[i] = newOrder(state, rng, now); // the slot refills at once
  return { stars, score, crate, bumped, xp, guess, problem: c.problem, outpost: c.outpost, rush: c.rush, kind: c.kind };
}
export function readyToShip(state) { return shipState(state).slots.slice(0, slotCount(state)).some(c => canShip(state, c)); }

// --- crates ------------------------------------------------------------------------------------------
export const owns = (state, id) => (state.inv[id] ?? 0) > 0 || Object.values(state.equip).includes(id);
function rollRarity(rng, weights) {
  const total = weights.reduce((a, x) => a + x, 0);
  let x = rng.float(0, total);
  for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x < 0) return i; }
  return weights.length - 1;
}
// The item for a rarity from an outpost's table: that rarity, else the nearest lower one, else the nearest higher.
export function gearOfRarity(outpost, r, rng) {
  const table = B.outposts[outpost].gear;
  const at = k => table.filter(([, rr]) => B.rarities.indexOf(rr) === k).map(([id]) => id);
  for (let k = r; k >= 0; k--) { const ids = at(k); if (ids.length) return rng.pick(ids); }
  for (let k = r + 1; k < B.rarities.length; k++) { const ids = at(k); if (ids.length) return rng.pick(ids); }
  return null;
}
// The chance of each item in an outpost's table for a crate tier (what the Scanner shows), following the fallback rule.
export function gearOdds(outpost, tier) {
  const table = B.outposts[outpost].gear, w = B.crates[tier].rarity, total = w.reduce((a, x) => a + x, 0);
  const has = k => table.some(([, rr]) => B.rarities.indexOf(rr) === k);
  const odds = {};
  w.forEach((wt, r) => {
    let k = r; while (k >= 0 && !has(k)) k--;
    if (k < 0) { k = r; while (!has(k)) k++; }
    const ids = table.filter(([, rr]) => B.rarities.indexOf(rr) === k).map(([id]) => id);
    for (const id of ids) odds[id] = (odds[id] ?? 0) + wt / total / ids.length;
  });
  return odds;
}
export const pityAt = state => B.pity - (jobLevel(state, 'shipping') >= B.shipping.pityLevel ? 1 : 0);
function oneGear(state, crate, rng, { pity = false } = {}) {
  const o = B.outposts[crate.outpost];
  if (pity) {
    const fresh = o.gear.map(([id]) => id).filter(id => !owns(state, id));
    if (fresh.length) return rng.pick(fresh);
  }
  let r = rollRarity(rng, B.crates[crate.tier].rarity);
  if (crate.tier === 'gold' && rng.chance(dockEffect(state, 'seal'))) r = Math.min(B.rarities.length - 1, r + 1); // the Seal
  return gearOfRarity(crate.outpost, r, rng);
}
// Open the oldest crate: everything but the gear goes straight in; the gear waits in `opening` until chosen (one option,
// or two with a top-grade Scanner).
export function openCrate(state, rng) {
  const sh = shipState(state);
  if (sh.opening || !sh.crates.length) return null;
  const crate = sh.crates.shift(), C = B.crates[crate.tier], S = B.shipping, L = jobLevel(state, 'shipping'), o = B.outposts[crate.outpost];
  const pity = sh.sinceNew >= pityAt(state) - 1;
  const options = [oneGear(state, crate, rng, { pity })];
  if (scanner(state).picks) {
    let second = oneGear(state, crate, rng);
    for (let k = 0; k < 4 && second === options[0] && o.gear.length > 1; k++) second = oneGear(state, crate, rng);
    if (second !== options[0]) options.push(second);
  }
  const extra = [];
  if (crate.tier === 'gold') for (let k = 0; k < gearBonus(state, 'gearRolls'); k++) extra.push(oneGear(state, crate, rng)); // Lucky Dice
  const imports = {};
  const kinds = rng.int(C.imports[0], C.imports[1]) + (L >= S.biggerLevel ? 1 : 0);
  for (let k = 0; k < kinds; k++) { const id = rng.pick(o.imports); imports[id] = (imports[id] ?? 0) + (id === 'cheat_sheet' ? 1 : rng.int(S.importUnits[0], S.importUnits[1])); }
  for (const [id, n] of Object.entries(imports)) { add(state, id, n, { silent: true }); sh.seen[id] = true; }
  const scrap = Math.round(C.scrap * (L >= S.scrapLevel ? S.scrapMult : 1)) + gearBonus(state, 'scrapBonus');
  add(state, 'scrap', scrap, { silent: true });
  const seedMult = L >= S.seedLevel ? B.seedLevelMult : 1;
  const seed = rng.chance(C.seedChance * seedMult); if (seed) add(state, 'seed_mutant_starfruit', 1, { silent: true });
  const sheet = rng.chance(C.sheetChance); if (sheet) add(state, 'cheat_sheet', 1, { silent: true });
  const extraGot = extra.map(id => grantGear(state, id));
  sh.opening = { tier: crate.tier, outpost: crate.outpost, options, imports, scrap, seed, sheet, extra: extraGot, pity };
  return options.length === 1 ? chooseGear(state, 0) : sh.opening;
}
// Take one of the offered gear items (duplicates add a star). Ends the opening.
export function chooseGear(state, k) {
  const sh = shipState(state), op = sh.opening;
  if (!op || !op.options[k]) return null;
  const isNew = !owns(state, op.options[k]);
  const got = grantGear(state, op.options[k]);
  sh.sinceNew = isNew ? 0 : sh.sinceNew + 1;
  sh.opening = null;
  return { ...op, got };
}
// Duplicates raise an owned item's stars.
export function grantGear(state, id) {
  if (!owns(state, id)) { add(state, id, 1, { silent: true }); emit(itemDef(id).rare ? 'rare' : 'drop', `${itemDef(id).rare ? 'RARE: ' : 'Gear: '}${itemDef(id).icon} ${itemDef(id).name}!`, { rare: !!itemDef(id).rare, id }); return { id, stars: 1, dup: false }; }
  state.gearStars ??= {};
  const before = gearStars(state, id), after = Math.min(B.gear.maxStars, before + 1);
  state.gearStars[id] = after;
  emit('drop', after > before ? `${itemDef(id).icon} ${itemDef(id).name} ★${after}!` : `${itemDef(id).icon} ${itemDef(id).name} is already ★${B.gear.maxStars}.`, { id });
  return { id, stars: after, dup: true, maxed: after === before };
}
