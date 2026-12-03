// Snack Extruder (SPEC §4.2): orders in in/ft/yd/m/mm, hold to extrude along a cm ruler.
import { h, mount, btn } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem, difficulty, pending, clearPending } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { addMoney } from '../systems/inventory.js';
import { makeSnackOrder } from '../systems/snacks.js';
import { gearBonus } from '../systems/stats.js';
import { gradeMinigame } from '../systems/grading.js';
import { recordSolve } from '../systems/mastery.js';
import { addXp } from '../systems/jobs.js';
import { manualMult, ch1TolMult } from '../systems/modifiers.js';
import { conceptBuff } from '../systems/buffs.js';
import { pct, fmtNum, fmtMoney } from '../format.js';
import { masteryPanel } from '../ui/widgets.js';
import { maybeConcept } from '../ui/concept.js';
import { openManualModal } from '../ui/boss.js';
import { unitsButton } from '../ui/units.js';

export const extruderView = {
  render(root) {
    // The current order is stored in the save until served (no rerolling by reloading).
    let order = null, length = 0, holding = false, holdStart = 0, lastT = 0, raf = 0, result = null;
    const body = h('div');
    root.append(viewTitle('kitchen', '🌭 Snack Extruder', h('span.small.dim', 'Service · unit-length')), body);
    function load() { order = pending('kitchen', () => makeSnackOrder(G.state, G.rng, now())); length = 0; setProblem(order.problem); }
    function nextOrder() { result = null; load(); draw(); }
    function serve() {
      stopHold();
      const s = G.state, problem = order.problem;
      const secs = (now() - order.startedAt) / 1000;
      const g = gradeMinigame(problem, String(length), ch1TolMult(s));
      recordSolve(s, 'unit-length', g.accuracy, secs, now());
      const mm = manualMult(s, 'unit-length');
      const price = B.snacks[order.snack].price * (1 + gearBonus(s, 'kitchenPay')) * mm.reward * (1 + conceptBuff(s, 'kitchen', now()));
      const pay = price * g.accuracy, tip = g.accuracy >= B.extruder.tipQuality ? price * B.extruder.tipFrac : 0;
      addMoney(s, pay + tip);
      addXp(s, 'kitchen', Math.round(B.extruder.xpPerSnack * g.accuracy * (1 + 0.5 * (difficulty('kitchen') - 1)) * mm.xp));
      result = { g, pay, tip, order, length };
      clearPending('kitchen'); order = null; setProblem(null);
      markDirty('inv', 'stats', 'side'); save(); draw();
      maybeConcept('kitchen');
    }
    function startHold() {
      if (!order || holding) return;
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
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName) || document.querySelector('.modal-back')) return;
      if (!order) { if (e.key === 'Enter' && result) { e.preventDefault(); nextOrder(); } return; }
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
      snackEl = null;
      if (order) {
        const d = itemDef('food_' + order.snack);
        readEl = h('div.readout');
        hb = h('button.btn.hold', 'EXTRUDE (hold)');
        hb.addEventListener('pointerdown', e => { e.preventDefault(); hb.setPointerCapture?.(e.pointerId); startHold(); });
        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) hb.addEventListener(ev, stopHold);
        mount(body, h('div.panel', h('div.order-card', h('div.small.dim', `Order from ${order.customer}:`), h('b', `${d.icon} a ${order.problem.display} ${d.name.toLowerCase()}`)),
          h('p.small.dim', 'The ruler is in centimetres. Extrusion speeds up the longer you hold.'),
          ruler(), readEl,
          h('div.row', hb, btn('Serve (Enter)', serve, 'good'), btn('Scrap & restart (⌫)', () => { length = 0; upd(); }, 'small'), btn('📚 Manual', () => openManualModal('unit-length'), 'small'), unitsButton(order.problem)),
          h('div.small.dim', h('span.kbd', 'Space'), ' extrude · ', h('span.kbd', 'Enter'), ' serve')),
          masteryPanel(['unit-length'], 'kitchen'));
        upd();
      } else {
        const r = result, p = r.order.problem, d = itemDef('food_' + r.order.snack);
        mount(body, h('div.panel', h('h3', `${d.icon} ${d.name} for ${r.order.customer}: accuracy ${pct(r.g.accuracy)}${r.g.perfect ? ' — PERFECT!' : ''}`),
          h('p', `Ordered ${p.display} = ${fmtNum(p.answer, 4)} cm. You made ${r.length.toFixed(1)} cm.`),
          h('p', `Paid ${fmtMoney(r.pay)}${r.tip ? ` + tip ${fmtMoney(r.tip)}` : ''}.`),
          h('ol.steps', p.steps.map(x => h('li', x))),
          h('div.row', btn('Next customer (Enter)', nextOrder, 'primary'))),
          masteryPanel(['unit-length'], 'kitchen'));
      }
    }
    load(); draw();
    return {
      destroy() { stopHold(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); },
      autoplay() {
        if (!order) nextOrder();
        length = order.problem.answer; serve(); return result;
      },
    };
  },
};
