import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { defaultState, serialize, deserialize, exportSave, importSave, migrate, VERSION } from '../src/state.js';
import { computeStats, deltaForce } from '../src/systems/stats.js';
import { rankOf, recordSolve, totalRanks } from '../src/systems/mastery.js';
import { damageFor, overkillRolls, attemptBoss, currentBoss, ensureBoss, bossProblem } from '../src/systems/boss.js';
import { roll } from '../src/systems/loot.js';
import { xpForLevel, levelFromXp } from '../src/systems/jobs.js';
import { parseNumber, countSigFigs, gradeBoss, gradeMinigame, angleDiff } from '../src/systems/grading.js';
import { catchUp, tick } from '../src/systems/tick.js';
import { plant, harvest, discard, growTimeProblem, readyCount, isRipe } from '../src/systems/hydro.js';
import { queueRefine } from '../src/systems/factory.js';
import { install, ensureSlots, clearJam } from '../src/systems/automation.js';
import { sellValue, recordSale, priceMult } from '../src/systems/economy.js';
import { tierWeights, recordServed, tierUnlocked, makeOrder } from '../src/systems/bar.js';
import { equip, add } from '../src/systems/inventory.js';
import { initHooks } from '../src/systems/hooks.js';
import { BOSSES } from '../src/content/bosses.js';
import { ITEMS } from '../src/content/items.js';
initHooks();

test('base stats: 62 kg × 1 m/s² = 62 N', () => {
  const s = defaultState(0);
  const st = computeStats(s, 0);
  assert.equal(st.mass, 62); assert.equal(st.accel, 1); assert.equal(st.force, 62);
});
test('stats: mastery ranks, legacy food cap, force multipliers', () => {
  const s = defaultState(0);
  s.mastery.a = { window: [], peak: 3 }; s.mastery.b = { window: [], peak: 2 };
  s.permMass.food = 50; s.permMass.exotic = 10;
  s.equip.trinket1 = 'health_plaque'; s.equip.boots = 'work_boots';
  const st = computeStats(s, 0);
  assert.equal(st.mass, 60 + 2 + 2 + 20 + 10);
  assert.ok(Math.abs(st.accel - 1.2 * 1.05) < 1e-12);
  assert.ok(Math.abs(st.force - st.mass * st.accel * 1.1) < 1e-9);
  assert.ok(deltaForce(s, 'oxygen_tank', null, 0) > 0);
});
test('mastery rank rules', () => {
  const w = (n, acc, sec) => Array.from({ length: n }, () => ({ acc, sec }));
  assert.equal(rankOf(w(4, 1, 1), 20), 0);
  assert.equal(rankOf(w(5, 0.5, 99), 20), 1);
  assert.equal(rankOf(w(10, 0.7, 99), 20), 2);
  assert.equal(rankOf(w(15, 0.85, 99), 20), 3);
  assert.equal(rankOf(w(20, 0.9, 25), 20), 3); // too slow for 4
  assert.equal(rankOf(w(20, 0.9, 20), 20), 4);
  assert.equal(rankOf(w(20, 0.96, 14), 20), 5);
  assert.equal(rankOf(w(20, 0.96, 15), 20), 4);
});
test('mastery keeps the peak rank and rank 3 unlocks the blueprint', () => {
  const s = defaultState(0);
  for (let i = 0; i < 15; i++) recordSolve(s, 'unit-volume', 1, 5, i);
  assert.equal(s.mastery['unit-volume'].peak, 3);
  assert.ok(s.blueprints.mod_auto_dispenser);
  for (let i = 0; i < 20; i++) recordSolve(s, 'unit-volume', 0, 5, i);
  assert.equal(s.mastery['unit-volume'].peak, 3);
  assert.equal(totalRanks(s), 3);
});
test('boss damage floor: never more than maxSolves solves, never zero solves', () => {
  assert.equal(damageFor(1, 600), 100);
  assert.equal(damageFor(1000, 600), 1000);
  assert.equal(damageFor(100, 600, 1.5), 150);
  assert.equal(overkillRolls(299, 600), 0);
  assert.equal(overkillRolls(300, 600), 1);
  assert.equal(overkillRolls(99999, 600), 3);
});
test('boss: wrong answers do nothing; expert at base Force wins in ≤ maxSolves', () => {
  const s = defaultState(0); const rng = new RNG(3);
  ensureBoss(s);
  let p = bossProblem(s, rng);
  const r0 = attemptBoss(s, p, String(p.answer * 2 + 1), rng, 0);
  assert.equal(r0.correct, false); assert.equal(s.boss.hp, 150);
  let solves = 0;
  while (s.boss.idx === 0) { p = bossProblem(s, rng); attemptBoss(s, p, String(p.answer), rng, 0); solves++; }
  assert.ok(solves >= 1 && solves <= B.boss.maxSolves, `${solves}`);
  assert.ok(s.unlocks.kitchen); assert.equal(s.money, B.start.spacebucks + 50);
});
test('boss: huge Force still needs one correct solve; certs have phases', () => {
  const s = defaultState(0); const rng = new RNG(4);
  s.boss.idx = BOSSES.findIndex(b => b.id === 'cert1'); s.permMass.exotic = 1e6;
  for (let ph = 0; ph < 4; ph++) {
    const p = bossProblem(s, rng);
    assert.equal(p.type, BOSSES[s.boss.idx].phases[ph]);
    const input = p.grade === 'sigfig' ? p.answerStr : String(p.answer);
    const r = attemptBoss(s, p, input, rng, 0);
    assert.ok(r.correct);
  }
  assert.equal(currentBoss(s).id, 'b2.2a');
  assert.equal(s.equip.id, 'id_technician'); assert.equal(s.inv.id_assistant, 1);
});
test('loot table weights are respected', () => {
  const rng = new RNG(9); const counts = {}; const N = 40000;
  for (let i = 0; i < N; i++) { const [d] = roll('boss_bonus', rng); counts[d.id] = (counts[d.id] ?? 0) + 1; }
  const tbl = B.loot.boss_bonus, tot = tbl.reduce((s, e) => s + e[1], 0);
  for (const [id, w] of tbl) assert.ok(Math.abs(counts[id] / N - w / tot) < 0.015, id);
  for (const tid of Object.keys(B.loot)) for (const [id] of B.loot[tid]) assert.ok(id === '§' || ITEMS[id], `${tid}: unknown ${id}`);
});
test('xp curve is monotonic', () => {
  assert.equal(levelFromXp(0), 1);
  for (let l = 2; l <= 50; l++) { assert.ok(xpForLevel(l) > xpForLevel(l - 1)); assert.equal(levelFromXp(xpForLevel(l)), l); }
});
test('grading: parsing, sig figs, angles, boss tolerance', () => {
  assert.equal(parseNumber('3.2e4'), 32000); assert.equal(parseNumber('-0.5'), -0.5); assert.equal(parseNumber('.5'), 0.5);
  assert.equal(parseNumber('abc'), null); assert.equal(parseNumber('1.2.3'), null); assert.equal(parseNumber(''), null);
  assert.equal(countSigFigs('0.00450'), 3); assert.equal(countSigFigs('520'), 2); assert.equal(countSigFigs('520.'), 3);
  assert.equal(countSigFigs('5.20e3'), 3); assert.equal(countSigFigs('12.0'), 3);
  assert.equal(angleDiff(359, 1), 2); assert.equal(angleDiff(10, 350), 20);
  const p = { answer: 100, grade: 'rel', tol: 0.15 };
  assert.equal(gradeBoss(p, '100.9').correct, true); assert.equal(gradeBoss(p, '101.1').correct, false);
  assert.equal(gradeBoss(p, '100.05', true).precisionMult, 1.5); assert.equal(gradeBoss(p, '100.3', true).precisionMult, 1.2);
  assert.equal(gradeBoss(p, '100.05', false).precisionMult, 1);
  assert.equal(gradeBoss({ answer: 359.5, grade: 'angle' }, '0.2').correct, true);
  assert.equal(gradeBoss({ answer: 1000, grade: 'log' }, '1900').correct, true);
  assert.equal(gradeBoss({ answer: 1000, grade: 'log' }, '2100').correct, false);
  assert.equal(gradeBoss({ answer: 12.5, answerStr: '12.5', sigfigs: 3, grade: 'sigfig' }, '12.50').correct, false);
  assert.equal(gradeBoss({ answer: 12.5, answerStr: '12.5', sigfigs: 3, grade: 'sigfig' }, '12.5').correct, true);
  const m = gradeMinigame(p, '107.5'); assert.ok(Math.abs(m.accuracy - 0.5) < 1e-9);
  assert.equal(gradeMinigame(p, '101').perfect, true);
});
test('save/load round-trip, export/import, migrations', () => {
  const s = defaultState(123); s.money = 999; s.inv.lime = 7; s.mastery.x = { window: [{ acc: 1, sec: 2 }], peak: 1 };
  const t = deserialize(serialize(s));
  assert.deepEqual(t, s);
  assert.deepEqual(importSave(exportSave(s)), s);
  const old = { ...defaultState(5) }; delete old.version; delete old.fab;
  const m = migrate(old);
  assert.equal(m.version, VERSION); assert.ok(m.fab.queues);
  assert.throws(() => migrate({ version: VERSION - 100 }));
  // v1 → v2: removed bar ingredients, drinks and food are refunded in $
  const v1 = { ...defaultState(5), version: 1, money: 10, inv: { gin: 2, drink_nebula_sour: 1, 'food_hotdog@0.5': 2, lime: 3 }, buffs: { drink: { accel: 0.1 }, concept: {} } };
  delete v1.bar;
  const m2 = migrate(v1);
  assert.equal(m2.money, 10 + 2 * B.legacySell.gin + B.legacySell.drink_nebula_sour + 2 * 0.5 * B.legacySell.food_hotdog);
  assert.deepEqual(m2.inv, { lime: 3 });
  assert.equal(m2.buffs.drink, null); assert.deepEqual(m2.bar.served, []);
});
test('offline catch-up: hydroponics, refinery, automation, capped at 8 h', () => {
  const s = defaultState(0); const rng = new RNG(1);
  s.lastTick = 0;
  s.inv.seed_lime = 5; s.inv.iron_ore = 9;
  plant(s, 0, 'lime', { answer: 3, type: 'unit-rate' }, 3, 10, 0);
  queueRefine(s, 'iron', 1, 0, 0);
  s.equip.id = 'id_technician'; ensureSlots(s);
  s.inv.mod_auto_extruder = 1;
  install(s, 'mod_auto_extruder', 0, 0);
  const money0 = s.money;
  const sum = catchUp(s, rng, 20 * B.time.HOUR);
  assert.equal(sum.items.lime, undefined, 'ripe trays wait for a click');
  assert.ok(isRipe(s.hydro.trays[0], 20 * B.time.HOUR) && readyCount(s, 20 * B.time.HOUR) === 1);
  assert.equal(sum.items.iron_ingot, 1);
  // each serve pays one snack's price × autoQuality (Kitchen levels up along the way, so bound it)
  const served = (s.money - money0) / B.automation.autoQuality;
  const expect = B.modules.mod_auto_extruder.baseRate * 0.6 * 8 * 60;
  assert.ok(served >= (expect - 2) * B.snacks.pretzel.price && served <= (expect + 2) * B.snacks.sub.price, `served ${served}`);
  assert.equal(sum.capped, B.loop.offlineCapMs);
});
test('automation jams after the interval and clears with payout', () => {
  const s = defaultState(0); const rng = new RNG(2);
  s.lastTick = 0; s.inv.mod_targeting = 1;
  install(s, 'mod_targeting', 0, 0);
  tick(s, rng, B.automation.jamIntervals[0] + 1000);
  assert.ok(s.automation.modules.mod_targeting.jammed);
  const before = Object.values(s.inv).reduce((a, b) => a + b, 0);
  tick(s, rng, B.automation.jamIntervals[0] + 60 * B.time.MIN);
  const during = Object.values(s.inv).reduce((a, b) => a + b, 0);
  assert.equal(before, during, 'jammed machine stops');
  assert.ok(clearJam(s, 'mod_targeting', rng, B.automation.jamIntervals[0] + 61 * B.time.MIN));
  assert.equal(s.automation.modules.mod_targeting.jamStep, 1);
});
test('dynamic sell prices drop 2%/unit with a 50% floor and recover 1%/min', () => {
  const s = defaultState(0);
  const v = sellValue(s, 'gold_leaf', 3, 0).total;
  assert.ok(Math.abs(v - 30 * (1 + 0.98 + 0.96)) < 1e-9);
  recordSale(s, 'gold_leaf', 100, 0);
  assert.equal(priceMult(s, 'gold_leaf', 0), 0.5);
  assert.ok(Math.abs(priceMult(s, 'gold_leaf', 10 * B.time.MIN) - 0.6) < 1e-9);
});
test('bar orders: tiers unlock by level/boss; harder tiers take over as easier ones are served', () => {
  const s = defaultState(0); const rng = new RNG(9);
  let w = tierWeights(s);
  assert.equal(w[0], 1); assert.equal(w[1], B.bar.weights.minWeight); assert.ok(w.slice(2).every(x => x === 0));
  for (let i = 0; i < 40; i++) recordServed(s, 1, 1);
  for (let i = 0; i < 40; i++) recordServed(s, 0, 1);
  w = tierWeights(s);
  assert.equal(w[1], 1); assert.ok(w[0] <= B.bar.weights.fadeFloor + 1e-12);
  recordServed(s, 0, B.bar.goodQuality - 0.01); // poor drinks don't count
  assert.equal(s.bar.served[0], 40);
  s.jobs.bar.xp = 1e9; // max level, but tiers with a boss flag stay locked without it
  assert.ok(!tierUnlocked(s, 3)); s.unlocks.barTier2 = true; assert.ok(tierUnlocked(s, 6));
  for (let i = 0; i < 200; i++) {
    const o = makeOrder(s, rng);
    const t = B.bar.tiers[o.tier];
    assert.ok(o.ings.length >= t.ings[0] && o.ings.length <= t.ings[1]);
    const dense = o.ings.filter(x => x.p.type === 'density').length;
    assert.ok(dense >= Math.min(o.ings.length, t.dense[0]) && dense <= t.dense[1]);
    for (const x of o.ings) assert.ok(x.p.answer > 0 && x.p.answer < B.bar.gaugeMaxML, `${x.name}: ${x.p.answer} mL`);
    assert.equal(new Set(o.ings.map(x => x.name)).size, o.ings.length);
  }
});
test('equipment: equip swaps the previous item back to inventory', () => {
  const s = defaultState(0); add(s, 'work_boots', 1); add(s, 'mag_boots', 1);
  assert.ok(equip(s, 'work_boots')); assert.ok(equip(s, 'mag_boots'));
  assert.equal(s.equip.boots, 'mag_boots'); assert.equal(s.inv.work_boots, 1);
  assert.equal(equip(s, 'lime'), false);
});
test('every boss in order falls to correct answers at base Force within maxSolves per phase', () => {
  const s = defaultState(0); const rng = new RNG(77);
  let guard = 0;
  for (const b of BOSSES) {
    const phases = b.cert ? b.phases.length : 1;
    let solves = 0;
    while (currentBoss(s)?.id === b.id && guard++ < 1000) {
      const p = bossProblem(s, rng);
      const r = attemptBoss(s, p, p.grade === 'sigfig' ? p.answerStr : String(p.answer), rng, 0);
      assert.ok(r.correct, `${b.id}: exact answer judged wrong (${p.type})`);
      solves++;
    }
    assert.ok(solves <= B.boss.maxSolves * phases, `${b.id}: ${solves} solves`);
  }
  assert.equal(currentBoss(s), null);
  for (const f of ['kitchen', 'quartermaster', 'turret', 'refinery', 'fabricator', 'courier', 'dropPods', 'advancedCrops', 'demoEnd']) assert.ok(s.unlocks[f], f);
  assert.equal(s.equip.id, 'id_quartermaster');
});
test('rounded answers just inside the boss tolerance still count', () => {
  const rng = new RNG(8);
  for (const b of BOSSES) for (const type of b.cert ? b.phases : b.types) {
    for (let i = 0; i < 30; i++) {
      const s = defaultState(0); s.boss.idx = BOSSES.indexOf(b);
      const p = bossProblem(s, rng);
      if (p.grade !== 'rel') continue;
      assert.ok(gradeBoss(p, String(+p.answer.toPrecision(4))).correct, `${type}: 4 s.f. answer rejected`);
    }
  }
});
import { manualMult, overclockStacks } from '../src/systems/modifiers.js';
import { spawnIncident, attemptIncident, incidentProblem, tickIncidents } from '../src/systems/incidents.js';
test('automation: manual rewards drop to 0.2× and 5 accurate solves add an overclock stack', () => {
  const s = defaultState(0);
  s.inv.mod_auto_dispenser = 1; install(s, 'mod_auto_dispenser', 0, 0);
  assert.deepEqual(manualMult(s, 'unit-volume'), { reward: B.automation.manualRewardMult, xp: B.automation.manualXpMult });
  assert.deepEqual(manualMult(s, 'density'), { reward: 1, xp: 1 });
  for (let i = 0; i < 4; i++) recordSolve(s, 'unit-volume', 0.9, 5, 10);
  assert.equal(overclockStacks(s, 'unit-volume', 10), 0);
  recordSolve(s, 'unit-volume', 0.9, 5, 10);
  assert.equal(overclockStacks(s, 'unit-volume', 10), 1);
  for (let i = 0; i < 40; i++) recordSolve(s, 'unit-volume', 1, 5, 10);
  assert.equal(overclockStacks(s, 'unit-volume', 10), B.automation.overclock.maxStacks);
  assert.equal(overclockStacks(s, 'unit-volume', 10 + B.automation.overclock.durMs + 1), 0);
});
test('incidents: spawn only after the Ch2 cert, expire, and drop loot when beaten', () => {
  const s = defaultState(0); const rng = new RNG(5);
  s.incidents.lastCheck = 0;
  tickIncidents(s, rng, 100 * B.time.HOUR);
  assert.equal(s.incidents.active, null, 'no incidents before unlock');
  s.unlocks.incidents = true; s.incidents.lastCheck = 0;
  spawnIncident(s, rng, 0);
  assert.equal(s.incidents.active.max, 2 * B.bossHP['b1.3a']);
  const before = s.money + Object.values(s.inv).reduce((a, b) => a + b, 0);
  let r; let n = 0;
  do { const p = incidentProblem(s, rng); r = attemptIncident(s, p, p.grade === 'sigfig' ? p.answerStr : String(p.answer), rng, 0); n++; } while (!r.defeated && n < 20);
  assert.ok(r.defeated && n <= B.boss.maxSolves);
  assert.ok(s.money + Object.values(s.inv).reduce((a, b) => a + b, 0) > before);
  spawnIncident(s, rng, 0);
  tickIncidents(s, rng, B.incidents.visibleMs + 1);
  assert.equal(s.incidents.active, null, 'incident expires');
  // over many hours, roughly 15% of checks spawn one
  let spawned = 0; const s2 = defaultState(0); s2.unlocks.incidents = true; s2.incidents.lastCheck = 0;
  for (let hr = 1; hr <= 2000; hr++) { tickIncidents(s2, rng, hr * B.time.HOUR); if (s2.incidents.active) { spawned++; s2.incidents.active = null; } }
  assert.ok(spawned > 200 && spawned < 400, `spawned ${spawned}`);
});

test('hydroponics: grow-time limit, harvest by click, withered gives nothing, discard', () => {
  const s = defaultState(0); const rng = new RNG(3);
  s.inv.seed_lime = 10; s.inv.lime = 0;
  const p = { answer: 3, type: 'unit-rate' };
  // limit: > maxGrowFactor × true time (or ≤ 0) is rejected and keeps the seed
  assert.ok(growTimeProblem('lime', 3 * B.hydro.maxGrowFactor + 0.01, 3));
  assert.ok(growTimeProblem('lime', 0, 3)); assert.ok(growTimeProblem('lime', -1, 3));
  assert.equal(growTimeProblem('lime', 3 * B.hydro.maxGrowFactor, 3), '');
  assert.equal(plant(s, 0, 'lime', p, 100, 5, 0), false);
  assert.equal(s.inv.seed_lime, 10);
  // no auto-harvest: ticking past ripe leaves the tray waiting
  assert.ok(plant(s, 0, 'lime', p, 3, 5, 0));
  assert.equal(harvest(s, 0, rng, 60 * 1000), null, 'not ripe yet');
  tick(s, rng, 10 * B.time.MIN);
  assert.ok(s.hydro.trays[0], 'still on the tray');
  const r = harvest(s, 0, rng, 10 * B.time.MIN);
  assert.equal(r.band, 'perfect'); assert.ok(r.n >= 1 && s.inv.lime === r.n);
  assert.equal(s.hydro.trays[0], null);
  // withered (>25% off): no produce, no seeds, no XP
  const seeds0 = s.inv.seed_lime, xp0 = s.jobs.hydro?.xp ?? 0, lime0 = s.inv.lime;
  assert.ok(plant(s, 0, 'lime', p, 3 * 1.3, 5, 0));
  const w = harvest(s, 0, rng, B.time.HOUR);
  assert.equal(w.band, 'withered'); assert.equal(w.n, 0); assert.equal(w.seeds, 0);
  assert.equal(s.inv.lime, lime0); assert.equal(s.inv.seed_lime, seeds0 - 1); assert.equal(s.jobs.hydro?.xp ?? 0, xp0);
  // yield bands: ≤25% gives exactly 1 seed
  assert.ok(plant(s, 1, 'lime', p, 3 * 1.2, 5, 0));
  assert.equal(harvest(s, 1, rng, B.time.HOUR).seeds, 1);
  // discard empties growing and ripe trays; the seed is lost
  const sd = s.inv.seed_lime;
  assert.ok(plant(s, 0, 'lime', p, 3, 5, 0));
  assert.ok(discard(s, 0)); assert.equal(s.hydro.trays[0], null); assert.equal(s.inv.seed_lime, sd - 1);
  assert.equal(discard(s, 0), false);
});
