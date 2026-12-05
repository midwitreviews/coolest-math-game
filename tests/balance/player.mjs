// A simulated player for the balance test (DESIGN.md §15). It plays the real rules (src/game/)
// with a simple policy and a model of how long things take and how accurately it works, and
// records when it reaches each landmark. No rule is reimplemented here: every purchase, pour,
// harvest, launch and exam step goes through the same functions the UI calls.
//
// Policy, each time the player is free:
//   1. buy whatever is useful and affordable, cheapest first (per currency)
//   2. a crisis at the counter      3. the current repair-job step
//      (2b. a case at the Lawyer's office: a restoration permit or lawsuit first, then any)
//   4. a launch no autopilot takes   5. fill a contract whose crate brings something needed
//   6. hand-harvest a plant something needs (an unlock, an order, calibration)
//   7. serve the counter by hand     8. otherwise wait a second
import { B } from '../../src/balance.js';
import { RNG } from '../../src/lib/rng.js';
import { newState } from '../../src/game/state.js';
import { RECIPE_ORDER } from '../../src/content/bar.js';
import { PLANT_ORDER } from '../../src/content/botany.js';
import { tickCounter, serveCustomer, seated, resetCounter } from '../../src/game/counter.js';
import { gradeOrder } from '../../src/game/orders.js';
import {
  simulate, unlockRecipe, canUnlock, unlockPrice, canBuyMachine, buyMachine, canBuyShop, buyShop, canBuyStock, buyStock,
  hasStock, buyable, serveCrisis, machineValue, automated, onMenu, incomePerSec, stockLeft,
} from '../../src/game/bar.js';
import {
  canBuyPlant, buyPlant, nextPlant, plantCost, canBuyTray, buyTray, trayCost, canBuyHarvester, buyHarvester, ownedPlants,
  harvesterRuns, calibratedPlant, harvestTask, harvest, setTrayPlant, canUpgradeGrade, upgradeGrade, gradeCost, producePerSec,
} from '../../src/game/botany.js';
import {
  TWISTS, canFill, fillContract, launchTask, launch, autopilotRuns, launcherCalibrated, canBuyLauncher, buyLauncher, canUnlockTwist, unlockTwist,
  canBuyUpgrade, buyUpgrade,
} from '../../src/game/cargo.js';
import { canStartJob, startJob, jobProblem, answerStep, JOBS } from '../../src/game/restore.js';
import { answerCase, appealCase, settleCase, canSettle, SHOP_IDS, canBuyPermit, buyPermit } from '../../src/game/office.js';

const gauss = rng => { let u = 0; while (!u) u = rng.next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng.next()); };

// Landmarks, in the order the game should reach them. Each is a test on the state.
export const LANDMARKS = [
  ['first machine', s => RECIPE_ORDER.some(r => automated(s, r) && onMenu(s, r))],
  ['snack machine', s => s.recipes.breadstick.unlocked],
  ['fizz', s => s.recipes.fizz.unlocked],
  ['cargo', s => s.cargo.open],
  ['office', s => s.office.open],
  ['first permit', s => s.office.earned >= 1],
  ['first crate', s => s.cargo.crates > 0],
  ['relay', s => s.cargo.twists.relay],
  ['drift', s => s.cargo.twists.drift],
  ['hydroponics', s => s.botany.open],
  ...PLANT_ORDER.filter(p => p !== 'mint').map(p => [`plant ${p}`, s => !!s.botany.plants[p].owned]),
  ['tower', s => s.cargo.ch4],
  ['moving', s => s.cargo.twists.moving],
  ['current', s => s.cargo.twists.current],
  ...RECIPE_ORDER.filter(r => r !== 'water').map(r => [`recipe ${r}`, s => s.recipes[r].unlocked]),
  ['everything', s => RECIPE_ORDER.every(r => s.recipes[r].unlocked) && PLANT_ORDER.every(p => s.botany.plants[p].owned) && TWISTS.every(t => s.cargo.twists[t])],
];

export function play({ profile = 'average', session = 'active', seed = 1, maxSec = B.sim.maxSec, trace = false } = {}) {
  const P = B.sim.profiles[profile], A = B.sim.act, S = B.sim.sessions[session];
  const s = newState(), rng = new RNG(seed), me = new RNG(seed * 7919 + 1);
  const hit = {}, log = [], snaps = [], spent = {}; // spent: active seconds per activity
  let doing = 'idle';
  let active = 0, wall = 0, sinceBreak = 0, tab = 'bar';
  const note = text => { if (trace) log.push(`${(active / 60).toFixed(1)}m ${text}`); };
  const check = () => { for (const [name, ok] of LANDMARKS) if (!(name in hit) && ok(s)) { hit[name] = { active, wall }; note(`★ ${name}`); } };

  // Let `sec` seconds pass while the player works on `tab` (busyId: the order being made by hand).
  const pass = (sec, busyId = null) => {
    for (let t = 0; t < sec; t += 1) {
      const dt = Math.min(1, sec - t);
      tickCounter(s, dt, rng, busyId, tab !== 'bar');
      simulate(s, dt, rng, false);
      active += dt; wall += dt; sinceBreak += dt; spent[doing] = (spent[doing] ?? 0) + dt;
      if (Math.floor(active / 60) > snaps.length - 1) snaps.push({ min: Math.floor(active / 60), money: s.money, income: incomePerSec(s) });
    }
    check();
    if (S && sinceBreak >= S.on) { // a break: the game runs offline
      simulate(s, S.off, rng, true); wall += S.off; sinceBreak = 0; resetCounter(s); check();
    }
  };
  const think = sec => sec * P.think;
  const err = sd => (me.chance(P.blunder) ? me.float(0.1, 0.3) * me.sign() : gauss(me) * sd);

  // ---- what the player wants -------------------------------------------------------------
  // Plants something will be paid in soon: unlocks, Chapter 4 contracts, contracts worth filling.
  function plantNeeds() {
    const need = {};
    const add = (p, n) => { need[p] = (need[p] ?? 0) + n; };
    for (const r of RECIPE_ORDER) { const pr = unlockPrice(r); if (pr?.plant && !s.recipes[r].unlocked && s.botany.plants[pr.plant].owned) add(pr.plant, pr.n); }
    for (const t of TWISTS) { const u = B.cargo.twists[t].unlock; if (u?.plant && !s.cargo.twists[t] && s.botany.plants[u.plant].owned) add(u.plant, u.n); }
    for (const t of TWISTS) if (s.cargo.twists[t] && wantContract(t)) for (const [p, n] of Object.entries(B.cargo.twists[t].cost.plants ?? {})) add(p, n);
    return need;
  }

  // Is a contract's crate worth it? It brings an ingredient running low for a recipe we know, seeds
  // we don't have, parts an unbought upgrade or recipe needs, or the contract isn't mastered yet.
  function wantContract(t) {
    const br = B.cargo.twists[t].brings;
    const lowStock = Object.keys(br.stock ?? {}).some(it => (s.stock[it] ?? 0) < 60 && RECIPE_ORDER.some(r => s.recipes[r].unlocked && B.stock[r]?.item === it));
    const seeds = br.seeds && !s.botany.plants[br.seeds].owned;
    const short = {}; // the most of each part any one unbought thing costs, beyond what's in the hold
    for (const cost of [...Object.keys(B.cargoShop).filter(id => !s.owned[id]).map(id => B.cargoShop[id].cost),
      ...RECIPE_ORDER.filter(r => !s.recipes[r].unlocked && unlockPrice(r)?.mats).map(r => unlockPrice(r).mats)])
      for (const [m, n] of Object.entries(cost)) if (s.cargo.materials[m] < n) short[m] = true;
    const parts = br.kinds.some(m => short[m]);
    return lowStock || seeds || parts || !launcherCalibrated(s, t) || !!br.produce;
  }

  // ---- shopping ----------------------------------------------------------------------------
  function moneyBuys() {
    const list = [];
    for (const r of RECIPE_ORDER) { const pr = unlockPrice(r); if (pr?.money && canUnlock(s, r)) list.push([pr.money, () => unlockRecipe(s, r), `learn ${r}`]); }
    for (const r of RECIPE_ORDER) if (canBuyMachine(s, r)) list.push([B.recipes[r].machine, () => buyMachine(s, r), `machine ${r}`]);
    for (const id of Object.keys(B.shop)) if (canBuyShop(s, id)) list.push([B.shop[id].cost, () => buyShop(s, id), id]);
    const np = nextPlant(s);
    if (np && canBuyPlant(s, np)) list.push([plantCost(np), () => buyPlant(s, np), `plant ${np}`]);
    if (canBuyTray(s) && s.botany.trays.length < ownedPlants(s).length + 1) list.push([trayCost(s), () => buyTray(s), 'tray']);
    for (const p of ownedPlants(s)) if (canBuyHarvester(s, p)) list.push([B.plants[p].harvester, () => buyHarvester(s, p), `harvester ${p}`]);
    for (const t of TWISTS) { const u = B.cargo.twists[t].unlock; if (u?.money && canUnlockTwist(s, t)) list.push([u.money, () => unlockTwist(s, t), `twist ${t}`]); }
    for (const t of TWISTS) if (canBuyLauncher(s, t)) list.push([B.cargo.autopilot[t], () => buyLauncher(s, t), `autopilot ${t}`]);
    for (const id of Object.keys(JOBS)) if (canStartJob(s, id)) list.push([JOBS[id].cost(), () => startJob(s, id), `start ${id} repair`]);
    return list.sort((a, b) => a[0] - b[0]);
  }
  function otherBuys() {
    const list = [], need = plantNeeds();
    for (const r of RECIPE_ORDER) if (canUnlock(s, r) && !unlockPrice(r).money) list.push([() => unlockRecipe(s, r), `learn ${r}`]);
    for (const t of TWISTS) if (B.cargo.twists[t].unlock?.plant && canUnlockTwist(s, t)) list.push([() => unlockTwist(s, t), `twist ${t}`]);
    for (const id of Object.keys(B.cargoShop)) if (canBuyUpgrade(s, id)) list.push([() => buyUpgrade(s, id), `upgrade ${id}`]);
    for (const id of SHOP_IDS) if (canBuyPermit(s, id)) list.push([() => buyPermit(s, id), `permit ${id}`]);
    // grades only from a surplus beyond what's needed elsewhere
    for (const p of ownedPlants(s)) if (canUpgradeGrade(s, p) && s.produce[p] - gradeCost(s.botany.plants[p].grade) >= (need[p] ?? 0)) list.push([() => upgradeGrade(s, p), `grade ${p}`]);
    return list;
  }
  function shop() {
    let bought = 0;
    for (let guard = 0; guard < 50; guard++) {
      const m = moneyBuys()[0], o = otherBuys()[0], b = m ? [m[1], m[2]] : o;
      if (!b || !b[0]()) break;
      note(b[1]); bought++;
    }
    // Before Cargo opens, keep ingredients stocked for recipes that use them.
    for (const r of RECIPE_ORDER) if (s.recipes[r].unlocked && buyable(r, s) && stockLeft(s, r) < 4 && canBuyStock(s, r)) { buyStock(s, r); bought++; }
    // Menu: the most valuable calibrated machines on the menu, those with ingredients left first
    // (an empty machine earns nothing and packs nothing once the Bar stops selling ingredients).
    const worth = r => (stockLeft(s, r) >= 1 ? 1e6 : 0) + machineValue(s, r);
    const best = RECIPE_ORDER.filter(r => automated(s, r)).sort((a, b) => worth(b) - worth(a)).slice(0, s.menu.length);
    best.forEach((r, i) => { if (s.menu[i] !== r) { const j = s.menu.indexOf(r); if (j >= 0) s.menu[j] = s.menu[i]; s.menu[i] = r; } });
    // Trays: one per owned plant, automated plants first.
    const need = plantNeeds(), short = p => Math.max(0, (need[p] ?? 0) - s.produce[p]);
    const own = ownedPlants(s).filter(p => harvesterRuns(s, p)).sort((a, b) => short(b) - short(a));
    s.botany.trays.forEach((tr, i) => { if (own[i] && tr.plant !== own[i]) setTrayPlant(s, i, own[i]); }); // automated plants, the most-needed first
    if (bought) { doing = 'shopping'; pass(A.buy * bought); }
  }

  // ---- doing things -----------------------------------------------------------------------
  function counterOrder() {
    return seated(s).filter(o => !o.machine && hasStock(s, o.rid)).sort((a, b) => b.waited / b.patience - a.waited / a.patience)[0] ?? null;
  }
  const pour = o => { for (const l of o.lines) l.poured = Math.max(0, l.target * (1 + err(P.pour))); };

  // One action on a case: answer its question, or after a loss appeal (a permit, or a first loss)
  // or settle.
  function workCase(cs) {
    if (cs.lost) {
      pass(A.fill);
      if (!canSettle(cs) || !cs.appealed) { cs.appealed = true; appealCase(s, cs.id, rng); } else settleCase(s, cs.id, rng);
      return;
    }
    pass(think(A.case));
    const p = cs.problem, ok = me.chance(P.cases);
    answerCase(s, cs.id, ok ? (p.grade === 'sigfig' ? p.answerStr : String(p.answer)) : String(p.answer * 37 + 11), rng);
    check();
  }

  function step() {
    shop();
    tab = 'bar';
    if (s.crisis && s.seat.order) {
      const o = s.seat.order; doing = 'crisis'; pass(think(A.crisis)); pour(o);
      serveCrisis(s, gradeOrder(o)); note('crisis'); return;
    }
    const docket = s.office.docket;
    // Cases that only pay permits are skipped once permits have nothing left to buy.
    const permitsWanted = SHOP_IDS.filter(id => !s.owned[id]).reduce((a, id) => a + B.officeShop[id].permits, 0) > s.office.permits;
    const worth = c => c.source === 'restore' || c.source === 'appeal' || permitsWanted || !!B.office.sources[c.source].reward.crate || !!B.office.sources[c.source].reward.waiver;
    const open = docket.filter(worth);
    // Urgent: a restoration's permit (it blocks progress) and an appeal (it stops a filing cabinet).
    // Everything else, lawsuits first, is worked in spare time: a full docket blocks nothing.
    const cs = open.find(c => c.source === 'restore') ?? open.find(c => c.source === 'appeal');
    const spare = open.find(c => c.source === 'lawsuit') ?? open[0];
    if (cs) { tab = 'office'; doing = 'cases'; workCase(cs); return; }
    for (const id of Object.keys(JOBS)) {
      const j = s.restore[id];
      if (j.paid && !j.done) {
        tab = id === 'hydroponics' ? 'hydro' : 'cargo';
        const p = jobProblem(s, id, rng);
        doing = 'exams'; pass(think(A.examStep));
        const ok = me.chance(P.exam);
        answerStep(s, id, p, String(ok ? p.answer : p.answer * 1.5), rng);
        if (!ok) pass(A.examMiss);
        check(); return;
      }
    }
    tab = 'cargo';
    const L = s.cargo.pending.find(l => !autopilotRuns(s, l.twist));
    if (L) {
      const t = launchTask(L.twist, rng); doing = 'launching'; pass(think(A.launch) + 1.5);
      launch(s, t, t.answer + err(P.launchDeg / 10) * 10, rng); return;
    }
    const ct = [...TWISTS].reverse().find(t => canFill(s, t) && wantContract(t)); // the hardest worth filling
    if (ct) { doing = 'contracts'; pass(A.fill); fillContract(s, ct); return; }
    if (s.botany.open) {
      tab = 'hydro';
      const need = plantNeeds();
      // a plant that's short of what's needed and isn't growing on its own (no harvester, or no tray), or one to calibrate
      const growing = p => harvesterRuns(s, p) && s.botany.trays.some(t => t.plant === p);
      const want = ownedPlants(s).find(p => ((need[p] ?? 0) > s.produce[p] && !growing(p)) || (s.botany.plants[p].harvester && !calibratedPlant(s, p)));
      if (want) {
        if (!s.botany.trays.some(t => t.plant === want)) setTrayPlant(s, s.botany.trays.length - 1, want);
        const task = harvestTask(want, rng); doing = 'harvesting'; pass(think(A.harvest) + B.botany.growAnimSec);
        harvest(s, task, task.answer * (1 + err(P.harvest))); return;
      }
    }
    tab = 'bar';
    const c = counterOrder();
    if (c) { doing = 'serving'; pass(think(A.serveBase + A.servePerLine * c.lines.length), c.id); if (seated(s).includes(c)) { pour(c); serveCustomer(s, c.id); } return; }
    if (spare) { doing = 'cases'; tab = 'office'; workCase(spare); return; }
    doing = 'waiting'; pass(A.idle);
  }

  check();
  while (active < maxSec && !('everything' in hit)) step();
  return { profile, session, seed, hit, log, snaps, s, active, wall, spent };
}
