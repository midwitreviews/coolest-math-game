// Automation tab: slots, module status, jams, overclock.
import { h, mount, btn } from './dom.js';
import { G, now, markDirty, save, setProblem, pending, clearPending } from '../game.js';
import { viewTitle } from './layout.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { ensureSlots, slotCount, install, uninstall, modState, moduleRate, nextJamAt, jamProblem, clearJam } from '../systems/automation.js';
import { overclockStacks } from '../systems/modifiers.js';
import { peakRank } from '../systems/mastery.js';
import { gradeBoss } from '../systems/grading.js';
import { PROBLEMS } from '../problems/registry.js';
import { fmtTime, fmtNum } from '../format.js';
import { modal, toast } from './modal.js';
import { answerBox, stepsList } from './problem.js';
import { quip } from '../content/cassie.js';

export function jamPopup(id, onDone) {
  const p = pending('jam:' + id, () => jamProblem(G.state, id, G.rng), String(modState(G.state, id).jamStep));
  setProblem(p);
  const fb = h('div');
  let m;
  const ab = answerBox(p, v => {
    const g = gradeBoss(p, v);
    if (g.correct) { clearPending('jam:' + id); const lines = clearJam(G.state, id, G.rng, now()); m.close(); markDirty('inv', 'stats', 'side'); save(); toast(`Unjammed! ${lines.join(', ')}`); onDone?.(); }
    else mount(fb, h('div.result.bad', `Not quite (answer ${+p.answer.toPrecision(5)} ${p.unit}). The machine is still jammed: try another.`), stepsList(p.steps));
  }, { label: 'Clear jam' });
  m = modal(`Clear jam: ${itemDef(id).name}`, h('div', h('p.cassie', `CASSIE: ${quip('jam', G.rng)}`), h('div.small.dim', `${PROBLEMS[p.type].title}: boss tolerance applies. Payout: ${B.automation.jamPayoutMult}× a normal round + ${B.automation.jamRareRolls} rare rolls.`),
    h('div.prompt', p.prompt), ab, fb), [{ label: 'Later' }]);
}

export const automationView = {
  render(root) {
    const body = h('div');
    root.append(viewTitle('automation', '⚙️ Automation', h('span.small.dim', 'Science')), body);
    function draw() {
      const s = G.state, t = now();
      const slots = ensureSlots(s);
      const owned = Object.keys(B.modules).filter(id => (s.inv[id] ?? 0) > 0);
      const slotEls = slots.map((id, i) => {
        if (!id) return h('div.tray', h('b', `Slot ${i + 1}: empty`), owned.length ? h('div.row', owned.map(m => btn(`Install ${itemDef(m).icon} ${itemDef(m).name}`, () => { if (install(s, m, i, now())) { markDirty('inv', 'stats'); save(); draw(); } else toast('Only one of each module can run.', 'bad'); }, 'small primary', { 'data-install': m }))) : h('p.small.dim', 'Craft modules at the Fabricator (blueprints unlock at mastery rank 3).'));
        const def = B.modules[id], m = modState(s, id), rank = peakRank(s, def.type);
        const status = m.jammed ? h('b.bad', 'JAMMED') : m.running === false ? h('b.warn', 'Paused: missing inputs') : h('b.good', 'Running');
        return h('div.tray' + (m.jammed ? '.ready' : ''), h('b', `Slot ${i + 1}: ${itemDef(id).icon} ${itemDef(id).name}`), h('div', status),
          h('div.small', `${itemDef(id).desc}.`),
          h('div.small.dim', `Rate: ${fmtNum(moduleRate(s, id, t), 3)}/min = ${def.baseRate} × (${B.automation.rankBase} + ${B.automation.rankStep} × max(0, ★${rank} − 3))${overclockStacks(s, def.type, t) ? ` × overclock ${overclockStacks(s, def.type, t)}` : ''}`),
          h('div.small.dim', m.jammed ? 'Solve one problem to clear it.' : `Next jam in ${fmtTime(nextJamAt(s, id) - t)} (practise ${def.type} by hand to push it back).`),
          h('div.row', m.jammed ? btn('Clear jam', () => jamPopup(id, draw), 'danger', { 'data-clear': id }) : null, btn('Uninstall', () => { uninstall(s, i); markDirty('inv', 'stats'); save(); draw(); }, 'small')));
      });
      mount(body,
        h('div.panel', h('p', `Your ${itemDef(s.equip.id).name} has ${slotCount(s)} automation slot${slotCount(s) > 1 ? 's' : ''}.`),
          h('p.small.dim', `Output/min = base × (0.6 + 0.08 × max(0, rank − 3)) × gear. Automated actions give ${B.jobs.automatedXpMult * 100}% XP. Once a type is automated, manual rounds of it pay ×${B.automation.manualRewardMult} and ${B.automation.manualXpMult * 100}% XP. Five accurate manual solves in a row add an Overclock stack (+5% for 60 min, max 5). Jams come 1, 3, 7, then 14 days after your last manual solve of that type.`)),
        h('div.grid2', slotEls));
    }
    draw();
    return {
      tick: draw, refresh: draw,
      autoplay() {
        const s = G.state; const slots = ensureSlots(s);
        const jam = slots.find(id => id && modState(s, id).jammed);
        if (jam) { clearJam(s, jam, G.rng, now()); draw(); return true; }
        const free = slots.indexOf(null), m = Object.keys(B.modules).find(id => (s.inv[id] ?? 0) > 0);
        if (free >= 0 && m) { const ok = install(s, m, free, now()); draw(); return ok; }
        return slots.some(Boolean);
      },
    };
  },
};
