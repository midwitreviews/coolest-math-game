// Pod Courier (SPEC §6.1–6.2): Cruise, Burn-Flip-Brake, Route Audit, Telemetry, Drop Pods.
import { h, mount, btn } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem, difficulty, pending, clearPending } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { generate } from '../problems/registry.js';
import { gradeMinigame } from '../systems/grading.js';
import { recordSolve } from '../systems/mastery.js';
import { addXp } from '../systems/jobs.js';
import { add, remove, addMoney } from '../systems/inventory.js';
import { gearBonus } from '../systems/stats.js';
import { manualMult } from '../systems/modifiers.js';
import { conceptBuff } from '../systems/buffs.js';
import { fmtMoney, fmtNum, pct, fmtSI } from '../format.js';
import { masteryPanel } from '../ui/widgets.js';
import { answerBox } from '../ui/problem.js';
import { maybeConcept } from '../ui/concept.js';
import { openManualModal } from '../ui/boss.js';
import { roundSig } from '../rng.js';

const MODES = {
  A: { name: 'A: Cruise', type: 'const-velocity', unlock: null },
  B: { name: 'B: Burn-Flip-Brake', type: 'kinematics', unlock: 'podB' },
  C: { name: 'C: Route Audit', type: 'avg-velocity', unlock: 'podC' },
  D: { name: 'D: Telemetry', type: 'inst-velocity', unlock: 'podD' },
  drop: { name: 'Drop Pods', type: 'free-fall', unlock: 'dropPods' },
};
const LOCK = { podB: 'Defeat 3.1', podC: 'Defeat 3.1', podD: 'Defeat 3.2', dropPods: 'Defeat 3.5' };
export function engine(s) { return B.engines[s.pod.engine]; }
export function installEngine(s, id) {
  if (!remove(s, id, 1)) return false;
  const prev = s.pod.engine; s.pod.engine = id;
  if (prev && prev !== 'engine_mk1') add(s, prev, 1, { silent: true });
  return true;
}

export const podView = {
  render(root) {
    const s0 = G.state;
    let mode = s0.pod.mode && (!MODES[s0.pod.mode].unlock || s0.unlocks[MODES[s0.pod.mode].unlock]) ? s0.pod.mode : 'A';
    let problem = null, shownAt = 0, result = null, anim = null, raf = 0;
    const body = h('div');
    root.append(viewTitle('courier', '🛰️ Pod Courier', h('span.small.dim', 'Supply · const-velocity, kinematics, avg-velocity, inst-velocity, free-fall')), body);
    const canvas = h('canvas.game', { width: 640, height: 170 });
    const vt = h('canvas.game', { width: 320, height: 150, style: { maxWidth: '320px' } });

    function newProblem() {
      ({ problem, shownAt } = pending('pod:' + mode, () => { rollProblem(); return { problem, shownAt: now() }; }, G.state.pod.engine));
      setProblem(problem); result = null;
    }
    function rollProblem() {
      const s = G.state, e = engine(s), diff = difficulty('courier');
      if (mode === 'A') problem = generate('const-velocity', G.rng, diff, { v: e.v, variant: diff >= 3 ? 'km' : 'm' });
      else if (mode === 'B') {
        if (G.rng.chance(0.3)) problem = generate('kinematics', G.rng, 2, { variant: 'brake', a: e.a, v0: roundSig(e.v * G.rng.float(0.3, 1), 2) });
        else problem = generate('kinematics', G.rng, 2, { variant: 'flip', a: e.a, d: roundSig(e.a * G.rng.float(25, 900), 2) });
      } else if (mode === 'C') problem = generate('avg-velocity', G.rng, diff);
      else if (mode === 'D') problem = generate('inst-velocity', G.rng, diff);
      else problem = generate('free-fall', G.rng, Math.max(2, diff), { variant: 'delay' });
    }
    function submit(v) {
      const s = G.state;
      const p = problem;
      const g = gradeMinigame(p, v);
      if (!g.valid) return;
      clearPending('pod:' + mode);
      recordSolve(s, p.type, g.accuracy, (now() - shownAt) / 1000, now());
      const mm = manualMult(s, p.type);
      const tier = engine(s).tier;
      const base = { A: B.pod.payA, B: B.pod.payB, C: B.pod.payC, D: B.pod.payD, drop: B.pod.payDrop }[mode];
      const pay = base * g.accuracy * B.pod.engineTierPay[tier - 1] * (1 + gearBonus(s, 'courierPay') + gearBonus(s, 'podPay')) * mm.reward * (1 + conceptBuff(s, 'courier', now()));
      addMoney(s, pay);
      addXp(s, 'courier', Math.round(B.pod.xp[mode] * (0.25 + 0.75 * g.accuracy) * mm.xp));
      const crate = g.accuracy > 0 && G.rng.chance(mode === 'drop' ? B.pod.dropCrateChance : B.pod.crateChance);
      if (crate) add(s, 'salvage_crate', 1, { log: true });
      result = { g, pay, crate, p, input: g.value };
      markDirty('inv', 'stats', 'side'); save();
      startAnim(p, g.value);
      const keep = result; newProblem(); result = keep;
      draw();
      maybeConcept('courier');
    }
    // ---- animation ----
    function startAnim(p, input) {
      cancelAnimationFrame(raf);
      const e = engine(G.state);
      if (mode === 'A') { const d = p.params.dUnit === 'km' ? p.params.dist * 1000 : p.params.dist; anim = { kind: 'A', d, v: e.v, T: Math.max(0, input), x: e.v * Math.max(0, input) }; }
      else if (mode === 'B' && p.params.variant === 'flip') { anim = { kind: 'flip', d: p.params.d, a: p.params.a, tf: Math.max(0, input), x: p.params.a * input * input }; }
      else if (mode === 'B') { const need = p.answer, start = Math.max(0, input); anim = { kind: 'brake', v0: p.params.v0, a: p.params.a, d: need * 1.25, startAt: need * 1.25 - start, stopAt: need * 1.25 - start + need }; }
      else if (mode === 'drop') { const tf = p.params.T - p.answer; anim = { kind: 'drop', T: p.params.T, delay: Math.max(0, input), tf }; }
      else { anim = null; return; }
      anim.t0 = performance.now();
      const loop = () => { drawTrack(); if (performance.now() - anim.t0 < B.pod.animMs + 400) raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    }
    function drawTrack() {
      const k = canvas.getContext('2d'), W = 640, H = 170;
      k.fillStyle = '#050318'; k.fillRect(0, 0, W, H);
      k.font = 'bold 14px Verdana, sans-serif';
      if (!anim) { k.fillStyle = '#a0a6e0'; k.fillText('Submit an answer to launch.', 20, 80); return; }
      const f = Math.min(1, (performance.now() - anim.t0) / B.pod.animMs);
      if (anim.kind === 'drop') {
        // vertical-ish: target moves along the ground, pod drops after delay
        const tNow = f * (anim.delay + anim.tf);
        const gx = x => 40 + (x / anim.T) * 540;
        k.strokeStyle = '#6a7cff'; k.beginPath(); k.moveTo(20, 150); k.lineTo(620, 150); k.stroke();
        k.fillStyle = '#6dff4a'; k.fillRect(gx(Math.min(tNow, anim.T * 1.2)) - 6, 144, 12, 6); k.fillText('target', gx(Math.min(tNow, anim.T * 1.2)) - 14, 140);
        k.fillStyle = '#a0a6e0'; k.fillText(`orbit · release at t = ${fmtNum(anim.delay, 4)} s · fall ${fmtNum(anim.tf, 4)} s · target overhead at T = ${anim.T} s`, 20, 14);
        const released = tNow > anim.delay, fallF = released ? Math.min(1, (tNow - anim.delay) / anim.tf) : 0;
        const podX = gx(anim.T);
        k.fillStyle = '#ffb21f'; k.beginPath(); k.arc(podX, 30 + fallF * fallF * 115, 6, 0, 7); k.fill();
        return;
      }
      const d = anim.d, xs = x => 30 + (x / d) * 500;
      k.strokeStyle = '#6a7cff'; k.beginPath(); k.moveTo(20, 110); k.lineTo(620, 110); k.stroke();
      for (let i = 0; i <= 10; i += 2) { const x = d * i / 10 * 1.15; if (xs(x) > 630) break; k.fillStyle = '#a0a6e0'; k.fillRect(xs(x), 110, 1, 6); k.fillText(fmtSI(x, 'm', 3), xs(x) - 12, 128); }
      k.fillStyle = '#6dff4a'; k.fillRect(xs(d) - 2, 80, 4, 30); k.fillText('DOCK', xs(d) - 12, 76);
      let x;
      if (anim.kind === 'A') x = anim.x * f;
      else if (anim.kind === 'flip') { const T = 2 * anim.tf * f, tf = anim.tf, a = anim.a; x = T <= tf ? 0.5 * a * T * T : 0.5 * a * tf * tf + a * tf * (T - tf) - 0.5 * a * (T - tf) ** 2; }
      else { // brake: cruise at v0 from x=0, start braking at startAt
        const tot = anim.startAt / anim.v0 + anim.v0 / anim.a, T = tot * f;
        const tb = anim.startAt / anim.v0;
        x = T <= tb ? anim.v0 * T : anim.startAt + anim.v0 * (T - tb) - 0.5 * anim.a * (T - tb) ** 2;
        k.fillStyle = '#ff4d6d'; k.fillRect(xs(Math.max(0, anim.startAt)), 100, 2, 10); k.fillText('brake', xs(Math.max(0, anim.startAt)) - 12, 96);
      }
      k.fillStyle = '#ffb21f'; k.beginPath(); k.moveTo(xs(x) + 8, 104); k.lineTo(xs(x) - 8, 98); k.lineTo(xs(x) - 8, 110); k.fill();
      k.fillStyle = '#ffffff'; k.fillText(`x = ${fmtSI(x, 'm', 4)}`, 20, 14);
      if (f >= 1 && anim.kind === 'flip') drawVT();
    }
    function drawVT() {
      const k = vt.getContext('2d'), W = 320, H = 150;
      k.fillStyle = '#050318'; k.fillRect(0, 0, W, H);
      const a = anim.a, tf = anim.tf, ideal = Math.sqrt(anim.d / a);
      const Tm = 2 * Math.max(tf, ideal) * 1.1, Vm = a * Math.max(tf, ideal) * 1.15;
      const X = t => 30 + t / Tm * 280, Y = v => 130 - v / Vm * 115;
      k.strokeStyle = '#6a7cff'; k.beginPath(); k.moveTo(30, 10); k.lineTo(30, 130); k.lineTo(310, 130); k.stroke();
      k.fillStyle = '#c3caff'; k.font = 'bold 14px Verdana, sans-serif'; k.fillText('v', 18, 16); k.fillText('t', 300, 144);
      k.setLineDash([4, 3]); k.strokeStyle = '#6dff4a'; k.beginPath(); k.moveTo(X(0), Y(0)); k.lineTo(X(ideal), Y(a * ideal)); k.lineTo(X(2 * ideal), Y(0)); k.stroke();
      k.setLineDash([]); k.strokeStyle = '#ffb21f'; k.beginPath(); k.moveTo(X(0), Y(0)); k.lineTo(X(tf), Y(a * tf)); k.lineTo(X(2 * tf), Y(0)); k.stroke();
      k.fillStyle = '#ffb21f'; k.fillText('yours', 230, 20); k.fillStyle = '#6dff4a'; k.fillText('ideal', 230, 34);
      k.fillStyle = '#c3caff'; k.fillText('area under v–t = distance', 40, 146);
    }
    function draw() {
      const s = G.state, e = engine(s);
      const engines = ['engine_mk2', 'engine_mk3'].filter(id => (s.inv[id] ?? 0) > 0);
      const modeBtns = Object.entries(MODES).map(([k, m]) => {
        const ok = !m.unlock || s.unlocks[m.unlock];
        return btn(ok ? m.name : `🔒 ${m.name}`, () => { mode = k; s.pod.mode = k; newProblem(); anim = null; draw(); }, mode === k ? 'small primary' : 'small', { disabled: !ok, title: ok ? '' : LOCK[m.unlock], 'data-mode': k });
      });
      const ab = answerBox(problem, submit, { label: mode === 'C' || mode === 'D' ? 'Submit' : 'Launch' });
      const r = result;
      const ansStr = r ? `${fmtNum(r.p.answer, 4)} ${r.p.unit}` : '';
      mount(body,
        h('div.panel', h('div.row', h('b', `Engine: ${itemDef(s.pod.engine).name}`), h('span.small.dim', `v = ${e.v} m/s, a = ${e.a} m/s² · pay ×${B.pod.engineTierPay[e.tier - 1]}`),
          engines.map(id => btn(`Install ${itemDef(id).name}`, () => { installEngine(s, id); markDirty('inv'); save(); newProblem(); draw(); }, 'small good'))),
          h('div.small.dim', 'Mk II opens the Ice Ring and Mk III the Deep Field in Point Defense. Engines are built at the Fabricator.')),
        h('div.panel', h('div.row', modeBtns, btn('📚 Manual', () => openManualModal(MODES[mode].type), 'small')),
          h('div.prompt', problem.prompt), ab,
          r ? h('div.result' + (r.g.accuracy >= 0.7 ? '.good' : '.bad'), `Last run: accuracy ${pct(r.g.accuracy)} (you: ${fmtNum(r.input, 5)}, correct: ${ansStr}). Paid ${fmtMoney(r.pay)}.`, r.crate ? ' +1 📦 salvage crate.' : '',
            h('details', h('summary.small', 'Worked solution'), h('ol.steps', r.p.steps.map(x => h('li', x))))) : null,
          ['A', 'B', 'drop'].includes(mode) ? canvas : null,
          mode === 'B' && anim?.kind === 'flip' ? h('div', h('div.small.dim', 'Velocity–time after the run:'), vt) : null),
        masteryPanel([MODES[mode].type], 'courier'));
      drawTrack();
      ab.focus();
    }
    newProblem(); draw();
    return {
      destroy() { cancelAnimationFrame(raf); },
      autoplay() { submit(String(problem.answer)); return true; },
    };
  },
};
