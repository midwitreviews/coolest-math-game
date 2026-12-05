// Juice: small, cheap effects that make actions feel good. Particles, floating numbers, shakes,
// confetti and a money counter that rolls. Everything is CSS-animated DOM that removes itself,
// and nothing runs when the player's system asks for reduced motion.
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function layer() {
  let el = document.getElementById('fx');
  if (!el) { el = document.createElement('div'); el.id = 'fx'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); }
  return el;
}
function centre(target) {
  if (!target) return { x: innerWidth / 2, y: innerHeight / 3 };
  if ('x' in target && 'y' in target && !(target instanceof Element)) return target;
  const r = target.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
function spawn(cls, text, x, y, vars = {}, ms = 1000) {
  const el = document.createElement('span');
  el.className = cls; el.textContent = text;
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  layer().append(el);
  setTimeout(() => el.remove(), ms);
  return el;
}

export const juice = {
  // A ring of emoji or sparks flying out of an element.
  burst(target, glyphs = ['✨'], n = 14) {
    if (reduced()) return;
    const { x, y } = centre(target);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = 70 + Math.random() * 90;
      spawn('fx-bit', glyphs[i % glyphs.length], x, y, { '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d - 30}px`, '--rot': `${(Math.random() - 0.5) * 540}deg` }, 900);
    }
  },
  // A number (or word) that floats up from a point and fades: "+$4.20".
  pop(text, target, cls = '') {
    if (reduced()) return;
    const { x, y } = centre(target);
    spawn('fx-pop' + (cls ? ' ' + cls : ''), text, x + (Math.random() - 0.5) * 30, y, {}, 1100);
  },
  shake(el) {
    if (!el || reduced()) return;
    el.classList.remove('fx-shake'); void el.offsetWidth; el.classList.add('fx-shake');
    setTimeout(() => el.classList.remove('fx-shake'), 450);
  },
  // A short bounce on an element, for something that just changed (a counter, a chip).
  bump(el) {
    if (!el || reduced()) return;
    el.classList.remove('fx-bump'); void el.offsetWidth; el.classList.add('fx-bump');
  },
  // Confetti from the top of the screen, for the big moments (a department restored).
  confetti(n = 70) {
    if (reduced()) return;
    const colours = ['#ffcf4a', '#5fe08a', '#6fd3ff', '#ff7ab6', '#c58bff', '#ff8a3c'];
    for (let i = 0; i < n; i++) {
      const el = spawn('fx-confetti', '', Math.random() * innerWidth, -20, {
        '--fall': `${innerHeight + 60}px`, '--drift': `${(Math.random() - 0.5) * 240}px`, '--spin': `${(Math.random() - 0.5) * 1440}deg`,
        '--delay': `${Math.random() * 0.6}s`, '--dur': `${1.8 + Math.random() * 1.4}s`,
      }, 3800);
      el.style.background = colours[i % colours.length];
    }
  },
};

// A money readout that rolls toward its value instead of jumping, and pops "+$x" on gains.
export function rollingMoney(el, format, popAt) {
  let shown = null, target = 0, pending = 0, lastPop = 0;
  return value => {
    if (shown === null) { shown = target = value; el.textContent = format(value); return; }
    const gain = value - target;
    target = value;
    if (gain > 0.004) {
      pending += gain;
      const now = performance.now();
      if (now - lastPop > 450) { juice.pop(`+${format(pending)}`, popAt(), 'money-pop'); pending = 0; lastPop = now; juice.bump(el); }
    }
    shown = reduced() || Math.abs(target - shown) < 0.005 ? target : shown + (target - shown) * 0.35;
    el.textContent = format(shown);
  };
}
