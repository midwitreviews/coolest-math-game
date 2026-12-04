// Bar logic (SPEC §4): seats that are always full, customer types, the shooter layer order, the twists (Rounds,
// layered shooters, Earth tourists, shaken drinks), serving, the streak, recipe stars and Muscle Memory,
// Signature milestones, fixtures with grades α → ω, and renovations. Pure functions of (state, rng, now).
import { B } from '../balance.js';
import { jobLevel, addXp } from './jobs.js';
import { generate } from '../problems/registry.js';
import { roundLine, shakenLines, shooterLines, rhoGml } from '../problems/bar-twists.js';
import { CUSTOMERS } from '../content/drinks.js';
import { RECIPES, SNACKS, BOTTLES } from '../content/recipes.js';
import { itemDef } from '../content/items.js';
import { add, addMoney } from './inventory.js';
import { gearBonus } from './stats.js';
import { gradeMinigame, parseNumber } from './grading.js';
import { emit } from '../events.js';

const FREE = new Set(['water']); // Station Water is free and unlimited
export const FIXTURE_IDS = Object.keys(B.fixtures);

export function barState(state) {
  const b = state.bar ?? (state.bar = {});
  b.seats ??= []; b.recipePoints ??= {}; b.served ??= {}; b.good ??= {};
  b.streak ??= 1; b.order ??= null; b.tier ??= 0;
  b.fixtures ??= {}; for (const f of FIXTURE_IDS) b.fixtures[f] ??= 0;
  b.rollAt ??= null; b.rollStreak ??= 1;
  return b;
}

// --- grades, fixtures and tiers -----------------------------------------------------
// Benefit curve: 0 at no grade, 1 at ω (SPEC §9.3).
import { gradeCurve, gradeCost } from './grades.js';
import { produceStrainBonus } from './hydro.js';
import { allObtainable, sourceLock } from './sources.js';
export { gradeCurve, gradeCost };
export function tierDef(state) { return B.barTiers[barState(state).tier]; }
export function seatCount(state) { return tierDef(state).seats; }
export function fixtureGrade(state, id) { return barState(state).fixtures[id] ?? 0; }
export function fixtureEffect(state, id, grade = fixtureGrade(state, id)) { return B.fixtures[id].A * gradeCurve(grade); }
export function fixtureCost(state, id) { return gradeCost(B.fixtures[id].base, fixtureGrade(state, id) + 1); }
export function fixtureMaxed(state, id) { return fixtureGrade(state, id) >= tierDef(state).maxGrade; }
export function canBuyFixture(state, id) { return !fixtureMaxed(state, id) && state.money >= fixtureCost(state, id); }
export function buyFixture(state, id) {
  if (!canBuyFixture(state, id)) return false;
  state.money -= fixtureCost(state, id);
  barState(state).fixtures[id]++;
  return true;
}
export function nextTier(state) { return B.barTiers[barState(state).tier + 1] ?? null; }
export function renovationReady(state) { const t = nextTier(state); return !!t && !t.later && FIXTURE_IDS.every(f => fixtureMaxed(state, f)); }
export function canRenovate(state) { return renovationReady(state) && state.money >= nextTier(state).cost; }
export function renovate(state, rng) {
  if (!canRenovate(state)) return false;
  state.money -= nextTier(state).cost;
  barState(state).tier++;
  tickBar(state, rng);
  return true;
}
export function streakCap(state) { return B.bar.streakCapBase + fixtureEffect(state, 'chalkboard'); }
export function payMult(state) { return tierDef(state).payMult * (1 + fixtureEffect(state, 'glassware')); }
export function tipMult(state) { return 1 + fixtureEffect(state, 'tipjar') + gearBonus(state, 'tips'); }

// Signature milestones: each threshold of good serves raises the recipe's price.
export function signatureLevel(state, rid) { const n = barState(state).good[rid] ?? 0; return B.bar.signatureAt.filter(x => n >= x).length; }
export function nextSignature(state, rid) { const n = barState(state).good[rid] ?? 0; return B.bar.signatureAt.find(x => n < x) ?? null; }
// Menu price: signature milestones × (1 + Σ Strain bonuses of the produce in it).
export function strainMult(state, kind, id) {
  const ings = (kind === 'drink' ? B.recipes[id] : B.snacks[id]).ingredients ?? [];
  return 1 + ings.reduce((a, ing) => a + produceStrainBonus(state, ing), 0);
}
export function priceOf(state, kind, id) {
  const base = kind === 'drink' ? B.recipes[id].price * Math.pow(B.bar.signatureMult, signatureLevel(state, id)) : B.snacks[id].price;
  return base * strainMult(state, kind, id);
}
export function mastered(state, rid) { return (barState(state).recipePoints[rid] ?? 0) >= B.bar.recipePoints - 1e-9; }

export { onRollAccel } from './stats.js';

// --- what can be ordered ---------------------------------------------------------
export function recipeUnlocked(state, rid) {
  const r = B.recipes[rid];
  return jobLevel(state, 'bar') >= r.level && (!r.lock || !!state.unlocks[r.lock]);
}
export function snackUnlocked(state, sid) {
  const d = B.snacks[sid];
  if (!state.unlocks.snacks) return false;
  if (d.rare) return (state.inv[d.rare] ?? 0) > 0;
  return jobLevel(state, 'bar') >= d.level;
}
// On the menu but missing an ingredient you can't get yet (e.g. berries before Hydroponics Lv 4): customers don't order it.
export function orderable(state, kind, id) {
  const d = kind === 'drink' ? B.recipes[id] : B.snacks[id];
  return (kind === 'drink' ? recipeUnlocked(state, id) : snackUnlocked(state, id)) && allObtainable(state, d.ingredients.filter(i => !FREE.has(i)));
}
// Why a menu item isn't ordered yet: the missing ingredients' sources (empty if it is).
export function orderLocks(state, kind, id) {
  const d = kind === 'drink' ? B.recipes[id] : B.snacks[id];
  return d.ingredients.map(i => sourceLock(state, i)).filter(Boolean);
}
export function menu(state) {
  return {
    drinks: Object.keys(B.recipes).filter(r => recipeUnlocked(state, r)),
    snacks: Object.keys(B.snacks).filter(s => snackUnlocked(state, s)),
  };
}
export function typeUnlocked(state, t) { const d = B.bar.types[t]; return jobLevel(state, 'bar') >= (d.level ?? 1) && (!d.lock || !!state.unlocks[d.lock]); }
export function shakenUnlocked(state) { return jobLevel(state, 'bar') >= B.bar.shakenLevel; }

// --- customers -------------------------------------------------------------------
export function typeWeights(state) {
  const neon = 1 + fixtureEffect(state, 'neon');
  const out = {};
  for (const [t, d] of Object.entries(B.bar.types)) if (typeUnlocked(state, t)) out[t] = d.w * (B.bar.neonTypes.includes(t) ? neon : 1);
  return out;
}
function weighted(rng, weights) {
  const e = Object.entries(weights), sum = e.reduce((a, [, w]) => a + w, 0);
  let r = rng.float(0, sum);
  for (const [k, w] of e) { r -= w; if (r <= 0) return k; }
  return e[e.length - 1][0];
}
// Receipts and the Precision Scale (SPEC §4.2, after the Supply Requisition): some drink orders end with a receipt
// (total volume, right sig figs, × pay) or a percent uncertainty for a mass line (× tip).
export function newCustomer(state, rng, opts = {}) {
  const c = baseCustomer(state, rng, opts);
  if (!c || c.kind !== 'drink' || opts.recipe) return c;
  const r = B.recipes[c.id];
  if (c.type === 'critic' || (state.unlocks.receipts && c.type !== 'intern' && !r.shooter && rng.chance(B.bar.receiptChance))) c.receipt = true;
  else if (state.unlocks.scale && c.twist !== 'shaken' && r.lines.some(l => l.by === 'mass') && rng.chance(B.bar.uncChance)) c.unc = true;
  return c;
}
function baseCustomer(state, rng, { type: forceType, recipe } = {}) {
  const all = menu(state);
  if (!all.drinks.length) return null;
  // Only what you can make; if somehow nothing is, fall back to the whole menu so seats never stay empty.
  const m = { drinks: all.drinks.filter(r => orderable(state, 'drink', r)), snacks: all.snacks.filter(x => orderable(state, 'snack', x)) };
  if (!m.drinks.length) m.drinks = all.drinks;
  const plain = m.drinks.filter(r => !B.recipes[r].shooter);
  const name = rng.pick(CUSTOMERS);
  if (recipe) return { kind: 'drink', id: recipe, type: forceType ?? 'crew', name };
  const type = forceType ?? weighted(rng, typeWeights(state));
  switch (type) {
    case 'intern': {
      const id = plain.slice().sort((a, b) => B.recipes[a].level - B.recipes[b].level)[0];
      return { kind: 'drink', id, type, name };
    }
    case 'table': return { kind: 'drink', id: rng.pick(plain), type, name, twist: 'round', n: rng.int(B.bar.types.table.n[0], B.bar.types.table.n[1]) };
    case 'tourist': return { kind: 'drink', id: rng.pick(plain), type, name, tourist: true };
    case 'critic': return { kind: 'drink', id: rng.pick(plain), type, name };
    case 'vip': {
      const shooter = m.drinks.find(r => B.recipes[r].shooter);
      const opts = [...(shooter ? ['shooter'] : []), ...(shakenUnlocked(state) ? ['shaken'] : [])];
      const pick = opts.length ? rng.pick(opts) : null;
      if (pick === 'shooter') return { kind: 'drink', id: shooter, type, name };
      return { kind: 'drink', id: rng.pick(plain), type, name, twist: pick === 'shaken' ? 'shaken' : undefined };
    }
    default: {
      if (m.snacks.length && rng.chance(B.bar.snackShare)) return { kind: 'snack', id: rng.pick(m.snacks), type: 'crew', name };
      const id = rng.pick(m.drinks);
      const shaken = !B.recipes[id].shooter && shakenUnlocked(state) && rng.chance(B.bar.shakenChance);
      return { kind: 'drink', id, type: 'crew', name, twist: shaken ? 'shaken' : undefined };
    }
  }
}
// Every seat always holds a customer (SPEC §4.1): fill empty ones at once.
export function tickBar(state, rng) {
  const b = barState(state), n = seatCount(state);
  while (b.seats.length < n) b.seats.push(null);
  if (b.seats.length > n) b.seats.length = n;
  for (let i = 0; i < n; i++) {
    const c = b.seats[i];
    // A customer from an old save who wants something you can't get yet is swapped for one who doesn't.
    if (c && !b.order && !orderable(state, c.kind, c.id) && menu(state).drinks.some(r => orderable(state, 'drink', r))) b.seats[i] = null;
    if (!b.seats[i]) b.seats[i] = newCustomer(state, rng);
  }
}
const defOf = c => (c.kind === 'drink' ? B.recipes[c.id] : B.snacks[c.id]);
// Ingredients a customer's order needs: [{ id, need, have, basic }]. A round needs one set per drink.
export function needs(state, c) {
  const want = {};
  for (const i of defOf(c).ingredients) if (!FREE.has(i)) want[i] = (want[i] ?? 0) + (c.n ?? 1);
  const subs = id => (B.bar.substitutes[id] ?? []).reduce((a, x) => a + (state.inv[x] ?? 0), 0);
  return Object.entries(want).map(([id, need]) => ({ id, need, have: (state.inv[id] ?? 0) + subs(id), basic: B.barBasics.includes(id) || B.shop.snackSupplies.includes(id) }));
}
// Basics you could buy right now to serve this customer: { cost, items: {id: n} } or null if produce is missing.
export function shortfall(state, c) {
  const items = {}; let cost = 0;
  for (const x of needs(state, c)) if (x.have < x.need) {
    if (!x.basic || (B.shop.snackSupplies.includes(x.id) && !state.unlocks.snacks)) return null;
    items[x.id] = x.need - x.have; cost += items[x.id] * itemDef(x.id).buy;
  }
  return { cost, items };
}
export function buyShortfall(state, c) {
  const s = shortfall(state, c);
  if (!s || !s.cost || state.money < s.cost) return false;
  state.money -= s.cost;
  for (const [id, n] of Object.entries(s.items)) state.inv[id] = (state.inv[id] ?? 0) + n;
  return true;
}
export function canAccept(state, idx) {
  const b = barState(state), c = b.seats[idx];
  return !!c && !b.order && needs(state, c).every(x => x.have >= x.need);
}
export function dismiss(state, idx, rng) {
  const b = barState(state);
  if (!b.seats[idx] || b.order) return false;
  b.seats[idx] = newCustomer(state, rng);
  if (b.streak > 1) emit('streak', `Streak broken (×${b.streak.toFixed(2)}): you dismissed a customer.`);
  b.streak = 1;
  return true;
}
// Use up the ingredients. The Press may save produce. Returns how many produce units it saved.
function consume(state, c, rng) {
  const press = fixtureEffect(state, 'press');
  let saved = 0;
  for (const x of needs(state, c)) {
    let left = x.need;
    if (itemDef(x.id).type === 'produce' && press > 0) for (let k = 0; k < x.need; k++) if (rng.chance(press)) { left--; saved++; }
    for (const id of [x.id, ...(B.bar.substitutes[x.id] ?? [])]) {
      const n = Math.min(left, state.inv[id] ?? 0); if (!n) continue;
      state.inv[id] -= n; left -= n; if (!state.inv[id]) delete state.inv[id];
    }
  }
  return saved;
}
export function accept(state, idx, rng, now) {
  if (!canAccept(state, idx)) return null;
  const b = barState(state), c = b.seats[idx];
  const saved = consume(state, c, rng);
  b.seats[idx] = newCustomer(state, rng);
  if (c.kind === 'snack') b.order = { ...c, problem: snackProblem(c.id, rng), length: 0, startedAt: now, acceptedAt: now, saved };
  else {
    const { lines, vessel } = orderLines(state, c, rng);
    const shooter = !!B.recipes[c.id].shooter;
    b.order = { ...c, lines, vessel, cur: 0, startedAt: now, acceptedAt: now, saved, shooter, // startedAt restarts per line (mastery timing); acceptedAt times the tip
      stage: shooter ? 'mise' : 'pour', dropped: [], shelf: shooter ? miseShelf(lines, rng) : [] }; // ingredients go in by themselves; a shooter's layer order is yours
  }
  return b.order;
}

// --- order generation --------------------------------------------------------------
export const vesselDef = v => B.bar.vessels[v];
const budget = v => B.bar.glassFill * vesselDef(v).ml;
// The lines of an order and the vessel they go in.
export function orderLines(state, c, rng) {
  const r = B.recipes[c.id];
  if (r.shooter) {
    const extra = rng.shuffle(r.pool.slice()).slice(0, r.layers - r.lines.length);
    const d = jobLevel(state, 'bar');
    return { vessel: 'shot', lines: shooterLines(rng, [...r.lines, ...extra], { ml: r.lines[0].ml, rhoUnits: d >= B.bar.types.tourist.level ? ['g/mL', 'g/cm³', 'kg/m³'] : ['g/mL', 'g/cm³'] }) };
  }
  if (c.twist === 'shaken') {
    const defs = r.lines.filter(l => !l.opt || rng.chance(0.5)).map(l => ({ ing: l.ing, name: l.name }));
    return { vessel: 'glass', lines: shakenLines(rng, defs, r.units, { budgetMl: budget('glass') }) };
  }
  const lines = drinkLines(c.id, rng, { tourist: !!c.tourist, scale: !!state.unlocks.scale });
  if (c.twist === 'round') return { vessel: 'pitcher', lines: lines.map(l => ({ ...l, p: roundLine(l.p, c.n) })) };
  return { vessel: 'glass', lines };
}
// One problem per poured line. Guarantees the targets sum to ≤ glassFill × the glass.
export function drinkLines(rid, rng, { tourist = false, scale = false } = {}) {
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
    const sum = targets.reduce((a, x) => a + x, 0), room = budget('glass') * (attempt < 20 ? 0.92 : 0.7);
    if (sum > room) targets = targets.map(t => t * room / sum);
    const lines = defs.map((l, i) => {
      const p = l.by === 'mass'
        ? generate('density', rng, 1, { mode: 'm2v', substance: { name: l.name, rho: l.rho }, rhoUnit: rng.pick(r.rhoUnits ?? ['g/mL', 'g/cm³']), massUnc: scale,
          massUnit: 'g', volUnit: 'mL', targetVolML: targets[i] })
        : generate('unit-volume', rng, 1, { targetML: targets[i], units });
      p.tol = B.bar.tol;
      return { ing: l.ing, name: l.name, p, poured: 0, grade: null };
    });
    if (lines.reduce((a, x) => a + x.p.answer, 0) <= budget('glass') || attempt > 60) return lines;
  }
}
export function snackProblem(sid, rng) {
  const d = B.snacks[sid];
  const p = generate('unit-length', rng, d.diff, { targetCm: rng.float(d.cm[0], d.cm[1]), fromUnits: d.from });
  p.tol = B.extruder.tol;
  return p;
}
// How a poured line reads on the order card (per drink for a round; the share for a shaken drink).
export function lineText(l) {
  const q = l.p.params;
  if (l.p.twist === 'shaken') return `${q.pct}% ${l.name}`;
  return l.p.type === 'density' ? `${q.mass}${q.massUnc ? ` ± ${q.massUnc}` : ''} g ${l.name} (ρ = ${q.rho} ${q.rhoUnit})` : `${q.value} ${q.from} ${l.name}`;
}
// The question after the pour, if the customer wants one: a receipt or a percent uncertainty. Null if none.
export function extraProblem(state, o, rng) {
  if (o.kind !== 'drink') return null;
  if (o.receipt) return generate('receipt', rng, 1, { amounts: o.lines.map(l => l.poured), names: o.lines.map(l => l.name) });
  const m = o.unc && o.lines.find(l => l.p.params?.massUnc);
  return m ? generate('uncertainty', rng, 1, { mass: m.p.params.mass, unc: m.p.params.massUnc, name: `the ${m.name}` }) : null;
}
// Grade it: a receipt needs the right value AND sig figs; a percent uncertainty within uncTol, or its 1-sig-fig rounding.
export function gradeExtra(p, input) {
  if (p.type === 'receipt') return gradeMinigame(p, input).correct === true;
  const v = parseNumber(input);
  if (v === null) return false;
  return Math.abs(v - p.answer) / p.answer <= p.tol || v === Number(p.answer.toPrecision(1));
}

// --- layering a shooter ----------------------------------------------------------------
// The shelf for a shooter: each layer's bottle and its look-alike, shuffled.
export function miseShelf(lines, rng) {
  const out = [];
  for (const name of new Set(lines.map(l => l.name))) {
    const b = BOTTLES[name] ?? { rho: 1, twin: null };
    out.push({ name, rho: b.rho, real: true });
    if (b.twin) out.push({ name: b.twin.name, rho: b.twin.rho, real: false, of: name });
  }
  return rng.shuffle(out);
}
// Drop a bottle into the shot glass: the drop order is the pour order (bottom layer first).
// Returns { ok, msg, done }.
export function miseDrop(state, name) {
  const o = barState(state).order;
  if (!o || o.stage !== 'mise') return { ok: false, msg: 'Nothing to prepare.' };
  const want = o.lines.map(l => l.name);
  if (o.dropped.includes(name)) return { ok: false, msg: `The ${name} is already in.` };
  if (!want.includes(name)) {
    const bottle = o.shelf.find(x => x.name === name);
    return { ok: false, msg: `That's ${name}${bottle && !o.shooter ? ` (ρ = ${bottle.rho} g/mL)` : ''}, a look-alike. Read the order card again.` };
  }
  o.dropped.push(name);
  if (o.dropped.length < new Set(want).size) return { ok: true, done: false };
  if (o.shooter) {
    o.lines = o.dropped.map(n => o.lines.find(l => l.name === n));
    o.mixed = o.lines.some((l, i) => i > 0 && rhoGml(l.p.params) > rhoGml(o.lines[i - 1].p.params));
  }
  o.stage = 'pour';
  return { ok: true, done: true };
}
// --- pouring and serving -----------------------------------------------------------
// The value of a poured line in the vessel's reading unit (mL or L).
export function pouredValue(o, l) { return vesselDef(o.vessel).unit === 'L' ? l.poured / 1000 : l.poured; }
// The tip's two parts, each in [0, 1]. Accuracy: 0 at tipQuality, 1 at 100%. Speed: 1 within tipFastSec per step,
// tipSpeedFloor from tipSlowSec per step on. A step is a pour line (a snack counts 1; a shooter adds 1 for the layer order).
export function tipAccuracy(quality) { const T = B.bar; return Math.min(1, Math.max(0, (quality - T.tipQuality) / (1 - T.tipQuality))); }
export function orderSteps(o) { return o.kind === 'snack' ? 1 : Math.max(1, o.lines?.length ?? 1) + (o.shooter ? 1 : 0); }
export function tipSpeed(o, sec) {
  const T = B.bar, n = orderSteps(o), fast = T.tipFastSec * n, slow = T.tipSlowSec * n;
  const x = Math.min(1, Math.max(0, (slow - sec) / (slow - fast)));
  return T.tipSpeedFloor + (1 - T.tipSpeedFloor) * x;
}
// Pay and tip for a customer at a given quality and tip speed factor, at the current streak. Seat cards show the
// best case (quality 1, speed 1), i.e. "up to" that tip.
export function quote(state, c, quality = 1, speed = 1) {
  const t = B.bar.types[c.type ?? 'crew'], n = c.n ?? 1, price = priceOf(state, c.kind, c.id) * n;
  const streak = barState(state).streak;
  const pay = price * t.pay * payMult(state) * quality * streak;
  const tip = price * B.bar.tipFrac * t.pay * (t.tip ?? 1) * tipMult(state) * streak * tipAccuracy(quality) * speed;
  return { pay, tip, total: pay + tip };
}
// quality in [0, 1]; perfect: every line perfect. Returns a summary for the UI.
export function serve(state, quality, perfect, rng, now, extra = null) {
  const b = barState(state), o = b.order;
  if (!o) return null;
  const drink = o.kind === 'drink';
  const def = defOf(o), t = B.bar.types[o.type ?? 'crew'];
  if (o.mixed) { quality *= B.bar.shooterMixMult; perfect = false; }
  const good = quality >= B.bar.streakQuality;
  if (!good) b.streak = 1; // a poor serve pays without the streak
  const sec = Math.max(0, ((o.pouredAt ?? now) - (o.acceptedAt ?? now)) / 1000); // the receipt doesn't count against the tip
  const speed = tipSpeed(o, sec);
  const q = quote(state, o, quality, speed);
  if (extra?.ok && extra.problem.type === 'receipt') { const m = t.receiptPay ?? B.bar.receiptPay; q.total += q.pay * (m - 1); q.pay *= m; }
  if (extra?.ok && extra.problem.type === 'uncertainty') { q.total += q.tip * (B.bar.uncTipMult - 1); q.tip *= B.bar.uncTipMult; }
  addMoney(state, q.total);
  const xp = B.bar.xpPerServe * def.xp * t.xp * quality * b.streak;
  addXp(state, 'bar', Math.round(xp));
  const res = { kind: o.kind, id: o.id, name: o.name, type: o.type, quality, perfect, pay: q.pay, tip: q.tip, tipAcc: tipAccuracy(quality), tipSpeed: speed, sec, xp, streakUsed: b.streak, order: o, mixed: !!o.mixed, extra };
  if (drink) {
    if (good) {
      const before = b.recipePoints[o.id] ?? 0;
      b.recipePoints[o.id] = Math.min(B.bar.recipePoints, before + quality * t.stars);
      res.accelGain = def.accel * (b.recipePoints[o.id] - before) / B.bar.recipePoints;
      if (before < B.bar.recipePoints && b.recipePoints[o.id] >= B.bar.recipePoints) emit('recipe', `${RECIPES[o.id].name} is mastered (★5): +${def.accel} m/s² for good, and Muscle Memory serves.`, { rare: true });
      const lvl = signatureLevel(state, o.id);
      b.good[o.id] = (b.good[o.id] ?? 0) + 1;
      if (signatureLevel(state, o.id) > lvl) {
        res.signature = b.good[o.id];
        emit('recipe', `Signature drink: ${b.good[o.id]} good ${RECIPES[o.id].name}s. Its price is now ×${Math.pow(B.bar.signatureMult, lvl + 1).toFixed(2)}.`, { rare: true });
      }
    }
    if (perfect && rng.chance(B.bar.cheatSheetTipChance)) { add(state, 'cheat_sheet', 1); res.sheet = true; emit('drop', `${cap(o.name)} tipped you a 📝 Cheat Sheet.`); }
    state.stats.drinks = (state.stats.drinks ?? 0) + (o.n ?? 1);
  } else {
    res.mass = def.mass * quality * b.streak * (1 + gearBonus(state, 'snackMass'));
    state.permMass.food += res.mass;
    state.stats.snacks = (state.stats.snacks ?? 0) + 1;
  }
  if (good) {
    b.streak = Math.min(streakCap(state), Math.round((b.streak + B.bar.streakStep) * 100) / 100);
    b.rollAt = now; b.rollStreak = b.streak;
  } else if (res.streakUsed > 1 || quality < B.bar.streakQuality) {
    emit('streak', `Streak reset: quality ${Math.round(quality * 100)}%.`);
  }
  res.streak = b.streak;
  b.served[o.id] = (b.served[o.id] ?? 0) + 1;
  b.order = null;
  return res;
}
// Muscle Memory (SPEC §9.2): a ★5 recipe, plainly ordered, serves in one click at reduced pay, no XP or stars.
export function canMuscleMemory(state, idx) {
  const b = barState(state), c = b.seats[idx];
  return !!c && !b.order && c.kind === 'drink' && !c.twist && !c.tourist && !B.recipes[c.id].shooter
    && ['crew', 'intern'].includes(c.type ?? 'crew') && mastered(state, c.id) && needs(state, c).every(x => x.have >= x.need);
}
export function muscleMemory(state, idx, rng) {
  if (!canMuscleMemory(state, idx)) return null;
  const b = barState(state), c = b.seats[idx];
  consume(state, c, rng);
  const q = quote(state, c, 1, 0); // autopilot: no tip
  const pay = q.pay * B.bar.muscleMemoryPay;
  addMoney(state, pay);
  b.seats[idx] = newCustomer(state, rng);
  b.served[c.id] = (b.served[c.id] ?? 0) + 1;
  state.stats.drinks = (state.stats.drinks ?? 0) + 1;
  return { id: c.id, name: c.name, pay };
}
const cap = s => s[0].toUpperCase() + s.slice(1);
export function itemLabel(kind, id) { const d = kind === 'drink' ? RECIPES[id] : SNACKS[id]; return `${d.icon} ${d.name}`; }
