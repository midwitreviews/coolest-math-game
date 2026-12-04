// Hydroponics (SPEC §5): seed packets, trays (packet → answer, graded at once → grows in real time → Harvest),
// Greenhouse fixtures with the Wing renovation, and Strains.
import { sfx } from '../audio.js';
import { h, mount, btn, bar } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { CROPS } from '../content/crops.js';
import { GH_FIXTURES, GH_TIER_NAMES } from '../content/greenhouse.js';
import { itemDef } from '../content/items.js';
import {
  ensureTrays, cropUnlocked, startPlanting, cancelPlanting, answer, growTimeProblem, harvest, discard, isRipe, cropFill, cropMastered, answerBag,
  hydroState, ghTier, nextGhTier, ghGrade, ghEffect, ghCost, ghMaxed, canBuyGh, buyGh, ghRenovationReady, canGhRenovate, ghRenovate,
  GH_FIXTURE_IDS, buyReplant, harvestAll, strainCrops, strainGrade, strainEffect, strainCost, canBreed, breed,
} from '../systems/hydro.js';
import { cropTeaches, HYDRO_TWISTS } from '../content/teaches.js';
import { jobLevel } from '../systems/jobs.js';
import { parseNumber } from '../systems/grading.js';
import { fmtTime, fmtMoney, fmtNum, pct } from '../format.js';
import { roadmapStrip, newTag } from '../ui/widgets.js';
import { isNew, clearNew } from '../systems/roadmap.js';
import { answerBox } from '../ui/problem.js';
import { toast, modal, tooltip } from '../ui/modal.js';
import { openManualModal } from '../ui/boss.js';
import { gradeBadge, gradeName } from '../ui/grades.js';
import { stars } from './bar.js';

const BAND_TEXT = { perfect: 'Perfect', good: 'Good', off: 'Off', withered: 'Withered' };
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const icon = crop => itemDef(CROPS[crop].produce).icon;
const mins = x => `${fmtNum(x, 4)} min`;
// "You said 12.4 min, it's 12.0 min: Good, ×1.0"
export function resultText(r) {
  return `You said ${mins(r.enteredMin)}, it's ${mins(r.trueMin)}: ${BAND_TEXT[r.band]}, ×${fmtNum(r.mult, 3)}${r.twoPhase && r.mult ? ' (two-phase ×2)' : ''}`;
}
function workedModal(p) {
  modal('Worked solution', h('div', h('p', p.prompt), h('ol.steps', p.steps.map(x => h('li', x)))), [{ label: 'Close' }]);
}

export const hydroView = {
  render(root) {
    const body = h('div');
    root.classList.add('hydroview');
    root.append(viewTitle('hydro', '🌱 Hydroponics', h('span.small.dim', 'Service · rates')), body);
    let timers = [], sig = '', flash = -1;
    const commit = () => { markDirty('inv', 'side', 'stats'); save(); draw(); };

    function choose(i, crop) {
      clearNew(G.state, 'crop:' + crop);
      const r = startPlanting(G.state, i, crop, G.rng, now());
      if (!r) { toast('No seed!', 'bad'); return; }
      if (r.auto) toast(`${icon(crop)} Auto-Timer: planted with ${mins(r.trueMin)}.`, 'good');
      else setProblem(G.state.hydro.trays[i].problem);
      commit();
    }
    function submit(i, v) {
      const t = G.state.hydro.trays[i]; if (!t || t.stage !== 'ask') return;
      const m = parseNumber(v);
      const why = growTimeProblem(t.crop, m, t.problem.answer);
      if (why) { toast(why, 'bad'); return; }
      const r = answer(G.state, i, m, now());
      if (!r) return;
      setProblem(null); flash = i;
      sfx(r.band === 'withered' ? 'bad' : r.band === 'perfect' ? 'perfect' : 'plant');
      if (r.band === 'withered') {
        modal(`${icon(r.crop)} Withered`, h('div', h('p', resultText(r)), h('p.small.dim', 'More than 25% off: nothing grows and the seed is lost. Here is the working:'),
          h('ol.steps', r.problem.steps.map(x => h('li', x)))), [{ label: 'OK' }]);
      } else toast(`${icon(r.crop)} ${resultText(r)}${r.star ? ' · ★ progress' : ''}`, r.band === 'off' ? '' : 'good');
      commit();
    }
    function doHarvest(i) {
      const r = harvest(G.state, i, G.rng, now());
      if (!r) return;
      toast(`+${r.n} ${icon(r.crop)} · +${r.seeds} seed${r.seeds === 1 ? '' : 's'}${r.bank ? ' (Seed Bank)' : ''}${r.mutant ? ' · 🌟 Mutant seed!' : ''}`, 'good');
      commit();
    }
    function confirmDiscard(i) {
      const t = G.state.hydro.trays[i]; if (!t) return;
      modal('Discard this tray?', h('p', `The ${CROPS[t.crop].name.toLowerCase()} in tray ${i + 1} is thrown out and its seed is lost.`), [
        { label: 'Keep it' },
        { label: 'Discard', cls: 'danger', onClick: () => { discard(G.state, i); commit(); } },
      ]);
    }

    // --- trays ---
    function trayEl(t, i) {
      const s = G.state, cls = i === flash ? '.fresh' : '';
      if (!t) {
        const crops = Object.keys(B.crops).filter(c => cropUnlocked(s, c));
        return h('div.tray.empty' + cls, h('b', `Tray ${i + 1}: empty`), h('div.seedrow', crops.map(c => {
          const seeds = s.inv[CROPS[c].seed] ?? 0;
          const g = strainGrade(s, c);
          const b = btn('', () => choose(i, c), 'small cropbtn', { disabled: !seeds, 'data-crop': c, title: cropMastered(s, c) ? 'Auto-Timer: plants itself' : `~${B.crops[c].growMin} min` });
          b.append(`${icon(c)} `, gradeName(g, CROPS[c].name), ` (${seeds}) `, gradeBadge(g, 'Strain'));
          return b;
        })));
      }
      const title = cropTitle(s, t.crop, `Tray ${i + 1}: `);
      if (t.stage === 'ask') {
        const p = t.problem;
        const tag = p.params?.twoPhase ? h('span.chip.twist', 'two-phase · ×2 yield') : p.twist === 'transplant' ? h('span.chip.twist', 'seedling') : null;
        return h('div.tray.ask' + cls, h('div.trayhead', title, tag), h('div.prompt', p.prompt),
          answerBox(p, v => submit(i, v), { label: 'Plant', placeholder: 'minutes' }),
          h('div.row', btn('Cancel', () => { cancelPlanting(s, i); setProblem(null); commit(); }, 'small', { title: 'The seed goes back in the packet' }),
            btn('📚 Manual', () => openManualModal(p.type), 'small')));
      }
      const band = h(`span.band.b-${t.band}`, BAND_TEXT[t.band] + (t.auto ? ' · auto' : ''));
      const res = t.tutorial ? h('p.cassie.small', `CASSIE: I planted this one and did the maths for you: ${mins(t.enteredMin)}. Height ÷ rate, same units. Next time it's your job.`)
        : h('div.small', resultText({ ...t, band: t.band }));
      const tools = h('div.row', t.problem ? btn('Worked solution', () => workedModal(t.problem), 'small') : null, btn('Discard', () => confirmDiscard(i), 'small danger', { 'data-discard': i }));
      const bag = bagEl(t, i);
      if (isRipe(t, now())) {
        return h('div.tray.ripe' + cls, h('div.trayhead', title, band), res, bag, h('div.ripe-msg', '🌾 Ripe and waiting'),
          h('div.row', btn('🌾 Harvest', () => doHarvest(i), 'primary big', { 'data-harvest': i })), tools);
      }
      const txt = h('span'), barWrap = h('div');
      timers.push({ t, txt, barWrap });
      return h('div.tray.growing' + cls, h('div.trayhead', title, band), res, h('div.small', 'Ripe in ', txt), barWrap, bag, tools);
    }
    // Nutrient Lab bag (SPEC §5.2): the label's formula and its question, while the crop grows. One try.
    function bagEl(t, i) {
      const b = t.bag;
      if (!b) return null;
      const p = b.problem;
      if (b.done) {
        return h('div.bag' + (b.ok ? '.ok' : '.bad'), h('div.small', b.ok ? `🧪 Nutrient bag mixed right: ×${B.hydro.nutrientYield} produce at harvest.` : '🧪 Nutrient bag mixed wrong: normal harvest.'),
          b.ok ? null : btn('Worked solution', () => workedModal(p), 'small'));
      }
      b.shownAt ??= Date.now();
      const done = v => { const r = answerBag(G.state, i, v); if (!r) return; sfx(r.ok ? 'good' : 'bad'); toast(r.ok ? `Right! Tray ${i + 1} gives ×${B.hydro.nutrientYield} produce.` : 'Not quite: the bag goes in anyway, at normal strength.', r.ok ? 'good' : 'bad'); commit(); };
      const ask = p.params.mode === 'choice'
        ? h('div.bagchoices', p.choices.map((c, k) => btn(`\\(${c}\\)`, () => done(k + 1), 'small', { 'data-bagchoice': `${i}:${k + 1}` })))
        : answerBox(p, v => done(v), { label: 'Mix', placeholder: 'power' });
      return h('div.bag', h('div.bagtitle', '🧪 Nutrient bag · answer for ×' + B.hydro.nutrientYield + ' produce (one try)'), h('div.small', p.prompt), ask,
        btn('📚 Manual', () => openManualModal('dimensional'), 'small'));
    }
    // A crop's name in its Strain grade's colour, with the grade letter (SPEC §4.3 look).
    function cropTitle(s, c, prefix = '') {
      const g = strainGrade(s, c);
      return h('b', prefix, `${icon(c)} `, gradeName(g, CROPS[c].name), ' ', gradeBadge(g, 'Strain'));
    }
    function traysPanel() {
      const s = G.state, H = hydroState(s), trays = ensureTrays(s);
      const ripe = trays.filter(t => isRipe(t, now())).length;
      const all = H.replant
        ? btn(`🌾 Harvest All + Replant${ripe ? ` (${ripe})` : ''}`, () => {
          const o = harvestAll(s, G.rng, now());
          const n = o.harvested.reduce((a, r) => a + r.n, 0);
          toast(`Harvested ${o.harvested.length} tray${o.harvested.length === 1 ? '' : 's'} (+${n} produce). ${o.asked ? `${o.asked} new packet${o.asked === 1 ? '' : 's'} to answer.` : ''}${o.replanted ? ` ${o.replanted} auto-planted.` : ''}`, 'good');
          const ask = s.hydro.trays.find(t => t?.stage === 'ask'); if (ask) setProblem(ask.problem);
          commit();
        }, 'good small', { disabled: !ripe, 'data-harvestall': 1 })
        : btn(`Harvest All + Replant · ${fmtMoney(B.hydro.replantPrice)}`, () => { if (buyReplant(s)) { toast('Harvest All + Replant installed.', 'good'); commit(); } },
          'small', { disabled: s.money < B.hydro.replantPrice, title: 'A one-off: harvests every ripe tray and replants the same crop with new numbers', 'data-buyreplant': 1 });
      return h('div.panel', h('h3', `Trays · ${trays.length}`, h('span.note', all)),
        h('p.small.dim', 'Yield by how far off your minutes are: ≤2% Perfect ×1.5 · ≤10% Good ×1 · ≤25% Off ×0.6 · worse: withered (nothing). The crop always grows for the true time.'),
        h('div.grid2.trays', trays.map(trayEl)));
    }
    function packetsPanel() {
      const s = G.state, trays = ensureTrays(s);
      const crops = Object.keys(B.crops).filter(c => cropUnlocked(s, c));
      const free = trays.findIndex(t => !t);
      return h('div.panel', h('h3', 'Seed packets', h('span.note', free >= 0 ? `click a packet to plant it in tray ${free + 1}` : 'all trays are busy')),
        h('div.seedpackets', crops.map(c => {
          const seeds = s.inv[CROPS[c].seed] ?? 0, prod = CROPS[c].produce, can = seeds > 0 && free >= 0, fill = cropFill(s, c), m = B.crops[c].mass ?? 0;
          const el = h('div.packet' + (seeds ? '' : '.empty'), { 'data-packet': c,
            on: { click: () => { if (can) choose(free, c); } } },
            h('div', `${itemDef(prod).icon} `, gradeName(strainGrade(s, c), CROPS[c].name, 'b'), ' ', gradeBadge(strainGrade(s, c), 'Strain'), isNew(s, 'crop:' + c) ? newTag() : null),
            h('div.n', `${seeds} seed${seeds === 1 ? '' : 's'}`),
            h('div.small', `in stock: ${s.inv[prod] ?? 0} · ~${B.crops[c].growMin} min · yield ${B.crops[c].yield}`),
            m ? h('div.small.stars', `${stars(fill)} +${fmtNum(m * fill, 2)} / ${m} kg`) : null,
            cropMastered(s, c) ? h('div.small.good', 'Auto-Timer') : null);
          tooltip(el, () => packetTip(s, c, can ? `Click to plant in tray ${free + 1}.` : seeds ? 'No empty tray.' : 'No seeds: Cargo sells them; harvests give seeds back.'));
          return el;
        })));
    }
    // Hover a packet: what its timer question teaches, and the twists any crop can get at your level.
    function packetTip(s, c, action) {
      const T = cropTeaches(c), L = jobLevel(s, 'hydro');
      return [h('b', `${icon(c)} ${CROPS[c].name}`), h('div.small.dim', `OpenStax §${T.section}`), h('div', T.text),
        ...HYDRO_TWISTS().map(([lv, txt]) => h('div.small' + (L >= lv ? '' : '.dim'), `${L >= lv ? '•' : `🔒 Lv ${lv}:`} ${txt}`)),
        h('div.small.dim', action)];
    }

    // --- Greenhouse fixtures and the renovation ---
    function effectText(id, g) {
      const e = ghEffect(G.state, id, g);
      return id === 'lamps' ? `grows ×${fmtNum(1 + e, 3)} faster` : id === 'soil' ? `produce +${pct(e)}` : `${pct(e)} seed refund`;
    }
    function fixtureEl(id) {
      const s = G.state, F = GH_FIXTURES[id], g = ghGrade(s, id), t = ghTier(s), maxed = ghMaxed(s, id);
      const buy = btn(maxed ? `🔒 max for the ${GH_TIER_NAMES[t.id]}` : fmtMoney(ghCost(s, id)), () => { if (buyGh(s, id)) { sfx('buy'); toast(`${F.name}: grade ${g + 1}.`, 'good'); commit(); } },
        maxed ? 'small' : 'primary', { disabled: maxed || !canBuyGh(s, id), 'data-gh': id });
      return h('div.fx' + (maxed ? '.capped' : ''), { title: `${F.name}: ${F.does}.` },
        h('div.obj' + (id === 'lamps' && g > 0 ? '.sun' : ''), F.icon), gradeName(g, F.name, 'div.nm'), gradeBadge(g, F.does),
        h('div.look', F.looks[g]),
        h('div.eff', h('b', effectText(id, g)), maxed ? h('div', `max for the ${GH_TIER_NAMES[t.id]}`) : h('div', `→ ${effectText(id, g + 1)}`)),
        maxed ? null : h('div.nextlook', `next: ${F.looks[g + 1]}`), buy);
    }
    function greenhousePanel() {
      const s = G.state, t = ghTier(s), nt = nextGhTier(s);
      const done = GH_FIXTURE_IDS.filter(f => ghMaxed(s, f)).length;
      const reno = nt ? h('div.reno', h('span.big', '🏗️'),
        h('div', h('b.renotitle', `Build: ${GH_TIER_NAMES[nt.id]}`), h('div.pips', GH_FIXTURE_IDS.map((f, i) => h('i' + (i < done ? '.on' : '')))),
          h('div.small.dim', 'all 3 fixtures at ', gradeBadge(t.maxGrade), ` · then ${nt.trays} trays, grades up to `, gradeBadge(nt.maxGrade), ' open, and a new look')),
        btn(nt.later ? 'a later chapter' : fmtMoney(nt.cost), () => { if (ghRenovate(s)) { sfx('renovate'); toast(`Built: the ${GH_TIER_NAMES[nt.id]}!`, 'good'); celebrate(); commit(); } },
          ghRenovationReady(s) ? 'good' : 'small', { disabled: !canGhRenovate(s), 'data-ghrenovate': 1, title: nt.later ? 'Not in the Chapter 1 demo' : '' })) : null;
      return h('div.panel', h('h3', GH_TIER_NAMES[t.id], h('span.note', 'Greenhouse fixtures')), h('div.counter.gh', GH_FIXTURE_IDS.map(fixtureEl)), reno);
    }
    function celebrate() {
      if (reduced()) return;
      root.classList.remove('renovated'); void root.offsetWidth; root.classList.add('renovated');
    }

    // --- Strains ---
    function strainsPanel() {
      const s = G.state, crops = strainCrops(s);
      return h('div.panel', h('h3', 'Strains', h('span.note', 'breed a crop with its own produce')),
        h('p.small.dim', 'Drinks and snacks made with a bred crop pay more, up to +100% at ω. Produce has three uses now: serve it, ship it, or breed it.'),
        h('table.t.strains', crops.map(c => {
          const g = strainGrade(s, c), cost = strainCost(s, c), prod = CROPS[c].produce, have = s.inv[prod] ?? 0;
          return h('tr', h('td', `${icon(c)} `, gradeName(g, CROPS[c].name), ' ', gradeBadge(g, 'Strain')),
            h('td', h('b.good', `+${pct(strainEffect(s, c))}`), h('span.small.dim', ` → +${pct(strainEffect(s, c, g + 1))}`)),
            h('td.small', `${cost} ${icon(c)} (have ${have})`),
            h('td', btn('Breed', () => { if (breed(s, c)) { sfx('star'); toast(`${CROPS[c].name} strain: grade ${g + 1}.`, 'good'); commit(); } }, 'small primary', { disabled: !canBreed(s, c), 'data-breed': c })));
        })));
    }

    const signature = () => ensureTrays(G.state).map(t => !t ? '-' : t.stage === 'ask' ? 'a' : t.harvestAt + (isRipe(t, now()) ? 'r' : '')).join(',');
    function updateTimers() {
      for (const { t, txt, barWrap } of timers) {
        const left = t.harvestAt - now();
        txt.textContent = fmtTime(left);
        mount(barWrap, bar(1 - left / (t.harvestAt - t.plantedAt), '', 'time'));
      }
    }
    function draw() {
      timers = [];
      const ask = document.activeElement?.closest?.('.tray.ask');
      mount(body, roadmapStrip('hydro'), traysPanel(), packetsPanel(), greenhousePanel(), strainsPanel());
      flash = -1; sig = signature(); updateTimers();
      if (ask) body.querySelector('.tray.ask input')?.focus();
    }
    draw();
    return {
      tick() { if (signature() !== sig) draw(); else updateTimers(); },
      refresh() { if (!body.querySelector('.tray.ask input:focus')) draw(); },
      destroy() {},
      autoplay() {
        const s = G.state; const trays = ensureTrays(s);
        let i = trays.findIndex(t => t?.stage === 'ask');
        if (i < 0) {
          i = trays.findIndex(t => !t); if (i < 0) return false;
          const crop = Object.keys(B.crops).find(c => cropUnlocked(s, c) && (s.inv[CROPS[c].seed] ?? 0) > 0);
          if (!crop) return false;
          choose(i, crop);
        }
        if (s.hydro.trays[i]?.stage === 'ask') submit(i, String(s.hydro.trays[i].problem.answer));
        if (!s.hydro.trays[i]) return false;
        s.hydro.trays[i].harvestAt = now(); draw();   // smoke test: ripen at once, then click Harvest
        const hb = document.querySelector(`[data-harvest="${i}"]`); hb?.click();
        return !!hb && !s.hydro.trays[i];
      },
    };
  },
};
