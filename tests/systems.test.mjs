import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { defaultState, serialize, deserialize, exportSave, importSave, migrate, VERSION } from '../src/state.js';
import { computeStats, deltaForce } from '../src/systems/stats.js';
import { rankOf, recordSolve, totalRanks } from '../src/systems/mastery.js';
import { damageFor, hitsToKill, attemptBoss, currentBoss, ensureBoss, bossProblem, bossWaitText, bossMaxHP } from '../src/systems/boss.js';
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
// Shelved systems (SPEC §1.1) keep their tests: run them with the chapter gate opened.
function withChapters(n, fn) { const old = B.content.maxChapter; B.content.maxChapter = n; try { return fn(); } finally { B.content.maxChapter = old; } }

test('base stats: 60 kg × 1 m/s² = 60 N', () => {
  const s = defaultState(0);
  const st = computeStats(s, 0);
  assert.equal(st.mass, 60); assert.equal(st.accel, 1); assert.equal(st.force, 60);
});
test('stats: (60 + food) × (1 + Σ gear %), additive gear %, stars, recipe bonuses, no mastery Accel', () => {
  const s = defaultState(0);
  s.mastery.a = { window: [], peak: 5 };                       // mastery gives no Accel
  s.permMass.food = 8.3; s.permMass.exotic = 10;               // exotic (shelved) is not in the formula
  s.equip.boots = 'work_boots'; s.equip.back = 'oxygen_tank';  // 5% + 8% add: ×1.13
  s.equip.trinket1 = 'health_plaque';                          // shelved Force multiplier: ignored
  let st = computeStats(s, 0);
  assert.ok(Math.abs(st.mass - 68.3 * 1.13) < 1e-9, `mass ${st.mass}`);
  assert.equal(st.accel, 1);
  // stars: each star above ★1 adds 12.5% of the base effect (Hard Hat 4% → ★3 5%)
  s.equip.head = 'hard_hat'; s.gearStars.hard_hat = 3;
  st = computeStats(s, 0);
  assert.ok(Math.abs(st.gearPct - (0.05 + 0.08 + 0.05)) < 1e-12);
  s.gearStars.hard_hat = 9; // capped at ★5
  assert.ok(Math.abs(computeStats(s, 0).gearPct - (0.13 + 0.04 * 1.5)) < 1e-12);
  // recipe bonuses fill over recipePoints and stop when full
  s.bar.recipePoints = { wheat_beer: 25, margarita: B.bar.recipePoints / 2 };
  st = computeStats(s, 0);
  assert.ok(Math.abs(st.accel - (1 + B.recipes.wheat_beer.accel + B.recipes.margarita.accel / 2)) < 1e-12);
  assert.ok(Math.abs(st.force - st.mass * st.accel) < 1e-9);
  assert.ok(deltaForce(s, 'oxygen_tank', null, 0) === 0 && deltaForce(defaultState(0), 'oxygen_tank', null, 0) > 0);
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
test('boss damage: no floor, capped at HP / minHits, precision bonus under the cap', () => {
  assert.equal(damageFor(1, 600), 1);
  assert.equal(damageFor(1000, 600), 600 / B.boss.minHits);
  assert.equal(damageFor(100, 600, 1.5), 150);
  assert.equal(damageFor(150, 600, 1.5), 200);
  assert.equal(hitsToKill(600, 60, 600), 10);
  assert.equal(hitsToKill(600, 1e9, 600), B.boss.minHits);
  assert.equal(hitsToKill(1, 60, 600), 1);
});
test('boss: wrong answers do nothing; base Force needs ceil(HP / 60) hits; rewards are unlocks', () => {
  const s = defaultState(0); const rng = new RNG(3);
  ensureBoss(s);
  let p = bossProblem(s, rng);
  const r0 = attemptBoss(s, p, String(p.answer * 2 + 1), rng, 0);
  assert.equal(r0.correct, false); assert.equal(s.boss.hp, B.bossHP['b1.3a']);
  let solves = 0;
  while (s.boss.idx === 0) { p = bossProblem(s, rng); attemptBoss(s, p, String(p.answer), rng, 0); solves++; }
  assert.equal(solves, Math.ceil(B.bossHP['b1.3a'] / 60));
  assert.ok(s.unlocks.snacks); assert.equal(s.money, B.start.spacebucks);
  assert.equal(s.inv.dough, 5); assert.equal(s.inv.salt, 5);
});
test('bosses wait for practice: 1.3b appears at Bar Lv 4', () => {
  const s = defaultState(0); const rng = new RNG(4);
  s.boss.idx = BOSSES.findIndex(b => b.id === 'b1.3b'); ensureBoss(s);
  assert.match(bossWaitText(s), /Bar Lv 4/);
  const p = bossProblem(s, rng);
  assert.equal(attemptBoss(s, p, String(p.answer), rng, 0).valid, false);
  s.jobs.bar.xp = xpForLevel(4);
  assert.equal(bossWaitText(s), '');
  assert.ok(attemptBoss(s, p, String(p.answer), rng, 0).correct);
  for (const [id, req] of Object.entries(B.bossRequires)) assert.ok(BOSSES.some(b => b.id === id) && req.level >= 2 && req.level <= 10, id);
});
test('boss: huge Force still needs minHits correct answers per phase; certs have phases', () => {
  const s = defaultState(0); const rng = new RNG(4);
  s.boss.idx = BOSSES.findIndex(b => b.id === 'cert1'); s.permMass.food = 1e6;
  for (let ph = 0; ph < 4; ph++) {
    for (let k = 0; k < B.boss.minHits; k++) {
      const p = bossProblem(s, rng);
      assert.equal(p.type, BOSSES[s.boss.idx].phases[ph]);
      const r = attemptBoss(s, p, p.grade === 'sigfig' ? p.answerStr : String(p.answer), rng, 0);
      assert.ok(r.correct);
      assert.equal(r.phaseCleared || r.defeated, k === B.boss.minHits - 1);
    }
  }
  assert.equal(currentBoss(s), null, 'chapter 2 is shelved: no boss after The Gala');
  assert.ok(s.unlocks.chapterEnd);
});
test('loot table weights are respected', () => {
  const rng = new RNG(9); const counts = {}; const N = 40000;
  for (let i = 0; i < N; i++) { const [d] = roll('boss_bonus', rng); counts[d.id] = (counts[d.id] ?? 0) + 1; }
  const tbl = B.loot.boss_bonus.filter(e => e[0] === '§' || !ITEMS[e[0]].ch || ITEMS[e[0]].ch <= B.content.maxChapter), tot = tbl.reduce((s, e) => s + e[1], 0);
  for (const [id, w] of tbl) assert.ok(Math.abs(counts[id] / N - w / tot) < 0.015, id);
  for (const id of Object.keys(counts)) assert.ok(tbl.some(e => e[0] === id), `shelved ${id} dropped`);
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
  // the rework wipes every older save (SPEC §1) and flags the one-time notice
  for (const v of [undefined, 0, 1, 2]) {
    const old = { ...defaultState(5), money: 12345, inv: { gin: 2 } }; if (v === undefined) delete old.version; else old.version = v;
    const m = migrate(old);
    assert.equal(m.version, VERSION); assert.equal(m.refurbished, true); assert.equal(m.money, B.start.spacebucks); assert.deepEqual(m.inv, B.start.inv);
  }
  // a current save keeps its data and gains missing keys
  const cur = { ...defaultState(5), money: 77 }; delete cur.fab;
  const m3 = migrate(cur);
  assert.equal(m3.money, 77); assert.ok(m3.fab.queues); assert.equal(m3.refurbished, undefined);
});
test('offline catch-up: hydroponics, refinery, automation, capped at 8 h', () => withChapters(3, () => {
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
}));
test('automation jams after the interval and clears with payout', () => withChapters(3, () => {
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
}));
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
test('every boss in order falls to correct answers at base Force in ceil(HP / Force) hits per phase', () => withChapters(3, () => {
  const s = defaultState(0); const rng = new RNG(77);
  for (const j of Object.keys(s.jobs)) s.jobs[j].xp = xpForLevel(20);
  let guard = 0;
  for (const b of BOSSES) {
    const phases = b.cert ? b.phases.length : 1;
    let solves = 0;
    while (currentBoss(s)?.id === b.id && guard++ < 5000) {
      const p = bossProblem(s, rng);
      const r = attemptBoss(s, p, p.grade === 'sigfig' ? p.answerStr : String(p.answer), rng, 0);
      assert.ok(r.correct, `${b.id}: exact answer judged wrong (${p.type})`);
      solves++;
    }
    const most = phases * Math.ceil(bossMaxHP(b) / 60), fewest = phases * Math.ceil(bossMaxHP(b) / (60 * B.boss.precision[0].mult));
    assert.ok(solves <= most && solves >= fewest, `${b.id}: ${solves} solves`); // exact answers earn the precision bonus after 1.6
  }
  assert.equal(currentBoss(s), null);
  for (const f of ['snacks', 'tourists', 'greenhouse', 'shipping', 'cargoTier2', 'customsOffice', 'precision', 'chapterEnd', 'refinery', 'fabricator', 'courier', 'dropPods', 'advancedCrops', 'demoEnd']) assert.ok(s.unlocks[f], f);
}));
test('rounded answers just inside the boss tolerance still count', () => withChapters(3, () => {
  const rng = new RNG(8);
  for (const b of BOSSES) for (const type of b.cert ? b.phases : b.types) {
    for (let i = 0; i < 30; i++) {
      const s = defaultState(0); s.boss.idx = BOSSES.indexOf(b);
      const p = bossProblem(s, rng);
      if (p.grade !== 'rel') continue;
      assert.ok(gradeBoss(p, String(+p.answer.toPrecision(4))).correct, `${type}: 4 s.f. answer rejected`);
    }
  }
}));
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
  do { const p = incidentProblem(s, rng); r = attemptIncident(s, p, p.grade === 'sigfig' ? p.answerStr : String(p.answer), rng, 0); n++; } while (!r.defeated && n < 40);
  assert.ok(r.defeated && n <= Math.ceil(s.incidents.lastMax ?? 2 * B.bossHP['b1.3a'] / 60) + 1, `${n}`);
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

test('chapter gate: maxChapter 1 hides chapter 2–3 tabs, bosses, items, loot and offline sim', async () => {
  assert.equal(B.content.maxChapter, 1);
  const { TABS } = await import('../src/ui/tabs.js').catch(() => ({ TABS: null }));
  if (TABS) for (const id of ['turret', 'refinery', 'fabricator', 'courier', 'automation', 'incident']) assert.ok(!TABS.some(t => t.id === id), id);
  const { activeBosses } = await import('../src/systems/boss.js');
  assert.deepEqual(activeBosses().map(b => b.ch), activeBosses().map(() => 1));
  const { itemOn } = await import('../src/systems/content.js');
  for (const id of ['iron_ore', 'circuit', 'mod_targeting', 'engine_mk2', 'id_technician', 'jetpack', 'bp_eva_suit', 'exotic_matter']) assert.equal(itemOn(id), false, id);
  for (const id of ['wheat', 'lime', 'seed_wheat', 'work_boots', 'cheat_sheet', 'golden_jigger']) assert.equal(itemOn(id), true, id);
  const rng = new RNG(5);
  for (const tid of Object.keys(B.loot)) for (let i = 0; i < 300; i++) for (const d of roll(tid, rng)) assert.ok(itemOn(d.id), `${tid} dropped ${d.id}`);
  // no incidents or automation offline
  const s = defaultState(0); s.lastTick = 0; s.boss.idx = BOSSES.length;
  catchUp(s, rng, 8 * B.time.HOUR);
  assert.equal(s.incidents.active, null);
});
test('new game: $20, 5 wheat, 3 wheat seeds, a tutorial wheat tray with a correct pre-filled answer', async () => {
  const { newGame } = await import('../src/systems/newgame.js');
  for (let seed = 1; seed < 40; seed++) {
    const s = newGame(1000, new RNG(seed));
    assert.equal(s.money, 20); assert.equal(s.inv.wheat, 5); assert.equal(s.inv.seed_wheat, 3);
    assert.equal(s.equip.suit, 'grey_jumpsuit');
    const t = s.hydro.trays[0];
    assert.equal(t.crop, 'wheat'); assert.ok(t.tutorial);
    assert.ok(Math.abs(t.trueMin - B.start.firstGrowMin) / B.start.firstGrowMin < 0.05, `grow ${t.trueMin}`);
    assert.equal(t.enteredMin, t.trueMin);
    const r = harvest(s, 0, new RNG(seed), t.harvestAt);
    assert.equal(r.band, 'perfect'); assert.ok(r.n >= 1);
  }
});
