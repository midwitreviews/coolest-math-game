// Bar minigame (SPEC §4.1): orders in mixed units, hold-to-pour into an mL gauge.
import { h, mount, btn, bar } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem, difficulty } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { DRINKS, DENSE, ING_NAME } from '../content/drinks.js';
import { itemDef } from '../content/items.js';
import { drinkUnlocked, drinkLockText, drinkIngredients } from '../systems/bar.js';
import { hasAll, removeAll, add, addMoney } from '../systems/inventory.js';
import { generate } from '../problems/registry.js';
import { gradeMinigame } from '../systems/grading.js';
import { recordSolve } from '../systems/mastery.js';
import { addXp } from '../systems/jobs.js';
import { manualMult, ch1TolMult } from '../systems/modifiers.js';
import { gearBonus } from '../systems/stats.js';
import { conceptBuff } from '../systems/buffs.js';
import { fmtMoney, fmtNum, pct } from '../format.js';
import { masteryPanel } from '../ui/widgets.js';
import { maybeConcept } from '../ui/concept.js';
import { emit } from '../events.js';
import { openManualModal } from '../ui/boss.js';

export function barTolMult(s) { return (1 + gearBonus(s, 'barTol')) * ch1TolMult(s); }

function makeOrder(d) {
  const diff = difficulty('bar');
  return d.ings.map(ing => {
    const [lo, hi] = B.barIngredients[ing];
    const target = G.rng.float(lo, hi);
    let p;
    if (DENSE[ing] && diff >= 1) {
      const rhoUnit = diff === 1 ? 'g/mL' : diff === 2 ? G.rng.pick(['g/mL', 'g/cm³']) : G.rng.pick(['g/cm³', 'kg/m³']);
      p = generate('density', G.rng, diff, { mode: 'm2v', substance: DENSE[ing], rhoUnit, massUnit: 'g', volUnit: 'mL', targetVolML: target });
      p.display = `${p.params.mass} g ${ING_NAME[ing]} (ρ = ${p.params.rho} ${p.params.rhoUnit})`;
    } else {
      p = generate('unit-volume', G.rng, diff, { targetML: target });
      p.display = `${p.params.value} ${p.params.from} ${ING_NAME[ing]}`;
    }
    p.tol = B.bar.tol;
    return { ing, p, poured: 0, secs: 0, grade: null };
  });
}

export const barView = {
  render(root) {
    let mode = 'menu', drink = null, order = null, cur = 0, startedAt = 0, holding = null, lastT = 0, raf = 0, result = null;
    const body = h('div');
    root.append(viewTitle('bar', '🍸 Bar', h('span.small.dim', 'Service · unit-volume, density')), body);

    function startOrder(d) {
      const s = G.state;
      if (!removeAll(s, drinkIngredients(d))) return;
      drink = d; order = makeOrder(d); cur = 0; mode = 'pour'; startedAt = now(); result = null;
      setProblem(order[0].p); markDirty('inv'); draw();
    }
    function nextIngredient() {
      const it = order[cur];
      it.secs = (now() - startedAt) / 1000;
      it.grade = gradeMinigame(it.p, String(it.poured), barTolMult(G.state));
      recordSolve(G.state, it.p.type, it.grade.accuracy, it.secs, now());
      cur++; startedAt = now();
      if (cur >= order.length) finish(); else { setProblem(order[cur].p); draw(); }
    }
    function finish() {
      const s = G.state;
      const quality = order.reduce((a, o) => a + o.grade.accuracy, 0) / order.length;
      const perfect = order.every(o => o.grade.perfect);
      const mm = manualMult(s, 'unit-volume');
      const boost = 1 + conceptBuff(s, 'bar', now());
      const pay = B.drinkPrice[drink.id] * quality * mm.reward * boost;
      const tip = quality >= B.bar.tipQuality ? B.drinkPrice[drink.id] * B.bar.tipFrac * mm.reward * boost : 0;
      addMoney(s, pay + tip);
      let gotItem = null;
      if (quality >= B.bar.yieldQuality) { add(s, drink.item, 1); gotItem = drink.item; }
      const diff = difficulty('bar');
      addXp(s, 'bar', Math.round(B.bar.xpPerDrink * quality * (1 + 0.5 * (diff - 1)) * mm.xp));
      s.stats.drinks = (s.stats.drinks ?? 0) + 1;
      let jigger = false;
      if (perfect && G.rng.chance(B.bar.goldenJiggerChance)) { add(s, 'golden_jigger', 1); jigger = true; }
      result = { quality, perfect, pay, tip, gotItem, jigger, order };
      if (drink.id === 'study_coffee' && gotItem) emit('drop', 'Study Coffee brewed: +1 📝 Cheat Sheet.');
      mode = 'result'; setProblem(null);
      markDirty('inv', 'stats', 'side'); save(); draw();
      maybeConcept('bar');
    }
    // --- pouring ---
    function startHold(kind) {
      if (mode !== 'pour' || holding) return;
      holding = kind; lastT = performance.now();
      const loop = t => {
        if (!holding) return;
        const rate = holding === 'pour' ? B.bar.pourRate : B.bar.trickleRate;
        const it = order[cur];
        it.poured = Math.min(B.bar.gaugeMaxML, it.poured + rate * (t - lastT) / 1000);
        lastT = t; updateGauge();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop); updateHoldBtns();
    }
    function stopHold() { holding = null; cancelAnimationFrame(raf); updateHoldBtns(); }
    let gaugeFill, readout, pourBtn, trickleBtn;
    function updateGauge() {
      if (!gaugeFill) return;
      const it = order[cur];
      gaugeFill.style.height = (it.poured / B.bar.gaugeMaxML * 100) + '%';
      readout.textContent = `${it.poured.toFixed(1)} mL`;
    }
    function updateHoldBtns() { pourBtn?.classList.toggle('held', holding === 'pour'); trickleBtn?.classList.toggle('held', holding === 'trickle'); }
    function holdBtn(label, kind) {
      const b = h('button.btn.hold', label);
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); startHold(kind); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stopHold);
      b.addEventListener('contextmenu', e => e.preventDefault());
      return b;
    }
    const onKeyDown = e => {
      if (mode !== 'pour' || e.target.tagName === 'INPUT' || document.querySelector('.modal-back')) return;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) startHold('pour'); }
      else if (e.key === 'Shift') { e.preventDefault(); if (!e.repeat) startHold('trickle'); }
      else if (e.key === 'Enter') { e.preventDefault(); stopHold(); nextIngredient(); }
      else if (e.key === 'Backspace') { e.preventDefault(); order[cur].poured = 0; updateGauge(); }
    };
    const onKeyUp = e => { if (e.code === 'Space' || e.key === 'Shift') stopHold(); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function gauge() {
      const ticks = [];
      for (let ml = 10; ml < B.bar.gaugeMaxML; ml += 10) {
        const major = ml % 50 === 0;
        ticks.push(h('div.tick' + (major ? '.major' : ''), { style: { bottom: (ml / B.bar.gaugeMaxML * 100) + '%' } }, major ? h('span', ml) : null));
      }
      gaugeFill = h('div.fill');
      return h('div.gauge', gaugeFill, ticks);
    }
    function menu() {
      const s = G.state;
      const rows = DRINKS.map(d => {
        const unlocked = drinkUnlocked(s, d);
        const req = drinkIngredients(d);
        const ok = unlocked && hasAll(s, req);
        const buff = B.drinkBuffs[d.item];
        return h('tr', { cls: unlocked ? '' : 'faint' },
          h('td', `${itemDef(d.item).icon} ${d.name}`),
          h('td.small', unlocked ? Object.keys(req).map(i => { const n = itemDef(i).free ? '∞' : (s.inv[i] ?? 0); return h('span', { cls: (itemDef(i).free || n > 0) ? '' : 'bad' }, `${itemDef(i).icon}${n} `); }) : drinkLockText(s, d)),
          h('td.small', fmtMoney(B.drinkPrice[d.id])),
          h('td.small.dim', buff ? `+${buff.accel * 100}% Accel ${buff.ms / 60000}m` : d.id === 'study_coffee' ? '→ Cheat Sheet' : '—'),
          h('td', btn('Take order', () => startOrder(d), 'small primary', { disabled: !ok, 'data-drink': d.id })));
      });
      return [h('div.panel', h('h3', 'Orders'), h('p.small.dim', 'Ingredients are used up when you take the order. Spirits, soda and syrup: Cargo Shop. Juices and beans: Hydroponics.'),
        h('table.t', h('tr', h('th', 'Drink'), h('th', 'Needs (have)'), h('th', 'Price'), h('th', 'Effect'), h('th', '')), rows)),
        masteryPanel(['unit-volume', 'density'], 'bar')];
    }
    function pourScreen() {
      const it = order[cur];
      readout = h('div', { style: { fontSize: '18px' } });
      pourBtn = holdBtn(`POUR ${B.bar.pourRate} mL/s`, 'pour'); trickleBtn = holdBtn(`TRICKLE ${B.bar.trickleRate} mL/s`, 'trickle');
      const card = h('div.order-card', h('b', `Order: ${drink.name}`),
        order.map((o, i) => h('div.ing' + (i === cur ? '.cur' : i < cur ? '.done' : ''), `${i === cur ? '▶ ' : i < cur ? '✓ ' : '· '}${o.p.display}`,
          i < cur ? h('span.small', ` — poured ${o.poured.toFixed(1)} mL (${pct(o.grade.accuracy)})`) : null)));
      const el = h('div.panel', h('div.row', { style: { alignItems: 'flex-start', gap: '20px' } },
        gauge(),
        h('div.col', { style: { flex: '1', minWidth: '240px' } }, card,
          h('div.small.dim', `Pour ingredient ${cur + 1} of ${order.length}: ${it.p.display}. The gauge reads mL.`),
          readout,
          h('div.row', pourBtn, trickleBtn),
          h('div.row', btn(cur === order.length - 1 ? 'Serve (Enter)' : 'Next ingredient (Enter)', () => { stopHold(); nextIngredient(); }, 'good'),
            btn('Empty (⌫)', () => { it.poured = 0; updateGauge(); }, 'small'),
            btn('📚 Manual', () => openManualModal(it.p.type), 'small')),
          h('div.small.dim', h('span.kbd', 'Space'), ' pour · ', h('span.kbd', 'Shift'), ' trickle · ', h('span.kbd', 'Enter'), ' next'))));
      return el;
    }
    function resultScreen() {
      const r = result;
      return h('div.panel', h('h3', `${drink.name}: quality ${pct(r.quality)}${r.perfect ? ' — PERFECT!' : ''}`),
        h('table.t', h('tr', h('th', 'Ingredient'), h('th', 'Target'), h('th', 'Poured'), h('th', 'Correct'), h('th', 'Accuracy')),
          r.order.map(o => h('tr', h('td', ING_NAME[o.ing]), h('td', o.p.display), h('td', `${o.poured.toFixed(1)} mL`), h('td', `${fmtNum(o.p.answer, 4)} mL`),
            h('td', { cls: o.grade.perfect ? 'good' : o.grade.accuracy < 0.5 ? 'bad' : '' }, pct(o.grade.accuracy) + (o.grade.perfect ? ' ★' : ''))))),
        h('p', `Paid ${fmtMoney(r.pay)}${r.tip ? ` + tip ${fmtMoney(r.tip)}` : ''}.`, r.gotItem ? ` +1 ${itemDef(r.gotItem).icon} ${itemDef(r.gotItem).name}.` : ` (Quality below ${pct(B.bar.yieldQuality)}: no drink to keep.)`,
          r.jigger ? h('b.rare', ' GOLDEN JIGGER!') : null),
        h('details', h('summary.small', 'Worked solutions'), r.order.map(o => h('div', h('div.small.dim', o.p.prompt), h('ol.steps', o.p.steps.map(x => h('li', x)))))),
        h('div.row', btn('Same again', () => { if (hasAll(G.state, drinkIngredients(drink))) startOrder(drink); else { mode = 'menu'; draw(); } }, 'primary', { disabled: !hasAll(G.state, drinkIngredients(drink)) }),
          btn('Back to orders', () => { mode = 'menu'; draw(); })));
    }
    function draw() {
      gaugeFill = null;
      if (mode === 'menu') mount(body, menu());
      else if (mode === 'pour') { mount(body, pourScreen()); updateGauge(); }
      else mount(body, resultScreen(), masteryPanel(['unit-volume', 'density'], 'bar'));
    }
    draw();
    return {
      destroy() { stopHold(); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); },
      refresh() { if (mode === 'menu') draw(); },
      autoplay() {
        if (mode !== 'pour') { const d = DRINKS.find(x => drinkUnlocked(G.state, x) && hasAll(G.state, drinkIngredients(x))); if (!d) return false; startOrder(d); }
        while (mode === 'pour') { order[cur].poured = order[cur].p.answer; nextIngredient(); }
        return result;
      },
    };
  },
};
