// Balance simulation: a scripted "learner" plays chapter 1 with the real systems and prints Force over time.
// Not a test (not *.test.mjs). Run: node tests/balance-sim.mjs [seed] [skill]   skill: learner (default) | expert
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { newGame } from '../src/systems/newgame.js';
import { tick } from '../src/systems/tick.js';
import { computeStats } from '../src/systems/stats.js';
import { jobLevel } from '../src/systems/jobs.js';
import { barState, seatCount, canAccept, accept, serve, turnAway, needs } from '../src/systems/bar.js';
import { ensureTrays, cropUnlocked, plant, harvest, isRipe, growTimeProblem } from '../src/systems/hydro.js';
import { shipState, canShip, ship } from '../src/systems/shipping.js';
import { currentBoss, ensureBoss, bossWaiting, bossMaxHP, bossMinHits, hitsToKill, damageFor } from '../src/systems/boss.js';
import { grantReward } from '../src/systems/boss.js';
import { BOSSES } from '../src/content/bosses.js';
import { CROPS } from '../src/content/crops.js';
import { itemDef } from '../src/content/items.js';
import { add, addMoney, equip } from '../src/systems/inventory.js';
import { shelfRoom, shelfCap, available } from '../src/systems/storage.js';
import { generate } from '../src/problems/registry.js';
import { clearListeners } from '../src/events.js';

const seed = +(process.argv[2] ?? 1), expert = process.argv[3] === 'expert';
const P = expert
  ? { lineSec: 12, snackSec: 15, plantSec: 15, shipSec: 25, bossSec: 75, bossOk: 0.9, sigmaHydro: 0.01, sigmaFermi: 0.15, q: [[1, 0.85], [0.9, 0.15]] }
  : { lineSec: 25, snackSec: 30, plantSec: 35, shipSec: 60, bossSec: 150, bossOk: 0.7, sigmaHydro: 0.05, sigmaFermi: 0.3, q: [[1, 0.55], [0.9, 0.25], [0.75, 0.12], [0.5, 0.08]] };
const rng = new RNG(seed), act = new RNG(seed + 1000);
const gauss = () => { let u = 0, v = 0; while (!u) u = act.float(0, 1); while (!v) v = act.float(0, 1); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const quality = () => { let x = act.float(0, 1); for (const [q, p] of P.q) { if ((x -= p) < 0) return q; } return P.q[P.q.length - 1][0]; };
const s = newGame(0, rng);
let t = 0; // ms
const step = sec => { t += sec * 1000; tick(s, rng, t); };
const buy = (id, n = 1) => { const d = itemDef(id); if (!d.buy || s.money < d.buy * n) return false; if (d.type !== 'gear' && shelfRoom(s, id) < n && d.type !== 'seed') return false; addMoney(s, -d.buy * n); add(s, id, n, { silent: true }); return true; };
const log = [], clears = [], served = {}, away = {}, spent = {};
let lastBossTry = -1e9, bossSince = 0, idx = -1;

function shopping() {
  const gear = [...B.shop.gear, ...(s.unlocks.cargoTier2 ? B.shop.gearTier2 : [])].filter(id => itemDef(id).massPct && !(s.inv[id] || Object.values(s.equip).includes(id)))
    .sort((a, b) => itemDef(b).massPct / itemDef(b).buy - itemDef(a).massPct / itemDef(a).buy);
  for (const id of gear) {
    const d = itemDef(id), cur = s.equip[d.slot];
    if (cur && cur !== 'grey_jumpsuit' && (itemDef(cur).massPct ?? 0) >= d.massPct) continue;
    if (s.money >= d.buy + 10 && buy(id)) equip(s, id);
  }
  // best Mass gear from shipments
  for (const id of Object.keys(s.inv)) { const d = itemDef(id); if (d.type === 'gear' && d.massPct && s.inv[id] > 0) { const cur = s.equip[d.slot]; if (!cur || cur === 'grey_jumpsuit' || (itemDef(cur).massPct ?? 0) < d.massPct) equip(s, id); } }
}
function doBar() {
  const b = barState(s);
  for (let i = 0; i < seatCount(s); i++) {
    const c = b.seats[i]; if (!c) continue;
    for (const x of needs(s, c)) if (x.have < x.need && itemDef(x.id).type === 'supply') buy(x.id, x.need - x.have + 2);
    if (!canAccept(s, i)) { if (b.order) return false; const k = c.id + ':' + needs(s, c).filter(x => x.have < x.need).map(x => x.id).join('+'); away[k] = (away[k] ?? 0) + 1; turnAway(s, i, t); step(3); continue; }
    const o = accept(s, i, rng, t);
    step(o.kind === 'drink' ? 10 + P.lineSec * o.lines.length : P.snackSec);
    serve(s, quality(), false, rng, t); served[o.id] = (served[o.id] ?? 0) + 1;
    return true;
  }
  return false;
}
function doHydro(any = false) {
  const trays = ensureTrays(s); let did = false;
  trays.forEach((tr, i) => { if (tr && isRipe(tr, t)) { harvest(s, i, rng, t); step(3); did = true; } });
  const i = ensureTrays(s).findIndex(x => !x); if (i < 0) return did;
  const crops = Object.keys(B.crops).filter(c => !B.crops[c].advanced && c !== 'mutant_starfruit' && cropUnlocked(s, c));
  // plant only what's short: shelf below cap, or a contract wants more than we have (counting what's growing)
  const want = {}; for (const c of shipState(s).slots) if (c) for (const [id, n] of Object.entries(c.wants)) want[id] = (want[id] ?? 0) + n;
  const growing = {}; for (const tr of ensureTrays(s)) if (tr) growing[CROPS[tr.crop].produce] = (growing[CROPS[tr.crop].produce] ?? 0) + B.crops[tr.crop].yield;
  const deficit = c => { const id = CROPS[c].produce; return shelfCap(s, id) + (want[id] ?? 0) - available(s, id) - (growing[id] ?? 0); };
  crops.sort((a, b) => deficit(b) - deficit(a));
  for (const c of crops.filter(c => any || deficit(c) > 0)) {
    if (!(s.inv[CROPS[c].seed] > 0)) buy(CROPS[c].seed, 2);
    if (!(s.inv[CROPS[c].seed] > 0)) continue;
    const T = B.crops[c].growMin * rng.float(1 - B.hydro.growJitter, 1 + B.hydro.growJitter);
    const p = generate('unit-rate', rng, 1, { targetMin: T, crop: c });
    const m = p.answer * (1 + P.sigmaHydro * gauss());
    step(P.plantSec);
    if (!growTimeProblem(c, m, p.answer) && plant(s, i, c, p, m, P.plantSec, t)) return true;
  }
  return did;
}
function doShip() {
  const sh = shipState(s);
  const i = sh.slots.findIndex(c => canShip(s, c)); if (i < 0) return false;
  step(P.shipSec);
  ship(s, i, sh.slots[i].problem.answer * Math.pow(10, P.sigmaFermi * gauss()), rng, t);
  return true;
}
// Boss word problems: P.bossSec per answer (a Gala part counts as one), right with probability P.bossOk.
function doBoss() {
  const b = ensureBoss(s); if (!b || bossWaiting(s)) return false;
  if (s.boss.idx !== idx) { idx = s.boss.idx; bossSince = t; }
  const max = bossMaxHP(b), mh = bossMinHits(b);
  const f = computeStats(s, t).force, hits = hitsToKill(s.boss.hp, f, max, mh);
  // a learner fights when it takes ≤ 4 problems (an expert ≤ 6, a Gala ≤ 7 parts), or after 15 min of waiting, at most every 5 min
  if (!(hits <= (expert ? 6 : 4) + (b.cert ? 3 : 0) || t - bossSince > 15 * 60e3) || t - lastBossTry < 5 * 60e3) return false;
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
while (t < 180 * 60e3 && currentBoss(s)) {
  clearListeners();
  if (t >= nextLog) { const st = computeStats(s, t); log.push([t / 60e3, st.mass, st.accel, st.force, currentBoss(s)?.section ?? '-', jobLevel(s, 'bar'), jobLevel(s, 'hydro'), jobLevel(s, 'shipping'), s.money]); nextLog += 5 * 60e3; }
  shopping();
  const t0 = t;
  const which = doBoss() ? 'boss' : doHydro() ? 'hydro' : doShip() ? 'ship' : doBar() ? 'bar' : doHydro(true) ? 'hydro' : (step(5), 'idle');
  spent[which] = (spent[which] ?? 0) + (t - t0) / 60e3;
}
const f = (x, d = 1) => x.toFixed(d).padStart(7);
console.log(`seed ${seed}, ${expert ? 'expert' : 'learner'}`);
console.log('   min    Mass   Accel   Force  boss  bar hyd shp  money');
for (const r of log) console.log(`${f(r[0], 0)} ${f(r[1])} ${f(r[2], 3)} ${f(r[3])}  ${String(r[4]).padEnd(5)} ${String(r[5]).padStart(3)} ${String(r[6]).padStart(3)} ${String(r[7]).padStart(3)} ${f(r[8], 0)}`);
console.log('\nboss clears:'); for (const c of clears) console.log(`  ${c.boss.padEnd(11)} at ${c.min.toFixed(0)} min, Force ${c.force.toFixed(0)} N, hits from full ${c.hits}`);
if (process.env.DEBUG) console.log({ spent, served, away, points: s.bar.recipePoints, inv: s.inv, hold: s.storage.hold, equip: s.equip });
console.log(`chapter done: ${currentBoss(s) ? 'NO' : 'yes'} at ${(t / 60e3).toFixed(0)} min`);
