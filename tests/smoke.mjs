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
const shot = async name => { if (OUT) await page.screenshot({ path: path.join(OUT, name) }); };
const step = async (label, fn) => { try { await fn(); } catch (e) { errors.push(`${label}: ${e.message}`); } };

await page.goto('http://game.local/index.html');
await page.waitForSelector('.gauge', { timeout: 5000 });
await shot('1-start.png');

// Pour water by hand: hold POUR, then serve. Repeat until calibrated.
const debug = () => page.click('.debug-toggle');
await debug();
for (let i = 0; i < 5; i++) {
  await step(`water ${i}`, async () => {
    await page.waitForSelector('.gauge', { timeout: 6000 });
    await page.click('text=Perfect pour');
    await page.click('button:has-text("Serve")');
  });
}
await page.waitForTimeout(300);
await shot('2-served.png');
await step('result toast does not move the seat', async () => {
  await page.waitForSelector('.gauge', { timeout: 6000 });
  const y0 = (await page.locator('.gauge').boundingBox()).y;
  await page.click('text=Perfect pour');
  await page.click('button:has-text("Serve")');
  await page.waitForSelector('#toasts .result-card', { timeout: 2000 });
  await page.waitForSelector('.gauge', { timeout: 6000 });
  const y1 = (await page.locator('.gauge').boundingBox()).y;
  if (Math.abs(y1 - y0) > 1) errors.push(`the glass moved ${y1 - y0}px after serving`);
});
await step('unit card opens under the calculator', async () => {
  const gy = (await page.locator('.gauge').boundingBox()).y;
  await page.click('button:has-text("Units")');
  const card = await page.locator('#unit-note').boundingBox(), calc = await page.locator('.pane.calc').boundingBox();
  if (!(card.y > calc.y + calc.height - 1 && Math.abs(card.x - calc.x) < 2)) errors.push('unit card is not under the calculator');
  if (Math.abs((await page.locator('.gauge').boundingBox()).y - gy) > 1) errors.push('the unit card moved the glass');
  await shot('2b-units-and-toast.png');
  await page.click('#unit-note button:has-text("Got it")');
});
await step('calculator clears on submit', async () => {
  await page.fill('.calc-in', '12*3');
  await page.click('text=Perfect pour');
  await page.click('.pour-side button.good');
  const v = await page.inputValue('.calc-in');
  if (v !== '') errors.push(`calculator kept "${v}" after a submit`);
});
await step('buy dispenser', async () => {
  await page.click('text=+$100');
  await page.click('button:has-text("Buy water dispenser")');
});
await page.waitForTimeout(500);
const status = await page.textContent('#middle');
if (!/water/i.test(status) || /Calibrating/.test(status)) errors.push('dispenser not running on the menu');
await step('learn coffee', async () => {
  await page.click('.shopitem button:has-text("Buy")'); // glasses
  await page.click('button:has-text("Learn recipe")');
  await page.waitForSelector('text=Instant Coffee', { timeout: 4000 });
});
await page.waitForTimeout(2500);
await shot('3-coffee.png');
// A real hold-to-pour: press Space for a while and check the readout moved.
await step('hold to pour', async () => {
  await page.waitForSelector('.readout', { timeout: 4000 });
  await page.mouse.click(10, 10);
  await page.keyboard.down('Space'); await page.waitForTimeout(700); await page.keyboard.up('Space');
  const r = await page.textContent('.readout');
  if (!(parseFloat(r) > 5)) errors.push(`hold to pour did nothing (readout ${r})`);
});
await step('crisis', async () => {
  await page.click('text=Trigger crisis');
  // A crisis waits for the drink being poured: finish it first.
  for (let i = 0; i < 3 && !(await page.$('.crisis')); i++) {
    await page.click('text=Perfect pour');
    await page.click('.pour-side button.good');
    await page.waitForTimeout(B_DELAY);
  }
  await page.waitForSelector('.crisis', { timeout: 6000 });
});
await shot('4-crisis.png');
await step('skip', () => page.click('text=Skip 10 min'));
await page.waitForTimeout(300);
await shot('5-skip.png');

await browser.close();
if (errors.length) { console.error('Smoke test FAILED:\n' + errors.join('\n')); process.exit(1); }
console.log('Smoke test passed.');
