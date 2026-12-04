import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { defaultState, serialize, deserialize, exportSave, importSave, migrate, VERSION } from '../src/state.js';
import { computeStats, deltaForce } from '../src/systems/stats.js';
import { rankOf, recordSolve, totalRanks } from '../src/systems/mastery.js';
import { damageFor, hitsToKill, attemptBoss, currentBoss, ensureBoss, bossProblem, bossWaitText, bossMaxHP, bossMinHits, useCheatSheet, newBossProblem } from '../src/systems/boss.js';
import { correctInput } from '../src/systems/bossgrade.js';
import { roll } from '../src/systems/loot.js';
import { xpForLevel, levelFromXp } from '../src/systems/jobs.js';
import { parseNumber, countSigFigs, gradeMinigame, angleDiff } from '../src/systems/grading.js';
import { catchUp, tick } from '../src/systems/tick.js';
import { plant, harvest, discard, growTimeProblem, readyCount, isRipe } from '../src/systems/hydro.js';
import { sellValue, recordSale, priceMult } from '../src/systems/economy.js';
import { equip, add } from '../src/systems/inventory.js';
import { BOSSES } from '../src/content/bosses.js';
import { ITEMS } from '../src/content/items.js';

test('base stats: 60 kg × 1 m/s² = 60 N', () => {
  const s = defaultState(0);
  const st = computeStats(s, 0);
  assert.equal(st.mass, 60); assert.equal(st.accel, 1); assert.equal(st.force, 60);
});
test('stats: (60 + food) × (1 + Σ gear %), additive gear %, stars, recipe bonuses, no mastery Accel', () => {
  const s = defaultState(0);
  s.mastery.a = { window: [], peak: 5 };                       // mastery gives no Accel
  s.permMass.food = 8.3;
  s.equip.boots = 'work_boots'; s.equip.back = 'oxygen_tank';  // 5% + 8% add: ×1.13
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
test('mastery keeps the peak rank', () => {
  const s = defaultState(0);
  for (let i = 0; i < 15; i++) recordSolve(s, 'unit-volume', 1, 5, i);
  assert.equal(s.mastery['unit-volume'].peak, 3);
  for (let i = 0; i < 20; i++) recordSolve(s, 'unit-volume', 0, 5, i);
  assert.equal(s.mastery['unit-volume'].peak, 3);
  assert.equal(totalRanks(s), 3);
});
test('boss damage: no floor, capped at HP / minHits, precision bonus under the cap', () => {
  assert.equal(damageFor(1, 600), 1);
  assert.equal(damageFor(1000, 600), 600 / B.boss.minHits);
  assert.equal(damageFor(100, 600, 1.5), 150);
  assert.equal(damageFor(150, 600, 1.5), 225);
  assert.equal(damageFor(300, 600, 1.5), 600 / B.boss.minHits);
  assert.equal(damageFor(1000, 600, 1, 4), 150);
  assert.equal(hitsToKill(600, 60, 600), 10);
  assert.equal(hitsToKill(600, 1e9, 600), B.boss.minHits);
  assert.equal(hitsToKill(1, 60, 600), 1);
});
// A wrong input for any part kind.
function wrongInput(part) {
  switch (part.kind) {
    case 'qty': return { value: '1', unit: part.units[0].u === part.answerUnit ? part.units[1].u : part.units[0].u };
    case 'fields': return part.fields.map(f => String(f.answer + 7.31));
    case 'pick': return part.options.map((o, i) => (o.ok ? -1 : i)).filter(i => i >= 0);
    default: return String(part.answer * 3.7 + 1.3);
  }
}
const answerCurrent = (s, rng) => { const p = bossProblem(s, rng); return attemptBoss(s, correctInput(p.parts[p.part]), rng, 0); };

test('boss: wrong answers do nothing and keep the problem; tries run out into a new problem; base Force needs ceil(HP / 60) hits', () => {
  const s = defaultState(0); const rng = new RNG(3);
  ensureBoss(s);
  const p = bossProblem(s, rng);
  const r0 = attemptBoss(s, wrongInput(p.parts[0]), rng, 0);
  assert.equal(r0.correct, false); assert.ok(r0.hint); assert.equal(s.boss.hp, B.bossHP.inspector);
  assert.equal(s.boss.problem, p, 'same problem after a wrong answer');
  for (let k = 1; k < B.boss.maxTries; k++) attemptBoss(s, wrongInput(p.parts[0]), rng, 0);
  assert.notEqual(s.boss.problem, p, 'out of tries: a new problem');
  assert.notEqual(s.boss.problem.template, p.template, 'from a different template');
  assert.equal(s.boss.hp, B.bossHP.inspector);
  let solves = 0;
  while (s.boss.idx === 0) { assert.ok(answerCurrent(s, rng).correct); solves++; }
  assert.equal(solves, Math.ceil(B.bossHP.inspector / 60));
  assert.ok(s.unlocks.shipping); assert.equal(s.money, B.start.spacebucks);
  assert.equal(s.boss.problem, null);
});
test('boss: a Cheat Sheet costs one per part and halves that hit; New problem switches template', () => {
  const s = defaultState(0); const rng = new RNG(5);
  s.inv.cheat_sheet = 1;
  const p = bossProblem(s, rng);
  assert.ok(useCheatSheet(s)); assert.equal(s.inv.cheat_sheet ?? 0, 0);
  if (p.parts[0].steps.length > 2) assert.ok(useCheatSheet(s), 'second step on the same part is free');
  const r = attemptBoss(s, correctInput(p.parts[0]), rng, 0);
  assert.ok(r.correct && r.half); assert.equal(r.dmg, 60 * B.boss.cheatSheetDamage);
  assert.equal(useCheatSheet(s), false, 'none left');
  const t0 = s.boss.problem.template;
  newBossProblem(s, rng); assert.notEqual(s.boss.problem.template, t0);
});
test('bosses wait for practice: the Syrup Smuggler appears at Bar Lv 4', () => {
  const s = defaultState(0); const rng = new RNG(4);
  s.boss.idx = BOSSES.findIndex(b => b.id === 'smuggler'); ensureBoss(s);
  assert.match(bossWaitText(s), /Bar Lv 4/);
  assert.equal(attemptBoss(s, '1', rng, 0).valid, false);
  s.jobs.bar.xp = xpForLevel(4);
  assert.equal(bossWaitText(s), '');
  assert.ok(answerCurrent(s, rng).correct);
  for (const [id, req] of Object.entries(B.bossRequires)) assert.ok(BOSSES.some(b => b.id === id) && req.level >= 2 && req.level <= 10, id);
});
test('boss: huge Force still needs minHits correct parts; the Gala needs 4 and chains its parts', () => {
  const s = defaultState(0); const rng = new RNG(4);
  s.permMass.food = 1e6;
  for (const id of ['inspector', 'gala']) {
    s.boss.idx = BOSSES.findIndex(b => b.id === id); s.boss.hp = null; s.boss.problem = null;
    const need = bossMinHits(BOSSES[s.boss.idx]);
    for (let k = 0; k < need; k++) {
      const before = s.boss.problem?.part;
      const r = answerCurrent(s, rng);
      assert.ok(r.correct);
      assert.equal(!!r.defeated, k === need - 1, `${id} hit ${k}`);
      if (id === 'gala' && !r.problemDone && !r.defeated) assert.equal(s.boss.problem.part, (before ?? 0) + 1);
    }
  }
  assert.equal(B.bossMinHits.gala, 4);
  assert.equal(currentBoss(s), null, 'no boss after The Gala');
  assert.ok(s.unlocks.chapterEnd);
});
test('loot table weights are respected', () => {
  const rng = new RNG(9); const counts = {}; const N = 40000;
  for (let i = 0; i < N; i++) { const [d] = roll('boss_bonus', rng); counts[d.id] = (counts[d.id] ?? 0) + 1; }
  const tbl = B.loot.boss_bonus, tot = tbl.reduce((s, e) => s + e[1], 0);
  for (const [id, w] of tbl) assert.ok(Math.abs(counts[id] / N - w / tot) < 0.015, id);
  for (const tid of Object.keys(B.loot)) for (const [id] of B.loot[tid]) assert.ok(id === '§' || ITEMS[id], `${tid}: unknown ${id}`);
});
test('xp curve is monotonic', () => {
  for (const job of ['bar', 'hydro', 'shipping']) {
    assert.equal(levelFromXp(0, job), 1);
    const max = 10;
    for (let l = 2; l <= max; l++) { assert.ok(xpForLevel(l, job) > xpForLevel(l - 1, job)); assert.equal(levelFromXp(xpForLevel(l, job), job), l); assert.equal(levelFromXp(xpForLevel(l, job) - 1, job), l - 1); }
    assert.equal(levelFromXp(1e12, job), max);
  }
});
test('grading: parsing, sig figs, angles, minigame accuracy', () => {
  assert.equal(parseNumber('3.2e4'), 32000); assert.equal(parseNumber('-0.5'), -0.5); assert.equal(parseNumber('.5'), 0.5);
  assert.equal(parseNumber('abc'), null); assert.equal(parseNumber('1.2.3'), null); assert.equal(parseNumber(''), null);
  assert.equal(countSigFigs('0.00450'), 3); assert.equal(countSigFigs('520'), 2); assert.equal(countSigFigs('520.'), 3);
  assert.equal(countSigFigs('5.20e3'), 3); assert.equal(countSigFigs('12.0'), 3);
  assert.equal(angleDiff(359, 1), 2); assert.equal(angleDiff(10, 350), 20);
  const p = { answer: 100, grade: 'rel', tol: 0.15 };
  const m = gradeMinigame(p, '107.5'); assert.ok(Math.abs(m.accuracy - 0.5) < 1e-9);
  assert.equal(gradeMinigame(p, '101').perfect, true);
});
test('save/load round-trip, export/import, migrations', () => {
  const s = defaultState(123); s.money = 999; s.inv.lime = 7; s.mastery.x = { window: [{ acc: 1, sec: 2 }], peak: 1 };
  const t = deserialize(serialize(s));
  assert.deepEqual(t, s);
  assert.deepEqual(importSave(exportSave(s)), s);
  // the redesign wipes every older save and flags the one-time notice
  for (const v of [undefined, 0, 1, 2, 3]) {
    const old = { ...defaultState(5), money: 12345, inv: { gin: 2 } }; if (v === undefined) delete old.version; else old.version = v;
    const m = migrate(old);
    assert.equal(m.version, VERSION); assert.equal(m.refurbished, true); assert.equal(m.money, B.start.spacebucks); assert.deepEqual(m.inv, B.start.inv);
  }
  // a current save keeps its data and gains missing keys
  const cur = { ...defaultState(5), money: 77 }; delete cur.hydro;
  const m3 = migrate(cur);
  assert.equal(m3.money, 77); assert.ok(Array.isArray(m3.hydro.trays)); assert.equal(m3.refurbished, undefined);
});
test('dynamic sell prices drop 2%/unit with a 50% floor and recover 1%/min', () => {
  const s = defaultState(0);
  const v = sellValue(s, 'starfruit', 3, 0).total;
  assert.ok(Math.abs(v - 12 * (1 + 0.98 + 0.96)) < 1e-9);
  recordSale(s, 'starfruit', 100, 0);
  assert.equal(priceMult(s, 'starfruit', 0), 0.5);
  assert.ok(Math.abs(priceMult(s, 'starfruit', 10 * B.time.MIN) - 0.6) < 1e-9);
});

test('equipment: equip swaps the previous item back to inventory', () => {
  const s = defaultState(0); add(s, 'work_boots', 1); add(s, 'hard_hat', 1); add(s, 'oxygen_tank', 1);
  assert.ok(equip(s, 'oxygen_tank')); assert.ok(equip(s, 'work_boots'));
  assert.equal(s.equip.boots, 'work_boots'); assert.equal(s.equip.back, 'oxygen_tank');
  assert.equal(equip(s, 'lime'), false);
});
test('every boss in order falls to correct answers at base Force in ceil(HP / Force) hits', () => {
  const s = defaultState(0); const rng = new RNG(77);
  for (const j of Object.keys(s.jobs)) s.jobs[j].xp = xpForLevel(20, j);
  let guard = 0;
  for (const b of BOSSES) {
    let solves = 0;
    while (currentBoss(s)?.id === b.id && guard++ < 5000) {
      const p = bossProblem(s, rng), part = p.parts[p.part];
      const r = attemptBoss(s, correctInput(part), rng, 0);
      assert.ok(r.correct, `${b.id}: exact answer judged wrong (${p.template})`);
      solves++;
    }
    const F = computeStats(s, 0).force; // base stats plus the job-level Accel
    const most = Math.ceil(bossMaxHP(b) / Math.min(F, bossMaxHP(b) / bossMinHits(b))), fewest = Math.ceil(bossMaxHP(b) / Math.min(F * B.boss.precision[0].mult, bossMaxHP(b) / bossMinHits(b)));
    assert.ok(solves <= most && solves >= fewest, `${b.id}: ${solves} solves`); // exact answers earn the precision bonus after the Rounding Error
  }
  assert.equal(currentBoss(s), null);
  for (const f of ['snacks', 'greenhouse', 'shipping', 'cargoTier2', 'customsOffice', 'precision', 'chapterEnd']) assert.ok(s.unlocks[f], f);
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
