// Side-panel tools: Calculator and Scratchpad. initTools() mounts them into #right.
// The calculator's "→ Answer" sends its result to the answer box you used last.
import { h, mount, btn } from './dom.js';
import { prefs, savePrefs } from './prefs.js';
import { evaluate, fmtCalc } from '../lib/calc.js';

let panes = null, active = 'calc';

// --- which answer box receives "→ Answer" --------------------------------------
let lastAnswer = null;
document.addEventListener('focusin', e => { if (e.target.matches?.('input.ans')) lastAnswer = e.target; });
export function targetAnswerInput() {
  const visible = el => el && el.isConnected && el.offsetParent !== null && !el.disabled;
  const modalInput = [...document.querySelectorAll('.modal-back input.ans')].pop();
  if (visible(modalInput)) return modalInput;
  if (visible(lastAnswer)) return lastAnswer;
  return [...document.querySelectorAll('#center input.ans')].find(visible) ?? null;
}
export function sendToAnswer(text) {
  const inp = targetAnswerInput();
  if (!inp) return false; // the button is disabled when there is no answer box
  inp.value = text;
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.focus();
  inp.classList.remove('flash'); void inp.offsetWidth; inp.classList.add('flash');
  return true;
}

export function initTools() {
  const root = document.getElementById('right');
  const calc = calculator();
  const scratch = scratchpad();
  panes = { calc: calc.el, scratch: scratch.el };
  const tabs = h('div.tool-tabs', [['calc', '🔢 Calc'], ['scratch', '✏️ Scratch']].map(([id, label]) =>
    h('button.tool-tab', { 'data-tool': id, on: { click: () => showTool(id) } }, label)));
  mount(root, tabs, calc.el, scratch.el);
  panes.onShow = { scratch: scratch.resize, calc: calc.focus };
  showTool(prefs.tool, false);
  window.addEventListener('resize', () => { if (active === 'scratch') scratch.resize(); });
}
export function showTool(id, remember = true) {
  if (!panes?.[id]) id = 'calc';
  active = id;
  for (const k of ['calc', 'scratch']) panes[k].style.display = k === id ? '' : 'none';
  for (const b of document.querySelectorAll('.tool-tab')) b.classList.toggle('active', b.dataset.tool === id);
  panes.onShow?.[id]?.();
  if (remember) { prefs.tool = id; savePrefs(); }
}

// --- calculator -------------------------------------------------------------------
function calculator() {
  let ans = 0;
  const input = h('input.calc-in', { type: 'text', autocomplete: 'off', spellcheck: 'false', inputmode: 'text', placeholder: 'e.g. 1.5 × 29.5735', 'aria-label': 'calculator expression' });
  const out = h('div.calc-out', '0');
  const hist = h('div.calc-hist');
  const live = () => {
    try { const v = evaluate(input.value, ans); out.textContent = '= ' + fmtCalc(v); out.classList.remove('err'); }
    catch { out.textContent = input.value.trim() ? '…' : '0'; out.classList.remove('err'); }
  };
  input.addEventListener('input', live);
  function equals() {
    try {
      const v = evaluate(input.value, ans);
      if (!isFinite(v)) throw new Error('Not a finite number');
      hist.prepend(h('div.calc-row', { title: 'Click to reuse', on: { click: () => { input.value = fmtCalc(v); live(); input.focus(); } } }, h('span.dim', input.value + ' ='), ' ', h('b', fmtCalc(v))));
      while (hist.children.length > 6) hist.lastChild.remove();
      ans = v; input.value = fmtCalc(v); out.textContent = '= ' + fmtCalc(v); out.classList.remove('err');
      return v;
    } catch (e) { out.textContent = e.message; out.classList.add('err'); return null; }
  }
  input.addEventListener('keydown', e => {
    e.stopPropagation(); // keep keys away from any page-level hotkeys
    if (e.key === 'Enter') { e.preventDefault(); equals(); }
    if (e.key === 'Escape') input.blur(); // back to the hotkeys (Space to pour)
  });
  input.addEventListener('keyup', e => e.stopPropagation());
  const ins = t => () => {
    const a = input.selectionStart ?? input.value.length, b = input.selectionEnd ?? a;
    input.value = input.value.slice(0, a) + t + input.value.slice(b);
    const p = a + t.length; input.setSelectionRange?.(p, p); live();
  };
  const back = () => { const a = input.selectionStart ?? input.value.length, b = input.selectionEnd ?? a;
    if (a !== b) input.value = input.value.slice(0, a) + input.value.slice(b);
    else if (a > 0) { input.value = input.value.slice(0, a - 1) + input.value.slice(a); input.setSelectionRange?.(a - 1, a - 1); } live(); };
  const K = (label, fn, cls = '', title = '') => {
    const b = h('button.key' + (cls ? '.' + cls.split(' ').join('.') : ''), { type: 'button', title }, label);
    b.addEventListener('pointerdown', e => e.preventDefault()); // keep focus (and the caret) in the input
    b.addEventListener('click', () => { fn(); });
    return b;
  };
  // √ and x² work on what's typed: "1225" then √ gives 35. With nothing typed they start a function.
  const applyFn = (wrap, start) => () => {
    if (!input.value.trim()) { ins(start)(); return; }
    input.value = wrap(input.value.trim()); live(); equals();
  };
  const send = () => { if (!targetAnswerInput()) return; const v = equals(); if (v !== null) sendToAnswer(fmtCalc(v)); };
  const keys = [
    K('sin', ins('sin('), 'fn', 'degrees'), K('cos', ins('cos('), 'fn', 'degrees'), K('tan', ins('tan('), 'fn', 'degrees'), K('√', applyFn(x => `sqrt(${x})`, 'sqrt('), 'fn', 'square root of what you typed'), K('x²', applyFn(x => `(${x})^2`, '^2'), 'fn', 'square what you typed'),
    K('asin', ins('asin('), 'fn', 'answer in degrees'), K('acos', ins('acos('), 'fn', 'answer in degrees'), K('atan', ins('atan('), 'fn', 'answer in degrees'), K('log', ins('log('), 'fn', 'base 10'), K('abs', ins('abs('), 'fn'),
    K('7', ins('7')), K('8', ins('8')), K('9', ins('9')), K('(', ins('(')), K(')', ins(')')),
    K('4', ins('4')), K('5', ins('5')), K('6', ins('6')), K('×', ins('×'), 'op'), K('÷', ins('÷'), 'op'),
    K('1', ins('1')), K('2', ins('2')), K('3', ins('3')), K('+', ins('+'), 'op'), K('−', ins('−'), 'op'),
    K('0', ins('0')), K('.', ins('.')), K('×10ⁿ', ins('e'), 'fn', 'scientific notation: 3.2×10⁴ is typed 3.2e4'), K('π', ins('π'), 'fn'), K('Ans', ins('ans'), 'fn', 'last result'),
    K('C', () => { input.value = ''; live(); }, 'danger'), K('⌫', back, 'danger'), K('ln', ins('ln('), 'fn'), K('=', equals, 'eq'), K('xʸ', ins('^'), 'fn'),
  ];
  const sendBtn = K('→ Put result in the answer box', send, 'send wide');
  // Disabled (with a tooltip) whenever no answer box is on screen.
  const syncSend = () => {
    const ok = !!targetAnswerInput();
    if (sendBtn.disabled === !ok) return;
    sendBtn.disabled = !ok;
    sendBtn.title = ok ? 'copy the result into the answer box you used last' : 'No answer box on screen right now.';
  };
  sendBtn.disabled = false; syncSend();
  setInterval(syncSend, 300);
  // Clicking a number in an order types it in.
  document.addEventListener('calc-insert', e => { ins(String(e.detail))(); input.focus({ preventScroll: true }); });
  // Submitting any answer clears the calculator.
  document.addEventListener('answer-submitted', () => { input.value = ''; out.textContent = '0'; out.classList.remove('err'); });
  const el = h('div.pane.panel.calc', h('h3', 'Calculator'), input, out, h('div.calc-keys', keys), sendBtn,
    h('div.small.dim', 'Trig uses degrees. Type or click; Enter = equals. ', 'The yellow button copies the result into the answer box.'), hist);
  return { el, focus: () => setTimeout(() => input.focus({ preventScroll: true }), 0) };
}

// --- scratchpad -------------------------------------------------------------------
function scratchpad() {
  const canvas = h('canvas.scratch');
  const strokes = []; // [{color, width, pts:[[x,y]...]}] in canvas-independent units (fractions of width)
  let cur = null, color = '#ffffff', width = 3, erasing = false;
  const ctx = canvas.getContext('2d');
  function redraw() {
    const W = canvas.width, H = canvas.height, dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const s of strokes) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width * dpr;
      ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
      ctx.beginPath();
      s.pts.forEach(([x, y], i) => i ? ctx.lineTo(x * W, y * W) : ctx.moveTo(x * W, y * W));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] * W + 0.1, s.pts[0][1] * W);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (!r.width) return;
    const w = Math.round(r.width * dpr), hgt = Math.round(r.height * dpr);
    if (canvas.width !== w || canvas.height !== hgt) { canvas.width = w; canvas.height = hgt; }
    redraw();
  }
  const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]; };
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault(); canvas.setPointerCapture?.(e.pointerId);
    cur = { color, width: erasing ? 18 : width, erase: erasing, pts: [pos(e)] }; strokes.push(cur); redraw();
  });
  canvas.addEventListener('pointermove', e => { if (!cur) return; cur.pts.push(pos(e)); redraw(); });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { cur = null; });
  const swatch = c => { const b = h('button.swatch', { type: 'button', title: c, style: { background: c }, on: { click: () => { color = c; erasing = false; mark(b); } } }); return b; };
  const sw = ['#ffffff', '#ffe83d', '#5ee8ff', '#6dff4a', '#ff4d6d'].map(swatch);
  const eraser = btn('Eraser', () => { erasing = true; mark(eraser); }, 'small');
  function mark(b) { for (const x of [...sw, eraser]) x.classList.toggle('on', x === b); }
  mark(sw[0]);
  const el = h('div.pane.panel.scratchpane', h('h3', 'Scratchpad'),
    h('div.row', sw, eraser, btn('Undo', () => { strokes.pop(); redraw(); }, 'small'), btn('Clear', () => { strokes.length = 0; redraw(); }, 'small danger')),
    canvas, h('div.small.dim', 'Draw with the mouse, pen or a finger. Not saved.'));
  return { el, resize: () => requestAnimationFrame(resize) };
}
