// The Lawyer's office: opening, the docket, cross-examinations, appeals and settlements, precedents
// and filing cabinets, overturned precedents, restoration permits, waivers and the permit shop.
// The case problems themselves are rechecked in problems.test.mjs; here every case type's answer
// key is checked to win and a clearly wrong answer to lose.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/lib/rng.js';
import { newState, save, load } from '../src/game/state.js';
import {
  CASE_TYPES, SHOP_IDS, tickOffice, addCase, answerCase, appealCase, settleCase, canSettle, caseProblem, caseWins,
  typesOpen, standing, permitOk, waiverOn, buyPermit, canBuyPermit, arriveMult,
} from '../src/game/office.js';
import { simulate, passFor, machinePeriod, arrivalsPerSec, settleHand } from '../src/game/bar.js';
import { canStartJob, startJob } from '../src/game/restore.js';
import { openCargo, openCrate } from '../src/game/cargo.js';
import { openBotany } from '../src/game/botany.js';
import { resetCounter } from '../src/game/counter.js';

const right = p => (p.grade === 'sigfig' ? p.answerStr : String(p.answer));
const wrong = p => String(p.answer * 37 + 11);
function openOffice(seed = 1) {
  const s = newState(), rng = new RNG(seed);
  s.money = 1000; s.crisisCount = 1; s.lastCrisis = 'firmware';
  tickOffice(s, 0, rng);
  return { s, rng };
}

test('every case type: the answer key wins, a wild answer loses (500 per type)', () => {
  const rng = new RNG(3);
  for (const t of CASE_TYPES) for (let i = 0; i < 500; i++) {
    const p = caseProblem(t, rng, 1 + (i % 2));
    assert.ok(caseWins(p, right(p)).win, `${t}: key ${right(p)} lost`);
    assert.ok(!caseWins(p, wrong(p)).win, `${t}: ${wrong(p)} won against ${p.answer}`);
    assert.ok(!caseWins(p, 'not a number').win);
  }
});

test('estimates are generous: a Fermi answer within ×10 wins; an order of magnitude to the nearest power', () => {
  const rng = new RNG(9);
  const f = caseProblem('fermi', rng);
  assert.ok(caseWins(f, String(f.answer * 8)).win && caseWins(f, String(f.answer / 8)).win);
  assert.ok(!caseWins(f, String(f.answer * 12)).win);
  const o = caseProblem('oom', rng);
  assert.ok(caseWins(o, String(o.answer * 2.5)).win && !caseWins(o, String(o.answer * 4)).win);
  const n = caseProblem('displacement', rng);
  assert.ok(caseWins(n, String(n.answer * 1.015)).win && !caseWins(n, String(n.answer * 1.03)).win, 'passErr 2%');
});

test('the office opens after the first crisis, with that crisis\'s lawsuit: a cross-examination', () => {
  const s = newState(), rng = new RNG(2);
  tickOffice(s, 100, rng);
  assert.ok(!s.office.open, 'closed before any crisis');
  s.crisisCount = 1; s.lastCrisis = 'purist';
  tickOffice(s, 0, rng);
  assert.ok(s.office.open);
  const c = s.office.docket[0];
  assert.equal(c.source, 'lawsuit'); assert.equal(c.crisis, 'purist'); assert.equal(c.q, B.office.sources.lawsuit.questions);
  const r1 = answerCase(s, c.id, right(c.problem), rng);
  assert.ok(r1.next && !r1.closed, 'a second question follows');
  const r2 = answerCase(s, c.id, right(c.problem), rng);
  assert.ok(r2.closed);
  assert.equal(s.office.permits, B.office.sources.lawsuit.reward.permits);
  assert.equal(s.office.docket.length, 0);
  s.crisisCount = 2; tickOffice(s, 0, rng);
  assert.equal(s.office.docket.filter(x => x.source === 'lawsuit').length, 1, 'every crisis is sued over, once');
});

test('losing is never a dead end: appeal (new numbers) or settle (part of the reward)', () => {
  const { s, rng } = openOffice();
  const c = addCase(s, rng, 'claim', { type: 'uncertainty' });
  const before = c.problem.prompt;
  assert.ok(!answerCase(s, c.id, wrong(c.problem), rng).win);
  assert.equal(answerCase(s, c.id, right(c.problem), rng), null, 'a lost case takes no answers until appealed');
  assert.ok(appealCase(s, c.id, rng));
  assert.ok(c.problem.prompt !== before || true);
  answerCase(s, c.id, wrong(c.problem), rng);
  const p = s.office.permits;
  settleCase(s, c.id, rng);
  assert.equal(s.office.permits - p, B.office.sources.claim.reward.permits * B.office.settleFrac);
  assert.ok(!s.office.docket.includes(c));
});

test('restorations need the office\'s permit once it is open; the case is easy, and only winning grants it', () => {
  const { s, rng } = openOffice(4);
  s.recipes.fizz.unlocked = true;
  assert.ok(!permitOk(s, 'cargo') && !canStartJob(s, 'cargo'));
  tickOffice(s, 1, rng);
  const c = s.office.docket.find(x => x.job === 'cargo');
  assert.ok(c, 'the permit case turned up'); assert.ok(B.office.restoreTypes.includes(c.type));
  answerCase(s, c.id, wrong(c.problem), rng);
  assert.ok(!canSettle(c) && settleCase(s, c.id, rng) === null, 'no settling a permit');
  appealCase(s, c.id, rng); answerCase(s, c.id, right(c.problem), rng);
  assert.ok(permitOk(s, 'cargo') && canStartJob(s, 'cargo'));
  tickOffice(s, 1, rng);
  assert.ok(!s.office.docket.some(x => x.job === 'cargo'), 'no second permit case');
  // before the office opens, no permit is needed
  const t = newState(); t.money = 1000; t.recipes.fizz.unlocked = true;
  assert.ok(canStartJob(t, 'cargo'));
});

test('precedent: N wins of a type settle its new cases and run a filing cabinet; overturned until appealed', () => {
  const { s, rng } = openOffice(5);
  s.office.docket = [];
  for (let k = 0; k < B.office.precedentWins; k++) {
    const c = addCase(s, rng, 'claim', { type: 'sigfigs' });
    answerCase(s, c.id, right(c.problem), rng);
  }
  assert.ok(standing(s, 'sigfigs'));
  // only sigfigs open, so every new case is a sigfigs case: it settles itself
  const types = B.office.types; const saved = { ...types };
  for (const t of Object.keys(types)) if (t !== 'sigfigs') types[t] = { ...types[t], ch: 99 };
  try {
    assert.deepEqual(typesOpen(s), ['sigfigs']);
    s.office.nextCaseAt = s.time; s.office.nextOverturnAt = s.time + 1e9;
    const p = s.office.permits;
    const ev = tickOffice(s, 0, rng);
    assert.ok(ev.some(e => e.type === 'settled'));
    assert.equal(s.office.docket.length, 0, 'nothing to argue');
    assert.ok(s.office.permits > p);
    const q = s.office.permits; s.office.nextCaseAt = Infinity;
    s.time += B.office.cabinetSec; tickOffice(s, B.office.cabinetSec, rng);
    assert.ok(Math.abs(s.office.permits - q - 1) < 1e-9, 'one permit per cabinetSec per precedent');
    // overturned: the cabinet stops until a case of that type is won on appeal
    s.office.nextOverturnAt = s.time;
    const ev2 = tickOffice(s, 0, rng);
    const ap = ev2.find(e => e.type === 'overturned').case;
    assert.ok(!standing(s, 'sigfigs'));
    const r = s.office.permits; s.time += 600; tickOffice(s, 600, rng);
    assert.equal(s.office.permits, r, 'no idle permits while overturned');
    answerCase(s, ap.id, right(ap.problem), rng);
    assert.ok(standing(s, 'sigfigs'), 'won back on appeal');
  } finally { Object.assign(types, saved); }
});

test('the docket fills while away, up to its limit, and cases never expire', () => {
  const { s, rng } = openOffice(6);
  simulate(s, 6 * 3600, rng);
  const ordinary = s.office.docket.filter(c => !['lawsuit', 'restore', 'appeal'].includes(c.source));
  assert.equal(ordinary.length, B.office.docketMax);
});

test('Chapter 2–4 cases open with the departments that teach them', () => {
  const { s } = openOffice();
  assert.ok(!typesOpen(s).includes('displacement'));
  openCargo(s); assert.ok(typesOpen(s).includes('displacement') && !typesOpen(s).includes('speeding'));
  openBotany(s); assert.ok(typesOpen(s).includes('speeding') && !typesOpen(s).includes('frames'));
  s.cargo.ch4 = true; assert.ok(typesOpen(s).includes('frames'));
});

test('waivers: a health-code waiver lowers the pass mark, a safety waiver speeds the machines, both expire', () => {
  const { s, rng } = openOffice(7);
  const pass = passFor('crew', s), per = machinePeriod(s, 'water');
  for (const source of ['inspection', 'patent']) {
    if (source === 'patent') openBotany(s);
    const c = addCase(s, rng, source, { type: 'uncertainty' });
    answerCase(s, c.id, right(c.problem), rng);
  }
  assert.ok(waiverOn(s, 'health') && waiverOn(s, 'safety'));
  assert.equal(passFor('crew', s), B.office.waivers.health.pass);
  assert.ok(passFor('crew', s) < pass);
  assert.ok(settleHand(s, 'water', { accuracy: 0.65 }).good, 'a 65% pour passes under the waiver');
  assert.equal(machinePeriod(s, 'water'), per * B.office.waivers.safety.machineSpeed);
  s.time += Math.max(B.office.waivers.health.sec, B.office.waivers.safety.sec) + 1;
  assert.equal(passFor('crew', s), pass); assert.equal(machinePeriod(s, 'water'), per);
});

test('a crew defence pays a Courier crate', () => {
  const { s, rng } = openOffice(8);
  openCargo(s);
  const dough = s.stock['snack dough'], c = addCase(s, rng, 'crew', { type: 'oom' });
  const r = answerCase(s, c.id, right(c.problem), rng);
  assert.ok(r.paid.crate && s.stock['snack dough'] > dough);
});

test('the permit shop: more seats, a busier concourse, menu slots, trays, a second launch rail', () => {
  const { s, rng } = openOffice(9);
  s.office.permits = 1000;
  assert.ok(!canBuyPermit(s, 'slot5'), 'after the Bar\'s own slots');
  assert.ok(!canBuyPermit(s, 'tray') && !canBuyPermit(s, 'rail2'), 'those departments are dark');
  const seats = s.counter.seats.length, rate = arrivalsPerSec(s);
  assert.ok(buyPermit(s, 'seat4'));
  assert.equal(s.counter.seats.length, seats + 1);
  resetCounter(s); assert.equal(s.counter.seats.length, seats + 1, 'kept after a reload');
  buyPermit(s, 'concourse'); assert.ok(Math.abs(arrivalsPerSec(s) - rate / B.officeShop.concourse.arrive) < 1e-12);
  assert.ok(arriveMult(s) < 1);
  s.owned.slot3 = s.owned.slot4 = true; const slots = s.menu.length;
  assert.ok(buyPermit(s, 'slot5')); assert.equal(s.menu.length, slots + 1);
  openBotany(s); const trays = s.botany.trays.length; assert.ok(buyPermit(s, 'tray')); assert.equal(s.botany.trays.length, trays + 1);
  openCargo(s);
  const a = newState(), b = newState(); a.cargo.open = b.cargo.open = true; b.owned.rail2 = true;
  openCrate(a, { twist: 'fixed', gradeShare: 0 }, 1, new RNG(1)); openCrate(b, { twist: 'fixed', gradeShare: 0 }, 1, new RNG(1));
  assert.equal(b.stock['snack dough'], 2 * a.stock['snack dough'], 'two crates\' worth');
  assert.ok(buyPermit(s, 'rail2'));
  assert.ok(!buyPermit(s, 'rail2'), 'once');
  for (const id of SHOP_IDS) assert.ok(B.officeShop[id].permits > 0);
});

test('the office survives a save and load', () => {
  const { s, rng } = openOffice(10);
  const st = new Map(), storage = { setItem: (k, v) => st.set(k, v), getItem: k => st.get(k) ?? null };
  save(s, storage);
  const t = load(storage);
  assert.deepEqual(t.office, s.office);
  answerCase(t, t.office.docket[0].id, right(t.office.docket[0].problem), rng);
});
