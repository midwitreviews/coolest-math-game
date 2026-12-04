// Balance simulation: a scripted "learner" plays chapter 1 with the real systems and prints Force over time.
// Not a test (not *.test.mjs). Run: node tests/balance-sim.mjs [seed] [skill]   skill: learner (default) | expert
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { newGame } from '../src/systems/newgame.js';
import { tick } from '../src/systems/tick.js';
import { computeStats } from '../src/systems/stats.js';
import { jobLevel } from '../src/systems/jobs.js';
import { barState, seatCount, canAccept, accept, serve, dismiss, needs, buyShortfall, shortfall, canMuscleMemory, muscleMemory, FIXTURE_IDS, fixtureCost, canBuyFixture, buyFixture, canRenovate, renovate, extraProblem } from '../src/systems/bar.js';
import { ensureTrays, cropUnlocked, plant, harvest, isRipe, growTimeProblem, cropProblem, cropMastered, startPlanting, GH_FIXTURE_IDS, ghCost, canBuyGh, buyGh, canGhRenovate, ghRenovate, canBreed, breed, strainCrops, rollBag, answerBag } from '../src/systems/hydro.js';
import { shipState, canShip, ship, openCrate, chooseGear, DOCK_FIXTURE_IDS, dockCost, canBuyDock, buyDock, canDockRenovate, dockRenovate } from '../src/systems/shipping.js';
import { temperable, canTemper, temper } from '../src/systems/locker.js';
import { currentBoss, ensureBoss, bossWaiting, bossMaxHP, bossMinHits, hitsToKill, damageFor } from '../src/systems/boss.js';
import { grantReward } from '../src/systems/boss.js';
import { BOSSES } from '../src/content/bosses.js';
import { CROPS } from '../src/content/crops.js';
import { itemDef } from '../src/content/items.js';
import { add, addMoney, equip } from '../src/systems/inventory.js';
import { available } from '../src/systems/storage.js';
let crates = 0;
const STOCK = 10; // produce the sim tries to keep in stock
import { generate } from '../src/problems/registry.js';
import { clearListeners } from '../src/events.js';

const seed = +(process.argv[2] ?? 1), expert = process.argv[3] === 'expert';
const P = expert
  ? { lineSec: 12, snackSec: 15, plantSec: 15, shipSec: 25, bossSec: 75, bossOk: 0.9, extraSec: 15, bagSec: 15, sigmaHydro: 0.01, sigmaFermi: 0.15, q: [[1, 0.85], [0.9, 0.15]] }
  : { lineSec: 25, snackSec: 30, plantSec: 35, shipSec: 60, bossSec: 150, bossOk: 0.7, extraSec: 40, bagSec: 40, sigmaHydro: 0.05, sigmaFermi: 0.3, q: [[1, 0.55], [0.9, 0.25], [0.75, 0.12], [0.5, 0.08]] };
const rng = new RNG(seed), act = new RNG(seed + 1000);
const gauss = () => { let u = 0, v = 0; while (!u) u = act.float(0, 1); while (!v) v = act.float(0, 1); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const quality = () => { let x = act.float(0, 1); for (const [q, p] of P.q) { if ((x -= p) < 0) return q; } return P.q[P.q.length - 1][0]; };
const s = newGame(0, rng);
let t = 0; // ms
const step = sec => { t += sec * 1000; tick(s, rng, t); };
const buy = (id, n = 1) => { const d = itemDef(id); if (!d.buy || s.money < d.buy * n) return false; addMoney(s, -d.buy * n); add(s, id, n, { silent: true }); return true; };
const purchases = []; // [min, what]
const log = [], clears = [], served = {}, away = {}, spent = {};
let lastBossTry = -1e9, bossSince = 0, idx = -1;
const arrivals = [], levelUps = { bar: [], hydro: [], shipping: [] }, crateTimes = [];
const lastLv = { bar: 1, hydro: 1, shipping: 1 };

function shopping() {
  // Dock: cheapest fixture, then the Freight Dock; temper the equipped gear with the most Mass
  if (canDockRenovate(s)) { dockRenovate(s); purchases.push([t / 60e3, 'FREIGHT DOCK']); }
  for (;;) {
    const f = DOCK_FIXTURE_IDS.filter(x => canBuyDock(s, x)).sort((a, c) => dockCost(s, a) - dockCost(s, c))[0];
    if (!f || s.money < dockCost(s, f) + 40) break;
    buyDock(s, f); purchases.push([t / 60e3, f]);
  }
  const worn = Object.values(s.equip).filter(id => id && temperable(id)).sort((a, b) => (itemDef(b).massPct ?? 0) - (itemDef(a).massPct ?? 0));
  for (const id of worn) while (canTemper(s, id)) temper(s, id);
  // Bar: the cheapest fixture (keeping a little for basics), and renovate when ready
  if (canRenovate(s)) { renovate(s, rng); purchases.push([t / 60e3, 'RENOVATE']); }
  for (;;) {
    const f = FIXTURE_IDS.filter(x => canBuyFixture(s, x)).sort((a, c) => fixtureCost(s, a) - fixtureCost(s, c))[0];
    if (!f || s.money < fixtureCost(s, f) + 15 || (barState(s).tier === 0 && FIXTURE_IDS.every(x => barState(s).fixtures[x] >= 6))) break;
    buyFixture(s, f); purchases.push([t / 60e3, f]);
  }
  // Greenhouse: the cheapest fixture after the Bar's, renovate to the Wing when ready; breed any surplus above 2× stock
  if (canGhRenovate(s)) { ghRenovate(s); purchases.push([t / 60e3, 'GREENHOUSE WING']); }
  for (;;) {
    const f = GH_FIXTURE_IDS.filter(x => canBuyGh(s, x)).sort((a, c) => ghCost(s, a) - ghCost(s, c))[0];
    if (!f || s.money < ghCost(s, f) + 25) break;
    buyGh(s, f); purchases.push([t / 60e3, f]);
  }
  for (const c of strainCrops(s)) if (canBreed(s, c) && (s.inv[CROPS[c].produce] ?? 0) > 3 * STOCK) { breed(s, c); purchases.push([t / 60e3, 'breed ' + c]); }
  // best Mass gear from shipments
  for (const id of Object.keys(s.inv)) { const d = itemDef(id); if (d.type === 'gear' && d.massPct && s.inv[id] > 0) { const cur = s.equip[d.slot]; if (!cur || cur === 'grey_jumpsuit' || (itemDef(cur).massPct ?? 0) < d.massPct) equip(s, id); } }
}
function doBar() {
  const b = barState(s);
  for (let i = 0; i < seatCount(s); i++) {
    const c = b.seats[i]; if (!c) continue;
    if (!canAccept(s, i)) { const sf = shortfall(s, c); if (sf && sf.cost) buyShortfall(s, c); }
    if (canMuscleMemory(s, i) && act.chance(0.5)) { muscleMemory(s, i, rng); step(3); return true; }
    if (!canAccept(s, i)) continue;
    const o = accept(s, i, rng, t);
    if (o.kind === 'drink' && o.stage === 'mise') { for (const l of o.lines.slice().sort((x, y) => y.rho - x.rho)) o.dropped.push(l.name); o.stage = 'pour'; o.lines.sort((x, y) => y.rho - x.rho); step(8); }
    step(o.kind === 'drink' ? 10 + P.lineSec * o.lines.length : P.snackSec);
    // a receipt or percent uncertainty: one more answer, right as often as a boss answer
    const xp = extraProblem(s, o, rng); if (xp) { o.pouredAt = t; step(P.extraSec); }
    serve(s, quality(), false, rng, t, xp ? { ok: act.chance(P.bossOk), problem: xp, given: '' } : null); served[o.id] = (served[o.id] ?? 0) + 1;
    return true;
  }
  // nobody can be served: dismiss the first customer whose produce is missing
  const i = b.seats.findIndex(c => c && !canAccept(s, i0(c)));
  if (i >= 0) { const c = b.seats[i]; const k = c.id + ':' + needs(s, c).filter(x => x.have < x.need).map(x => x.id).join('+'); away[k] = (away[k] ?? 0) + 1; dismiss(s, i, rng); step(3); }
  return false;
}
const i0 = c => barState(s).seats.indexOf(c);
function doHydro(any = false) {
  const trays = ensureTrays(s); let did = false;
  trays.forEach((tr, i) => { if (tr && isRipe(tr, t)) { harvest(s, i, rng, t); step(3); did = true; } });
  const i = ensureTrays(s).findIndex(x => !x); if (i < 0) return did;
  const crops = Object.keys(B.crops).filter(c => !B.crops[c].advanced && c !== 'mutant_starfruit' && cropUnlocked(s, c));
  // plant only what's short: shelf below cap, or a contract wants more than we have (counting what's growing)
  const want = {}; for (const c of shipState(s).slots) if (c) for (const [id, n] of Object.entries(c.wants)) want[id] = (want[id] ?? 0) + n;
  const growing = {}; for (const tr of ensureTrays(s)) if (tr) growing[CROPS[tr.crop].produce] = (growing[CROPS[tr.crop].produce] ?? 0) + B.crops[tr.crop].yield;
  const deficit = c => { const id = CROPS[c].produce; return STOCK + (want[id] ?? 0) - available(s, id) - (growing[id] ?? 0); };
  crops.sort((a, b) => deficit(b) - deficit(a));
  for (const c of crops.filter(c => any || deficit(c) > 0)) {
    if (!(s.inv[CROPS[c].seed] > 0)) buy(CROPS[c].seed, 2);
    if (!(s.inv[CROPS[c].seed] > 0)) continue;
    if (cropMastered(s, c)) { startPlanting(s, i, c, rng, t); step(3); return true; } // Auto-Timer
    const p = cropProblem(s, c, rng);
    const m = p.answer * (1 + P.sigmaHydro * gauss());
    step(P.plantSec);
    if (!growTimeProblem(c, m, p.answer) && plant(s, i, c, p, m, P.plantSec, t)) {
      const tr = ensureTrays(s)[i], bag = rollBag(s, rng); // a nutrient bag, answered while it grows
      if (tr && bag) { tr.bag = bag; step(P.bagSec); answerBag(s, i, act.chance(P.bossOk) ? bag.problem.answer : bag.problem.answer + 1, t); }
      return true;
    }
  }
  return did;
}
function doShip() {
  const sh = shipState(s);
  const i = sh.slots.findIndex(c => canShip(s, c)); if (i < 0) return false;
  step(P.shipSec);
  ship(s, i, sh.slots[i].problem.answer * Math.pow(10, P.sigmaFermi * gauss()), rng, t);
  while (sh.crates.length) { const r = openCrate(s, rng); if (r && !r.got) chooseGear(s, 0); step(4); crates++; crateTimes.push(t / 60e3); }
  return true;
}
// Boss word problems: P.bossSec per answer (a Gala part counts as one), right with probability P.bossOk.
function doBoss() {
  const b = ensureBoss(s); if (!b || bossWaiting(s)) return false;
  if (s.boss.idx !== idx) { idx = s.boss.idx; bossSince = t; }
  const max = bossMaxHP(b), mh = bossMinHits(b);
  const f = computeStats(s, t).force, hits = hitsToKill(s.boss.hp, f, max, mh);
  // a learner fights when it takes ≤ 4 problems (an expert ≤ 6, a Gala ≤ 7 parts), or after 15 min of waiting, at most every 5 min
  if (!(hits <= (expert ? 3 : 2) + (b.cert ? 2 : 0) || t - bossSince > B.sim.bossWaitMin * 60e3) || t - lastBossTry < 5 * 60e3) return false;
  arrivals.push({ boss: b.id, min: (t - (t - bossSince)) / 60e3, force: f });
  lastBossTry = t;
  for (let k = 0; k < 40 && s.boss.idx === idx; k++) {
    step(P.bossSec * (b.cert ? 0.7 : 1));
    if (act.chance(P.bossOk)) {
      s.boss.hp -= damageFor(computeStats(s, t).force, max, 1, mh);
      if (s.boss.hp <= 1e-9) {
        clears.push({ boss: b.id, min: t / 60e3, force: computeStats(s, t).force, hits: hitsToKill(max, f, max, mh) });
        grantReward(s, b.reward); s.boss.idx++; s.boss.hp = null; s.boss.attempts = 0; s.boss.problem = null; ensureBoss(s);
      }
    }
  }
  return true;
}
let nextLog = 0;
while (t < (+process.env.MINUTES || 180) * 60e3 && currentBoss(s)) {
  clearListeners();
  if (t >= nextLog) { const st = computeStats(s, t); log.push([t / 60e3, st.mass, st.accel, st.force, currentBoss(s)?.section ?? '-', jobLevel(s, 'bar'), jobLevel(s, 'hydro'), jobLevel(s, 'shipping'), s.money]); nextLog += 5 * 60e3; }
  shopping();
  for (const j of Object.keys(lastLv)) { const L = jobLevel(s, j); if (L > lastLv[j]) { for (let k = lastLv[j] + 1; k <= L; k++) levelUps[j].push(t / 60e3); lastLv[j] = L; } }
  const t0 = t;
  // The Bar is the main job; Shipping is played now and then (or when the Bar has nobody to serve).
  const which = (!process.env.NOBOSS && doBoss()) ? 'boss' : doHydro() ? 'hydro' : ((crates === 0 || act.chance(B.sim.shipShare)) && doShip()) ? 'ship' : doBar() ? 'bar' : doShip() ? 'ship' : doHydro(true) ? 'hydro' : (step(5), 'idle');
  spent[which] = (spent[which] ?? 0) + (t - t0) / 60e3;
}
const f = (x, d = 1) => x.toFixed(d).padStart(7);
console.log(`seed ${seed}, ${expert ? 'expert' : 'learner'}`);
console.log('   min    Mass   Accel   Force  boss  bar hyd shp  money');
for (const r of log) console.log(`${f(r[0], 0)} ${f(r[1])} ${f(r[2], 3)} ${f(r[3])}  ${String(r[4]).padEnd(5)} ${String(r[5]).padStart(3)} ${String(r[6]).padStart(3)} ${String(r[7]).padStart(3)} ${f(r[8], 0)}`);
console.log(`\nBar: tier ${barState(s).tier}, fixtures ${JSON.stringify(barState(s).fixtures)}, ${purchases.length} purchases; first 30 min: ${purchases.filter(p => p[0] <= 30).map(p => p[0].toFixed(0)).join(' ')}`);
console.log(`renovated at: ${purchases.find(p => p[1] === 'RENOVATE')?.[0].toFixed(0) ?? 'never'} min`);
console.log(`crates opened: ${crates}, gear owned: ${Object.keys(s.inv).filter(id => s.inv[id] > 0 && itemDef(id).type === 'gear').length + Object.values(s.equip).filter(Boolean).length}, scrap ${s.inv.scrap ?? 0}`);
console.log('\nboss clears:'); for (const c of clears) console.log(`  ${c.boss.padEnd(11)} at ${c.min.toFixed(0)} min, Force ${c.force.toFixed(0)} N, hits from full ${c.hits}`);
if (process.env.DEBUG) console.log({ spent, served, away, points: s.bar.recipePoints, inv: s.inv, hold: s.storage.hold, equip: s.equip });
console.log('\nSPEC §9 targets:');
const gaps = a => a.slice(1).map((x, i) => x - a[i]);
const p30 = purchases.filter(p => p[0] <= 30).map(p => p[0]);
console.log(`  purchases in the first 30 min: ${p30.length} (target a purchase every 1–3 min); gaps ${gaps([0, ...p30]).map(x => x.toFixed(1)).join(' ')}`);
for (const j of Object.keys(levelUps)) console.log(`  ${j.padEnd(8)} level-ups at ${levelUps[j].map(x => x.toFixed(0)).join(' ')} min`);
const b1 = clears[0]?.min ?? 0, firstCrate = crateTimes.find(x => x >= b1);
console.log(`  first crate ${firstCrate != null ? (firstCrate - b1).toFixed(1) : 'never'} min after boss 1 (target ≤ 5)`);
console.log(`  boss gaps: ${gaps([0, ...clears.map(c => c.min)]).map(x => x.toFixed(0)).join(' ')} min (target 12–20)`);
console.log(`  time: ${JSON.stringify(Object.fromEntries(Object.entries(spent).map(([k, v]) => [k, Math.round(v)])))}`);
console.log(`chapter done: ${currentBoss(s) ? 'NO' : 'yes'} at ${(t / 60e3).toFixed(0)} min (target ~120 learner, ~45 expert)`);
