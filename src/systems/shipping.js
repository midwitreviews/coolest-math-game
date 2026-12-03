// Shipping Desk (SPEC §4.3): contracts from outposts, customs-form Fermi, imports, rare recipes, gear rolls.
import { B } from '../balance.js';
import { jobLevel, addXp } from './jobs.js';
import { itemDef } from '../content/items.js';
import { CROPS } from '../content/crops.js';
import { RECIPES, SNACKS } from '../content/recipes.js';
import { cropUnlocked } from './hydro.js';
import { store, available, takeForExport, storage, isShelfItem } from './storage.js';
import { add } from './inventory.js';
import { barState } from './bar.js';
import { gearBonus, gearStars } from './stats.js';
import { itemOn } from './content.js';
import { generate } from '../problems/registry.js';
import { recordSolve } from './mastery.js';
import { emit } from '../events.js';

export function shipState(state) {
  state.shipping ??= {};
  const s = state.shipping;
  s.slots ??= []; s.nextAt ??= []; s.seen ??= {}; s.pinned ??= null; s.shipped ??= 0;
  return s;
}
const fromTable = (table, L) => { let v = 0; for (const [lv, n] of Object.entries(table)) if (L >= +lv) v = n; return v; };
export function slotCount(state) { return state.unlocks.shipping ? fromTable(B.shipping.slotsAtLevel, jobLevel(state, 'shipping')) : 0; }
export function refreshMs(state) {
  return B.shipping.refreshMin * B.time.MIN * (jobLevel(state, 'shipping') >= B.shipping.fasterLevel ? B.shipping.fasterMult : 1);
}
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
function rollOffer(rng, table) {
  const total = table.reduce((a, o) => a + o.w, 0);
  let x = rng.float(0, total);
  for (const o of table) { x -= o.w; if (x < 0) return o; }
  return table[table.length - 1];
}
export function newContract(state, rng, now, outpost = null) {
  const pool = openOutposts(state).filter(id => wantPool(state, id).length);
  if (!pool.length) return null;
  const id = outpost && pool.includes(outpost) ? outpost : rng.pick(pool);
  const o = B.outposts[id], S = B.shipping, L = jobLevel(state, 'shipping');
  const customs = id === 'customs';
  const wantable = [...wantPool(state, id)];
  const kinds = customs ? Math.min(S.wantKinds[1], wantable.length) : Math.min(rng.int(S.wantKinds[0], S.wantKinds[1]), wantable.length);
  const wants = {};
  let rolls = 0;
  for (let k = 0; k < kinds; k++) {
    const w = wantable.splice(rng.int(0, wantable.length - 1), 1)[0];
    const imp = itemDef(w).type === 'import';
    let n = S.wantBase * (1 + S.wantPerLevel * (L - 1)) * rng.float(0.75, 1.25) * (customs ? S.customsMult : 1);
    if (imp) n /= 4; // imports are scarce: a few at a time
    wants[w] = Math.max(1, Math.round(n));
    rolls += S.offerPerKind * (imp && itemDef(w).rare ? S.rareWantMult : 1);
  }
  if (customs) rolls *= S.customsMult;
  const offers = {}, upgrades = {};
  for (let r = 0; r < rolls; r++) {
    const pick = rollOffer(rng, o.offers.filter(x => !x.id || itemOn(x.id)));
    if (pick.upgrade) upgrades[pick.upgrade] = (upgrades[pick.upgrade] ?? 0) + 1;
    else if (pick.bundle) for (const [b, n] of Object.entries(pick.bundle)) offers[b] = (offers[b] ?? 0) + n;
    else offers[pick.id] = (offers[pick.id] ?? 0) + rng.int(pick.n[0], pick.n[1]);
  }
  const rush = L >= S.rushLevel && rng.chance(S.rushChance);
  const crew = rng.int(o.crew[0], o.crew[1]);
  const problem = generate('fermi', rng, 1, { ship: { outpost: o.name, noun: o.noun, crew } });
  return { outpost: id, wants, offers, upgrades, rush, expiresAt: rush ? now + S.rushMin * B.time.MIN : null, problem, at: now };
}
// Fills empty slots on their timers (also offline); new slots get a contract at once; Rush contracts expire.
export function tickShipping(state, rng, now) {
  const sh = shipState(state), n = slotCount(state);
  for (let i = 0; i < n; i++) {
    const c = sh.slots[i];
    if (c?.rush && now >= c.expiresAt) {
      sh.slots[i] = null; sh.nextAt[i] = c.expiresAt + refreshMs(state);
      if (sh.pinned === i) sh.pinned = null;
      emit('shipping', `Rush contract from ${B.outposts[c.outpost].name} expired.`);
      continue;
    }
    if (c) continue;
    if (sh.slots[i] === undefined) { sh.nextAt[i] = now; } // a new slot opens with a contract
    sh.nextAt[i] ??= now + refreshMs(state);
    if (now >= sh.nextAt[i]) {
      const made = newContract(state, rng, sh.nextAt[i]);
      sh.slots[i] = made; sh.nextAt[i] = made ? null : now + refreshMs(state);
    } else sh.slots[i] = null;
  }
}
export function canShip(state, c) { return !!c && Object.entries(c.wants).every(([id, n]) => available(state, id) >= n); }
export function starsFor(score) { return B.shipping.stars.find(b => score <= b.max); }
// Duplicates raise an owned item's stars (SPEC §4.5).
export function grantGear(state, id) {
  const owned = (state.inv[id] ?? 0) > 0 || Object.values(state.equip).includes(id);
  if (!owned) { add(state, id, 1, { silent: true }); emit(itemDef(id).rare ? 'rare' : 'drop', `${itemDef(id).rare ? 'RARE: ' : 'Gear: '}${itemDef(id).icon} ${itemDef(id).name}!`, { rare: !!itemDef(id).rare, id }); return { id, stars: 1, dup: false }; }
  state.gearStars ??= {};
  const before = gearStars(state, id), after = Math.min(B.gear.maxStars, before + 1);
  state.gearStars[id] = after;
  emit('drop', after > before ? `${itemDef(id).icon} ${itemDef(id).name} ★${after}!` : `${itemDef(id).icon} ${itemDef(id).name} is already ★${B.gear.maxStars}.`, { id });
  return { id, stars: after, dup: true, maxed: after === before };
}
// First receipt of a rare ingredient unlocks its rare recipe(s) (banner + NEW badge).
function noteSeen(state, id) {
  const sh = shipState(state);
  if (sh.seen[id]) return;
  sh.seen[id] = true;
  const b = barState(state);
  for (const [rid, r] of Object.entries(B.recipes)) if (r.rare === id && !b.rareKnown[rid]) {
    b.rareKnown[rid] = true; state.newBadges[`recipe:${rid}`] = true;
    emit('unlock', `Rare recipe: ${RECIPES[rid].icon} ${RECIPES[rid].name}!`, { job: 'bar', banner: 'RARE RECIPE!', rare: true });
  }
  for (const [sid, d] of Object.entries(B.snacks)) if (d.rare === id && !b.rareKnown[sid]) {
    b.rareKnown[sid] = true; state.newBadges[`snack:${sid}`] = true;
    emit('unlock', `Rare snack: ${SNACKS[sid].icon} ${SNACKS[sid].name}!`, { job: 'bar', banner: 'RARE RECIPE!', rare: true });
  }
}
// Ship slot i with a customs-form guess. The goods go either way; stars scale the imports.
export function ship(state, i, guess, rng, now, sec = 30) {
  const sh = shipState(state), c = sh.slots[i];
  if (!canShip(state, c) || !(guess > 0)) return null;
  const S = B.shipping, L = jobLevel(state, 'shipping');
  const score = Math.abs(Math.log10(guess / c.problem.answer));
  const band = starsFor(score);
  for (const [id, n] of Object.entries(c.wants)) takeForExport(state, id, n);
  const mult = band.mult * (c.rush ? S.rushMult : 1);
  const got = [];
  for (const [id, n0] of Object.entries(c.offers)) {
    const n = Math.round(n0 * mult);
    if (isShelfItem(id)) { const r = store(state, id, n); got.push({ id, n, hold: r.hold, compost: r.compost }); noteSeen(state, id); }
    else { add(state, id, n, { silent: true }); got.push({ id, n }); }
  }
  for (const [u, n] of Object.entries(c.upgrades)) {
    const st = storage(state);
    if (u === 'shelving') st.shelving = (st.shelving ?? 0) + n;
    if (u === 'hold') st.holdUpg = (st.holdUpg ?? 0) + n;
  }
  let rolls = band.gear >= 1 ? 1 : rng.chance(band.gear) ? 1 : 0;
  if (band.stars === 3) rolls += (L >= S.doubleGearLevel ? 1 : 0) + gearBonus(state, 'gearRolls');
  const gear = [];
  for (let r = 0; r < rolls; r++) gear.push(grantGear(state, rng.pick(B.outposts[c.outpost].gear)));
  const xp = S.xp[band.stars];
  addXp(state, 'shipping', xp);
  recordSolve(state, 'fermi', Math.max(0, 1 - score), sec, now);
  sh.shipped++;
  emit('shipping', `Shipped to ${B.outposts[c.outpost].name}: ${'★'.repeat(band.stars) || 'no stars'}.`);
  if (sh.pinned === i && L >= S.standingLevel) { // standing order: same trade again, new customs form
    const again = newContract(state, rng, now, c.outpost);
    sh.slots[i] = again ? { ...again, wants: c.wants, offers: c.offers, upgrades: c.upgrades, rush: false, expiresAt: null } : null;
    if (!again) sh.nextAt[i] = now + refreshMs(state);
  } else { sh.slots[i] = null; sh.nextAt[i] = now + refreshMs(state); }
  return { stars: band.stars, score, mult, got, upgrades: c.upgrades, gear, xp, guess, problem: c.problem, outpost: c.outpost, rush: c.rush };
}
export function pin(state, i) { const sh = shipState(state); if (jobLevel(state, 'shipping') < B.shipping.standingLevel) return false; sh.pinned = sh.pinned === i ? null : i; return true; }
export function readyToShip(state) { return shipState(state).slots.slice(0, slotCount(state)).some(c => canShip(state, c)); }
