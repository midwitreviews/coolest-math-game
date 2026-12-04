// Customers and outposts only ask for what you can get (produce you can grow, imports you've seen); every menu item and
// crop says what it teaches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { defaultState } from '../src/state.js';
import { xpForLevel } from '../src/systems/jobs.js';
import { newCustomer, orderable, orderLocks, tickBar, barState } from '../src/systems/bar.js';
import { obtainable, sourceLock } from '../src/systems/sources.js';
import { recipeTeaches, snackTeaches, cropTeaches } from '../src/content/teaches.js';

const level = (s, job, L) => { s.jobs[job].xp = xpForLevel(L, job); };

test('no berry drinks before berries can be grown (Bar Lv 5, Hydroponics Lv 2)', () => {
  const s = defaultState(0); const rng = new RNG(11);
  level(s, 'bar', 5); level(s, 'hydro', 2); s.inv.berries = 0;
  assert.equal(obtainable(s, 'berries'), false);
  assert.match(sourceLock(s, 'berries'), /Hydroponics Lv 4/);
  assert.equal(orderable(s, 'drink', 'berry_smash'), false);
  assert.equal(orderable(s, 'drink', 'layered_shooter'), false);
  assert.equal(orderLocks(s, 'drink', 'berry_smash').length, 1);
  for (let i = 0; i < 400; i++) {
    const c = newCustomer(s, rng);
    for (const ing of (c.kind === 'drink' ? B.recipes[c.id] : B.snacks[c.id]).ingredients) assert.ok(obtainable(s, ing), `${c.id} needs ${ing}`);
  }
  // berries in Cargo count; growing them counts
  s.inv.berries = 3; assert.ok(orderable(s, 'drink', 'berry_smash')); s.inv.berries = 0;
  level(s, 'hydro', 4); assert.ok(orderable(s, 'drink', 'berry_smash'));
});
test('a seated customer who wants something you can no longer get is swapped', () => {
  const s = defaultState(0); const rng = new RNG(12);
  level(s, 'bar', 5); level(s, 'hydro', 1); s.inv.berries = 0; s.inv.lime = 0;
  tickBar(s, rng);
  barState(s).seats[0] = { kind: 'drink', id: 'berry_smash', type: 'crew', name: 'X' };
  tickBar(s, rng);
  assert.notEqual(barState(s).seats[0].id, 'berry_smash');
});
test('Greenhouse produce names the boss that unlocks it', () => {
  const s = defaultState(0); level(s, 'hydro', 10);
  assert.match(sourceLock(s, 'sugarcane'), /Overgrown Lab/);
});
test('every recipe, snack and crop says what it teaches, with its units', () => {
  for (const r of Object.keys(B.recipes)) { const t = recipeTeaches(r); assert.ok(t.text && t.section, r); }
  for (const x of Object.keys(B.snacks)) assert.match(snackTeaches(x).text, /cm/);
  for (const [c, d] of Object.entries(B.crops)) {
    const t = cropTeaches(c).text;
    for (const [l, u] of d.rateUnits) assert.ok(t.includes(`${l}/${u}`), `${c}: ${l}/${u}`);
    for (const u of d.hUnits) assert.ok(t.includes(u), `${c}: ${u}`);
  }
  // recipes that pour by mass teach density
  for (const [r, d] of Object.entries(B.recipes)) if (d.lines.some(l => l.by === 'mass')) assert.match(recipeTeaches(r).text, /densit|mass/i, r);
});
test('Kitchen snacks are ordered in in/ft/yd and the answer key is the cm length (checked from 1 in = 2.54 cm)', async () => {
  const { snackProblem } = await import('../src/systems/bar.js');
  const IN = { in: 1, ft: 12, yd: 36 }; const rng = new RNG(13);
  for (const [id, d] of Object.entries(B.snacks)) for (let i = 0; i < 40; i++) {
    const p = snackProblem(id, rng);
    assert.ok(d.from.includes(p.params.from), `${id}: ${p.params.from}`); assert.equal(p.unit, 'cm');
    assert.ok(Math.abs(p.answer - p.params.value * IN[p.params.from] * 2.54) < 1e-9);
  }
});
