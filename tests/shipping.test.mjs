import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { defaultState } from '../src/state.js';
import { xpForLevel } from '../src/systems/jobs.js';
import { shipState, slotCount, tickShipping, openOutposts, wantPool, newContract, canShip, ship, grantGear, pin, starsFor, refreshMs } from '../src/systems/shipping.js';
import { holdCap, shelfCap } from '../src/systems/storage.js';
import { menu } from '../src/systems/bar.js';
import { catchUp } from '../src/systems/tick.js';
import { gearStars } from '../src/systems/stats.js';
import { initHooks } from '../src/systems/hooks.js';
initHooks();

const level = (s, job, L) => { s.jobs[job].xp = xpForLevel(L, job); };
const desk = () => { const s = defaultState(0); s.unlocks.shipping = true; s.inv = {}; return s; };
const MIN = B.time.MIN;

test('stars from the customs-form score', () => {
  assert.equal(starsFor(0).stars, 3); assert.equal(starsFor(0.15).stars, 3); assert.equal(starsFor(0.16).stars, 2);
  assert.equal(starsFor(0.5).stars, 2); assert.equal(starsFor(0.9).stars, 1); assert.equal(starsFor(3).stars, 0);
});
test('slots and outposts open with levels and bosses; a new slot gets a contract at once, then every refreshMin', () => {
  const s = defaultState(0); const rng = new RNG(1);
  assert.equal(slotCount(s), 0); tickShipping(s, rng, 0); assert.equal(shipState(s).slots.length, 0);
  s.unlocks.shipping = true;
  assert.deepEqual(openOutposts(s), ['kepler']);
  tickShipping(s, rng, 0); const c = shipState(s).slots[0];
  assert.ok(c && c.outpost === 'kepler');
  for (const id of Object.keys(c.wants)) assert.ok(['wheat'].includes(id), `Lv 1 hydro: only wheat is growable, got ${id}`);
  level(s, 'shipping', 3); assert.deepEqual(openOutposts(s), ['kepler', 'verdant']);
  level(s, 'shipping', 6); s.unlocks.customsOffice = true;
  assert.deepEqual(openOutposts(s), ['kepler', 'verdant', 'rigel', 'customs']); assert.equal(slotCount(s), 3);
  assert.equal(refreshMs(s), B.shipping.refreshMin * MIN * B.shipping.fasterMult);
  // empty slot refills after the refresh time, offline too
  const sh = shipState(s); s.lastTick = 0; sh.slots = [null]; sh.nextAt = [0 + refreshMs(s)];
  catchUp(s, rng, 60 * MIN);
  assert.ok(sh.slots.slice(0, 3).every(Boolean));
});
test('outposts only want produce you can grow and imports you have received', () => {
  const s = desk(); level(s, 'shipping', 5); level(s, 'hydro', 4);
  assert.deepEqual(wantPool(s, 'kepler'), ['wheat', 'lime']);
  assert.deepEqual(wantPool(s, 'verdant'), ['berries']);
  assert.deepEqual(wantPool(s, 'rigel'), [], 'no starfruit, coffee or imports yet');
  shipState(s).seen.comet_ice = true; assert.deepEqual(wantPool(s, 'rigel'), ['comet_ice']);
  const rng = new RNG(3);
  for (let i = 0; i < 300; i++) {
    const c = newContract(s, rng, 0);
    assert.ok(Object.keys(c.wants).length >= 1 && Object.keys(c.wants).length <= 3);
    for (const id of Object.keys(c.wants)) assert.ok(wantPool(s, c.outpost).includes(id));
    assert.ok(Object.keys(c.offers).length + Object.keys(c.upgrades).length > 0);
    for (const id of Object.keys(c.offers)) assert.ok(B.outposts[c.outpost].offers.some(o => o.id === id || o.bundle?.[id]), `${c.outpost} offers ${id}`);
    assert.ok(c.problem.prompt.includes(B.outposts[c.outpost].name));
    assert.equal(c.rush, false, 'no Rush before Lv 8');
  }
});
test('ship: goods consumed (hold first), imports × stars, XP, rare recipe unlocked on first receipt, gear roll at ★★★', () => {
  const s = desk(); const rng = new RNG(4);
  const sh = shipState(s);
  const c = { outpost: 'rigel', wants: { lime: 6 }, offers: { comet_ice: 2, vacuum_vanilla: 3 }, upgrades: {}, rush: false, problem: { answer: 1000, prompt: 'x', unit: 'drinks', steps: [] }, at: 0 };
  sh.slots = [c];
  s.inv.lime = 3; s.storage.hold.lime = 2;
  assert.equal(canShip(s, c), false); assert.equal(ship(s, 0, 1000, rng, 0), null);
  s.storage.hold.lime = 4;
  const r = ship(s, 0, 1000, rng, 0);
  assert.equal(r.stars, 3);
  assert.equal(s.storage.hold.lime, undefined); assert.equal(s.inv.lime, 1, 'hold emptied first');
  assert.equal(s.inv.comet_ice, 4); assert.equal(s.inv.vacuum_vanilla, 6);
  assert.equal(s.jobs.shipping.xp, B.shipping.xp[3]);
  assert.ok(s.bar.rareKnown.comet_cooler && s.newBadges['recipe:comet_cooler']);
  assert.equal(r.gear.length, 1); assert.ok(B.outposts.rigel.gear.includes(r.gear[0].id));
  s.unlocks.shipping = true; assert.ok(menu(s).drinks.includes('comet_cooler'), 'held rare ingredient → orderable');
  assert.equal(sh.slots[0], null); assert.equal(sh.nextAt[0], refreshMs(s));
  // ★ (factor 5 off): ×1.25 rounded, no gear
  sh.slots = [{ ...c, wants: { lime: 1 }, offers: { vacuum_vanilla: 4 } }];
  const r1 = ship(s, 0, 5000, rng, 0);
  assert.equal(r1.stars, 1); assert.equal(s.inv.vacuum_vanilla + (s.storage.hold.vacuum_vanilla ?? 0), 6 + 5); assert.equal(r1.gear.length, 0);
});
test('imports overflow to the hold; Customs upgrades raise shelving and the hold', () => {
  const s = desk(); const rng = new RNG(5);
  s.inv.wheat = 2;
  shipState(s).slots = [{ outpost: 'customs', wants: { wheat: 2 }, offers: { whiskey_essence: 14 }, upgrades: { shelving: 1, hold: 2 }, rush: false, problem: { answer: 10, steps: [] }, at: 0 }];
  const cap = holdCap(s), shelf = shelfCap(s, 'wheat');
  ship(s, 0, 1e6, rng, 0);
  assert.equal(s.inv.whiskey_essence, B.storage.shelfBase); assert.equal(s.storage.hold.whiskey_essence, 4);
  assert.equal(shelfCap(s, 'wheat'), shelf + B.storage.shelvingStep);
  assert.equal(holdCap(s), cap + 2 * B.shipping.holdUpgrade);
});
test('duplicate gear adds stars up to ★5', () => {
  const s = desk();
  assert.equal(grantGear(s, 'lead_apron').dup, false); assert.equal(s.inv.lead_apron, 1);
  for (let k = 2; k <= 5; k++) assert.equal(grantGear(s, 'lead_apron').stars, k);
  assert.equal(grantGear(s, 'lead_apron').maxed, true); assert.equal(gearStars(s, 'lead_apron'), 5); assert.equal(s.inv.lead_apron, 1);
  s.equip.suit = 'bartenders_vest'; assert.equal(grantGear(s, 'bartenders_vest').stars, 2, 'equipped counts as owned');
});
test('Rush contracts expire; a standing order repeats the same trade', () => {
  const s = desk(); const rng = new RNG(6); level(s, 'shipping', 10); level(s, 'hydro', 2);
  const sh = shipState(s);
  tickShipping(s, rng, 0);
  sh.slots[0] = { ...sh.slots[0], rush: true, expiresAt: 5 * MIN };
  tickShipping(s, rng, 5 * MIN);
  assert.equal(sh.slots[0], null); assert.equal(sh.nextAt[0], 5 * MIN + refreshMs(s));
  tickShipping(s, rng, 5 * MIN + refreshMs(s)); assert.ok(sh.slots[0]);
  const c = sh.slots[0]; c.rush = false;
  for (const [id, n] of Object.entries(c.wants)) s.inv[id] = n;
  assert.ok(pin(s, 0)); ship(s, 0, c.problem.answer, rng, 6 * MIN + refreshMs(s));
  assert.deepEqual(sh.slots[0].wants, c.wants); assert.deepEqual(sh.slots[0].offers, c.offers);
});
