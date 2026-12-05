// Cargo's rules (DESIGN.md §9): orders that take saving up (packed Bar dishes, plants, money), the
// launch minigame (Chapter 2: vectors; Chapter 4: motion in 2D, after the launch tower), crates of materials and Bar ingredients, autopilot launchers, launch twists, and the
// Cargo shop's upgrades. Pure functions of (state, rng); no DOM.
//
// The launch: the receiving ship sits at an (east, north) offset in km; the player types the launch
// angle, measured from east toward north: θ = atan(north ÷ east). Twists change how the offset is
// found: a relay route adds two displacement vectors; drift subtracts the station's own motion; a
// moving ship is aimed at where it will be (x + uT); against a sideways current the heading has
// sin θ = w ÷ v, so the package's actual path runs straight to the ship.
// tests/cargo.test.mjs rechecks every launch by reading the numbers back out of its text.
import { B } from '../balance.js';
import { PLANT_ORDER } from '../content/botany.js';
import { clamp } from '../lib/grading.js';
import { ownedPlants, MAX_GRADE } from './botany.js';
import { RECIPE_ORDER } from '../content/bar.js';
import { hasStock } from './bar.js';

export const MATERIALS = ['scrap', 'wire', 'gears', 'circuits'];
export const TWISTS = ['fixed', 'relay', 'drift', 'moving', 'current'];
const f = x => String(Number(x.toFixed(6)));
const P = (rng, [lo, hi, step]) => Number((lo + step * rng.int(0, Math.round((hi - lo) / step))).toFixed(6));
const deg = r => r * 180 / Math.PI;

export function newCargo() {
  const launchers = {};
  for (const t of TWISTS) launchers[t] = { owned: false, made: 0, recent: [], quality: 0 };
  return { open: false, ch4: false, orders: [], filled: 0, pending: [], materials: Object.fromEntries(MATERIALS.map(m => [m, 0])),
    twists: Object.fromEntries(TWISTS.map(t => [t, t === 'fixed'])), launchers, crates: 0,
    pantry: {}, packProg: {} }; // dishes packed by idle Bar machines, by recipe (see bar.js packDishes)
}

// ---- orders --------------------------------------------------------------------------
export const twistsOpen = s => TWISTS.filter(t => s.cargo.twists[t]);
export function makeCargoOrder(s, rng) {
  const c = s.cargo, twist = rng.pick(twistsOpen(s)), size = Math.pow(B.cargo.orderGrowth, c.filled) * B.cargo.twists[twist].mult;
  const shuffle = a => a.map(x => [rng.float(0, 1), x]).sort((p, q) => p[0] - q[0]).map(([, x]) => x);
  // Dishes from machines that pack (calibrated, bought) and can keep packing: their ingredient is in
  // stock or free (water), or the pantry already holds some. Otherwise, once the Bar stops buying
  // ingredients, an order could need a dish nobody can make, and with no crates coming in to restock
  // it the game would be stuck. Plants once the bay grows them.
  const packers = RECIPE_ORDER.filter(r => s.recipes[r].machine && s.recipes[r].made >= B.bar.calibrateRuns
    && (hasStock(s, r) || (c.pantry[r] ?? 0) >= B.cargo.orderDishes[0])), own = ownedPlants(s);
  const dishes = {}, plants = {};
  const nDish = Math.min(packers.length, own.length ? 1 : rng.chance(0.5) ? 2 : 1), nPlant = Math.min(own.length, packers.length ? 1 : rng.chance(0.5) ? 2 : 1);
  for (const r of shuffle(packers).slice(0, nDish)) dishes[r] = Math.ceil(rng.int(...B.cargo.orderDishes) * size);
  for (const p of shuffle(own).slice(0, nPlant)) plants[p] = Math.ceil(rng.int(...B.cargo.orderPlants) * size);
  const money = Math.ceil(rng.int(...B.cargo.orderMoney) * size / 5) * 5;
  return { id: ++s.orderSeq, twist, dishes, plants, money };
}
// An order is stuck if it needs more of a dish than the pantry holds and nothing can make more.
export const orderStuck = (s, o) => Object.entries(o.dishes ?? {}).some(([r, n]) => (s.cargo.pantry[r] ?? 0) < n && !hasStock(s, r));
export function refillOrders(s, rng) {
  const c = s.cargo;
  c.orders = c.orders.filter(o => !orderStuck(s, o)); // replaced, so there's always a way to the next crate
  while (c.orders.length < B.cargo.orders) c.orders.push(makeCargoOrder(s, rng));
}
export const canFill = (s, o) => s.money >= o.money && Object.entries(o.plants).every(([p, n]) => s.produce[p] >= n)
  && Object.entries(o.dishes ?? {}).every(([r, n]) => (s.cargo.pantry[r] ?? 0) >= n);
// Filling an order pays for it now; the crate comes after the launch. The plants' average grade
// (as a share of ω) goes with it and improves the crate.
export function fillOrder(s, id, rng) {
  const c = s.cargo, i = c.orders.findIndex(o => o.id === id);
  if (i < 0 || !canFill(s, c.orders[i])) return null;
  const o = c.orders[i];
  s.money -= o.money;
  let n = 0, g = 0;
  for (const [p, k] of Object.entries(o.plants)) { s.produce[p] -= k; n += k; g += k * s.botany.plants[p].grade; }
  for (const [r, k] of Object.entries(o.dishes ?? {})) s.cargo.pantry[r] -= k;
  const launch = { id: o.id, twist: o.twist, gradeShare: n ? g / n / MAX_GRADE : 0 };
  c.orders.splice(i, 1);
  c.filled++;
  refillOrders(s, rng);
  c.pending.push(launch);
  return launch;
}

// ---- the launch ------------------------------------------------------------------------
const MAKE_LAUNCH = {
  fixed(rng) {
    const x = P(rng, B.cargo.ship.x), y = P(rng, B.cargo.ship.y);
    return { x, y, text: `The receiving ship is ${f(x)} km east and ${f(y)} km north of the station.` };
  },
  relay(rng) {
    for (;;) {
      const a = [P(rng, B.cargo.relayLeg), P(rng, B.cargo.relayLeg)], b = [P(rng, B.cargo.relayLeg) * (rng.chance(0.3) ? -1 : 1), P(rng, B.cargo.relayLeg)];
      const x = a[0] + b[0], y = a[1] + b[1];
      if (x < 60) continue;
      const leg = ([e, n]) => `${f(Math.abs(e))} km ${e < 0 ? 'west' : 'east'} and ${f(n)} km north`;
      return { x, y, legs: [a, b], text: `It goes by the relay buoy: from the station, ${leg(a)} to the buoy; from the buoy, ${leg(b)} to the ship.` };
    }
  },
  drift(rng) {
    for (;;) {
      const X = P(rng, B.cargo.ship.x), Y = P(rng, B.cargo.ship.y), dx = P(rng, B.cargo.drift), dy = P(rng, B.cargo.drift);
      const x = X - dx, y = Y - dy;
      if (x < 60 || y < 40) continue;
      return { x, y, ship: [X, Y], drift: [dx, dy],
        text: `The ship is ${f(X)} km east and ${f(Y)} km north. During the flight the station drifts ${f(dx)} km east and ${f(dy)} km north, and the package keeps that drift.` };
    }
  },
  moving(rng) {
    const x0 = P(rng, B.cargo.ship.x), y0 = P(rng, B.cargo.ship.y), u = P(rng, B.cargo.moving.u), T = P(rng, B.cargo.moving.T), east = rng.chance(0.5);
    const x = east ? x0 + u * T : x0, y = east ? y0 : y0 + u * T;
    return { x, y, ship: [x0, y0], vel: east ? [u, 0] : [0, u], T,
      text: `The ship is ${f(x0)} km east and ${f(y0)} km north, flying ${east ? 'east' : 'north'} at ${f(u)} km/s. The package takes ${f(T)} s to get there: aim at where the ship will be.` };
  },
  current(rng) {
    for (;;) {
      const D = P(rng, B.cargo.current.D), v = P(rng, B.cargo.current.v), w = P(rng, B.cargo.current.w);
      if (w / v > 0.6) continue;
      // Heading north of east with sin θ = w/v cancels the station's southward drift: the actual
      // velocity points due east at √(v² − w²), so the flight takes T = D ÷ √(v² − w²).
      const T = D / Math.sqrt(v * v - w * w);
      return { x: D, y: w * T, ship: [D, 0], drift: [0, -w * T], v, w, D,
        text: `The ship is ${f(D)} km due east. The package flies at ${f(v)} km/s relative to the station, and the station is drifting south at ${f(w)} km/s, carrying the package with it. Aim north of east so it goes straight to the ship.` };
    }
  },
};
// A launch task: .text, .answer (degrees from east toward north), .x/.y (the aim vector, km).
export function launchTask(twist, rng) {
  const t = MAKE_LAUNCH[twist](rng);
  return { twist, ...t, answer: deg(Math.atan2(t.y, t.x)) };
}
export function gradeLaunch(task, angle) {
  const err = Math.abs(angle - task.answer);
  return { err, acc: clamp(1 - err / B.cargo.launchTolDeg, 0, 1), perfect: err <= B.cargo.perfectDeg };
}

// Autopilots learn from good hand launches, like the Bar's machines (DESIGN.md §6.2).
export const launcherCalibrated = (s, t) => s.cargo.launchers[t].made >= B.bar.calibrateRuns;
export const autopilotRuns = (s, t) => s.cargo.launchers[t].owned && launcherCalibrated(s, t);
function recordLaunch(s, twist, acc) {
  const L = s.cargo.launchers[twist], N = B.bar.calibrateRuns, was = launcherCalibrated(s, twist);
  L.made++;
  L.recent = [...L.recent, acc].slice(-N);
  if (L.recent.length >= N) L.quality = Math.max(L.quality, L.recent.reduce((a, b) => a + b, 0) / N);
  return !was && launcherCalibrated(s, twist);
}
export function canBuyLauncher(s, t) { return s.cargo.open && s.cargo.twists[t] && !s.cargo.launchers[t].owned && s.money >= B.cargo.autopilot[t]; }
export function buyLauncher(s, t) {
  if (!canBuyLauncher(s, t)) return false;
  s.money -= B.cargo.autopilot[t]; s.cargo.launchers[t].owned = true;
  return true;
}

// ---- crates -------------------------------------------------------------------------
export function rarityOf(acc, gradeShare) {
  const score = (1 - B.cargo.gradeWeight) * acc + B.cargo.gradeWeight * gradeShare;
  let r = 0;
  B.cargo.rarity.forEach((t, i) => { if (score >= t.at) r = i; });
  return r;
}
export function openCrate(s, launch, acc, rng) {
  const rarity = rarityOf(acc, launch.gradeShare), mult = B.cargo.rarity[rarity].mult * B.cargo.twists[launch.twist].mult;
  const stock = {};
  for (const [item, n] of Object.entries(B.cargo.crateStock)) { stock[item] = Math.round(n * mult); s.stock[item] = (s.stock[item] ?? 0) + stock[item]; }
  const materials = Object.fromEntries(MATERIALS.map(m => [m, 0]));
  const kinds = rarity >= B.cargo.circuitsFrom ? MATERIALS : MATERIALS.filter(m => m !== 'circuits');
  const count = Math.round(rng.int(...B.cargo.crateMaterials) * mult);
  for (let k = 0; k < count; k++) materials[rng.pick(kinds)]++;
  for (const m of MATERIALS) s.cargo.materials[m] += materials[m];
  s.cargo.crates++;
  return { rarity, stock, materials };
}

// Launch a pending order by hand at this angle. Always delivers (a miss just makes a worse crate).
export function launch(s, task, angle, rng) {
  const c = s.cargo, launchI = c.pending.findIndex(l => l.twist === task.twist);
  if (launchI < 0) return null;
  const L = c.pending.splice(launchI, 1)[0], g = gradeLaunch(task, angle);
  const good = g.acc >= B.bar.goodPourAccuracy;
  const calibratedNow = good ? recordLaunch(s, task.twist, g.acc) : false;
  return { ...g, good, calibratedNow, crate: openCrate(s, L, g.acc, rng) };
}

// Autopilots launch their twist's pending orders on their own, at their quality.
export function autoLaunch(s, rng) {
  const out = [];
  for (let i = 0; i < s.cargo.pending.length;) {
    const L = s.cargo.pending[i];
    if (!autopilotRuns(s, L.twist)) { i++; continue; }
    s.cargo.pending.splice(i, 1);
    out.push({ twist: L.twist, crate: openCrate(s, L, s.cargo.launchers[L.twist].quality, rng) });
  }
  return out;
}

// ---- twists and the Cargo shop ------------------------------------------------------------
// Twists come in order. Chapter 2 twists cost money (the Bar shop); Chapter 4 twists cost plants
// (the Hydroponics shop) and need the launch tower restored.
export const twistSoldIn = t => (B.cargo.twists[t].unlock?.plant ? 'hydro' : 'bar');
export function twistOpen(s, t) {
  const d = B.cargo.twists[t], u = d.unlock, i = TWISTS.indexOf(t);
  if (!s.cargo.open || s.cargo.twists[t] || !u || !s.cargo.twists[TWISTS[i - 1]]) return false;
  if (d.ch >= 4 && !s.cargo.ch4) return false;
  return !u.plant || !!s.botany.plants[u.plant].owned;
}
export const canUnlockTwist = (s, t) => {
  const u = B.cargo.twists[t].unlock;
  return twistOpen(s, t) && (u.plant ? s.produce[u.plant] >= u.n : s.money >= u.money);
};
export function unlockTwist(s, t) {
  if (!canUnlockTwist(s, t)) return false;
  const u = B.cargo.twists[t].unlock;
  if (u.plant) s.produce[u.plant] -= u.n; else s.money -= u.money;
  s.cargo.twists[t] = true;
  return true;
}
export const upgradeOwned = (s, id) => !!s.owned[id];
export function canBuyUpgrade(s, id) {
  return s.cargo.open && !s.owned[id] && Object.entries(B.cargoShop[id].cost).every(([m, n]) => s.cargo.materials[m] >= n);
}
export function buyUpgrade(s, id) {
  if (!canBuyUpgrade(s, id)) return false;
  for (const [m, n] of Object.entries(B.cargoShop[id].cost)) s.cargo.materials[m] -= n;
  s.owned[id] = true;
  return true;
}

// Opening the hold (the repair job's last step): orders arrive, and the Bar stops buying ingredients.
export function openCargo(s) { s.cargo.open = true; s.owned.cargo = true; }
export const cargoOpen = s => !!s.cargo?.open;
export { PLANT_ORDER };
