// Botany's rules (DESIGN.md §8): trays, plants, Greek-letter grades, the harvest-timer minigame and
// auto-harvesters. Pure functions of (state, rng); no DOM.
//
// The harvest (Chapter 3, motion along a line): a plant's tag gives its growth rate and current
// height, and the harvest height. The player sets the timer: t = Δx ÷ v (in seconds, so a rate per
// minute needs converting). The closer the timer, the bigger the bonus bunch; a harvest never loses.
// tests/botany.test.mjs rechecks every task by reading the numbers back out of its text.
import { B } from '../balance.js';
import { PLANT_ORDER, GRADES } from '../content/botany.js';
import { clamp } from '../lib/grading.js';

// Growth rate units, in cm per second.
export const RATE_CM_S = { 'cm/s': 1, 'mm/s': 0.1, 'cm/min': 1 / 60 };
const fmt = x => String(Number(x.toFixed(6)));
const stepPick = (rng, [lo, hi, step]) => Number((lo + step * rng.int(0, Math.floor((hi - lo) / step + 1e-9))).toFixed(6));

export function newBotany() {
  const plants = {};
  for (const p of PLANT_ORDER) plants[p] = { owned: false, grade: 0, made: 0, harvester: false };
  return { open: false, trays: [], plants };
}

// ---- grades --------------------------------------------------------------------------
// Grades (DESIGN.md §8.2): 0 is no grade yet, 1 is α … 24 is ω. Each grade adds a little less than
// the last, and ω gives exactly the full benefit.
export const MAX_GRADE = 24;
export const gradeMult = n => 1 + B.botany.gradeBenefit * Math.pow(n / MAX_GRADE, B.botany.gradeCurve);
export const gradeName = n => (n > 0 ? GRADES[n - 1] : '—');
export const gradeCost = n => Math.ceil(B.botany.gradeBase * Math.pow(B.botany.gradeGrowth, n));
export function canUpgradeGrade(s, pid) {
  const g = s.botany.plants[pid].grade;
  return s.botany.open && ownsPlant(s, pid) && g < MAX_GRADE && s.produce[pid] >= gradeCost(g);
}
// Upgrading a plant's grade costs that same plant (DESIGN.md §8.2): reinvest or spend.
export function upgradeGrade(s, pid) {
  if (!canUpgradeGrade(s, pid)) return false;
  const p = s.botany.plants[pid];
  s.produce[pid] -= gradeCost(p.grade); p.grade++;
  return true;
}
// What a Bar item is worth now: its price × the grade of the plant it uses, if any.
export function itemValue(s, rid) {
  const d = B.recipes[rid];
  return d.value * (d.plant ? gradeMult(s.botany.plants[d.plant].grade) : 1);
}

// ---- owning plants -------------------------------------------------------------------
// Mint comes with the bay; the rest are bought with money in the Bar's shop, in order (DESIGN.md §5.4).
export const ownsPlant = (s, pid) => !!s.botany.plants[pid].owned;
export const ownedPlants = s => PLANT_ORDER.filter(p => ownsPlant(s, p));
export const nextPlant = s => PLANT_ORDER.find(p => !ownsPlant(s, p)) ?? null;
// Chapter 4 plants need the launch tower restored.
export const plantLocked = (s, pid) => B.botany.ch4Plants.includes(pid) && !s.cargo?.ch4;
export const plantCost = pid => B.botany.plantCost[pid] ?? 0;
// Some plants' seeds only come from Cargo (B.botany.fromCargo): they're never sold for money.
export const fromCargo = pid => B.botany.fromCargo[pid] ?? null;
export function canBuyPlant(s, pid) { return s.botany.open && nextPlant(s) === pid && !fromCargo(pid) && !plantLocked(s, pid) && s.money >= plantCost(pid); }
export function buyPlant(s, pid) {
  if (!canBuyPlant(s, pid)) return false;
  s.money -= plantCost(pid); s.botany.plants[pid].owned = true;
  return true;
}

// ---- the harvest ---------------------------------------------------------------------
// Six kinds of plant (B.plants[*].kind), each a Chapter 2–4 move:
//   steady (default) — constant rate in its own unit:   t = Δh ÷ v
//   avg    — two readings dt apart:                      v = rise ÷ dt, then t = (H − now) ÷ v
//   vine   — climbs a slanted trellis at v:              upward rate v·sin(angle from floor)
//   accel  — fertilized, constant acceleration:          h0 + v0·t + ½·a·t² = H
//   graph  — two straight pieces on an x–t graph:        t = t1 + (H − h1) ÷ slope₂
//   pod    — seeds fired sideways from height h (Ch4):   t = √(2h ÷ g), or t = d ÷ v
// Every task has .text (what the tag says) and .answer (seconds). Heights are in cm.
const MAKE_TASK = {
  steady(pid, d, rng) {
    for (;;) {
      const rate = stepPick(rng, d.rate), h0 = stepPick(rng, d.h0), H = stepPick(rng, d.height);
      if (H - h0 < 8) continue;
      const answer = (H - h0) / (rate * RATE_CM_S[d.rateUnit]);
      return { kind: 'steady', pid, rate, rateUnit: d.rateUnit, h0, H, answer,
        text: `Grows ${fmt(rate)} ${d.rateUnit}. It's ${fmt(h0)} cm tall now. Harvest it at ${fmt(H)} cm.` };
    }
  },
  avg(pid, d, rng) {
    for (;;) {
      const a = stepPick(rng, d.a), rise = stepPick(rng, d.rise), more = rng.int(...d.more);
      const min = rng.chance(d.minChance), dt = min ? rng.pick(d.dtMin) : rng.pick(d.dtSec), dtUnit = min ? 'min' : 's';
      const h0 = a + rise, H = h0 + more;
      if (H < d.height[0] || H > d.height[1]) continue;
      const rate = rise / (dt * (min ? 60 : 1)); // cm/s
      const answer = (H - h0) / rate;
      return { kind: 'avg', pid, a, h0, H, dt, dtUnit, rate, answer,
        text: `It was ${fmt(a)} cm tall ${fmt(dt)} ${dtUnit} ago and is ${fmt(h0)} cm now. Harvest it at ${fmt(H)} cm.` };
    }
  },
  vine(pid, d, rng) {
    for (;;) {
      const v = stepPick(rng, d.v), angle = rng.pick(d.angle), upright = rng.chance(d.uprightChance);
      const h0 = stepPick(rng, d.h0), H = stepPick(rng, d.height);
      if (H - h0 < 8) continue;
      const fromFloor = upright ? 90 - angle : angle;
      const rate = v * 0.1 * Math.sin(fromFloor * Math.PI / 180); // cm/s, straight up
      const answer = (H - h0) / rate;
      return { kind: 'vine', pid, v, angle, upright, h0, H, rate, answer,
        text: `Climbs its trellis at ${fmt(v)} mm/s; the trellis leans ${angle}° from ${upright ? 'upright' : 'the floor'}. It's ${fmt(h0)} cm tall. Harvest it at ${fmt(H)} cm.` };
    }
  },
  pod(pid, d, rng) {
    const h = stepPick(rng, d.h), v = stepPick(rng, d.v);
    if (rng.chance(d.distChance)) {
      const dist = stepPick(rng, d.d), answer = dist / v;
      return { kind: 'pod', pid, h0: h, H: 0, g: 2 * h / answer ** 2, answer,
        text: `Its pod is ${fmt(h)} cm up and fires seeds sideways at ${fmt(v)} cm/s. They land ${fmt(dist)} cm away. Catch them when they land.` };
    }
    const g = stepPick(rng, d.g), answer = Math.sqrt(2 * h / g);
    return { kind: 'pod', pid, h0: h, H: 0, g, answer,
      text: `Its pod is ${fmt(h)} cm up and fires seeds sideways at ${fmt(v)} cm/s. Spin gravity here is ${fmt(g)} cm/s². Catch them when they land.` };
  },
  accel(pid, d, rng) {
    for (;;) {
      const rest = rng.chance(d.fromRest);
      const v0 = rest ? 0 : stepPick(rng, d.v0), a = stepPick(rng, d.a), T = rng.int(...d.t), h0 = stepPick(rng, d.h0);
      const H = Number((h0 + v0 * T + 0.5 * a * T * T).toFixed(6));
      if (H < d.height[0] || H > d.height[1] || H - h0 < 8) continue;
      // Solve ½·a·t² + v0·t − (H − h0) = 0 for the positive root (rather than returning T), so the
      // answer comes from the numbers on the tag.
      const answer = (-v0 + Math.sqrt(v0 * v0 + 2 * a * (H - h0))) / a;
      const start = rest ? 'Fertilized: it starts from rest' : `Fertilized: it grows ${fmt(v0)} cm/s now`;
      return { kind: 'accel', pid, v0, a, h0, H, answer,
        text: `${start} and speeds up by ${fmt(a)} cm/s². It's ${fmt(h0)} cm tall. Harvest it at ${fmt(H)} cm.` };
    }
  },
  graph(pid, d, rng) {
    for (;;) {
      const h0 = stepPick(rng, d.h0), v1 = stepPick(rng, d.v1), v2 = stepPick(rng, d.v2);
      const t1 = rng.int(...d.t1), t2 = t1 + rng.int(...d.span);
      if (Math.abs(v1 - v2) < 0.5) continue; // the kink should be visible
      const h1 = h0 + v1 * t1, h2 = h1 + v2 * (t2 - t1);
      if (h2 > d.height[1] || h2 - h1 < 6) continue;
      // Harvest somewhere on the second piece, off the labelled points.
      const H = Math.round(h1 + (h2 - h1) * rng.float(0.25, 0.85));
      if (H <= h1 || H >= h2 || H < d.height[0]) continue;
      const slope = (h2 - h1) / (t2 - t1);
      const answer = t1 + (H - h1) / slope;
      const pts = [[0, h0], [t1, h1], [t2, h2]];
      return { kind: 'graph', pid, pts, h0, H, answer,
        text: `Growth graph: ${pts.map(([t, x]) => `(${fmt(t)} s, ${fmt(x)} cm)`).join(' → ')}. Harvest it at ${fmt(H)} cm.` };
    }
  },
};
export const harvestTask = (pid, rng) => MAKE_TASK[B.plants[pid].kind ?? 'steady'](pid, B.plants[pid], rng);

// Height (cm) the plant reaches after t seconds.
export function heightAt(task, t) {
  if (task.kind === 'accel') return task.h0 + task.v0 * t + 0.5 * task.a * t * t;
  if (task.kind === 'graph') {
    const [[, h0], [t1, h1], [t2, h2]] = task.pts;
    return t <= t1 ? h0 + (h1 - h0) / t1 * t : h1 + (h2 - h1) / (t2 - t1) * (t - t1);
  }
  if (task.kind === 'pod') return Math.max(0, task.h0 - 0.5 * task.g * t * t); // the seeds' height as they fall
  if (task.kind === 'avg' || task.kind === 'vine') return task.h0 + task.rate * t;
  return task.h0 + task.rate * RATE_CM_S[task.rateUnit] * t;
}

export function gradeHarvest(task, t) {
  const err = Math.abs(t - task.answer) / task.answer;
  return { err, acc: clamp(1 - err / B.botany.harvestTol, 0, 1), perfect: err <= B.botany.perfectErr, early: t < task.answer };
}

export const calibratedPlant = (s, pid) => s.botany.plants[pid].made >= B.bar.calibrateRuns;
export const harvesterRuns = (s, pid) => s.botany.plants[pid].harvester && calibratedPlant(s, pid);

// Harvest a plant by hand with the timer set to t seconds. Always yields at least the plant's
// normal yield; accuracy adds up to as much again (and a perfect one, one more).
export function harvest(s, task, t) {
  const g = gradeHarvest(task, t), d = B.plants[task.pid], p = s.botany.plants[task.pid];
  const bonus = Math.round(d.yield * g.acc) + (g.perfect ? 1 : 0);
  const got = d.yield + bonus;
  s.produce[task.pid] += got;
  const good = g.acc >= B.bar.goodPourAccuracy, was = calibratedPlant(s, task.pid);
  if (good) p.made++;
  return { ...g, good, yield: got, bonus, height: heightAt(task, t), calibratedNow: !was && calibratedPlant(s, task.pid) };
}

// ---- trays and auto-harvesters ---------------------------------------------------------
export const trayCost = s => B.botany.trays[s.botany.trays.length] ?? null;
export function canBuyTray(s) { const c = trayCost(s); return s.botany.open && c !== null && s.money >= c; }
export function buyTray(s) {
  if (!canBuyTray(s)) return false;
  s.money -= trayCost(s);
  const own = ownedPlants(s);
  s.botany.trays.push({ plant: own[s.botany.trays.length % own.length], prog: 0 });
  return true;
}
export function setTrayPlant(s, i, pid) {
  const tr = s.botany.trays[i];
  if (!tr || !B.plants[pid] || !ownsPlant(s, pid)) return false;
  if (tr.plant !== pid) { tr.plant = pid; tr.prog = 0; }
  return true;
}
export function canBuyHarvester(s, pid) { return s.botany.open && ownsPlant(s, pid) && !s.botany.plants[pid].harvester && s.money >= B.plants[pid].harvester; }
export function buyHarvester(s, pid) {
  if (!canBuyHarvester(s, pid)) return false;
  s.money -= B.plants[pid].harvester; s.botany.plants[pid].harvester = true;
  return true;
}
// Produce per second from automated trays.
// Cargo's upgrades (DESIGN.md §9.1): reflector foil speeds automated trays; bigger hoppers add to each automatic harvest.
const autoSec = (s, pid) => B.plants[pid].growSec * (s.owned.foil ? B.cargoShop.foil.growSpeed : 1);
const autoYield = (s, pid) => B.plants[pid].yield + (s.owned.hopper ? B.cargoShop.hopper.autoYield : 0);
export const producePerSec = (s, pid) => s.botany.trays.filter(tr => tr.plant === pid && harvesterRuns(s, pid)).length * autoYield(s, pid) / autoSec(s, pid);

// Idle growth: each tray whose plant has a running auto-harvester harvests every growSec, at the
// plant's normal yield. Runs offline too (it's part of simulate).
export function growTrays(s, dt) {
  for (const tr of s.botany.trays) {
    if (!harvesterRuns(s, tr.plant)) continue;
    const per = autoSec(s, tr.plant);
    tr.prog += dt;
    const n = Math.floor(tr.prog / per);
    if (n > 0) { s.produce[tr.plant] += n * autoYield(s, tr.plant); tr.prog -= n * per; }
  }
}

// Opening the bay (the repair job's last step) gives the first tray, growing mint.
export function openBotany(s) {
  s.botany.open = true;
  s.botany.plants.mint.owned = true;
  if (!s.botany.trays.length) s.botany.trays.push({ plant: 'mint', prog: 0 });
}
