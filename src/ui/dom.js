// Tiny DOM helper: h('div.cls#id', {attrs, on:{click}}, ...children)
// String children containing \( … \) or \[ … \] are rendered as maths (see src/tex.js).
import { toHTML } from '../lib/tex.js';
export function h(tag, props, ...kids) {
  if (props === null || typeof props !== 'object' || props instanceof Node || Array.isArray(props)) { kids.unshift(props); props = {}; }
  const m = tag.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
  const el = document.createElement(m[1] || 'div');
  for (const part of (m[2] || '').match(/[.#][\w-]+/g) || []) {
    if (part[0] === '.') el.classList.add(part.slice(1)); else el.id = part.slice(1);
  }
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) { if (p.startsWith('--')) el.style.setProperty(p, x); else el.style[p] = x; }
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'cls') el.className += ' ' + v;
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, kids);
  return el;
}
function append(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k === null || k === undefined || k === false) continue;
    el.appendChild(k instanceof Node ? k : textOrMath(String(k)));
  }
}
const HAS_MATH = /\\[([]/;
function textOrMath(t) {
  if (!HAS_MATH.test(t)) return document.createTextNode(t);
  const span = document.createElement('span');
  span.className = 'rich';
  span.innerHTML = toHTML(t);
  return span;
}
// For text that must stay plain (canvas, title attributes, log lines) use plain() from tex.js.
export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
export function mount(el, ...kids) { clear(el); append(el, kids); return el; }
export function bar(frac, label = '', cls = '') {
  const f = Math.max(0, Math.min(1, frac || 0));
  return h(`div.bar${cls ? '.' + cls : ''}`, h('i', { style: { width: (f * 100).toFixed(1) + '%' } }), h('span', label));
}
export function btn(label, onClick, cls = '', props = {}) {
  return h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { ...props, on: { click: onClick, ...(props.on || {}) } }, label);
}
