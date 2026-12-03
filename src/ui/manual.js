// Training Manuals tab and pages.
import { h, mount, btn } from './dom.js';
import { G, setProblem } from '../game.js';
import { viewTitle } from './layout.js';
import { PROBLEMS, TYPE_IDS, generate } from '../problems/registry.js';
import { MANUALS, CALCULUS } from '../content/manuals.js';
import { answerBox, stepsList } from './problem.js';
import { gradeMinigame } from '../systems/grading.js';
import { peakRank } from '../systems/mastery.js';
import { RNG } from '../rng.js';
import { UNITS } from '../content/units.js';

const CREDIT = 'Adapted from OpenStax University Physics Vol. 1, CC BY 4.0';

// A manual page element. key is a problem type or a CALCULUS key.
export function manualPage(key) {
  const calc = CALCULUS[key];
  const type = calc ? calc.type : key;
  const P = PROBLEMS[type], M = calc ?? MANUALS[type];
  const ex = h('div'), tryEl = h('div');
  const newExample = () => {
    const p = generate(type, G.rng, 2);
    mount(ex, h('div.prompt', p.prompt), stepsList(p.steps));
  };
  const newTry = () => {
    const p = generate(type, G.rng, 2);
    setProblem(p);
    const fb = h('div');
    const ab = answerBox(p, v => {
      const g = gradeMinigame(p, v);
      const ok = p.grade === 'sigfig' ? g.correct : p.grade === 'log' ? g.e <= Math.log10(3) : g.e <= (p.grade === 'rel' ? 0.01 : p.grade === 'angle' ? 1 : 0.01);
      const ans = p.grade === 'sigfig' ? p.answerStr : (+p.answer.toPrecision(5)).toString();
      mount(fb, h('div.result' + (ok ? '.good' : '.bad'), ok ? 'Correct!' : `Not quite. Answer: ${ans} ${p.unit}.`,
        p.grade === 'sigfig' && !ok && g.valueOk ? ' (Right value, wrong number of significant figures.)' : ''), stepsList(p.steps));
    }, { label: 'Check' });
    mount(tryEl, h('div.prompt', p.prompt), ab, fb, btn('Another one', newTry, 'small'));
  };
  newExample(); newTry();
  return h('div',
    h('h2', calc ? calc.title : `${P.title} (§${P.section})`),
    M.explain.map(s => h('p', s)),
    h('div.formula', Array.isArray(M.formula) ? M.formula.map(f => `\\[${f}\\]`) : M.formula),
    h('h3', 'Worked example'), ex, btn('New example', newExample, 'small'),
    h('h3', 'Try one'), h('p.small.dim', 'Practice here does not count toward mastery.'), tryEl,
    h('p.small', h('a', { href: P.openstax, target: '_blank', rel: 'noopener' }, `OpenStax §${calc ? calc.section : P.section}`), ` · ${CREDIT}`));
}

// Every unit the game uses, grouped by what it measures.
export function unitsPage() {
  const kinds = [...new Set(Object.values(UNITS).map(u => u.kind))];
  return h('div',
    h('h2', '📏 Units glossary'),
    h('p', 'A unit says what a number counts. "5 m" is five metres; "5" alone means nothing. A slash is read "per": m/s is metres per second. A small ² or ³ means squared or cubed.'),
    kinds.map(k => [h('h3', k[0].toUpperCase() + k.slice(1)),
      h('table.t.units', Object.entries(UNITS).filter(([, u]) => u.kind === k).map(([sym, u]) =>
        h('tr', h('td.usym', `\\(\\unit{${sym}}\\)`), h('td', h('b', u.name)), h('td.small', u.what))))]));
}

export const manualsView = {
  render(root, opts = {}) {
    const s = G.state;
    const page = h('div.panel');
    const keys = [...TYPE_IDS, ...Object.keys(CALCULUS)];
    const usable = k => CALCULUS[k] ? !!s.unlocks[CALCULUS[k].unlock] : true;
    const show = k => { if (k === 'units') { mount(page, unitsPage()); return; } if (!usable(k)) return; mount(page, manualPage(k)); };
    root.append(viewTitle('manuals', '📚 Training Manuals'),
      h('div.panel', h('div.row', keys.map(k => {
        const ok = usable(k);
        const label = CALCULUS[k] ? CALCULUS[k].title.replace('Calculus Refresher: ', '∫ ') : `${PROBLEMS[k].section} ${k}${peakRank(s, k) ? ` ★${peakRank(s, k)}` : ''}`;
        return btn(ok ? label : `🔒 ${label}`, () => show(k), 'small', { disabled: !ok, title: ok ? '' : 'Unlocked by a Chapter 3 boss' });
      }), btn('📏 Units', () => show('units'), 'small'))), page);
    show(opts.type ?? 'unit-volume');
  },
};
