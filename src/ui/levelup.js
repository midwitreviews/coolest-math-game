// Level-up banner (SPEC §2.5): a big non-blocking banner with a CASSIE quip and what the level unlocked.
import { h, mount } from './dom.js';
import { G } from '../game.js';
import { B } from '../balance.js';
import { on } from '../events.js';
import { JOB_NAMES } from '../systems/jobs.js';
import { quip } from '../content/cassie.js';

let el = null, timer = null, cur = null;
function show() {
  if (!el) { el = h('div#levelup'); document.body.append(el); el.addEventListener('click', hide); }
  mount(el, h('div.lvl-title', cur.title ?? `${JOB_NAMES[cur.job].toUpperCase()} LEVEL ${cur.level}!`),
    cur.unlocks.length ? h('ul', cur.unlocks.map(u => h('li', u))) : null,
    cur.quip ? h('p.cassie.small', `CASSIE: ${cur.quip}`) : null);
  el.classList.add('on');
  clearTimeout(timer); timer = setTimeout(hide, B.loop.levelBannerMs);
}
function hide() { el?.classList.remove('on'); cur = null; }
export function initLevelBanner() {
  on(e => {
    if (e.kind === 'levelup') { cur = { job: e.data.job, level: e.data.level, unlocks: cur?.job === e.data.job ? cur.unlocks : [], quip: quip('levelup', G.rng) }; show(); }
    else if (e.kind === 'unlock' && e.data.banner) { cur = { title: e.data.banner, unlocks: [e.text], quip: '' }; show(); }
    else if (e.kind === 'unlock' && cur && e.data.job === cur.job) { cur.unlocks.push(e.text.replace(/^Unlocked: /, '')); show(); }
  });
}
