import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { defaultState } from '../src/state.js';
import { xpForLevel, levelFromXp, maxLevelOf, addXp } from '../src/systems/jobs.js';
import { ROADMAP_JOBS, roadmapNodes, syncRoadmaps, nodeText, isNew, upcoming } from '../src/systems/roadmap.js';
import { seatCount, needs, accept, barState } from '../src/systems/bar.js';
import { trayCount, cropUnlocked } from '../src/systems/hydro.js';
import { CROPS } from '../src/content/crops.js';
import { itemDef } from '../src/content/items.js';
import { BOSSES } from '../src/content/bosses.js';
import { newGame } from '../src/systems/newgame.js';
import { RNG } from '../src/rng.js';

const nodes = t => ROADMAP_JOBS.flatMap(roadmapNodes).filter(n => n.t === t);
const bossIdx = lock => BOSSES.findIndex(b => b.id === B.roadmapLocks[lock]);
const needsImport = def => def.ingredients.some(i => itemDef(i).type === 'import');
const produceCrop = id => Object.keys(B.crops).find(c => CROPS[c].produce === id && c !== 'mutant_starfruit');

test('every job has levels 1–10, each with at least one node, and an XP table that rises', () => {
  for (const job of ROADMAP_JOBS) {
    assert.equal(maxLevelOf(job), 10);
    for (let L = 1; L <= 10; L++) assert.ok(B.roadmaps[job][L]?.length, `${job} Lv ${L} unlocks nothing`);
    for (let L = 2; L <= 10; L++) {
      assert.ok(xpForLevel(L, job) > xpForLevel(L - 1, job));
      assert.equal(levelFromXp(xpForLevel(L, job), job), L);
      assert.equal(levelFromXp(xpForLevel(L, job) - 1, job), L - 1);
    }
  }
});
test('every node references existing content, and the content tables agree with the roadmap', () => {
  for (const n of ROADMAP_JOBS.flatMap(roadmapNodes)) {
    assert.ok(typeof nodeText(n) === 'string' && nodeText(n).length > 2, n.key);
    if (n.lock) assert.ok(B.roadmapLocks[n.lock] && BOSSES.some(b => b.id === B.roadmapLocks[n.lock]), `${n.key}: lock ${n.lock}`);
  }
  for (const n of nodes('recipe')) { const r = B.recipes[n.id]; assert.ok(r, n.id); assert.equal(r.level, n.level, n.id); assert.equal(r.lock, n.lock, n.id); }
  for (const n of nodes('snack')) { const d = B.snacks[n.id]; assert.ok(d, n.id); assert.equal(d.level, n.level, n.id); assert.equal(n.lock, 'snacks'); }
  for (const n of nodes('crop')) { const c = B.crops[n.id]; assert.ok(c && CROPS[n.id], n.id); assert.equal(c.level, n.level, n.id); assert.equal(c.lock, n.lock, n.id); }
  for (const n of nodes('outpost')) assert.ok(B.outposts[n.id], n.id);
  // every non-rare recipe, snack and (non-shelved) crop is on a roadmap
  for (const [id, r] of Object.entries(B.recipes)) if (!r.rare) assert.ok(nodes('recipe').some(n => n.id === id), id);
  for (const [id, d] of Object.entries(B.snacks)) if (!d.rare) assert.ok(nodes('snack').some(n => n.id === id), id);
  for (const [id, c] of Object.entries(B.crops)) if (!c.advanced && id !== 'mutant_starfruit') assert.ok(nodes('crop').some(n => n.id === id), id);
  // the rule tables match their nodes
  const barTwists = nodes('twist').filter(n => n.job === 'bar'), hydroTwists = nodes('twist').filter(n => n.job === 'hydro');
  for (const n of barTwists) assert.equal(n.id === 'shaken' ? B.bar.shakenLevel : B.bar.types[n.id].level, n.level, n.id);
  for (const [t, d] of Object.entries(B.bar.types)) if (d.level) assert.ok(barTwists.some(n => n.id === t), t);
  assert.deepEqual(hydroTwists.map(n => [n.id, n.level]), [['transplant', B.hydro.transplantLevel], ['twoPhase', B.hydro.twoPhaseLevel]]);
  assert.ok(nodes('perk').some(n => n.id === 'mutations' && n.level === B.hydro.mutationLevel));
});
test('ingredients are obtainable by the time a recipe or snack unlocks; imports only once the Shipping Desk can exist', () => {
  const supplyOK = id => B.shop.tier1.includes(id) || B.shop.snackSupplies.includes(id) || B.barBasics.includes(id);
  const check = (id, def, isSnack) => {
    for (const ing of def.ingredients) {
      if (ing === 'water') continue;
      const t = itemDef(ing).type;
      if (t === 'produce') {
        const c = produceCrop(ing); assert.ok(c, `${id}: no crop grows ${ing}`);
        assert.ok(B.crops[c].level <= (def.level ?? 10), `${id} (Bar Lv ${def.level}) needs ${ing} (Hydroponics Lv ${B.crops[c].level})`);
        // a boss-locked crop needs the same lock, or an import (the Shipping Desk boss comes after every earlier boss)
        if (B.crops[c].lock) assert.ok(B.crops[c].lock === def.lock || (needsImport(def) && bossIdx(B.crops[c].lock) < bossIdx('shipping')), `${id}: ${ing} needs ${B.crops[c].lock}`);
      } else if (t === 'supply') {
        assert.ok(supplyOK(ing), `${id}: ${ing} not sold at Cargo`);
        if (B.shop.snackSupplies.includes(ing)) assert.ok(isSnack, `${id}: ${ing} only sold after the snacks boss`);
      } else if (t === 'import') {
        // imports come through the Shipping Desk (boss 1.4): never at a level below the boss's own requirements
        assert.ok(def.rare || (def.level ?? 0) >= 5, `${id}: import ${ing} at Bar Lv ${def.level}`);
      } else assert.fail(`${id}: ${ing} is a ${t}`);
    }
  };
  for (const [id, r] of Object.entries(B.recipes)) check(id, r, false);
  for (const [id, d] of Object.entries(B.snacks)) check(id, d, true);
});
test('boss "appears when" levels exist on their job', () => {
  for (const [bid, r] of Object.entries(B.bossRequires)) {
    assert.ok(BOSSES.some(b => b.id === bid), bid);
    assert.ok(ROADMAP_JOBS.includes(r.job) && r.level >= 1 && r.level <= maxLevelOf(r.job), bid);
  }
});
test('syncRoadmaps: silent at new game, then one unlock per node with starters and NEW badges; boss locks wait', () => {
  const s = newGame(0, new RNG(1));
  assert.ok(Object.keys(s.roadmapDone).length >= 3);
  assert.equal(Object.keys(s.newBadges).length, 0);
  assert.equal(seatCount(s), B.barTiers[0].seats); assert.equal(trayCount(s), B.ghTiers[0].trays);
  const limeSeeds = s.inv.seed_lime ?? 0;
  addXp(s, 'hydro', xpForLevel(2, 'hydro'));
  let fresh = syncRoadmaps(s);
  assert.deepEqual(fresh.map(n => n.key), ['hydro:2:0']);
  assert.equal(s.inv.seed_lime, limeSeeds + B.starter.seeds);
  assert.ok(isNew(s, 'crop:lime')); assert.ok(cropUnlocked(s, 'lime'));
  assert.equal(syncRoadmaps(s).length, 0, 'once only');
  // Bar Lv 2: Margarita, starter ice
  const ice = s.inv.ice ?? 0;
  s.jobs.bar.xp = xpForLevel(2, 'bar'); syncRoadmaps(s);
  assert.equal(s.inv.ice, ice + B.starter.supplies); assert.ok(isNew(s, 'recipe:margarita'));
  // Hydroponics Lv 6: sugarcane waits for the Overgrown Lab
  s.jobs.hydro.xp = xpForLevel(6, 'hydro'); syncRoadmaps(s);
  assert.ok(!cropUnlocked(s, 'sugarcane')); assert.ok(!s.roadmapDone['hydro:6:0']);
  assert.ok(upcoming(s, 'hydro', 3).some(n => n.id === 'sugarcane'), 'boss-locked nodes stay on the strip');
  s.unlocks.greenhouse = true; fresh = syncRoadmaps(s);
  assert.ok(fresh.some(n => n.id === 'sugarcane')); assert.ok(cropUnlocked(s, 'sugarcane'));
  assert.equal(trayCount(s), B.ghTiers[0].trays, 'trays come from the Greenhouse tier, not levels or bosses');
});
test('mutant starfruit counts as starfruit at the Bar (real starfruit used first)', () => {
  const s = defaultState(0); const b = barState(s);
  s.inv = { mutant_starfruit: 1, vacuum_vanilla: 1, ice: 1 };
  b.seats = [{ kind: 'drink', id: 'starfruit_sling', name: 'x' }];
  assert.equal(needs(s, b.seats[0]).find(x => x.id === 'starfruit').have, 1);
  assert.ok(accept(s, 0, new RNG(1), 0)); assert.equal(s.inv.mutant_starfruit, undefined);
  s.inv = { starfruit: 1, mutant_starfruit: 1, vacuum_vanilla: 1, ice: 1 }; b.order = null;
  b.seats = [{ kind: 'drink', id: 'starfruit_sling', name: 'x' }];
  accept(s, 0, new RNG(1), 0); assert.equal(s.inv.mutant_starfruit, 1); assert.equal(s.inv.starfruit, undefined);
});
test('everything Cargo or a seat card sells has a whole-dollar buy price', () => {
  for (const [k, ids] of Object.entries(B.shop)) if (Array.isArray(ids)) for (const id of ids) assert.notEqual(itemDef(id).type, 'gear', `gear only comes from crates (B.shop.${k}: ${id})`);
  for (const id of [...B.barBasics, ...B.shop.tier1, ...B.shop.snackSupplies]) {
    const p = itemDef(id).buy;
    assert.ok(Number.isInteger(p) && p > 0, `${id}: ${p}`);
  }
});
