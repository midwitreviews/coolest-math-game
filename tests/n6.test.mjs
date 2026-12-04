// N6: Nutrient Lab bags (SPEC §5.2), receipts, the Critic and the Precision Scale (SPEC §4.2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../src/balance.js';
import { RNG } from '../src/rng.js';
import { defaultState } from '../src/state.js';
import { xpForLevel } from '../src/systems/jobs.js';
import { startPlanting, answer, answerBag, harvest, hydroState, ensureTrays } from '../src/systems/hydro.js';

const level = (s, job, L) => { s.jobs[job].xp = xpForLevel(L, job); };
const MIN = B.time.MIN;
const farm = () => { const s = defaultState(0); s.hydro.trays = []; ensureTrays(s); s.hydro.trays = s.hydro.trays.map(() => null); s.inv.seed_wheat = 50; return s; };

test('no nutrient bags before the Nutrient Lab; with it, about nutrientChance of plantings get one', () => {
  const s = farm(); const rng = new RNG(21);
  for (let i = 0; i < 30; i++) { startPlanting(s, 0, 'wheat', rng, 0); assert.equal(hydroState(s).trays[0].bag, null); s.hydro.trays[0] = null; s.inv.seed_wheat++; }
  s.unlocks.nutrientLab = true; let n = 0; const N = 600;
  for (let i = 0; i < N; i++) { startPlanting(s, 0, 'wheat', rng, 0); if (hydroState(s).trays[0].bag) n++; s.hydro.trays[0] = null; s.inv.seed_wheat++; }
  assert.ok(Math.abs(n / N - B.hydro.nutrientChance) < 0.07, `${n / N}`);
});
test('a right bag doubles that harvest; a wrong one does nothing; one try only', () => {
  const yieldWith = (right) => {
    const s = farm(); s.unlocks.nutrientLab = true; const rng = new RNG(22);
    let t; do { s.hydro.trays[0] = null; s.inv.seed_wheat++; startPlanting(s, 0, 'wheat', rng, 0); t = hydroState(s).trays[0]; } while (!t.bag);
    answer(s, 0, t.problem.answer, 0);
    const p = hydroState(s).trays[0].bag.problem;
    assert.equal(p.params.mode, 'choice', 'Lv 1: multiple choice');
    const r = answerBag(s, 0, right ? p.answer : (p.answer % 4) + 1, MIN);
    assert.equal(r.ok, right);
    assert.equal(answerBag(s, 0, p.answer, MIN), null, 'one try');
    return harvest(s, 0, rng, 1e9).n;
  };
  const perfect = B.hydro.yieldBands.find(x => x.label === 'perfect').mult, y = B.crops.wheat.yield;
  assert.equal(yieldWith(true), Math.round(y * perfect * B.hydro.nutrientYield));
  assert.equal(yieldWith(false), Math.round(y * perfect));
});
test('from Hydroponics Lv 7 some bags ask for a missing power', () => {
  const s = farm(); s.unlocks.nutrientLab = true; level(s, 'hydro', B.hydro.nutrientExpLevel); const rng = new RNG(23);
  const modes = new Set();
  for (let i = 0; i < 200; i++) { s.hydro.trays[0] = null; s.inv.seed_wheat++; startPlanting(s, 0, 'wheat', rng, 0); const b = hydroState(s).trays[0].bag; if (b) modes.add(b.problem.params.mode); }
  assert.deepEqual([...modes].sort(), ['choice', 'exponent']);
});

import { newCustomer, orderLines, extraProblem, gradeExtra, accept, serve, barState, tickBar, lineText } from '../src/systems/bar.js';
const bar = () => { const s = defaultState(0); level(s, 'bar', 6); level(s, 'hydro', 6); s.unlocks.greenhouse = true;
  for (const id of ['wheat', 'lime', 'berries', 'sugarcane', 'ice', 'liqueur_set']) s.inv[id] = 999; return s; };

test('receipts and the Critic only after the Supply Requisition; the Critic always wants one', () => {
  const s = bar(); const rng = new RNG(31);
  for (let i = 0; i < 300; i++) { const c = newCustomer(s, rng); assert.ok(!c.receipt && !c.unc && c.type !== 'critic'); }
  s.unlocks.receipts = true; s.unlocks.scale = true;
  let receipts = 0, critics = 0, unc = 0;
  for (let i = 0; i < 2000; i++) {
    const c = newCustomer(s, rng);
    if (c.type === 'critic') { critics++; assert.ok(c.receipt); }
    if (c.receipt) receipts++;
    if (c.unc) { unc++; assert.ok(B.recipes[c.id].lines.some(l => l.by === 'mass')); assert.ok(!c.receipt); }
    if (c.type === 'intern') assert.ok(!c.receipt || c.type === 'critic');
  }
  assert.ok(critics > 50 && receipts > critics && unc > 50, `${critics} ${receipts} ${unc}`);
});
test('Precision Scale: mass lines read "m ± δ g"; the uncertainty question uses that line', () => {
  const s = bar(); s.unlocks.scale = true; const rng = new RNG(32);
  const c = { kind: 'drink', id: 'berry_smash', type: 'crew', name: 'X', unc: true };
  const { lines } = orderLines(s, c, rng);
  const m = lines.find(l => l.p.type === 'density');
  assert.ok(m.p.params.massUnc > 0); assert.match(lineText(m), /± \d+ g/);
  const p = extraProblem(s, { ...c, lines }, rng);
  assert.equal(p.type, 'uncertainty'); assert.ok(Math.abs(p.answer - 100 * m.p.params.massUnc / m.p.params.mass) < 1e-12);
  assert.ok(gradeExtra(p, String(p.answer))); assert.ok(gradeExtra(p, String(Number(p.answer.toPrecision(1)))));
  assert.ok(!gradeExtra(p, String(p.answer * 2)));
});
test('a right receipt pays ×receiptPay (the Critic ×2); a right uncertainty doubles the tip; the receipt time is not timed', () => {
  const run = (c, ok) => {
    const s = bar(); s.unlocks.receipts = true; s.unlocks.scale = true; const rng = new RNG(33);
    tickBar(s, rng); barState(s).seats[0] = c; accept(s, 0, rng, 0);
    const o = barState(s).order; o.lines.forEach(l => { l.poured = l.p.answer; }); o.cur = o.lines.length; o.pouredAt = 1000;
    const p = extraProblem(s, o, rng);
    return serve(s, 1, true, rng, 1000 + 1e6, ok == null ? null : { ok, problem: p, given: '' });
  };
  const crew = { kind: 'drink', id: 'wheat_beer', type: 'crew', name: 'A', receipt: true };
  const plain = run(crew, null), right = run(crew, true), wrong = run(crew, false);
  assert.ok(Math.abs(right.pay - plain.pay * B.bar.receiptPay) < 1e-9); assert.ok(Math.abs(wrong.pay - plain.pay) < 1e-9);
  assert.equal(right.sec, 1, 'tip timed to the end of the pour');
  const critic = { ...crew, type: 'critic' };
  assert.ok(Math.abs(run(critic, true).pay - run(critic, null).pay * B.bar.types.critic.receiptPay) < 1e-9);
  const u = { kind: 'drink', id: 'berry_smash', type: 'crew', name: 'B', unc: true };
  assert.ok(Math.abs(run(u, true).tip - run(u, null).tip * B.bar.uncTipMult) < 1e-9);
});
test('receipt answers are graded on value AND sig figs', () => {
  const s = bar(); const rng = new RNG(34);
  for (let i = 0; i < 50; i++) {
    const o = { kind: 'drink', receipt: true, lines: [{ poured: rng.float(10, 90), name: 'a' }, { poured: rng.float(10, 90), name: 'b' }] };
    const p = extraProblem(s, o, rng);
    assert.ok(gradeExtra(p, p.answerStr));
    if (p.answerStr.includes('.')) assert.ok(!gradeExtra(p, p.answerStr + '0'), 'extra digit');
  }
});
