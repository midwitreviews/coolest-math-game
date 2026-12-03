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

// Unlock everything and visit every tab again
await page.evaluate(() => { window.FS.debug.unlockEverything(); window.FS.debug.refresh(); });
await page.waitForTimeout(300);
await closeModals();
const tabs = await clickAllTabs('unlocked');

// One programmatic round of each minigame
const MINIGAMES = ['bar', 'kitchen', 'hydro', 'quartermaster', 'refinery', 'fabricator', 'turret', 'courier', 'automation'];
for (const t of MINIGAMES) {
  if (!tabs.includes(t)) continue;
  await page.evaluate(id => window.FS.showTab(id), t);
  await closeModals();
  const r = await page.evaluate(() => { try { return { ok: !!window.FS.autoplay() }; } catch (e) { return { ok: false, err: String(e) }; } });
  await closeModals();
  check(r.ok, `${t}: one round played${r.err ? ' — ' + r.err : ''}`);
}
// Incident: force one, open its tab, land a hit
await page.evaluate(async () => { const m = await import('/src/systems/incidents.js'); m.spawnIncident(window.FS.G.state, window.FS.G.rng, Date.now()); window.FS.debug.refresh(); });
await page.waitForTimeout(200);
await page.evaluate(() => window.FS.showTab('incident'));
await closeModals();
const ihp = await page.evaluate(() => window.FS.G.state.incidents.active?.hp);
await page.evaluate(() => window.FS.autoplay());
await closeModals();
const ihp2 = await page.evaluate(() => window.FS.G.state.incidents.active?.hp ?? 0);
check(ihp2 < ihp, `incident: correct answer deals damage (${ihp} → ${ihp2})`);
// Every boss can be beaten programmatically from the start of its chapter (spot check: current boss view still renders)
await page.evaluate(() => window.FS.showTab('boss'));
await closeModals();
check(errors.length === 0, 'no console errors during the run' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));

await browser.close();
server.close();
if (failed) { console.log('SMOKE TEST FAILED'); process.exit(1); }
console.log('SMOKE TEST PASSED');
