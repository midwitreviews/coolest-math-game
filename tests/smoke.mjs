// Browser smoke test: loads the game in headless Chromium (files served from disk through
// Playwright's request routing, no server needed), plays the opening loop, and fails on any
// page error. Run: node tests/smoke.mjs [screenshot-dir]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.argv[2] ?? null;
const B_DELAY = 2300; // a little over the customer delay
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.route('http://game.local/**', route => {
  const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, '') || 'index.html';
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
  route.fulfill({ status: 200, contentType: TYPES[path.extname(file)] ?? 'application/octet-stream', body: fs.readFileSync(file) });
});
// Element top in page coordinates (Playwright may scroll the page to click things).
const topOf = async sel => (await page.locator(sel).boundingBox()).y + await page.evaluate(() => scrollY);
const shot = async name => { if (OUT) await page.screenshot({ path: path.join(OUT, name) }); };
const step = async (label, fn) => { try { await fn(); } catch (e) { errors.push(`${label}: ${e.message}`); } };

await page.goto('http://game.local/index.html');
await page.waitForSelector('text=Open the bar', { timeout: 5000 });
await shot('1-start.png');
const debug = () => page.click('.debug-toggle');
await debug();
// Serve the current hand order perfectly, line by line.
const serveOne = async () => {
  await page.waitForSelector('.gauge', { timeout: 15000 });
  for (let k = 0; k < 4; k++) {
    await page.click('text=Perfect pour');
    const b = page.locator('.pour-side button.good');
    const label = await b.textContent();
    await b.click();
    if (/Serve/.test(label)) break;
  }
};

await step('open the bar', () => page.click('text=Open the bar'));
await step('first shift', async () => {
  await serveOne();
  await page.waitForSelector('#toasts .result-card', { timeout: 2000 });
  const y0 = await topOf('.pour-wrap');
  await serveOne(); await serveOne();
  await page.waitForSelector('.gauge', { timeout: 15000 });
  const y1 = await topOf('.pour-wrap');
  if (Math.abs(y1 - y0) > 1) errors.push(`the pour area moved ${y1 - y0}px between customers`);
});
await shot('2-shift.png');
await step('unit card opens under the calculator', async () => {
  await page.waitForSelector('.gauge', { timeout: 15000 });
  const gy = await topOf('.gauge');
  await page.click('button:has-text("Units")');
  const card = await page.locator('#unit-note').boundingBox(), calc = await page.locator('.pane.calc').boundingBox();
  if (!(card.y > calc.y + calc.height - 1 && Math.abs(card.x - calc.x) < 2)) errors.push('unit card is not under the calculator');
  if (Math.abs(await topOf('.gauge') - gy) > 1) errors.push('the unit card moved the glass');
  await shot('2b-units-and-toast.png');
  await page.click('#unit-note button:has-text("Got it")');
});
await step('calculator clears on submit', async () => {
  await page.waitForSelector('.gauge', { timeout: 15000 });
  await page.fill('.calc-in', '12*3');
  await page.click('text=Perfect pour');
  await page.click('.pour-side button.good');
  const v = await page.inputValue('.calc-in');
  if (v !== '') errors.push(`calculator kept "${v}" after a submit`);
});
await step('end shift', async () => {
  await page.click('text=End shift');
  await page.waitForSelector('text=Open the bar', { timeout: 3000 });
  if (!/Last shift/.test(await page.textContent('#seat'))) errors.push('no last-shift summary');
});
await step('automate water, learn coffee', async () => {
  await page.click('text=+$100');
  await page.click('button:has-text("Buy water dispenser")');
  await page.click('.shopitem button:has-text("Buy")'); // glasses
  await page.click('button:has-text("Learn recipe")');
  await page.waitForSelector('text=Instant Coffee', { timeout: 4000 });
});
await step('second shift: the machine pours water, coffee is mine', async () => {
  await page.click('text=Open the bar');
  await page.waitForSelector('.cust.machine, .gauge.v-mug', { timeout: 15000 });
  await page.waitForSelector('.gauge.v-mug', { timeout: 20000 });
  if (!/parts hot water/.test(await page.textContent('.order-text'))) errors.push('coffee order has no parts text');
  await page.mouse.click(10, 10);
  await page.keyboard.down('Space'); await page.waitForTimeout(600); await page.keyboard.up('Space');
  const r = await page.textContent('.readout');
  if (!/cL/.test(r) || !(parseFloat(r) > 1)) errors.push(`hold to pour did nothing in the mug (readout ${r})`);
});
await shot('3-coffee.png');
await step('crisis at the seat after the shift', async () => {
  await page.click('text=End shift');
  await page.click('text=Trigger crisis');
  await page.waitForSelector('.crisis', { timeout: 4000 });
});
await shot('4-crisis.png');
await step('skip', () => page.click('text=Skip 10 min'));
await page.waitForTimeout(300);
await shot('5-skip.png');

await browser.close();
if (errors.length) { console.error('Smoke test FAILED:\n' + errors.join('\n')); process.exit(1); }
console.log('Smoke test passed.');
