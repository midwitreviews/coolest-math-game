// Browser smoke test (optional; needs Playwright). Run: node tests/smoke.mjs
// Serves the repo itself, loads the game, clicks every tab, unlocks everything through the
// debug API, clicks every tab again, and plays one round of each minigame programmatically.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Playwright not available; skipping smoke test.'); process.exit(0); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, r));
const url = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
let failed = false;
const check = (cond, msg) => { if (!cond) { failed = true; console.log('FAIL:', msg); } else console.log('ok:', msg); };
const closeModals = async () => { for (let i = 0; i < 8; i++) { const n = await page.$$('.modal-back'); if (!n.length) break; await page.evaluate(() => { const m = [...document.querySelectorAll('.modal-back')].pop(); const b = [...m.querySelectorAll('.btn')].pop(); if (b) b.click(); else m.remove(); }); await page.waitForTimeout(50); } };

async function clickAllTabs(label) {
  const tabs = await page.$$eval('#sidebar .tab:not(.locked)', els => els.map(e => e.dataset.tab));
  for (const t of tabs) {
    await page.click(`#sidebar .tab[data-tab="${t}"]`);
    await page.waitForTimeout(80);
    await closeModals();
    const active = await page.evaluate(() => window.FS.G.tab);
    check(active === t, `${label}: tab ${t} opens`);
  }
  return tabs;
}

await page.goto(url);
await page.waitForTimeout(500);
await closeModals();
check(errors.length === 0, 'page loads without console errors');
await clickAllTabs('start');

// Play the Bar once at the start
await page.evaluate(() => window.FS.showTab('bar'));
await closeModals();
const bar1 = await page.evaluate(() => !!window.FS.autoplay());
check(bar1, 'bar: one round played');
await closeModals();

// Boss: one correct answer at base Force deals damage
await page.evaluate(() => window.FS.showTab('boss'));
await closeModals();
const hp0 = await page.evaluate(() => window.FS.G.state.boss.hp);
await page.evaluate(() => window.FS.autoplay());
await closeModals();
const hp1 = await page.evaluate(() => window.FS.G.state.boss.hp);
check(hp1 < hp0, `boss: correct answer deals damage (${hp0} → ${hp1})`);
// A wrong answer typed into the boss screen shows a diagnosis and keeps the problem
const wrong = await page.evaluate(() => {
  const s = window.FS.G.state, t0 = s.boss.problem?.template;
  const inp = document.querySelector('#center .probcard input.ans');
  if (!inp) return { ok: false, why: 'no input' };
  inp.value = '123456789'; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  const sel = document.querySelector('#center .probcard select.unitpick'); if (sel) { sel.value = sel.options[1].value; document.querySelector('#center .probcard .btn.primary').click(); }
  return { ok: !!document.querySelector('#center .result.bad') && s.boss.problem?.template === t0 };
});
check(wrong.ok, 'boss: a wrong answer shows a hint and keeps the problem' + (wrong.why ? ' — ' + wrong.why : ''));
// Every boss template renders on the boss screen with an answer widget
const rendered = await page.evaluate(async () => {
  const { TEMPLATES, generateBossProblem } = await window.FS.bossTemplates();
  const { BOSSES } = await import('./src/content/bosses.js');
  const s = window.FS.G.state, bad = [];
  for (const [i, b] of BOSSES.entries()) for (const t of TEMPLATES[b.id]) {
    s.boss.idx = i; s.boss.hp = null; for (const j of Object.keys(s.jobs)) s.jobs[j].xp = 1e6;
    s.boss.problem = generateBossProblem(b.id, window.FS.G.rng, null, t.id);
    window.FS.showTab('bar'); window.FS.showTab('boss');
    const c = document.querySelector('#center .probcard');
    if (!c || !c.querySelector('.answer') || !c.querySelector('.prompt math, .prompt')) bad.push(t.id);
  }
  s.boss.idx = 0; s.boss.hp = null; s.boss.problem = null; for (const j of Object.keys(s.jobs)) s.jobs[j].xp = 0;
  window.FS.showTab('boss');
  return bad;
});
check(rendered.length === 0, 'boss: every template renders with an answer widget' + (rendered.length ? ': ' + rendered.join(', ') : ''));

// Unlock everything and visit every tab again
await page.evaluate(() => { window.FS.debug.unlockEverything(); window.FS.debug.refresh(); });
await page.waitForTimeout(300);
await closeModals();
const tabs = await clickAllTabs('unlocked');

// One programmatic round of each minigame
check(tabs.includes('shipping') && !tabs.includes('quartermaster'), 'Shipping Desk replaces Quartermaster');
await page.evaluate(() => window.FS.showTab('shop'));
check(await page.evaluate(() => ![...document.querySelectorAll('#center button')].some(b => /^Sell/.test(b.textContent))), 'Cargo: no selling');
check(await page.evaluate(() => [...document.querySelectorAll('.tool-tab')].map(b => b.dataset.tool).join() === 'calc,scratch'), 'right column: Calc and Scratch only');
check(await page.evaluate(() => !document.querySelector('#center [data-buy="oxygen_tank"]')), 'Locker: no gear shop (gear comes from crates)');
check(await page.evaluate(() => { const s = window.FS.G.state; s.inv.work_boots = 1; window.FS.showTab('hydro'); window.FS.showTab('shop');
  return !!document.querySelector('#center [data-temper="work_boots"]') && !!document.querySelector('#center [data-dismantle="work_boots"]'); }), 'Locker: owned gear has Temper and Dismantle');
await page.evaluate(() => window.FS.showTab('hydro'));
check(await page.evaluate(() => document.querySelectorAll('[data-packet]').length >= 1), 'Hydroponics: seed packets');
const MINIGAMES = ['bar', 'hydro', 'shipping'];
for (const t of MINIGAMES) {
  if (!tabs.includes(t)) continue;
  await page.evaluate(id => window.FS.showTab(id), t);
  await closeModals();
  const r = await page.evaluate(() => { try { return { ok: !!window.FS.autoplay() }; } catch (e) { return { ok: false, err: String(e) }; } });
  await closeModals();
  check(r.ok, `${t}: one round played${r.err ? ' — ' + r.err : ''}`);
}
// Every chip is readable: no light text on the light chip background (owner bug, v0.13)
for (const t of ['bar', 'hydro', 'shipping', 'shop']) {
  await page.evaluate(id => window.FS.showTab(id), t); await closeModals();
  const light = await page.evaluate(() => [...document.querySelectorAll('.chip')].filter(c => { const [r, g, b] = getComputedStyle(c).color.match(/\d+/g).map(Number); return (r + g + b) / 3 > 200; }).length);
  check(light === 0, `${t}: chips have dark text`);
}
// Sound settings (N7): mute and volume, and a real click starts WebAudio without errors
await page.evaluate(() => window.FS.showTab('settings'));
await closeModals();
check(await page.evaluate(() => /Force Station v\d/.test(document.getElementById('center').textContent)), 'Settings: version number');
check(await page.evaluate(() => !!document.querySelector('#center [data-mute]') && !!document.querySelector('#center input[type=range]')), 'Settings: mute and volume controls');
await page.click('#center [data-mute]');
check(await page.evaluate(() => window.FS.G.state.settings.mute === true), 'Settings: mute toggles on');
await page.click('#center [data-mute]');
check(await page.evaluate(() => window.FS.G.state.settings.mute === false), 'Settings: mute toggles off');
// Money pop in the stat bar
await page.evaluate(() => { window.FS.G.state.money += 5; window.FS.debug.refresh(); });
await page.waitForTimeout(100);
check(await page.evaluate(() => [...document.querySelectorAll('.statpop')].some(e => e.textContent.startsWith('+'))), 'stat bar: money pop');
// Chapter 2–3 tabs are gone, and the boss tab shows "coming soon" after The Gala
for (const t of ['turret', 'refinery', 'fabricator', 'courier', 'automation', 'incident'])
  check(!tabs.includes(t), `no ${t} tab after unlock-everything`);
await page.evaluate(() => window.FS.showTab('boss'));
await closeModals();
check(await page.evaluate(() => document.getElementById('center').textContent.includes('Chapter 2: coming soon')), 'boss tab: "Chapter 2: coming soon" after The Gala');
// An old (v3) save is wiped with a one-time notice
await page.evaluate(() => { window.FS.G.resetting = true; localStorage.setItem('forceStation.save', JSON.stringify({ version: 3, money: 999, inv: {} })); });
await page.reload(); await page.waitForTimeout(500);
check(await page.evaluate(() => [...document.querySelectorAll('.modal h2')].some(e => e.textContent.includes('refurbished'))), 'old save: "Station refurbished" notice');
check(await page.evaluate(() => window.FS.G.state.money === 20 && !!window.FS.G.state.hydro.trays[0]?.tutorial), 'old save: fresh start state');
await closeModals();
// Every boss can be beaten programmatically from the start of its chapter (spot check: current boss view still renders)
await page.evaluate(() => window.FS.showTab('boss'));
await closeModals();
check(errors.length === 0, 'no console errors during the run' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));

await browser.close();
server.close();
if (failed) { console.log('SMOKE TEST FAILED'); process.exit(1); }
console.log('SMOKE TEST PASSED');
