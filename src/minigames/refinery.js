// Refinery (SPEC §4.5): timed queue, optional Precision Pour, exotic matter absorb.
import { h, mount, btn, bar } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem, pending as keep, clearPending } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { queueRefine, refineryMs } from '../systems/factory.js';
import { has } from '../systems/inventory.js';
import { generate } from '../problems/registry.js';
import { gradeMinigame } from '../systems/grading.js';
import { recordSolve } from '../systems/mastery.js';
import { gearBonus } from '../systems/stats.js';
import { useItem } from '../systems/use.js';
import { fmtTime, pct, fmtNum } from '../format.js';
import { masteryPanel } from '../ui/widgets.js';
import { answerBox } from '../ui/problem.js';
import { toast } from '../ui/modal.js';
import { maybeConcept } from '../ui/concept.js';
import { roundSig } from '../rng.js';

export const refineryView = {
  render(root) {
    let pour = null, msg = null;
    const body = h('div');
    root.append(viewTitle('refinery', '🔥 Refinery', h('span.small.dim', 'Engineering · density (Precision Pour)')), body);
    function startPour(key) {
      const r = B.refinery.recipes[key];
      pour = keep('pour:' + key, () => {
        const p = generate('density', G.rng, 2, { mode: 'v2m', substance: { name: r.label, rho: r.rho }, rhoUnit: 'g/cm³', volUnit: 'cm³', massUnit: 'g',
          volume: roundSig(G.rng.float(50, 800), 2) });
        p.tol = B.refinery.pourTol;
        return { key, p, at: now() };
      }); setProblem(pour.p); draw();
    }
    function submitPour(v) {
      const s = G.state, { key, p, at } = pour;
      const g = gradeMinigame(p, v);
      clearPending('pour:' + key);
      recordSolve(s, 'density', g.accuracy, (now() - at) / 1000, now());
      const dbl = g.accuracy >= B.refinery.pourDoubleAt;
      const extra = g.perfect && gearBonus(s, 'pourIngot') ? gearBonus(s, 'pourIngot') : 0;
      if (queueRefine(s, key, dbl ? 2 : 1, extra, now())) {
        msg = h('div.result' + (dbl ? '.good' : '.bad'), `Pour accuracy ${pct(g.accuracy)} (correct: ${fmtNum(p.answer, 4)} g). ${dbl ? 'Output doubled!' : 'Normal output.'}${extra ? ' Golden Jigger: +1 ingot.' : ''}`);
      } else msg = h('div.result.bad', 'Not enough ore.');
      pour = null; setProblem(null); markDirty('inv'); save(); draw();
      maybeConcept('refinery');
    }
    function draw() {
      const s = G.state, t = now();
      const q = s.refinery.queue;
      const rows = Object.entries(B.refinery.recipes).map(([k, r]) => {
        const ok = has(s, r.input, r.inQty);
        return h('tr', h('td', `${r.inQty} ${itemDef(r.input).icon} ${itemDef(r.input).name}`), h('td.dim', `(have ${s.inv[r.input] ?? 0})`),
          h('td', `→ ${r.outQty} ${itemDef(r.output).icon} ${itemDef(r.output).name}`), h('td.small.dim', fmtTime(refineryMs(s, k))),
          h('td', btn('Queue', () => { if (queueRefine(s, k, 1, 0, now())) { markDirty('inv'); save(); draw(); } }, 'small', { disabled: !ok }), ' ',
            btn('Precision Pour', () => startPour(k), 'small primary', { disabled: !ok, 'data-pour': k })));
      });
      const qEl = q.length ? q.map((j, i) => { const r = B.refinery.recipes[j.key]; const dur = j.endAt - j.startAt;
        return h('div.row', h('span.small', `${i + 1}. ${j.outQty} ${itemDef(r.output).name}`), h('div', { style: { flex: 1 } }, bar(t < j.startAt ? 0 : (t - j.startAt) / dur, t < j.startAt ? 'queued' : fmtTime(j.endAt - t), 'time'))); })
        : h('p.dim.small', 'Queue empty.');
      const ex = s.inv.exotic_matter ?? 0;
      mount(body,
        pour ? h('div.panel', h('h3', 'Precision Pour'), h('div.prompt', pour.p.prompt), answerBox(pour.p, submitPour, { label: 'Pour' }),
          h('div.small.dim', `Accuracy ≥ ${pct(B.refinery.pourDoubleAt)} (within ${B.refinery.pourTol * 100 * (1 - B.refinery.pourDoubleAt)}%) doubles this batch.`), btn('Cancel', () => { pour = null; draw(); }, 'small')) : null,
        msg,
        h('div.panel', h('h3', 'Recipes'), h('table.t', rows), gearBonus(s, 'refinerySpeed') ? h('p.small.good', `Hard Hat: +${gearBonus(s, 'refinerySpeed') * 100}% speed.`) : null),
        h('div.panel', h('h3', 'Queue'), qEl),
        h('div.panel', h('h3', '🔮 Exotic matter'), h('p.small', `Absorb for +${B.stats.exoticMassEach} kg permanent Mass each (no cap). Total absorbed: ${s.permMass.exotic} kg.`),
          btn(`Absorb (${ex})`, () => { const r = useItem(s, 'exotic_matter', G.rng, now()); toast(r.msg); markDirty('inv', 'stats'); save(); draw(); }, 'good', { disabled: !ex })),
        masteryPanel(['density'], 'refinery'));
      if (pour) body.querySelector('input.ans')?.focus();
    }
    draw();
    return {
      tick() { if (!pour) draw(); },
      refresh() { if (!pour) draw(); },
      autoplay() {
        const k = Object.keys(B.refinery.recipes).find(k => has(G.state, B.refinery.recipes[k].input, B.refinery.recipes[k].inQty));
        if (!k) return false; startPour(k); submitPour(String(pour.p.answer)); return true;
      },
    };
  },
};
