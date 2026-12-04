// Answer widgets for boss problem parts (SPEC §7): one per part kind. Each returns an element with
// .focus() and calls onSubmit(input) with the kind's input shape (see systems/bossgrade.js).
import { h, btn } from './dom.js';
import { answerBox, keypad } from './problem.js';
import { unitsButton } from './units.js';

const submitted = () => document.dispatchEvent(new CustomEvent('answer-submitted'));
const plainUnit = u => String(u ?? '').replace(/\\unit\{([^}]*)\}/g, '$1');

export function bossAnswer(part, problem, onSubmit) {
  const forUnits = { unit: part.unit, prompt: `${problem.intro} ${part.q}` };
  switch (part.kind) {
    case 'num': case 'sig': case 'log': {
      const ab = answerBox({ ...forUnits, unit: part.unit === '%' ? '%' : part.unit }, v => onSubmit(v),
        { label: 'Submit', placeholder: part.kind === 'log' ? 'estimate' : part.kind === 'sig' ? 'with sig figs' : 'answer' });
      return ab;
    }
    case 'qty': {
      let last = null;
      const input = h('input.ans', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '1 to 1000', 'aria-label': 'number' });
      const sel = h('select.unitpick', { 'aria-label': 'unit' }, h('option', { value: '' }, 'unit…'), part.units.map(u => h('option', { value: u.u }, u.u)));
      const go = () => { submitted(); onSubmit({ value: input.value.trim(), unit: sel.value }); };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } });
      input.addEventListener('focus', () => { last = input; });
      const el = h('div.answer', h('div.row', input, sel, btn('Submit', go, 'primary'), unitsButton(forUnits)), keypad(() => last ?? input, go));
      el.focus = () => setTimeout(() => input.focus(), 0);
      return el;
    }
    case 'fields': {
      let last = null;
      const inputs = part.fields.map((f, i) => {
        const inp = h('input.ans.small-ans', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': f.label, placeholder: part.layout === 'dims' ? '0' : f.label });
        inp.addEventListener('focus', () => { last = inp; });
        inp.addEventListener('keydown', e => {
          if (e.key !== 'Enter') return;
          e.preventDefault(); e.stopPropagation();
          if (i < inputs.length - 1) inputs[i + 1].focus(); else go();
        });
        return inp;
      });
      const go = () => { submitted(); onSubmit(inputs.map(x => x.value.trim())); };
      const row = part.layout === 'dims'
        ? h('div.row.dims', part.fields.map((f, i) => h('span.dimbox', h('span.dimbase', f.label), h('sup', inputs[i]))), btn('Submit', go, 'primary'))
        : h('div.row', part.fields.map((f, i) => h('label.fieldbox', h('span.flabel', f.label), inputs[i])),
          part.unit ? h('span.unit', plainUnit(part.unit)) : null, btn('Submit', go, 'primary'), unitsButton(forUnits));
      const el = h('div.answer', row, keypad(() => last ?? inputs[0], go));
      el.focus = () => setTimeout(() => inputs[0].focus(), 0);
      return el;
    }
    case 'pick': {
      const boxes = part.options.map(() => h('input', { type: 'checkbox' }));
      const go = () => { submitted(); onSubmit(boxes.map((b, i) => (b.checked ? i : -1)).filter(i => i >= 0)); };
      const el = h('div.answer.pickans',
        h('div.picklist', part.options.map((o, i) => h('label.pickopt', boxes[i], h('span', `\\(${o.tex}\\)`)))),
        h('div.row', btn('Submit', go, 'primary'), h('span.small.dim', 'Tick every one that applies (maybe all, maybe none).')));
      el.focus = () => {};
      return el;
    }
    default: return h('div', 'Unknown answer kind');
  }
}
