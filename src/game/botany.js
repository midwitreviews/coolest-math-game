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
  for (const p of PLANT_ORDER) plants[p] = { grade: 0, made: 0, harvester: false };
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
  return s.botany.open && g < MAX_GRADE && s.produce[pid] >= gradeCost(g);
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

// ---- the harvest ---------------------------------------------------------------------
export function harvestTask(pid, rng) {
  const d = B.plants[pid];
  for (;;) {
    const rate = stepPick(rng, d.rate), h0 = stepPick(rng, d.h0), H = stepPick(rng, d.height);
    if (H - h0 < 8) continue;
    const answer = (H - h0) / (rate * RATE_CM_S[d.rateUnit]);
    return {
      pid, rate, rateUnit: d.rateUnit, h0, H, answer,
      text: `Grows ${fmt(rate)} ${d.rateUnit}. It's ${fmt(h0)} cm tall now. Harvest it at ${fmt(H)} cm.`,
    };
  }
}
// Height (cm) the plant reaches after t seconds.
export const heightAt = (task, t) => task.h0 + task.rate * RATE_CM_S[task.rateUnit] * t;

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
  s.botany.trays.push({ plant: PLANT_ORDER[s.botany.trays.length % PLANT_ORDER.length], prog: 0 });
  return true;
}
export function setTrayPlant(s, i, pid) {
  const tr = s.botany.trays[i];
  if (!tr || !B.plants[pid]) return false;
  if (tr.plant !== pid) { tr.plant = pid; tr.prog = 0; }
  return true;
}
export function canBuyHarvester(s, pid) { return s.botany.open && !s.botany.plants[pid].harvester && s.money >= B.plants[pid].harvester; }
export function buyHarvester(s, pid) {
  if (!canBuyHarvester(s, pid)) return false;
  s.money -= B.plants[pid].harvester; s.botany.plants[pid].harvester = true;
  return true;
}
// Produce per second from automated trays.
export const producePerSec = (s, pid) => s.botany.trays.filter(tr => tr.plant === pid && harvesterRuns(s, pid)).length * B.plants[pid].yield / B.plants[pid].growSec;

// Idle growth: each tray whose plant has a running auto-harvester harvests every growSec, at the
// plant's normal yield. Runs offline too (it's part of simulate).
export function growTrays(s, dt) {
  for (const tr of s.botany.trays) {
    if (!harvesterRuns(s, tr.plant)) continue;
    const per = B.plants[tr.plant].growSec;
    tr.prog += dt;
    const n = Math.floor(tr.prog / per);
    if (n > 0) { s.produce[tr.plant] += n * B.plants[tr.plant].yield; tr.prog -= n * per; }
  }
}

// Opening the bay (the repair job's last step) gives the first tray, growing mint.
export function openBotany(s) {
  s.botany.open = true;
  if (!s.botany.trays.length) s.botany.trays.push({ plant: 'mint', prog: 0 });
}
