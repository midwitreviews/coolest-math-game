// Modals, toasts, tooltips.
import { h, mount, btn } from './dom.js';
import { B } from '../balance.js';

const stack = [];
export function modal(title, body, buttons = [{ label: 'OK' }], opts = {}) {
  const root = document.getElementById('modal-root');
  let close;
  const back = h('div.modal-back', { on: { click: e => { if (e.target === back && !opts.locked) close(); } } });
  const box = h('div.modal', h('h2', title), body,
    h('div.row', { style: { marginTop: '10px', justifyContent: 'flex-end' } },
      buttons.map(b => btn(b.label, () => { if (b.onClick?.() === false) return; close(); }, b.cls || ''))));
  back.appendChild(box);
  root.appendChild(back);
  stack.push(back);
  close = () => { back.remove(); const i = stack.indexOf(back); if (i >= 0) stack.splice(i, 1); opts.onClose?.(); };
  const f = box.querySelector('input'); if (f) setTimeout(() => f.focus(), 0);
  return { close, box };
}
export function anyModalOpen() { return stack.length > 0; }
export function closeTopModal() { const m = stack[stack.length - 1]; if (m) m.querySelector('.btn:last-child')?.click(); }

export function toast(text, cls = '') {
  const root = document.getElementById('toasts');
  const t = h('div.toast' + (cls ? '.' + cls : ''), text);
  root.appendChild(t);
  setTimeout(() => t.remove(), B.loop.toastMs);
  while (root.children.length > 5) root.firstChild.remove();
}

let tipEl = null;
export function tooltip(el, fn) {
  el.addEventListener('mouseenter', e => { hideTip(); tipEl = h('div.tooltip', fn()); document.body.appendChild(tipEl); moveTip(e); });
  el.addEventListener('mousemove', moveTip);
  el.addEventListener('mouseleave', hideTip);
}
function moveTip(e) {
  if (!tipEl) return;
  const x = Math.min(e.clientX + 14, window.innerWidth - tipEl.offsetWidth - 8);
  const y = Math.min(e.clientY + 14, window.innerHeight - tipEl.offsetHeight - 8);
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
}
export function hideTip() { tipEl?.remove(); tipEl = null; }
export { mount };
