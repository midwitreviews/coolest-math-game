// Balance test, the regression half (DESIGN.md §15): the simulated player (tests/balance/player.mjs)
// must never get stuck. Pacing against the target windows is reported by `node tests/balance.mjs`;
// it fails there, not here, until the owner has set the targets and the tuning meets them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './balance/player.mjs';

test('the simulated player reaches every landmark, playing in sessions (no soft-locks)', () => {
  for (const profile of ['strong', 'average']) {
    const r = play({ profile, session: 'casual', seed: 11 });
    assert.ok('everything' in r.hit, `${profile} never got everything: reached ${Object.keys(r.hit).join(', ')}`);
  }
});

test('landmarks come in the intended order: Cargo, then the bay, then the tower', () => {
  const { hit } = play({ profile: 'strong', seed: 12 });
  assert.ok(hit.cargo.active < hit.hydroponics.active && hit.hydroponics.active < hit.tower.active);
  assert.ok(hit.drift.active <= hit.hydroponics.active, 'the bay needs the drift launches');
});

test('the simulation is deterministic for a seed', () => {
  const a = play({ seed: 5, maxSec: 3600 }), b = play({ seed: 5, maxSec: 3600 });
  assert.equal(a.s.money, b.s.money);
  assert.deepEqual(a.hit, b.hit);
});
