// The Lawyer's office (DESIGN.md §10): a docket of cases, each a short quiz on a mini concept.
// Winning pays permits (the office's resource), which buy "more" of things in every department.
// Pure rules (state, rng); numbers in B.office and B.officeShop.
//
//   case       { id, source, type, q (questions), done (answered right), problem, lost, job?, crisis? }
//   source     where it came from (B.office.sources): an ordinary claim, a crew defence, a patent, a
//              health inspection, a lawsuit from a crisis, an appeal of an overturned precedent, or
//              a restoration's mandatory permit (§10.9)
//   precedent  N cases of one type won by hand: new cases of that type settle themselves, and its
//              filing cabinet makes permits idly (§10.6). "Precedent overturned!" stops one until a
//              case of that type is won again on appeal.
import { B } from '../balance.js';
import { PROBLEMS } from '../problems/registry.js';
import { gradeMinigame, errorOf } from '../lib/grading.js';
import { openCrate } from './cargo.js';
import { JOB_IDS, jobReady } from './restore.js';

export const CASE_TYPES = Object.keys(B.office.types);
export const SHOP_IDS = Object.keys(B.officeShop);

export function newOffice() {
  return {
    open: false, permits: 0, docket: [], seq: 0,
    sued: 0,                 // crises answered with a lawsuit so far (one per crisis, from the first)
    nextCaseAt: null, nextOverturnAt: null,
    wins: Object.fromEntries(CASE_TYPES.map(t => [t, 0])), // cases won by hand, by type
    precedent: {}, overturned: {}, // type → true
    granted: {},             // restoration permits won, by job
    waivers: {},             // waiver → game time it runs out
    won: 0, lost: 0, earned: 0,
  };
}

// ---- what's open -------------------------------------------------------------------------
// The chapter each department teaches opens that chapter's cases (B.office.types[t].ch).
export function chapterOpen(s, ch) {
  return ch <= 1 || (ch === 2 && s.cargo.open) || (ch === 3 && s.botany.open) || (ch === 4 && !!s.cargo.ch4);
}
export const typesOpen = s => CASE_TYPES.filter(t => chapterOpen(s, B.office.types[t].ch));
const deptOpen = (s, d) => !d || (d === 'cargo' ? s.cargo.open : d === 'botany' ? s.botany.open : true);
export const standing = (s, t) => !!s.office.precedent[t] && !s.office.overturned[t];
export const standingCount = s => CASE_TYPES.filter(t => standing(s, t)).length;
export const waiverOn = (s, w) => (s.office?.waivers[w] ?? -1) > s.time;
// A restoration needs the office's permit from the moment the office opens (§11.1).
export const permitOk = (s, job) => !s.office?.open || !!s.office.granted[job] || s.restore[job].paid;
const ordinary = c => !['lawsuit', 'restore', 'appeal'].includes(c.source);

// ---- the shop's effects --------------------------------------------------------------------
const owned = s => SHOP_IDS.filter(id => s.owned[id]);
export const extraSeats = s => owned(s).reduce((a, id) => a + (B.officeShop[id].seats ?? 0), 0);
export const arriveMult = s => owned(s).reduce((a, id) => a * (B.officeShop[id].arrive ?? 1), 1);
export const crateMult = s => (s.owned.rail2 ? B.officeShop.rail2.crates : 1);

export function canBuyPermit(s, id) {
  const d = B.officeShop[id];
  return !!s.office?.open && !s.owned[id] && (!d.needs || s.owned[d.needs]) && deptOpen(s, d.dept) && s.office.permits >= d.permits - 1e-9;
}
export function buyPermit(s, id) {
  if (!canBuyPermit(s, id)) return false;
  const d = B.officeShop[id];
  s.office.permits -= d.permits; s.owned[id] = true;
  for (let k = 0; k < (d.seats ?? 0); k++) s.counter.seats.push(null);
  for (let k = 0; k < (d.slots ?? 0); k++) s.menu.push(null);
  for (let k = 0; k < (d.trays ?? 0); k++) s.botany.trays.push({ plant: s.botany.trays[0]?.plant ?? 'mint', prog: 0 });
  return true;
}

// ---- cases -----------------------------------------------------------------------------------
// A case's problem. 'oom' is the Fermi generator's order-of-magnitude form (the facts are printed).
export function caseProblem(type, rng, diff = B.office.types[type].diff) {
  if (type === 'oom') return PROBLEMS.fermi.generate(rng, 1, { oom: diff >= 2 ? 2 : 1 });
  return PROBLEMS[type].generate(rng, diff);
}
// Does this answer win? Estimates are generous (§10.2): a Fermi answer within an order of
// magnitude, an order-of-magnitude answer to the nearest power of ten; everything else within passErr.
export function caseWins(problem, input) {
  const g = gradeMinigame(problem, input);
  if (!g.valid) return { win: false, g };
  if (problem.grade === 'sigfig') return { win: !!g.correct, g };
  if (problem.grade === 'log') return { win: g.e <= (problem.oom ? B.office.oomLog : B.office.fermiLog) + 1e-9, g };
  if (problem.grade === 'abs') return { win: g.e < problem.tol, g };
  return { win: errorOf(problem, g.value) <= B.office.passErr + 1e-12, g };
}

export function addCase(s, rng, source, { type = null, job = null, crisis = null } = {}) {
  const o = s.office, src = B.office.sources[source];
  const pool = source === 'restore' ? B.office.restoreTypes : typesOpen(s);
  const t = type ?? newestBiased(s, pool, rng);
  const c = { id: ++o.seq, source, type: t, q: src.questions ?? 1, done: 0, lost: false, job, crisis,
    problem: caseProblem(t, rng, source === 'restore' ? 1 : undefined) };
  o.docket.push(c);
  return c;
}
// Newer chapters' types turn up twice as often, so the office keeps up with the game.
function newestBiased(s, pool, rng) {
  const top = Math.max(...pool.map(t => B.office.types[t].ch));
  const w = pool.map(t => (B.office.types[t].ch === top && top > 1 ? 2 : 1));
  let x = rng.float(0, w.reduce((a, b) => a + b, 0));
  for (let i = 0; i < pool.length; i++) { x -= w[i]; if (x < 0) return pool[i]; }
  return pool.at(-1);
}
function pickSource(s, rng) {
  const e = Object.entries(B.office.sources).filter(([, d]) => d.w > 0 && deptOpen(s, d.needs));
  let x = rng.float(0, e.reduce((a, [, d]) => a + d.w, 0));
  for (const [id, d] of e) { x -= d.w; if (x < 0) return id; }
  return e.at(-1)[0];
}

// Pay a case's reward (× frac when settled). Crates and waivers only come whole: a settlement is
// permits only. Returns what was paid, for the UI.
function payReward(s, reward, frac, rng) {
  const o = s.office, paid = {};
  if (reward.permits) { paid.permits = reward.permits * frac; o.permits += paid.permits; o.earned += paid.permits; }
  if (frac >= 1 && reward.crate && s.cargo.open) paid.crate = openCrate(s, { twist: reward.crate, gradeShare: 0 }, 1, rng);
  if (frac >= 1 && reward.waiver) {
    const w = B.office.waivers[reward.waiver];
    o.waivers[reward.waiver] = Math.max(o.waivers[reward.waiver] ?? 0, s.time) + w.sec; paid.waiver = reward.waiver;
  }
  return paid;
}
function closeCase(s, c) { s.office.docket = s.office.docket.filter(x => x !== c); }

// Answer the open question of case `id`. A win moves on to the next question (a cross-examination)
// or closes the case with its reward; a loss leaves it open to appeal or settle.
export function answerCase(s, id, input, rng) {
  const o = s.office, c = o.docket.find(x => x.id === id);
  if (!c || c.lost) return null;
  const r = caseWins(c.problem, input);
  if (!r.win) { c.lost = true; o.lost++; return { ...r, closed: false }; }
  c.done++;
  if (c.done < c.q) { c.problem = caseProblem(c.type, rng); return { ...r, closed: false, next: true }; }
  closeCase(s, c); o.won++;
  const paid = payReward(s, B.office.sources[c.source].reward, 1, rng);
  if (c.job) o.granted[c.job] = true;
  if (c.source === 'appeal') delete o.overturned[c.type];
  o.wins[c.type]++;
  let precedentNow = false;
  if (!o.precedent[c.type] && o.wins[c.type] >= B.office.precedentWins) { o.precedent[c.type] = true; precedentNow = true; }
  return { ...r, closed: true, paid, precedentNow, case: c };
}
// After a loss: the same case with new numbers (§10.2).
export function appealCase(s, id, rng) {
  const c = s.office.docket.find(x => x.id === id);
  if (!c || !c.lost) return false;
  c.lost = false; c.problem = caseProblem(c.type, rng, c.source === 'restore' ? 1 : undefined);
  return true;
}
// After a loss: close it for part of the reward. A restoration's permit can't be settled: it is
// only granted by winning (appeals are unlimited and the case is easy, §10.9).
export const canSettle = c => c.source !== 'restore';
export function settleCase(s, id, rng) {
  const c = s.office.docket.find(x => x.id === id);
  if (!c || !c.lost || !canSettle(c)) return null;
  closeCase(s, c);
  if (c.source === 'appeal') delete s.office.overturned[c.type]; // the court lets it stand, for less
  return payReward(s, B.office.sources[c.source].reward, B.office.settleFrac, rng);
}

// ---- time --------------------------------------------------------------------------------------
// Advance the office by dt (called from simulate, live and away). Opens it after the first crisis.
export function tickOffice(s, dt, rng) {
  const o = s.office;
  if (!o.open) {
    if (s.crisisCount < 1) return [];
    o.open = true; o.nextCaseAt = s.time + B.office.firstCaseSec;
  }
  const ev = [];
  // every resolved crisis ends in a lawsuit (§10.3)
  while (o.sued < s.crisisCount) { o.sued++; ev.push({ type: 'case', case: addCase(s, rng, 'lawsuit', { crisis: s.lastCrisis ?? 'firmware' }) }); }
  // restorations need a permit: their case turns up as soon as the job could start (§11.1)
  for (const job of JOB_IDS) {
    if (permitOk(s, job) || !jobReady(s, job) || o.docket.some(c => c.job === job)) continue;
    ev.push({ type: 'case', case: addCase(s, rng, 'restore', { job }) });
  }
  // the filing cabinets
  const n = standingCount(s);
  if (n) { const p = n * dt / B.office.cabinetSec; o.permits += p; o.earned += p; }
  // the docket: ordinary cases; a type with a standing precedent settles itself
  while (o.nextCaseAt !== null && o.nextCaseAt <= s.time) {
    const gap = rng.float(...B.office.caseSec);
    if (o.docket.filter(ordinary).length >= B.office.docketMax) { o.nextCaseAt = s.time + gap; break; }
    const source = pickSource(s, rng), t = newestBiased(s, typesOpen(s), rng);
    if (standing(s, t)) {
      const paid = payReward(s, B.office.sources[source].reward, B.office.settleFrac, rng);
      ev.push({ type: 'settled', caseType: t, paid });
    } else ev.push({ type: 'case', case: addCase(s, rng, source, { type: t }) });
    o.nextCaseAt += gap;
  }
  // the office's crisis: a higher court overturns a precedent
  if (n && o.nextOverturnAt === null) o.nextOverturnAt = s.time + rng.float(...B.office.overturnGapSec);
  if (o.nextOverturnAt !== null && s.time >= o.nextOverturnAt) {
    o.nextOverturnAt = null;
    const pool = CASE_TYPES.filter(t => standing(s, t));
    if (pool.length) {
      const t = rng.pick(pool);
      o.overturned[t] = true;
      ev.push({ type: 'overturned', caseType: t, case: addCase(s, rng, 'appeal', { type: t }) });
    }
  }
  return ev;
}
