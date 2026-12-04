// Shipping Desk (SPEC §6): orders, customs forms, crates, gear tables, pity, Scrap, Tempering, the Dock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { defaultState } from '../src/state.js';
import { xpForLevel } from '../src/systems/jobs.js';
import {
  shipState, slotCount, tickShipping, openOutposts, wantPool, newOrder, canShip, ship, grantGear, starsFor, dismissOrder,
  openCrate, chooseGear, gearOfRarity, gearOdds, owns, buyDock, dockRenovate, dockRenovationReady, scanner, formKind, strainBump, pityAt,
} from '../src/systems/shipping.js';
import { temper, temperCost, dismantle, canTemper } from '../src/systems/locker.js';
import { gearStars, gearMassPct, computeStats } from '../src/systems/stats.js';
import { itemDef } from '../src/content/items.js';

const level = (s, job, L) => { s.jobs[job].xp = xpForLevel(L, job); };
const desk = () => { const s = defaultState(0); s.unlocks.shipping = true; s.inv = {}; return s; };
const MIN = B.time.MIN;
const stock = (s, c) => { for (const [id, n] of Object.entries(c.wants)) s.inv[id] = (s.inv[id] ?? 0) + n; };

test('customs-form stars: order-of-magnitude bands are ×3/×10/×30, Fermi bands ×2/×5/×10', () => {
  const L = Math.log10;
  assert.equal(starsFor(L(2.99), 'oom'), 3); assert.equal(starsFor(L(3.01), 'oom'), 2); assert.equal(starsFor(L(9.9), 'oom'), 2);
  assert.equal(starsFor(L(29), 'oom'), 1); assert.equal(starsFor(L(31), 'oom'), 0);
  assert.equal(starsFor(L(1.99), 'fermi'), 3); assert.equal(starsFor(L(2.01), 'fermi'), 2); assert.equal(starsFor(L(4.9), 'fermi'), 2);
  assert.equal(starsFor(L(9.9), 'fermi'), 1); assert.equal(starsFor(L(10.1), 'fermi'), 0);
});
test('slots come from the Dock tier and fill at once; outposts open with levels and bosses; forms switch at the Customs Office', () => {
  const s = defaultState(0); const rng = new RNG(1);
  assert.equal(slotCount(s), 0); tickShipping(s, rng, 0); assert.equal(shipState(s).slots.length, 0);
  s.unlocks.shipping = true; s.inv = { wheat: 0 };
  assert.equal(slotCount(s), B.dockTiers[0].slots);
  assert.deepEqual(openOutposts(s), ['kepler']);
  tickShipping(s, rng, 0);
  for (const c of shipState(s).slots) { assert.equal(c.outpost, 'kepler'); assert.deepEqual(Object.keys(c.wants), ['wheat']); assert.equal(c.kind, 'oom'); assert.ok(c.problem.params.template.startsWith('oom_')); }
  level(s, 'shipping', 5); assert.deepEqual(openOutposts(s), ['kepler', 'verdant', 'rigel']);
  s.unlocks.customsOffice = true; assert.ok(openOutposts(s).includes('customs')); assert.equal(formKind(s), 'fermi');
  const f = newOrder(s, rng, 0, 'kepler'); assert.equal(f.kind, 'fermi'); assert.ok(!f.problem.params.template.startsWith('oom_'));
});
test('dismissing empties a slot for dismissMin; shipping refills it at once', () => {
  const s = desk(); const rng = new RNG(2);
  tickShipping(s, rng, 0);
  assert.ok(dismissOrder(s, 0, 0)); tickShipping(s, rng, (B.shipping.dismissMin - 0.1) * MIN); assert.equal(shipState(s).slots[0], null);
  tickShipping(s, rng, (B.shipping.dismissMin + 0.1) * MIN); assert.ok(shipState(s).slots[0]);
  const c = shipState(s).slots[1]; stock(s, c);
  const r = ship(s, 1, c.problem.answer, rng, MIN);
  assert.equal(r.stars, 3); assert.equal(r.crate.tier, 'gold'); assert.ok(shipState(s).slots[1] && shipState(s).slots[1] !== c, 'refilled at once');
  for (const [id] of Object.entries(c.wants)) assert.equal(s.inv[id] ?? 0, 0, 'goods shipped');
});
test('crate tier by stars; Rush orders give Gold at ★★; a bred crop can lift a crate', () => {
  const s = desk(); const rng = new RNG(3);
  tickShipping(s, rng, 0);
  const tiers = [];
  for (const f of [1, 5, 20, 100]) { const c = shipState(s).slots[0]; stock(s, c); tiers.push(ship(s, 0, c.problem.answer * f, rng, 0).crate.tier); }
  assert.deepEqual(tiers, ['gold', 'silver', 'bronze', 'bronze']);
  const c = shipState(s).slots[0]; c.rush = true; c.expiresAt = 5 * MIN; stock(s, c);
  assert.equal(ship(s, 0, c.problem.answer * 5, rng, 0).crate.tier, 'gold', 'Rush ★★ → Gold');
  // Strains: chance = strainCrateChance × curve(grade)
  s.hydro.strains = { wheat: 24 };
  assert.ok(Math.abs(strainBump(s, { wheat: 3 }) - B.shipping.strainCrateChance) < 1e-12);
  assert.equal(strainBump(s, { lime: 3 }), 0);
});
test('gear tables: rarity fallback, odds sum to 1, every table item is gear with that rarity', () => {
  const rng = new RNG(4);
  for (const [id, o] of Object.entries(B.outposts)) {
    for (const [gid, r] of o.gear) { assert.equal(itemDef(gid).type, 'gear', gid); assert.equal(itemDef(gid).rarity, r); }
    for (const t of B.crateTiers) {
      const odds = gearOdds(id, t), sum = Object.values(odds).reduce((a, x) => a + x, 0);
      assert.ok(Math.abs(sum - 1) < 1e-9, `${id} ${t}: ${sum}`);
    }
    for (let r = 0; r < 4; r++) { const g = gearOfRarity(id, r, rng); assert.ok(o.gear.some(([x]) => x === g), `${id} ${r}: ${g}`); }
  }
  // Kepler has no legendary: a legendary roll falls back to a rare
  for (let i = 0; i < 20; i++) assert.equal(itemDef(gearOfRarity('kepler', 3, rng)).rarity, 'rare');
  // Customs has no common: a common roll goes up to its lowest (uncommon)
  assert.equal(gearOfRarity('customs', 0, rng), 'clipboard');
  // rolled frequencies match gearOdds for a Gold Kepler crate
  const s = desk(); const counts = {}; const N = 4000;
  for (let i = 0; i < N; i++) { shipState(s).crates.push({ tier: 'gold', outpost: 'kepler' }); shipState(s).sinceNew = 0; const r = openCrate(s, rng); counts[r.got.id] = (counts[r.got.id] ?? 0) + 1; }
  const odds = gearOdds('kepler', 'gold');
  for (const [id, p] of Object.entries(odds)) assert.ok(Math.abs(counts[id] / N - p) < 0.03, `${id}: ${counts[id] / N} vs ${p}`);
});
test('crate contents: imports, Scrap by tier, duplicates add a star, pity gives a new item every 4 crates', () => {
  const s = desk(); const rng = new RNG(5);
  for (const t of B.crateTiers) {
    const scrap0 = s.inv.scrap ?? 0;
    shipState(s).crates.push({ tier: t, outpost: 'kepler' });
    const r = openCrate(s, rng);
    assert.equal(s.inv.scrap - scrap0, B.crates[t].scrap); assert.equal(r.scrap, B.crates[t].scrap);
    const n = Object.keys(r.imports).length; assert.ok(n >= 1 && n <= B.crates[t].imports[1]);
    for (const id of Object.keys(r.imports)) assert.ok(B.outposts.kepler.imports.includes(id));
    assert.ok(owns(s, r.got.id));
  }
  // duplicates: stars
  const g = grantGear(s, 'work_boots'); const g2 = grantGear(s, 'work_boots');
  assert.ok(g2.dup); assert.equal(gearStars(s, 'work_boots'), g.dup ? g.stars + 1 : 2);
  // pity: with every Kepler item but one owned, at most pity crates pass before a new one
  const p = desk(); const prng = new RNG(6);
  for (const [id] of B.outposts.kepler.gear.slice(0, -1)) grantGear(p, id);
  const missing = B.outposts.kepler.gear.at(-1)[0];
  let k = 0;
  while (!owns(p, missing)) { shipState(p).crates.push({ tier: 'bronze', outpost: 'kepler' }); openCrate(p, prng); k++; assert.ok(k <= pityAt(p), `pity after ${k}`); }
});
test('Scanner and Seal: two picks to choose from at the top grade; the Seal lifts Gold rolls', () => {
  const s = desk(); const rng = new RNG(7); s.money = 1e6;
  assert.deepEqual(scanner(s), { table: false, odds: false, picks: false });
  for (let g = 0; g < B.scanner.picks; g++) assert.ok(buyDock(s, 'scanner'));
  assert.deepEqual(scanner(s), { table: true, odds: true, picks: true });
  shipState(s).crates.push({ tier: 'gold', outpost: 'kepler' });
  const op = openCrate(s, rng);
  assert.equal(op.options.length, 2); assert.notEqual(op.options[0], op.options[1]); assert.ok(shipState(s).opening);
  const r = chooseGear(s, 1); assert.equal(r.got.id, op.options[1]); assert.equal(shipState(s).opening, null);
  assert.equal(openCrate(s, rng), null, 'no crates left');
  // renovate the Dock: 3 slots
  for (let g = 0; g < B.dockTiers[0].maxGrade; g++) buyDock(s, 'seal');
  assert.ok(dockRenovationReady(s)); assert.ok(dockRenovate(s)); assert.equal(slotCount(s), B.dockTiers[1].slots);
});
test('Tempering: Scrap on the grade curve raises an item\'s effect; dismantling gives Scrap and removes it', () => {
  const s = desk(); grantGear(s, 'lead_apron'); s.equip.suit = 'lead_apron'; s.inv.lead_apron = 0;
  s.inv.scrap = 0;
  assert.equal(canTemper(s, 'lead_apron'), false);
  const base = gearMassPct(s, 'lead_apron');
  s.inv.scrap = 1000;
  for (let g = 1; g <= 6; g++) { const c = temperCost(s, 'lead_apron'); assert.equal(c, Math.round(B.temper.base * Math.pow(B.grades.growth, g))); assert.ok(temper(s, 'lead_apron')); }
  const curve = Math.log(7) / Math.log(25);
  assert.ok(Math.abs(gearMassPct(s, 'lead_apron') - base * (1 + B.temper.A * curve)) < 1e-12);
  assert.ok(computeStats(s, 0).gearPct > base);
  assert.equal(dismantle(s, 'lead_apron'), 0, 'not while worn');
  grantGear(s, 'hard_hat'); const sc = s.inv.scrap;
  assert.equal(dismantle(s, 'hard_hat'), B.temper.dismantle.common); assert.equal(s.inv.scrap, sc + B.temper.dismantle.common); assert.ok(!owns(s, 'hard_hat'));
});
test('want pools: only growable produce and seen imports; Shipping Lv 2 orders can mix kinds', () => {
  const s = desk(); const rng = new RNG(8); level(s, 'hydro', 2);
  assert.deepEqual(wantPool(s, 'kepler').sort(), ['lime', 'wheat']);
  for (let i = 0; i < 50; i++) assert.equal(Object.keys(newOrder(s, rng, 0).wants).length, 1, 'Lv 1: one kind');
  level(s, 'shipping', B.shipping.kindsLevel);
  let mixed = false; for (let i = 0; i < 50; i++) if (Object.keys(newOrder(s, rng, 0).wants).length > 1) mixed = true;
  assert.ok(mixed);
  level(s, 'shipping', 5); assert.ok(!wantPool(s, 'rigel').includes('comet_ice')); shipState(s).seen.comet_ice = true; assert.ok(wantPool(s, 'rigel').includes('comet_ice'));
  assert.ok(canShip(s, null) === false);
});
