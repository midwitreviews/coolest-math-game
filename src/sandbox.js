// Component sandbox: generate any problem type, answer it, see the grade and worked steps.
import { h, mount, btn } from './ui/dom.js';
import { answerBox, stepsList } from './ui/answer.js';
import { initTools } from './ui/tools.js';
import { onProblemUnits } from './ui/units.js';
import { PROBLEMS, TYPE_IDS, generate } from './problems/registry.js';
import { gradeMinigame } from './lib/grading.js';
import { RNG } from './lib/rng.js';
import { pct } from './lib/format.js';

const center = document.getElementById('center');
const rng = new RNG();
const typeSel = h('select', { 'aria-label': 'problem type' }, TYPE_IDS.map(id => h('option', { value: id }, `${PROBLEMS[id].title} (${id})`)));
const diffSel = h('select', { 'aria-label': 'difficulty' }, [1, 2, 3].map(d => h('option', { value: d }, `difficulty ${d}`)));
const card = h('div.panel');

function next() {
  const p = generate(typeSel.value, rng, Number(diffSel.value));
  const result = h('div.result');
  const box = answerBox(p, input => {
    const g = gradeMinigame(p, input);
    mount(result,
      h('p', g.perfect ? 'Perfect.' : g.accuracy > 0 ? `Accuracy ${pct(g.accuracy)}.` : 'Not close enough.',
        ` Key: ${p.answer}`),
      stepsList(p.steps));
  });
  mount(card, h('p.prompt', p.prompt), p.choices ? h('ol.choices', p.choices.map(c => h('li', `\(${c}\)`))) : null, box, result);
  onProblemUnits(p);
  box.focus();
}

mount(center,
  h('h1', 'Component sandbox'),
  h('p.dim', 'Reused pieces only: generators, TeX, answer box, grading, calculator, scratchpad, unit glossary.'),
  h('div.row', typeSel, diffSel, btn('New problem', next, 'primary')),
  card);
initTools();
next();
