// Bar logic (SPEC §4.1): seats, customer arrivals (online and offline), Accept / Turn away, drink and
// snack orders, grading rewards, the streak and recipe Accel bonuses. Pure functions of (state, rng, now).
import { B } from '../balance.js';
import { jobLevel, addXp } from './jobs.js';
import { generate } from '../problems/registry.js';
import { CUSTOMERS } from '../content/drinks.js';
import { RECIPES, SNACKS } from '../content/recipes.js';
import { itemDef } from '../content/items.js';
import { add, addMoney } from './inventory.js';
import { gearBonus } from './stats.js';
import { emit } from '../events.js';

const FREE = new Set(['water']); // Station Water is free and unlimited

export function barState(state) {
  const b = state.bar ?? (state.bar = {});
  b.seats ??= []; b.recipePoints ??= {}; b.rareKnown ??= {}; b.served ??= {};
  b.streak ??= 1; b.order ??= null; b.nextArrivalAt ??= null;
  return b;
}

// --- what can be ordered ---------------------------------------------------------
export function seatCount(state) {
  const L = jobLevel(state, 'bar');
  let n = 0;
  for (const [lvl, seats] of Object.entries(B.bar.seatsAtLevel)) if (L >= +lvl) n = Math.max(n, seats);
  return n;
}
export function streakCap(state) { return jobLevel(state, 'bar') >= B.bar.streakCapLevel ? B.bar.streakCapHigh : B.bar.streakCap; }
const needsImport = def => def.ingredients.some(i => itemDef(i).type === 'import');
// Unlocked = shows on the menu / roadmap as yours. Rare recipes unlock when their rare ingredient first arrives.
export function recipeUnlocked(state, rid) {
  const r = B.recipes[rid];
  if (r.rare) return !!barState(state).rareKnown[rid] && (!r.lock || !!state.unlocks[r.lock]);
  return jobLevel(state, 'bar') >= r.level && (!r.lock || !!state.unlocks[r.lock]);
}
export function snackUnlocked(state, sid) {
  const d = B.snacks[sid];
  if (!state.unlocks.snacks) return false;
  if (d.rare) return !!barState(state).rareKnown[sid];
  return jobLevel(state, 'bar') >= d.level;
}
// Orderable = customers may ask for it now (SPEC §4.1.1).
function holdsRare(state, def) { return (state.inv[def.rare] ?? 0) >= (def.rareCount ?? 1); }
export function recipeOrderable(state, rid) {
  const r = B.recipes[rid];
  if (!recipeUnlocked(state, rid)) return false;
  if (needsImport(r) && !state.unlocks.shipping) return false;
  return !r.rare || holdsRare(state, r);
}
export function snackOrderable(state, sid) {
  const d = B.snacks[sid];
  if (!snackUnlocked(state, sid)) return false;
  if (!d.rare && needsImport(d) && !state.unlocks.shipping) return false;
  return !d.rare || holdsRare(state, d);
}
export function menu(state) {
  return {
    drinks: Object.keys(B.recipes).filter(r => recipeOrderable(state, r)),
    snacks: Object.keys(B.snacks).filter(s => snackOrderable(state, s)),
  };
}

// --- customers -------------------------------------------------------------------
export function newCustomer(state, rng, forceRecipe = null) {
  const m = menu(state);
  let kind, id;
  if (forceRecipe) { kind = 'drink'; id = forceRecipe; }
  else {
    kind = m.snacks.length && (!m.drinks.length || rng.chance(B.bar.snackShare)) ? 'snack' : 'drink';
    id = rng.pick(kind === 'drink' ? m.drinks : m.snacks);
    if (!id) return null;
  }
  const tourist = kind === 'drink' && !!state.unlocks.tourists && !B.recipes[id].units.every(u => B.touristUnits.includes(u)) && rng.chance(B.bar.touristChance);
  const regular = jobLevel(state, 'bar') >= B.bar.regularsLevel && rng.chance(B.bar.regularChance);
  return { kind, id, name: rng.pick(CUSTOMERS), tourist, regular };
}
// Fill empty seats, one every arrivalSec (also used for offline catch-up).
export function tickBar(state, rng, now) {
  const b = barState(state);
  const n = seatCount(state);
  while (b.seats.length < n) b.seats.push(null);
  const step = B.bar.arrivalSec * B.time.SEC;
  if (b.nextArrivalAt === null) b.nextArrivalAt = now + step;
  while (b.nextArrivalAt <= now) {
    const i = b.seats.findIndex(x => !x);
    if (i < 0) { b.nextArrivalAt = now; break; } // seats full: the clock waits for a free seat
    const c = newCustomer(state, rng);
    if (!c) { b.nextArrivalAt = now + step; break; }
    b.seats[i] = c;
    b.nextArrivalAt += step;
  }
}
function freeSeat(state, idx, now) {
  const b = barState(state);
  b.seats[idx] = null;
  if (b.nextArrivalAt <= now) b.nextArrivalAt = now + B.bar.arrivalSec * B.time.SEC;
}
// Ingredients still needed for a customer's order: [{ id, need, have }]
export function needs(state, c) {
  const def = c.kind === 'drink' ? B.recipes[c.id] : B.snacks[c.id];
  const want = {};
  for (const i of def.ingredients) if (!FREE.has(i)) want[i] = (want[i] ?? 0) + 1;
  const subs = id => (B.bar.substitutes[id] ?? []).reduce((a, x) => a + (state.inv[x] ?? 0), 0);
  return Object.entries(want).map(([id, need]) => ({ id, need, have: (state.inv[id] ?? 0) + subs(id) }));
}
export function canAccept(state, idx) {
  const b = barState(state), c = b.seats[idx];
  return !!c && !b.order && needs(state, c).every(x => x.have >= x.need);
}
export function turnAway(state, idx, now) {
  const b = barState(state);
  if (!b.seats[idx]) return false;
  freeSeat(state, idx, now);
  if (b.streak > 1) emit('streak', `Streak broken (×${b.streak.toFixed(2)}): you turned a customer away.`);
  b.streak = 1;
  return true;
}
export function accept(state, idx, rng, now) {
  if (!canAccept(state, idx)) return null;
  const b = barState(state), c = b.seats[idx];
  for (const x of needs(state, c)) {
    let left = x.need;
    for (const id of [x.id, ...(B.bar.substitutes[x.id] ?? [])]) {
      const n = Math.min(left, state.inv[id] ?? 0); if (!n) continue;
      state.inv[id] -= n; left -= n; if (!state.inv[id]) delete state.inv[id];
    }
  }
  freeSeat(state, idx, now);
  b.order = c.kind === 'drink' ? { ...c, lines: drinkLines(c.id, rng, { tourist: c.tourist }), cur: 0, startedAt: now }
    : { ...c, problem: snackProblem(c.id, rng), length: 0, startedAt: now };
  return b.order;
}

// --- order generation --------------------------------------------------------------
const budget = () => B.bar.glassFill * B.bar.glassMl;
// One problem per poured line. Guarantees the targets sum to ≤ glassFill × glassMl (SPEC §4.1.2).
export function drinkLines(rid, rng, { tourist = false } = {}) {
  const r = B.recipes[rid];
  const units = tourist ? B.touristUnits : r.units;
  for (let attempt = 0; ; attempt++) {
    let defs = r.lines.filter(l => !l.opt || rng.chance(0.5)).map(l => ({ ...l }));
    if (r.massLines) {
      const fixed = defs.filter(l => l.by === 'mass').length;
      const flex = rng.shuffle(defs.filter(l => l.canMass));
      for (let k = 0; k < Math.min(flex.length, rng.int(r.massLines[0], r.massLines[1]) - fixed); k++)
        Object.assign(flex[k], { by: 'mass', name: flex[k].canMass.name, rho: flex[k].canMass.rho });
    }
    let targets = defs.map(l => rng.float(l.ml[0], l.ml[1]));
    const sum = targets.reduce((a, x) => a + x, 0), room = budget() * (attempt < 20 ? 0.92 : 0.7);
    if (sum > room) targets = targets.map(t => t * room / sum);
    const lines = defs.map((l, i) => {
      const p = l.by === 'mass'
        ? generate('density', rng, 1, { mode: 'm2v', substance: { name: l.name, rho: l.rho }, rhoUnit: rng.pick(r.rhoUnits ?? ['g/mL', 'g/cm³']),
          massUnit: 'g', volUnit: 'mL', targetVolML: targets[i] })
        : generate('unit-volume', rng, 1, { targetML: targets[i], units });
      p.tol = B.bar.tol;
      return { ing: l.ing, name: l.name, p, poured: 0, grade: null };
    });
    if (lines.reduce((a, x) => a + x.p.answer, 0) <= budget() || attempt > 60) return lines;
  }
}
export function snackProblem(sid, rng) {
  const d = B.snacks[sid];
  const p = generate('unit-length', rng, d.diff, { targetCm: rng.float(d.cm[0], d.cm[1]) });
  p.tol = B.extruder.tol;
  return p;
}
// How a poured line reads on the order card.
export function lineText(l) {
  const q = l.p.params;
  return l.p.type === 'density' ? `${q.mass} g ${l.name} (ρ = ${q.rho} ${q.rhoUnit})` : `${q.value} ${q.from} ${l.name}`;
}

// --- serving -----------------------------------------------------------------------
// quality in [0, 1]; perfect: every line perfect. Returns a summary for the UI.
export function serve(state, quality, perfect, rng, now) {
  const b = barState(state), o = b.order;
  if (!o) return null;
  const drink = o.kind === 'drink';
  const def = drink ? B.recipes[o.id] : B.snacks[o.id];
  const good = quality >= B.bar.streakQuality;
  const streak = good ? b.streak : 1; // this serve pays at the streak built so far; a poor serve breaks it
  const tipMult = (o.tourist ? B.bar.touristTipMult : 1) * (o.regular ? B.bar.regularTipMult : 1) * (1 + gearBonus(state, 'tips'));
  const pay = def.price * quality * streak;
  const tip = quality >= B.bar.tipQuality ? def.price * B.bar.tipFrac * tipMult * streak : 0;
  addMoney(state, pay + tip);
  const xp = B.bar.xpPerServe * def.xp * quality * streak;
  addXp(state, 'bar', Math.round(xp));
  const res = { kind: o.kind, id: o.id, name: o.name, quality, perfect, pay, tip, xp, streakUsed: streak, tourist: o.tourist, regular: o.regular, order: o };
  if (drink) {
    if (good) {
      const before = b.recipePoints[o.id] ?? 0;
      b.recipePoints[o.id] = Math.min(B.bar.recipePoints, before + quality);
      res.accelGain = def.accel * (b.recipePoints[o.id] - before) / B.bar.recipePoints;
      if (before < B.bar.recipePoints && b.recipePoints[o.id] >= B.bar.recipePoints) emit('recipe', `${RECIPES[o.id].name} is full: +${def.accel} m/s² for good.`, { rare: true });
    }
    if (perfect && rng.chance(B.bar.cheatSheetTipChance)) { add(state, 'cheat_sheet', 1); res.sheet = true; emit('drop', `${cap(o.name)} tipped you a 📝 Cheat Sheet.`); }
    state.stats.drinks = (state.stats.drinks ?? 0) + 1;
  } else {
    res.mass = def.mass * quality * streak * (1 + gearBonus(state, 'snackMass'));
    state.permMass.food += res.mass;
    state.stats.snacks = (state.stats.snacks ?? 0) + 1;
  }
  const oldStreak = b.streak;
  b.streak = good ? Math.min(streakCap(state), Math.round((b.streak + B.bar.streakStep) * 100) / 100) : 1;
  if (!good && oldStreak > 1) emit('streak', `Streak broken (×${oldStreak.toFixed(2)}): quality ${Math.round(quality * 100)}%.`);
  res.streak = b.streak;
  b.served[o.id] = (b.served[o.id] ?? 0) + 1;
  b.order = null;
  return res;
}
const cap = s => s[0].toUpperCase() + s.slice(1);
export function itemLabel(kind, id) { const d = kind === 'drink' ? RECIPES[id] : SNACKS[id]; return `${d.icon} ${d.name}`; }
