// Quartermaster's Guess (SPEC §4.3): Fermi estimates graded on a log scale.
import { h, mount, btn } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem, pending, clearPending } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { generate } from '../problems/registry.js';
import { parseNumber, clamp } from '../systems/grading.js';
import { recordSolve } from '../systems/mastery.js';
import { addXp } from '../systems/jobs.js';
import { add, addMoney } from '../systems/inventory.js';
import { conceptBuff } from '../systems/buffs.js';
import { fmtNum, fmtTime } from '../format.js';
import { masteryPanel } from '../ui/widgets.js';
import { answerBox } from '../ui/problem.js';
import { maybeConcept } from '../ui/concept.js';
import { emit } from '../events.js';

export function fermiBand(score) {
  const f = B.fermi;
  return score <= f.perfect ? 'perfect' : score <= f.good ? 'good' : score <= f.partial ? 'partial' : 'miss';
}
export function guessesLeft(s, t) {
  s.fermi.guesses = s.fermi.guesses.filter(g => g > t - B.time.HOUR);
  return B.fermi.maxPerHour - s.fermi.guesses.length;
}
export const fermiView = {
  render(root) {
    let problem = null, shownAt = 0, result = null;
    const body = h('div');
    root.append(viewTitle('quartermaster', "📋 Quartermaster's Guess", h('span.small.dim', 'Supply · fermi')), body);
    const next = () => { ({ problem, shownAt } = pending('fermi', () => ({ problem: generate('fermi', G.rng, 1), shownAt: now() }))); setProblem(problem); draw(); };
    function submit(v) {
      const s = G.state, t = now();
      if (guessesLeft(s, t) <= 0) return;
      const g = parseNumber(v);
      if (!(g > 0)) { result = h('div.result.bad', 'Estimates must be positive.'); draw(); return; }
      s.fermi.guesses.push(t);
      clearPending('fermi');
      const score = Math.abs(Math.log10(g / problem.answer));
      const band = fermiBand(score);
      const f = B.fermi;
      let crates = band === 'perfect' ? f.cratesPerfect : band === 'good' ? f.cratesGood : band === 'partial' && G.rng.chance(f.partialCrateChance) ? 1 : 0;
      if (crates && G.rng.chance(conceptBuff(s, 'quartermaster', t))) crates++;
      if (crates) add(s, 'salvage_crate', crates);
      addMoney(s, f.spacebucks[band]);
      addXp(s, 'quartermaster', f.xp[band]);
      recordSolve(s, 'fermi', clamp(1 - score / f.accuracyScale, 0, 1), (t - shownAt) / 1000, t);
      if (crates) emit('drop', `Quartermaster: +${crates} 📦 salvage crate${crates > 1 ? 's' : ''}.`);
      result = h('div.result.' + (band === 'miss' ? 'bad' : 'good'), h('div.small.dim', `Last question: ${problem.prompt}`),
        h('b', band.toUpperCase()), ` — you said ${fmtNum(g, 3)}, reference ${fmtNum(problem.answer, 3)} ${problem.unit} (off by ×${fmtNum(Math.pow(10, score), 3)}). `,
        `+$${f.spacebucks[band]}${crates ? `, +${crates} salvage crate${crates > 1 ? 's' : ''}` : ''}.`,
        h('ol.steps', problem.steps.map(x => h('li', x))));
      markDirty('inv', 'stats', 'side'); save();
      next();
      maybeConcept('quartermaster');
    }
    function draw() {
      const s = G.state, t = now();
      const left = guessesLeft(s, t);
      const nextAt = s.fermi.guesses.length ? s.fermi.guesses[0] + B.time.HOUR : 0;
      const ab = answerBox(problem, submit, { label: 'Estimate', placeholder: 'estimate' });
      mount(body, h('div.panel',
        h('p.small.dim', `Score = |log₁₀(guess / reference)|: ≤${B.fermi.perfect} perfect (2 crates) · ≤${B.fermi.good} good (1 crate) · ≤${B.fermi.partial} partial (30% crate chance).`),
        h('p', 'Guesses left this hour: ', h('b', String(left)), ` / ${B.fermi.maxPerHour}`, left <= 0 ? ` · next in ${fmtTime(nextAt - t)}` : ''),
        left > 0 ? [h('div.prompt', problem.prompt), ab] : h('p.cassie', 'CASSIE: Corporate policy permits ten estimates per hour. Estimate how long until you may estimate again.'),
        result), masteryPanel(['fermi'], 'quartermaster'));
      if (left > 0) ab.focus();
    }
    next();
    let lastLeft = null;
    return {
      tick() { const l = guessesLeft(G.state, now()); if (l !== lastLeft && l <= 1) { lastLeft = l; draw(); } },
      autoplay() { if (guessesLeft(G.state, now()) <= 0) return false; submit(String(problem.answer)); return true; },
    };
  },
};
