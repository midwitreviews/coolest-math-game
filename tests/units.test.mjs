// Every unit a problem shows must have a glossary entry (units are explained on first use).
import test from 'node:test';
import assert from 'node:assert/strict';
import { TYPE_IDS, generate } from '../src/problems/registry.js';
import { RNG } from '../src/lib/rng.js';
import { unitsIn } from '../src/lib/tex.js';
import { UNITS, unitKeys, normUnit } from '../src/problems/data/units.js';

test('units: every \\unit{} and answer unit is in the glossary', () => {
  const skipAnswerUnit = new Set(['fermi', 'dimensional', 'nutrient', 'uncertainty']); // counts ("sheets") and "n ="
  for (const t of TYPE_IDS) for (let d = 1; d <= 3; d++) for (let i = 0; i < 200; i++) {
    const p = generate(t, new RNG(i * 13 + d), d);
    const us = [...unitsIn(p.prompt), ...p.steps.flatMap(unitsIn)];
    if (!skipAnswerUnit.has(t)) us.push(p.unit);
    for (const u of us) {
      const ks = unitKeys(u);
      assert.ok(ks && ks.length, `${t}: no glossary entry for unit "${u}"`);
      for (const k of ks) assert.ok(UNITS[k].what && UNITS[k].name);
    }
  }
});
test('units: lookups', () => {
  assert.deepEqual(unitKeys('cm^3'), ['cm³']);
  assert.deepEqual(unitKeys('mm^2'), ['mm']);
  assert.deepEqual(unitKeys('g/cm^3'), ['g/cm³']);
  assert.deepEqual(unitKeys('cm/h'), ['cm', 'h']);
  assert.deepEqual(unitKeys('m²/s²'), ['m', 's']);
  assert.equal(unitKeys('sheets'), null);
  assert.equal(normUnit('m/s^2'), 'm/s²');
});
