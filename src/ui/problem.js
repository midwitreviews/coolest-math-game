// Reusable answer box: number (or sig-fig string) input + unit + submit. Enter submits.
import { h, btn } from './dom.js';
import { parseNumber } from '../systems/grading.js';
import { G } from '../game.js';
import { unitsButton } from './units.js';

export function answerBox(problem, onSubmit, opts = {}) {
  const input = h('input.ans', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: opts.placeholder ?? 'answer',
    'aria-label': 'answer' });
  const msg = h('span.small.bad');
  const submit = () => {
    const v = input.value.trim();
    if (parseNumber(v) === null) { msg.textContent = 'Enter a number (decimals, negatives and 3.2e4 are fine).'; return; }
    msg.textContent = '';
    document.dispatchEvent(new CustomEvent('answer-submitted'));
    onSubmit(v, input);
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submit(); } });
  const label = problem?.exponent ? h('span.unit', problem.expLabel ?? 'n =') : null;
  const unit = problem?.exponent ? null : h('span.unit', problem?.unit ?? '');
  const row = h('div.row', label, input, unit, btn(opts.label ?? 'Submit', submit, 'primary'), unitsButton(problem), msg);
  const el = h('div.answer', row, keypad(() => input, submit));
  el.input = input;
  el.focus = () => setTimeout(() => input.focus(), 0);
  return el;
}
export function stepsList(steps, upTo = Infinity) {
  return h('ol.steps', steps.slice(0, upTo).map(s => h('li', s)));
}

// On-screen number pad for answer boxes (toggle in Settings). Buttons don't steal focus.
export function keypad(getInput, onEnter) {
  if (G.state?.settings?.keypad === false) return null;
  const typeKey = t => {
    const inp = getInput(); if (!inp) return;
    const a = inp.selectionStart ?? inp.value.length, b = inp.selectionEnd ?? a;
    if (t === '⌫') {
      if (a !== b) inp.value = inp.value.slice(0, a) + inp.value.slice(b);
      else if (a > 0) { inp.value = inp.value.slice(0, a - 1) + inp.value.slice(a); inp.setSelectionRange?.(a - 1, a - 1); }
    } else if (t === 'C') inp.value = '';
    else if (t === '±') inp.value = inp.value.startsWith('-') ? inp.value.slice(1) : '-' + inp.value;
    else { inp.value = inp.value.slice(0, a) + t + inp.value.slice(b); inp.setSelectionRange?.(a + t.length, a + t.length); }
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const key = (label, t = label, cls = '', title = '') => {
    const b = h('button.key' + (cls ? '.' + cls : ''), { type: 'button', title }, label);
    b.addEventListener('pointerdown', e => e.preventDefault());
    b.addEventListener('click', () => { if (t === 'enter') onEnter?.(); else { getInput()?.focus({ preventScroll: true }); typeKey(t); } });
    return b;
  };
  return h('div.keypad',
    key('7'), key('8'), key('9'), key('⌫', '⌫', 'danger', 'delete'),
    key('4'), key('5'), key('6'), key('±', '±', 'fn', 'change sign'),
    key('1'), key('2'), key('3'), key('×10ⁿ', 'e', 'fn', 'scientific notation: 3.2×10⁴ is typed 3.2e4'),
    key('0'), key('.'), key('C', 'C', 'danger', 'clear'), key('⏎', 'enter', 'eq', 'submit'));
}
