// A tiny TeX-subset → MathML / plain-text converter, so problem text renders as real maths
// with no library and no network. Browsers render MathML natively (Chrome 109+, Firefox,
// Safari). Pure string functions: also used by the Node tests.
//
// In text, math goes between \( and \) (inline) or \[ and \] (display). Supported inside:
//   numbers, letters (italic variables), + − = < > / ( ) [ ] , . | ! '
//   x^2  x^{-1}  v_0  v_{\text{avg}}  \frac{a}{b}  \sqrt{x}  \text{words}  \unit{fl oz}
//   \vec{v}  \hat{n}  \bar{x}  \times \cdot \div \pm \mp \approx \le \ge \ne \to \infty \circ \degree
//   \sin \cos \tan \arctan \log \ln (upright function names)
//   \Delta \alpha … \omega (Greek), \left( \right) (sizes ignored), spacing \, \; \quad \  \!
// \unit{...} prints an upright unit and is how the unit glossary finds units in a prompt.

const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', kappa: 'κ', pi: 'π',
  rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'ϕ', varphi: 'φ', omega: 'ω', Delta: 'Δ', Sigma: 'Σ', Omega: 'Ω', Theta: 'Θ', Phi: 'Φ' };
const OPS = { times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', approx: '≈', le: '≤', ge: '≥', ne: '≠', to: '→', Rightarrow: '⇒', implies: '⇒',
  int: '∫', sum: '∑', partial: '∂', infty: '∞', circ: '∘', degree: '°', ldots: '…', propto: '∝', lt: '<', gt: '>', sim: '∼' };
const FUNCS = ['sin', 'cos', 'tan', 'arcsin', 'arccos', 'arctan', 'log', 'ln', 'exp'];
const SPACES = { ',': '0.17em', ';': '0.28em', ' ': '0.25em', quad: '1em', qquad: '2em', '!': '0em' };
const ACCENTS = { vec: '→', hat: '^', bar: '¯' };
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '−': '⁻', '+': '⁺', n: 'ⁿ' };
const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', x: 'ₓ', f: 'f' };

// ---- parser: TeX string → list of nodes ----------------------------------------
// node: {k:'num'|'id'|'op'|'text'|'unit'|'space', v} | {k:'frac',a,b} | {k:'sqrt',a} | {k:'acc',acc,a}
//       | {k:'sup', base, e} | {k:'sub', base, s} | {k:'subsup', base, s, e} | {k:'row', a:[...]}
export function parseTex(src) {
  let i = 0;
  const s = String(src);
  const err = m => { throw new Error(`TeX: ${m} at ${i} in "${s}"`); };
  function group() { // {...} or single token
    while (s[i] === ' ') i++;
    if (s[i] === '{') { i++; const a = list('}'); if (s[i] !== '}') err('missing }'); i++; return { k: 'row', a }; }
    const one = atom();
    if (!one) err('missing argument');
    return one;
  }
  function rawGroup() { // {...} as raw text (for \text / \unit)
    while (s[i] === ' ') i++;
    if (s[i] !== '{') err('expected {');
    let depth = 0, j = i;
    for (; j < s.length; j++) { if (s[j] === '{') depth++; else if (s[j] === '}' && --depth === 0) break; }
    if (j >= s.length) err('missing }');
    const t = s.slice(i + 1, j); i = j + 1; return t;
  }
  function atom() {
    const c = s[i];
    if (c === undefined) return null;
    if (c === ' ') { i++; return { k: 'skip' }; }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d+(\.\d+)?|\.\d+)/.exec(s.slice(i));
      if (m) { i += m[0].length; return { k: 'num', v: m[0] }; }
      i++; return { k: 'op', v: '.' };
    }
    if (c === '\\') {
      const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i));
      if (!m) err('bad command');
      i += m[0].length;
      const n = m[1];
      if (n === 'frac') { const a = group(), b = group(); return { k: 'frac', a, b }; }
      if (n === 'sqrt') return { k: 'sqrt', a: group() };
      if (n === 'text' || n === 'mathrm' || n === 'textrm') return { k: 'text', v: rawGroup() };
      if (n === 'unit') return { k: 'unit', v: rawGroup() };
      if (ACCENTS[n]) return { k: 'acc', acc: n, a: group() };
      if (GREEK[n]) return { k: 'id', v: GREEK[n], upright: /^[A-Z]/.test(n) };
      if (OPS[n]) return { k: 'op', v: OPS[n] };
      if (FUNCS.includes(n)) return { k: 'fn', v: n };
      if (n in SPACES) return { k: 'space', v: SPACES[n] };
      if (n === 'left' || n === 'right') { const d = s[i]; i++; return d === '.' ? { k: 'skip' } : { k: 'op', v: d, fence: true }; }
      if (n === '{' || n === '}' || n === '%' || n === '$' || n === '#' || n === '&') return { k: 'op', v: n };
      err('unknown command \\' + n);
    }
    if (c === '{') return group();
    if (c === '}') return null;
    i++;
    if (/[a-zA-Z]/.test(c) || /[Ͱ-Ͽ]/.test(c)) return { k: 'id', v: c };
    if (c === '-') return { k: 'op', v: '−', prefix: unaryOk() };
    if (c === '*') return { k: 'op', v: '×' };
    if (c === '^' || c === '_') err('dangling ' + c);
    return { k: 'op', v: c };
  }
  let prev = null; // last node in the current list: decides whether '-' is a sign or a subtraction
  const unaryOk = () => !prev || (prev.k === 'op' && !')]|'.includes(prev.v)) || prev.k === 'space';
  function list(end) {
    const out = [];
    const saved = prev; prev = null;
    while (i < s.length && s[i] !== end) {
      const a = atom();
      if (!a) break;
      if (a.k === 'skip') continue;
      let node = a;
      // scripts
      for (;;) {
        while (s[i] === ' ') i++;
        if (s[i] === '^') { i++; const e = group(); node = node.k === 'sub' ? { k: 'subsup', base: node.base, s: node.s, e } : { k: 'sup', base: node, e }; }
        else if (s[i] === '_') { i++; const sb = group(); node = node.k === 'sup' ? { k: 'subsup', base: node.base, s: sb, e: node.e } : { k: 'sub', base: node, s: sb }; }
        else break;
      }
      out.push(node); prev = node;
    }
    prev = saved;
    return out;
  }
  const a = list(undefined);
  if (i < s.length) err('unexpected ' + s[i]);
  return a;
}

// A thin space after a function name (sin θ, log₁₀ x) unless an opening bracket follows.
const isFn = n => n && (n.k === 'fn' || ((n.k === 'sub' || n.k === 'sup' || n.k === 'subsup') && n.base.k === 'fn'));
function mlList(a) {
  return a.map((n, j) => ml(n) + (isFn(n) && a[j + 1] && !(a[j + 1].k === 'op' && '(['.includes(a[j + 1].v)) ? '<mspace width="0.17em"></mspace>' : '')).join('');
}
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const STRETCHY_OFF = ' stretchy="false"';
function ml(n) {
  switch (n.k) {
    case 'num': return `<mn>${esc(n.v)}</mn>`;
    case 'id': return n.upright ? `<mi mathvariant="normal">${esc(n.v)}</mi>` : `<mi>${esc(n.v)}</mi>`;
    case 'op': return `<mo${'()[]|'.includes(n.v) && !n.fence ? STRETCHY_OFF : ''}${n.prefix ? ' form="prefix"' : ''}>${esc(n.v)}</mo>`;
    case 'text': return `<mtext>${esc(n.v)}</mtext>`;
    case 'fn': return `<mi mathvariant="normal">${n.v}</mi>`;
    case 'unit': return `<mtext class="u">${esc(unitPretty(n.v))}</mtext>`;
    case 'space': return `<mspace width="${n.v}"></mspace>`;
    case 'row': return `<mrow>${mlList(n.a)}</mrow>`;
    case 'frac': return `<mfrac>${ml(n.a)}${ml(n.b)}</mfrac>`;
    case 'sqrt': return `<msqrt>${ml(n.a)}</msqrt>`;
    case 'acc': return `<mover accent="true">${ml(n.a)}<mo>${ACCENTS[n.acc]}</mo></mover>`;
    case 'sup': return `<msup>${ml(n.base)}${ml(n.e)}</msup>`;
    case 'sub': return `<msub>${ml(n.base)}${ml(n.s)}</msub>`;
    case 'subsup': return `<msubsup>${ml(n.base)}${ml(n.s)}${ml(n.e)}</msubsup>`;
  }
  return '';
}
// Units are written plainly inside \unit{}: "m/s^2" → "m/s²", "cm^3" → "cm³".
export function unitPretty(u) { return String(u).replace(/\^\{?(-?\d)\}?/g, (_, d) => d.split('').map(c => SUP[c] ?? c).join('')); }

export function texToMathML(src, display = false) {
  return `<math${display ? ' display="block"' : ''}><mrow>${mlList(parseTex(src))}</mrow></math>`;
}

// ---- plain-text backend (canvas labels, log lines, tooltips) ---------------------
function scriptText(n, map, wrapL, wrapR) {
  const t = plainNode(n).replace(/\s+/g, '');
  if (t.split('').every(c => map[c])) return t.split('').map(c => map[c]).join('');
  return wrapL + t + wrapR;
}
function plainNode(n) {
  switch (n.k) {
    case 'num': case 'id': case 'text': return n.v;
    case 'fn': return n.v + ' ';
    case 'op': if (n.prefix) return n.v;
      if (n.v === ',') return ', ';
      return ['=', '+', '−', '×', '÷', '≈', '≤', '≥', '≠', '→', '±', '<', '>'].includes(n.v) ? ` ${n.v} ` : n.v;
    case 'unit': return unitPretty(n.v);
    case 'space': return n.v === '0em' ? '' : ' ';
    case 'row': return n.a.map(plainNode).join('');
    case 'frac': { const a = plainNode(n.a).trim(), b = plainNode(n.b).trim(); const w = x => /^[\w.²³⁰¹⁴-⁹·]+$/.test(x) ? x : `(${x})`; return `${w(a)}/${w(b)}`; }
    case 'sqrt': { const a = plainNode(n.a).trim(); return /^[\w.]+$/.test(a) ? `√${a}` : `√(${a})`; }
    case 'acc': return plainNode(n.a) + (n.acc === 'vec' ? '⃗' : n.acc === 'hat' ? '̂' : '̄');
    case 'sup': return plainNode(n.base) + scriptText(n.e, SUP, '^(', ')');
    case 'sub': return plainNode(n.base) + scriptText(n.s, SUB, '_', '');
    case 'subsup': return plainNode(n.base) + scriptText(n.s, SUB, '_', '') + scriptText(n.e, SUP, '^(', ')');
  }
  return '';
}
export function texToPlain(src) {
  return parseTex(src).map(plainNode).join('').replace(/ {2,}/g, ' ').trim()
    .replace(/(^|[(\[,]) ?− /g, '$1−').replace(/= − /g, '= −'); // unary minus: "( − 1)" → "(−1)"
}

// ---- mixed text --------------------------------------------------------------------
const MATH_RE = /\\\((.*?)\\\)|\\\[(.*?)\\\]/gs;
// Split "text \(math\) text" into [{text}|{math, display}].
export function splitMath(str) {
  const out = []; let last = 0;
  for (const m of String(str).matchAll(MATH_RE)) {
    if (m.index > last) out.push({ text: str.slice(last, m.index) });
    out.push({ math: m[1] ?? m[2], display: m[2] !== undefined });
    last = m.index + m[0].length;
  }
  if (last < String(str).length) out.push({ text: String(str).slice(last) });
  return out;
}
// Whole string as plain text (for canvas, logs, title attributes).
export function plain(str) { return splitMath(str).map(p => p.text ?? texToPlain(p.math)).join(''); }
// Whole string as HTML (text escaped, math as MathML).
export function toHTML(str) { return splitMath(str).map(p => p.text !== undefined ? esc(p.text) : texToMathML(p.math, p.display)).join(''); }
// Units mentioned via \unit{...} in a string.
export function unitsIn(str) { return [...String(str).matchAll(/\\unit\{([^}]*)\}/g)].map(m => m[1]); }
