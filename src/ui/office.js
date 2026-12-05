// The Lawyer's office tab (DESIGN.md §10): the docket, a case file with its exhibit and answer box,
// the GRANTED / DENIED stamp, precedents and filing cabinets, waivers, and the permit shop.
import { B } from '../balance.js';
import { G } from '../game/context.js';
import {
  CASE_TYPES, SHOP_IDS, answerCase, appealCase, settleCase, canSettle, standing, standingCount, waiverOn, canBuyPermit, buyPermit,
} from '../game/office.js';
import {
  SOURCE_INFO, LOSS_STAMP, NEXT_STAMP, TYPE_INFO, CLAIMS, PARTIES, CREW, INVENTIONS, LAWSUITS, RESTORE_CASES, OVERTURNED,
  WAIVER_INFO, SHOP_INFO, OFFICE_STORY, OFFICE_DARK,
} from '../content/office.js';
import { CRISES } from '../content/bar.js';
import { h, btn } from './dom.js';
import { act, toast, showTab } from './app.js';
import { answerBox, stepsList } from './answer.js';
import { clickableMath } from './seat.js';
import { sfx } from './sfx.js';
import { juice } from './juice.js';
import { pct, fmtNum, fmtTime } from '../lib/format.js';

export const office = { caseId: null };
export const permitText = n => `📜 ${fmtNum(Math.floor(n + 1e-9), 4)}`;
const pick = (list, n) => list[n % list.length];
// An element whose text follows the game every tick (refresh() calls .live on [data-live]).
function liveEl(tag, fn) { const el = h(tag, { 'data-live': '1' }); el.live = () => { el.textContent = fn(); }; el.live(); return el; }

// A case's title and claim, from its source (and its id, for variety).
export function caseTitle(c) {
  if (c.source === 'lawsuit') return (LAWSUITS[c.crisis] ?? LAWSUITS.firmware).title;
  if (c.source === 'restore') return RESTORE_CASES[c.job].title;
  if (c.source === 'crew') return `The Station v. ${pick(CREW, c.id)}`;
  if (c.source === 'patent') return `Patent application: ${pick(INVENTIONS, c.id)}`;
  if (c.source === 'inspection') return `Health inspection: ${pick(['the ice machine', 'the snack extruder', 'the pizza press', 'the coffee urn'], c.id)}`;
  if (c.source === 'appeal') return `On appeal: ${TYPE_INFO[c.type].name}`;
  return `${pick(PARTIES, c.id)} v. ${pick(PARTIES, c.id * 7 + 3)}`.replace(/^./, m => m.toUpperCase());
}
function caseClaim(c) {
  if (c.source === 'lawsuit') return (LAWSUITS[c.crisis] ?? LAWSUITS.firmware).claim;
  if (c.source === 'restore') return RESTORE_CASES[c.job].claim;
  if (c.source === 'appeal') return OVERTURNED;
  return pick(CLAIMS[c.type], c.id);
}
function rewardText(c) {
  const r = B.office.sources[c.source].reward, out = [];
  if (r.permits) out.push(`${r.permits} permit${r.permits === 1 ? '' : 's'}`);
  if (SOURCE_INFO[c.source].pays) out.push(SOURCE_INFO[c.source].pays);
  if (c.source === 'restore') out.push(`the permit to restore the ${c.job === 'cargo' ? 'cargo hold' : c.job === 'hydroponics' ? 'hydroponics bay' : 'launch tower'}`);
  if (c.source === 'appeal') out.push('your precedent back');
  return out.join(' + ');
}

// ---- the stamp -----------------------------------------------------------------------------
function stamp(text, cls) {
  const el = h('div.stamp.' + cls, h('span', text));
  document.body.append(el);
  setTimeout(() => el.remove(), 1500);
}

// ---- main panel ------------------------------------------------------------------------------
export function officeSig() {
  const s = G.s, o = s.office;
  return JSON.stringify([o.open, office.caseId, o.docket.map(c => [c.id, c.done, c.lost]), Object.keys(o.precedent), Object.keys(o.overturned)]);
}
export function officePanel() {
  const s = G.s, o = s.office;
  if (!o.open) return [h('div.dept-hero.dark.office-hero', h('h2', '🌑 Lawyer\'s office ', h('span.small.dim', '(closed)')), h('p', OFFICE_DARK))];
  const c = o.docket.find(x => x.id === office.caseId);
  if (c) return caseView(c);
  office.caseId = null;
  return [hero(), docketView()];
}
function hero() {
  const s = G.s, o = s.office, n = standingCount(s);
  return h('div.dept-hero.office-hero',
    h('h2', '⚖️ Lawyer\'s office ', h('span.small.dim', `· ${o.won} won, ${o.lost} lost`)),
    h('p.small', OFFICE_STORY),
    h('div.office-stats', liveEl('span.permit-big', () => permitText(G.s.office.permits)),
      h('span.small.dim', n ? ` · ${n} filing cabinet${n === 1 ? '' : 's'} making a permit every ${fmtTime(B.office.cabinetSec / n * 1000)}` : ' · win a precedent to start a filing cabinet')));
}
function docketView() {
  const s = G.s, o = s.office;
  const order = c => ({ restore: 0, appeal: 1, lawsuit: 2 }[c.source] ?? 3);
  const list = [...o.docket].sort((a, b) => order(a) - order(b) || a.id - b.id);
  return h('div.panel.docket', h('h3', '🗂️ The docket ', h('span.small.dim', '(cases never expire; new ones arrive while you\'re away)')),
    list.length ? h('div.folders', list.map(c => {
      const si = SOURCE_INFO[c.source];
      return h('button.folder.' + c.source + (c.lost ? '.lost' : ''), { type: 'button', on: { click: () => { office.caseId = c.id; act(() => {}); } } },
        h('div.tab-label', `${si.icon} ${si.name}`),
        h('b.case-title', caseTitle(c)),
        h('div.small.dim', `${TYPE_INFO[c.type].name} · Ch ${TYPE_INFO[c.type].ch}${c.q > 1 ? ` · cross-examination, ${c.q} questions` : ''}`),
        h('div.small.reward', c.lost ? '✗ Lost: appeal or settle' : `Wins: ${rewardText(c)}`));
    })) : h('p.small.dim', 'Nothing on the desk. Have an espresso. Somebody will sue somebody soon.'));
}
function caseView(c) {
  const si = SOURCE_INFO[c.source], p = c.problem;
  const back = btn('← Back to the docket', () => { office.caseId = null; act(() => {}); }, 'small');
  const file = h('div.case-file',
    h('div.case-head', h('span.case-src', `${si.icon} ${si.name}`), h('span.case-concept', `${TYPE_INFO[c.type].name} · OpenStax Ch ${TYPE_INFO[c.type].ch}`)),
    h('h2.case-title', caseTitle(c)),
    h('p.claim', caseClaim(c)),
    c.q > 1 ? h('div.small.dim', `Question ${c.done + 1} of ${c.q}`) : null,
    h('div.exhibit', h('div.exhibit-tag', 'EXHIBIT'), clickableMath(h('div.prompt', p.prompt)),
      p.data ? h('ul.small', p.data.map(d => h('li', d))) : null),
    h('div.small.dim', p.grade === 'log' ? (p.oom ? 'The court accepts the nearest power of ten.' : 'The court accepts anything within a factor of ten.')
      : p.grade === 'sigfig' ? 'Write it with the right number of significant figures.' : `Within ${pct(B.office.passErr)} wins.`));
  if (c.lost) {
    const settle = canSettle(c)
      ? btn(`Settle · ${fmtNum(B.office.sources[c.source].reward.permits * B.office.settleFrac || 0, 3)} permits, case closed`, () => {
        act(st => settleCase(st, c.id, G.rng)); office.caseId = null; toast('Settled out of court.', '', 2500); act(() => {});
      }) : h('span.small.dim', 'A permit can\'t be settled, but appeals are free and unlimited.');
    return [back, h('div.panel.case.lost', file, h('div.verdict.bad', `${LOSS_STAMP}. Here is how it goes:`), clickableMath(stepsList(p.steps)),
      h('div.row', btn('Appeal (new numbers)', () => { act(st => appealCase(st, c.id, G.rng)); }, 'primary'), settle))];
  }
  const box = answerBox(p, v => {
    const r = act(st => answerCase(st, c.id, v, G.rng));
    if (!r) return;
    if (!r.win) { sfx('gavel'); stamp(LOSS_STAMP, 'denied'); juice.shake(document.querySelector('.case-file')); act(() => {}); return; }
    sfx('stamp');
    if (r.next) { stamp(NEXT_STAMP, 'granted'); act(() => {}); return; }
    stamp(si.stamp, 'granted');
    juice.burst(document.querySelector('.case-file'), ['📜', '⚖️', '✨']);
    const paid = r.paid ?? {};
    toast(h('div', h('b', `${si.stamp}!`), h('div.small', [
      paid.permits ? `+${fmtNum(paid.permits, 3)} permit${paid.permits === 1 ? '' : 's'}` : null,
      paid.crate ? `A crate of "evidence": ${Object.entries(paid.crate.stock).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(', ')}` : null,
      paid.waiver ? `${WAIVER_INFO[paid.waiver].name} for ${fmtTime(B.office.waivers[paid.waiver].sec * 1000)}` : null,
      c.job ? 'Restoration permit granted: the repair can start.' : null,
    ].filter(Boolean).join(' · '))), 'good', 4500);
    if (r.precedentNow) toast(h('div', h('b', `🏛️ Precedent set: ${TYPE_INFO[c.type].name}`), h('div.small', 'New cases of this kind settle themselves, and a filing cabinet starts making permits.')), 'good', 6000);
    office.caseId = null;
    setTimeout(() => act(() => {}), 650);
  }, { label: 'Rest my case' });
  box.focus();
  return [back, h('div.panel.case', file, box)];
}

// ---- side panel: precedents, waivers ---------------------------------------------------------
export function officeSideSig() {
  const s = G.s, o = s.office;
  return JSON.stringify([o.open, o.wins, o.precedent, o.overturned, Object.keys(B.office.waivers).map(w => waiverOn(s, w))]);
}
export function officeSide() {
  const s = G.s, o = s.office;
  if (!o.open) return [h('h3', '🌑 Filing cabinets'), h('p.small.dim', 'Mouldy and empty.')];
  const N = B.office.precedentWins;
  return [h('h3', '🗄️ Precedents ', h('span.small.dim', `(win ${N} of a kind by hand)`)),
    h('div.precedents', CASE_TYPES.map(t => {
      const st = o.overturned[t] ? 'overturned' : o.precedent[t] ? 'standing' : 'open';
      return h('div.prec.' + st, h('b', TYPE_INFO[t].name),
        st === 'standing' ? h('span.small.ok', ' ✓ precedent: settles itself, cabinet running')
          : st === 'overturned' ? h('span.small.bad', ' ✗ overturned: win its appeal')
            : h('span.small.dim', ` ${Math.min(o.wins[t], N)}/${N}`),
        h('div.prec-bar', h('i', { style: `width:${Math.min(1, o.wins[t] / N) * 100}%` })));
    })),
    h('h4', 'Waivers'),
    Object.keys(B.office.waivers).map(w => {
      const on = waiverOn(s, w), info = WAIVER_INFO[w];
      return h('div.small', `${info.icon} ${info.name}: `, on
        ? liveEl('span.ok', () => `on for ${fmtTime(Math.max(0, G.s.office.waivers[w] - G.s.time) * 1000)}: ${info.blurb(pct(B.office.waivers.health.pass))}`)
        : h('span.dim', `none (win a ${w === 'health' ? 'health inspection' : 'patent review'})`));
    })];
}

// ---- the Lawyer's shop (permits) -------------------------------------------------------------
export function officeShopSig() { const s = G.s; return JSON.stringify([s.office.open, Math.floor(s.office.permits), s.owned, s.cargo.open, s.botany.open]); }
export function officeShop() {
  const s = G.s;
  const head = h('div.shop-head', h('h3', '🏛️ Lawyer\'s shop'), h('div.small', h('span.pays', '📜 Pays in permits'), ' ', h('span.dim', '· more of things, in every department')));
  if (!s.office.open) return [head, h('div.shopitem.mystery', h('div.row', h('span.shadow', '⚖️'), h('div', h('b', '???'), h('div.small.dim', 'The office opens after the first crisis.'))))];
  const item = id => {
    const u = SHOP_INFO[id], d = B.officeShop[id];
    if (s.owned[id]) return h('div.shopitem', h('div', h('b', `${u.icon} ${u.name}`), h('div.small.ok', `✓ Permitted. ${u.blurb}`)));
    const locked = (d.needs && !s.owned[d.needs]) || (d.dept === 'cargo' && !s.cargo.open) || (d.dept === 'botany' && !s.botany.open);
    if (locked) return h('div.shopitem.mystery', h('div.row', h('span.shadow', u.icon), h('div', h('b', '???'),
      h('div.small.dim', d.dept === 'cargo' && !s.cargo.open ? 'For a department that is still dark.' : d.dept === 'botany' && !s.botany.open ? 'For a department that is still dark.' : 'After the permit before it.'))));
    const b = btn(`File · ${permitText(d.permits)}`, () => { if (act(st => buyPermit(st, id))) { sfx('stamp'); toast(`${u.icon} ${u.name}: approved.`, 'good'); } }, 'primary');
    b.disabled = !canBuyPermit(s, id);
    return h('div.shopitem', h('div', h('b', `${u.icon} ${u.name}`), h('div.small', u.blurb), h('div.small.dim.flavor', u.flavor)), b);
  };
  const sec = (title, dept) => h('div.shop-sec', h('h4.sec', title), SHOP_IDS.filter(id => SHOP_INFO[id].dept === dept).map(item));
  return [head, sec('🍸 For the Bar', 'bar'), sec('🌱 For Hydroponics', 'hydro'), sec('📦 For Cargo', 'cargo')];
}

// ---- notices: new cases and settlements, as toasts --------------------------------------------
let seen = null;
export function officeNotices() {
  const o = G.s.office;
  if (!o.open) return;
  const ids = new Set(o.docket.map(c => c.id));
  if (seen) for (const c of o.docket) if (!seen.has(c.id)) {
    const si = SOURCE_INFO[c.source];
    toast(h('div', h('b', `${si.icon} New case: ${caseTitle(c)}`), h('div.small', c.source === 'restore' ? 'A restoration needs this permit.' : c.source === 'appeal' ? 'A precedent was overturned!' : `${TYPE_INFO[c.type].name}. On the Lawyer's office tab.`),
      btn('Open it', () => { office.caseId = c.id; showTab('office'); act(() => {}); }, 'small')), c.source === 'appeal' ? 'bad' : '', 5000);
  }
  seen = ids;
}
export { CRISES };
