// Reusable answer box: number (or sig-fig string) input + unit + submit. Enter submits.
import { h, btn } from './dom.js';
import { parseNumber } from '../systems/grading.js';

export function answerBox(problem, onSubmit, opts = {}) {
  const input = h('input.ans', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: opts.placeholder ?? 'answer',
    'aria-label': 'answer' });
  const msg = h('span.small.bad');
  const submit = () => {
    const v = input.value.trim();
    if (parseNumber(v) === null) { msg.textContent = 'Enter a number (decimals, negatives and 3.2e4 are fine).'; return; }
    msg.textContent = '';
    onSubmit(v, input);
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submit(); } });
  const label = problem?.exponent ? h('span.unit', 'n =') : null;
  const unit = problem?.exponent ? null : h('span.unit', problem?.unit ?? '');
  const el = h('div.row', label, input, unit, btn(opts.label ?? 'Submit', submit, 'primary'), msg);
  el.input = input;
  el.focus = () => setTimeout(() => input.focus(), 0);
  return el;
}
export function stepsList(steps, upTo = Infinity) {
  return h('ol.steps', steps.slice(0, upTo).map(s => h('li', s)));
}
