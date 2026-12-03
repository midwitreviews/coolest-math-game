// Hydroponics (SPEC §4.2): enter minutes until harvest; ripe trays wait for a Harvest click.
import { h, mount, btn, bar } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem, difficulty, pending as keep, clearPending } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { CROPS } from '../content/crops.js';
import { itemDef } from '../content/items.js';
import { ensureTrays, cropUnlocked, plant, problemTypeFor, growTimeProblem, harvest, discard, isRipe } from '../systems/hydro.js';
import { generate } from '../problems/registry.js';
import { parseNumber } from '../systems/grading.js';
import { fmtTime } from '../format.js';
import { roadmapStrip, newTag } from '../ui/widgets.js';
import { isNew, clearNew } from '../systems/roadmap.js';
import { shelfCap } from '../systems/storage.js';
import { jobLevel } from '../systems/jobs.js';
import { answerBox } from '../ui/problem.js';
import { toast, modal } from '../ui/modal.js';
import { on } from '../events.js';
import { maybeConcept } from '../ui/concept.js';
import { openManualModal } from '../ui/boss.js';

const pct = x => `${Math.round(x * 100)}%`;
function bandText(s) {
  const high = jobLevel(s, 'hydro') >= B.hydro.perfectLevel;
  return 'Yield by timing error: ' + B.hydro.yieldBands.map(b => b.maxErr === Infinity ? 'worse: withered (nothing, no seeds)'
    : b.label === 'perfect' ? `≤${pct(b.maxErr)} ×${high ? B.hydro.perfectMultHigh : b.mult} (+${pct(high ? B.hydro.perfectSeedChanceHigh : B.hydro.perfectBonusSeedChance)} bonus seed)`
    : `≤${pct(b.maxErr)} ×${b.mult}`).join(' · ') + '.';
}
export const hydroView = {
  render(root) {
    const pending = {}; // tray idx → { crop, problem, shownAt }
    const body = h('div');
    root.append(viewTitle('hydro', '🌱 Hydroponics', h('span.small.dim', 'Service · unit-rate' + (G.state.unlocks.advancedCrops ? ', integrate-accel' : ''))), body);
    function choose(i, crop) {
      clearNew(G.state, 'crop:' + crop);
      const type = problemTypeFor(crop);
      const c = B.crops[crop];
      const T = c.growMin * G.rng.float(1 - B.hydro.growJitter, 1 + B.hydro.growJitter);
      const name = CROPS[crop].name;
      // Stored per crop (not per tray) so cancelling and re-picking shows the same numbers.
      const { p, at } = keep('hydro:' + crop, () => ({ at: now(), p: type === 'unit-rate'
        ? generate(type, G.rng, difficulty('hydro'), { targetMin: T, crop: `The ${name.toLowerCase()}` })
        : generate(type, G.rng, 2, { variant: 'grow', targetMin: T, crop: `The ${name.toLowerCase()}` }) }));
      for (const k of Object.keys(pending)) if (pending[k].crop === crop) delete pending[k]; // one tray at a time per crop
      pending[i] = { crop, problem: p, shownAt: at };
      setProblem(p); draw();
    }
    function doPlant(i, v) {
      const pd = pending[i]; if (!pd) return;
      const m = parseNumber(v);
      const why = growTimeProblem(pd.crop, m, pd.problem.answer);
      if (why) { toast(why, 'bad'); return; }
      if (plant(G.state, i, pd.crop, pd.problem, m, (now() - pd.shownAt) / 1000, now())) {
        clearPending('hydro:' + pd.crop); delete pending[i]; setProblem(null); markDirty('inv', 'side'); save(); draw();
        maybeConcept('hydro');
      } else toast('No seed!', 'bad');
    }
    function trayEl(t, i) {
      const s = G.state;
      if (t) {
        const title = h('b', `Tray ${i + 1}: ${itemDef(CROPS[t.crop].produce).icon} ${CROPS[t.crop].name}${t.auto ? ' (Hydro-Timer)' : ''}`);
        const discardBtn = btn('Discard', () => confirmDiscard(i), 'small danger', { 'data-discard': i });
        if (isRipe(t, now())) {
          return h('div.tray.ripe', title, h('div.small.dim', t.prompt),
            h('div.small', `You entered ${+t.enteredMin.toFixed(3)} min. Ripe and waiting.`),
            h('div.row', btn('🌾 Harvest', () => doHarvest(i), 'primary big', { 'data-harvest': i }), discardBtn));
        }
        const txt = h('span'), barWrap = h('div');
        timers.push({ t, txt, barWrap });
        return h('div.tray', title, h('div.small.dim', t.prompt),
          t.tutorial ? h('p.cassie.small', `CASSIE: I planted this one and did the maths for you: ${+t.enteredMin.toFixed(3)} min. Height ÷ rate, same units. Next time it's your job.`) : null,
          h('div.small', `You entered ${+t.enteredMin.toFixed(3)} min. Ripe in `, txt, '.'), barWrap, h('div.row', discardBtn));
      }
      const pd = pending[i];
      if (pd) {
        const ab = answerBox(pd.problem, v => doPlant(i, v), { label: 'Plant', placeholder: 'minutes' });
        return h('div.tray', h('b', `Tray ${i + 1}: planting ${CROPS[pd.crop].name}`), h('div.prompt', pd.problem.prompt), ab,
          h('div.row', btn('Cancel', () => { delete pending[i]; draw(); }, 'small'), btn('📚 Manual', () => openManualModal(pd.problem.type), 'small')));
      }
      // Locked crops are hidden (SPEC §2.5): the roadmap shows what's coming.
      const crops = Object.keys(B.crops).filter(c => cropUnlocked(s, c) && (!B.crops[c].advanced || s.unlocks.advancedCrops));
      return h('div.tray', h('b', `Tray ${i + 1}: empty`), h('div.seedrow', crops.map(c => {
        const seeds = s.inv[CROPS[c].seed] ?? 0, prod = CROPS[c].produce;
        return h('div.seedpick', btn(`${itemDef(prod).icon} ${CROPS[c].name} (${seeds} seeds)`, () => choose(i, c), 'small', { disabled: !seeds, title: `~${B.crops[c].growMin} min`, 'data-crop': c }),
          isNew(s, 'crop:' + c) ? newTag() : null,
          h('div.small.dim', `Bar shelf: ${itemDef(prod).icon} ${s.inv[prod] ?? 0}/${shelfCap(s, prod)}`));
      })), h('div.small.dim', 'Seeds: Cargo Shop. Pick a seed to see its growth rate.'));
    }
    function doHarvest(i) {
      const r = harvest(G.state, i, G.rng, now());
      if (!r) return;
      const ic = itemDef(CROPS[r.crop].produce).icon;
      toast(r.n ? `+${r.n} ${ic}${r.band === 'perfect' ? ' ★ Perfect!' : ''}${r.hold ? ` (${r.hold} to the hold)` : ''}${r.compost ? ` (${r.compost} composted: no room)` : ''}` : 'Withered. Nothing to harvest.', r.n ? 'good' : 'bad');
      markDirty('inv', 'side', 'stats'); save(); draw();
    }
    function confirmDiscard(i) {
      const t = G.state.hydro.trays[i]; if (!t) return;
      modal('Discard this tray?', h('p', `The ${CROPS[t.crop].name.toLowerCase()} in tray ${i + 1} is thrown out and its seed is lost.`), [
        { label: 'Keep it' },
        { label: 'Discard', cls: 'danger', onClick: () => { discard(G.state, i); markDirty('side'); save(); draw(); } },
      ]);
    }
    let timers = [], sig = '';
    const signature = () => G.state.hydro.trays.map(t => t ? t.harvestAt + (isRipe(t, now()) ? 'r' : '') : '-').join(',') + '|' + Object.keys(pending).join(',');
    function updateTimers() {
      for (const { t, txt, barWrap } of timers) {
        const left = t.harvestAt - now();
        txt.textContent = fmtTime(left);
        mount(barWrap, bar(1 - left / (t.harvestAt - t.plantedAt), '', 'time'));
      }
    }
    function draw() {
      const s = G.state;
      timers = [];
      const trays = ensureTrays(s);
      const lastHarv = s.hydro.lastResult;
      const crops = Object.keys(B.crops).filter(c => cropUnlocked(s, c) && (!B.crops[c].advanced || s.unlocks.advancedCrops));
      const free = trays.findIndex((t, i) => !t && !pending[i]);
      const packets = h('div.panel', h('h3', '🌱 Seed packets'), h('div.seedpackets', crops.map(c => {
        const seeds = s.inv[CROPS[c].seed] ?? 0, prod = CROPS[c].produce, can = seeds > 0 && free >= 0;
        return h('div.packet' + (seeds ? '' : '.empty'), { 'data-packet': c, title: can ? `Plant in tray ${free + 1}` : seeds ? 'No empty tray' : 'No seeds: Cargo sells wheat and lime seeds; harvests give seeds back.',
          on: { click: () => { if (can) choose(free, c); } } },
          h('div', `${itemDef(prod).icon} ${CROPS[c].name}`, isNew(s, 'crop:' + c) ? newTag() : null), h('div.n', `${seeds} seed${seeds === 1 ? '' : 's'}`),
          h('div.small', `shelf ${s.inv[prod] ?? 0}/${shelfCap(s, prod)}`));
      })), h('p.small.dim', free >= 0 ? `Click a packet to plant it in tray ${free + 1}, or pick a seed on any empty tray.` : 'All trays are busy.'));
      mount(body, roadmapStrip('hydro'), packets,
        h('div.panel', h('p.small.dim', bandText(s) + ` ${trays.length} trays.`),
          lastHarv ? h('div.result', lastHarv) : null,
          h('div.grid2', trays.map(trayEl))));
      sig = signature(); updateTimers();
    }
    const off = on(e => { if (e.kind === 'harvest') { G.state.hydro.lastResult = e.text; draw(); } });
    draw();
    return {
      tick() { if (signature() !== sig) draw(); else updateTimers(); },
      refresh() { if (!Object.keys(pending).length) draw(); },
      destroy() { off(); },
      autoplay() {
        const s = G.state; const trays = ensureTrays(s);
        const i = trays.findIndex(t => !t); if (i < 0) return false;
        const crop = Object.keys(B.crops).find(c => cropUnlocked(s, c) && (s.inv[CROPS[c].seed] ?? 0) > 0);
        if (!crop) return false;
        choose(i, crop); doPlant(i, String(pending[i].problem.answer));
        if (!s.hydro.trays[i]) return false;
        s.hydro.trays[i].harvestAt = now(); draw();   // smoke test: ripen at once, then click Harvest
        const hb = document.querySelector(`[data-harvest="${i}"]`); hb?.click();
        return !!hb && !s.hydro.trays[i];
      },
    };
  },
};
