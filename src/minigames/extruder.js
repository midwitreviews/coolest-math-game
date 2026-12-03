// Snack Extruder (SPEC §4.2): orders in in/ft/yd/m/mm, hold to extrude along a cm ruler.
import { h, mount, btn } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem, difficulty } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { has, remove, add } from '../systems/inventory.js';
import { generate } from '../problems/registry.js';
import { gradeMinigame } from '../systems/grading.js';
import { recordSolve } from '../systems/mastery.js';
import { addXp } from '../systems/jobs.js';
import { manualMult, ch1TolMult } from '../systems/modifiers.js';
import { conceptBuff } from '../systems/buffs.js';
import { foodMassOf } from '../systems/use.js';
import { pct, fmtNum } from '../format.js';
import { masteryPanel } from '../ui/widgets.js';
import { maybeConcept } from '../ui/concept.js';
import { openManualModal } from '../ui/boss.js';

const SNACKS = ['pretzel', 'hotdog', 'sandwich', 'sub', 'gravmelon_tart'];
function needs(snack) {
  const sn = B.snacks[snack];
  const r = { wheat: 1 };
  if (sn.meat) r.synthmeat = 1;
  if (sn.needs) r[sn.needs] = 1;
  return r;
}
function available(s, snack) { return snack !== 'gravmelon_tart' || !!s.unlocks.advancedCrops; }
const okIngr = (s, snack) => Object.entries(needs(snack)).every(([i, n]) => has(s, i, n));

export const extruderView = {
  render(root) {
    let mode = 'menu', snack = null, problem = null, length = 0, holding = false, holdStart = 0, lastT = 0, raf = 0, startedAt = 0, result = null;
    const body = h('div');
    root.append(viewTitle('kitchen', '🌭 Snack Extruder', h('span.small.dim', 'Service · unit-length')), body);
    function start(sn) {
      const s = G.state;
      if (!okIngr(s, sn)) return;
      for (const [i, n] of Object.entries(needs(sn))) remove(s, i, n);
      snack = sn; length = 0; result = null; mode = 'extrude'; startedAt = now();
      const [lo, hi] = B.snacks[sn].cm;
      problem = generate('unit-length', G.rng, difficulty('kitchen'), { targetCm: G.rng.float(lo, hi) });
      problem.tol = B.extruder.tol;
      setProblem(problem); markDirty('inv'); draw();
    }
    function serve() {
      stopHold();
      const s = G.state;
      const secs = (now() - startedAt) / 1000;
      const g = gradeMinigame(problem, String(length), ch1TolMult(s));
      recordSolve(s, 'unit-length', g.accuracy, secs, now());
      const mm = manualMult(s, 'unit-length');
      const q = Math.round(g.accuracy * Math.min(1, mm.reward * 5) / B.extruder.qualityStep) * B.extruder.qualityStep;
      let item = null;
      if (g.accuracy >= B.extruder.yieldQuality) {
        item = `food_${snack}@${+q.toFixed(2)}`;
        add(s, item, 1);
        if (conceptBuff(s, 'kitchen', now()) && G.rng.chance(conceptBuff(s, 'kitchen', now()))) add(s, item, 1);
      }
      addXp(s, 'kitchen', Math.round(B.extruder.xpPerSnack * g.accuracy * (1 + 0.5 * (difficulty('kitchen') - 1)) * mm.xp));
      result = { g, item }; mode = 'result'; setProblem(null);
      markDirty('inv', 'stats', 'side'); save(); draw();
      maybeConcept('kitchen');
    }
    function startHold() {
      if (mode !== 'extrude' || holding) return;
      holding = true; holdStart = lastT = performance.now();
      const loop = t => {
        if (!holding) return;
        const v = B.extruder.startSpeed + B.extruder.accel * (t - holdStart) / 1000;
        length = Math.min(B.extruder.rulerMaxCm, length + v * (t - lastT) / 1000);
        lastT = t; upd(); raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop); hb?.classList.add('held');
    }
    function stopHold() { holding = false; cancelAnimationFrame(raf); hb?.classList.remove('held'); }
    let snackEl, readEl, hb;
    function upd() { if (snackEl) { snackEl.style.width = (length / B.extruder.rulerMaxCm * 100) + '%'; readEl.textContent = `${length.toFixed(1)} cm`; } }
    const kd = e => {
      if (mode !== 'extrude' || e.target.tagName === 'INPUT' || document.querySelector('.modal-back')) return;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) startHold(); }
      else if (e.key === 'Enter') { e.preventDefault(); serve(); }
      else if (e.key === 'Backspace') { e.preventDefault(); length = 0; upd(); }
    };
    const ku = e => { if (e.code === 'Space') stopHold(); };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    function ruler() {
      const ticks = [];
      for (let c = 0; c <= B.extruder.rulerMaxCm; c += 5) ticks.push(h('div.rt', { style: { left: (c / B.extruder.rulerMaxCm * 100) + '%', height: c % 10 === 0 ? '14px' : '7px' } }, c % 10 === 0 ? h('span', c) : null));
      snackEl = h('div.snack');
      return h('div.ruler', snackEl, ticks);
    }
    function draw() {
      const s = G.state;
      snackEl = null;
      if (mode === 'menu') {
        const rows = SNACKS.filter(sn => available(s, sn)).map(sn => {
          const d = itemDef('food_' + sn), req = needs(sn);
          return h('tr', h('td', `${d.icon} ${d.name}`), h('td.small', Object.keys(req).map(i => h('span', { cls: has(s, i) ? '' : 'bad' }, `${itemDef(i).icon}${s.inv[i] ?? 0} `))),
            h('td.small.dim', `${B.snacks[sn].mass} kg Mass at 100%`),
            h('td', btn('Take order', () => start(sn), 'small primary', { disabled: !okIngr(s, sn), 'data-snack': sn })));
        });
        mount(body, h('div.panel', h('h3', 'Orders'), h('p.small.dim', `Wheat (from Hydroponics) is turned into dough automatically. Synthmeat: Cargo Shop. Food Mass: ${s.permMass.food.toFixed(2)} / ${B.stats.foodMassCap} kg.`),
          h('table.t', rows)), masteryPanel(['unit-length'], 'kitchen'));
      } else if (mode === 'extrude') {
        readEl = h('div', { style: { fontSize: '18px' } });
        hb = h('button.btn.hold', 'EXTRUDE (hold)');
        hb.addEventListener('pointerdown', e => { e.preventDefault(); hb.setPointerCapture?.(e.pointerId); startHold(); });
        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) hb.addEventListener(ev, stopHold);
        mount(body, h('div.panel', h('div.order-card', h('b', `Order: a ${problem.display} ${itemDef('food_' + snack).name.toLowerCase()}`)),
          h('p.small.dim', 'The ruler is in centimetres. Extrusion speeds up the longer you hold.'),
          ruler(), readEl,
          h('div.row', hb, btn('Serve (Enter)', serve, 'good'), btn('Scrap & restart (⌫)', () => { length = 0; upd(); }, 'small'), btn('📚 Manual', () => openManualModal('unit-length'), 'small')),
          h('div.small.dim', h('span.kbd', 'Space'), ' extrude · ', h('span.kbd', 'Enter'), ' serve')));
        upd();
      } else {
        const r = result;
        mount(body, h('div.panel', h('h3', `Accuracy ${pct(r.g.accuracy)}${r.g.perfect ? ' — PERFECT!' : ''}`),
          h('p', `Ordered ${problem.display} = ${fmtNum(problem.answer, 4)} cm. You made ${length.toFixed(1)} cm.`),
          h('p', r.item ? `+1 ${itemDef(r.item).icon} ${itemDef(r.item).name} (eat for +${foodMassOf(s, r.item).toFixed(3)} kg permanent Mass).` : 'Too far off: scrapped.'),
          h('ol.steps', problem.steps.map(x => h('li', x))),
          h('div.row', btn('Same again', () => okIngr(s, snack) ? start(snack) : (mode = 'menu', draw()), 'primary', { disabled: !okIngr(s, snack) }), btn('Back to orders', () => { mode = 'menu'; draw(); }))),
          masteryPanel(['unit-length'], 'kitchen'));
      }
    }
    draw();
    return {
      destroy() { stopHold(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); },
      refresh() { if (mode === 'menu') draw(); },
      autoplay() {
        if (mode !== 'extrude') { const sn = SNACKS.find(x => available(G.state, x) && okIngr(G.state, x)); if (!sn) return false; start(sn); }
        length = problem.answer; serve(); return result;
      },
    };
  },
};
