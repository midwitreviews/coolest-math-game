// Cargo's rules (DESIGN.md §9): contracts, a fixed catalog of shipments the player chooses from
// (each costs packed Bar dishes, plants and money, and brings its own ingredients, parts and seeds);
// the launch minigame (Chapter 2: vectors; Chapter 4: motion in 2D, after the launch tower); crates
// with a random rarity; autopilot launchers; and the Cargo shop's upgrades. Each contract is one
// launch twist (B.cargo.twists). Pure functions of (state, rng); no DOM.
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
import { MAX_GRADE } from './botany.js';
import { crateMult } from './office.js';

export const MATERIALS = ['scrap', 'wire', 'gears', 'circuits', 'cells'];
export const TWISTS = ['fixed', 'relay', 'drift', 'moving', 'current'];
const f = x => String(Number(x.toFixed(6)));
const P = (rng, [lo, hi, step]) => Number((lo + step * rng.int(0, Math.round((hi - lo) / step))).toFixed(6));
const deg = r => r * 180 / Math.PI;

export function newCargo() {
  const launchers = {};
  for (const t of TWISTS) launchers[t] = { owned: false, made: 0, recent: [], quality: 0 };
  return { open: false, ch4: false, shipped: Object.fromEntries(TWISTS.map(t => [t, 0])), pending: [], materials: Object.fromEntries(MATERIALS.map(m => [m, 0])),
    twists: Object.fromEntries(TWISTS.map(t => [t, t === 'fixed'])), launchers, crates: 0,
    pantry: {}, packProg: {} }; // dishes packed by idle Bar machines, by recipe (see bar.js packDishes)
}

// ---- contracts ---------------------------------------------------------------------------
// A contract's terms are fixed (B.cargo.twists[t].cost). Dishes come from the pantry: named ones
// first, then `any` from whatever the pantry holds most of.
export const twistsOpen = s => TWISTS.filter(t => s.cargo.twists[t]);
export const contractCost = t => B.cargo.twists[t].cost;
const pantryTotal = s => Object.values(s.cargo.pantry).reduce((a, n) => a + Math.floor(n), 0);
export function dishesOk(s, dishes = {}) {
  let named = 0;
  for (const [r, n] of Object.entries(dishes)) if (r !== 'any') { if ((s.cargo.pantry[r] ?? 0) < n) return false; named += n; }
  return pantryTotal(s) - named >= (dishes.any ?? 0);
}
export const canFill = (s, t) => {
  const c = contractCost(t);
  return s.cargo.open && !!s.cargo.twists[t] && s.money >= (c.money ?? 0) && dishesOk(s, c.dishes)
    && Object.entries(c.plants ?? {}).every(([p, n]) => s.produce[p] >= n);
};
// Filling a contract pays for it now; the crate comes after the launch. The average grade of what
// went in (plants, and dishes made with a plant) goes with it and tilts the crate's rarity.
export function fillContract(s, t) {
  if (!canFill(s, t)) return null;
  const c = contractCost(t), pantry = s.cargo.pantry;
  s.money -= c.money ?? 0;
  let n = 0, g = 0;
  const graded = (k, grade) => { n += k; g += k * grade; };
  for (const [p, k] of Object.entries(c.plants ?? {})) { s.produce[p] -= k; graded(k, s.botany.plants[p].grade); }
  const take = (r, k) => { pantry[r] -= k; const pl = B.recipes[r].plant; graded(k, pl ? s.botany.plants[pl].grade : 0); };
  for (const [r, k] of Object.entries(c.dishes ?? {})) if (r !== 'any') take(r, k);
  for (let left = c.dishes?.any ?? 0; left > 0;) {
    const r = Object.keys(pantry).sort((a, b) => pantry[b] - pantry[a])[0], k = Math.min(left, Math.floor(pantry[r]));
    take(r, k); left -= k;
  }
  s.cargo.shipped[t]++;
  const launch = { id: ++s.orderSeq, twist: t, gradeShare: n ? g / n / MAX_GRADE : 0 };
  s.cargo.pending.push(launch);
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
// A crate's rarity: a random roll; graded produce tilts it toward rarer crates.
export function rarityOdds(gradeShare) {
  const w = B.cargo.rarity.map((r, i) => r.w * Math.exp(B.cargo.gradeTilt * gradeShare * i)), sum = w.reduce((a, b) => a + b, 0);
  return w.map(x => x / sum);
}
export function rollRarity(gradeShare, rng) {
  let x = rng.float(0, 1);
  const odds = rarityOdds(gradeShare);
  for (const [i, p] of odds.entries()) { x -= p; if (x < 0) return i; }
  return odds.length - 1;
}
// Open a crate: the contract's goods × rarity × launch accuracy (a wide launch still brings accFloor).
export function openCrate(s, launch, acc, rng) {
  const d = B.cargo.twists[launch.twist].brings, rarity = rollRarity(launch.gradeShare, rng);
  const mult = B.cargo.rarity[rarity].mult * (B.cargo.accFloor + (1 - B.cargo.accFloor) * clamp(acc, 0, 1)) * crateMult(s); // rail2: two crates' worth
  const stock = {}, produce = {}, cryo = s.owned.cryo ? B.cargoShop.cryo.crateStock : 1;
  for (const [item, n] of Object.entries(d.stock ?? {})) { stock[item] = Math.round(n * mult * cryo); s.stock[item] = (s.stock[item] ?? 0) + stock[item]; }
  for (const [p, n] of Object.entries(d.produce ?? {})) { produce[p] = Math.round(n * mult); s.produce[p] += produce[p]; }
  let seeds = null;
  if (d.seeds && !s.botany.plants[d.seeds].owned) { s.botany.plants[d.seeds].owned = true; seeds = d.seeds; }
  const materials = Object.fromEntries(MATERIALS.map(m => [m, 0]));
  const count = Math.max(1, Math.round(rng.int(...d.mats) * mult));
  for (let k = 0; k < count; k++) materials[rng.pick(d.kinds)]++;
  for (const m of MATERIALS) s.cargo.materials[m] += materials[m];
  s.cargo.crates++;
  return { rarity, stock, produce, seeds, materials };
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

// Opening the hold (the repair job's last step): the Courier run is open, and the Bar stops buying ingredients.
export function openCargo(s) { s.cargo.open = true; s.owned.cargo = true; }
export const cargoOpen = s => !!s.cargo?.open;
export { PLANT_ORDER };
