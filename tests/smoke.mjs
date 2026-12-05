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
page.setDefaultTimeout(20000);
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
const shot = async name => { if (OUT) { await page.waitForTimeout(350); await page.screenshot({ path: path.join(OUT, name) }); } }; // after the tab slide-in
const step = async (label, fn) => { try { await fn(); } catch (e) { errors.push(`${label}: ${e.message}`); console.log(`✗ ${label}: ${e.message.split("\n")[0]}`); } };

await page.goto('http://game.local/index.html');
await page.waitForSelector('.pour-wrap .readout', { timeout: 5000 });
await shot('1-start.png');
const debug = () => page.click('.debug-toggle');
await debug();
// Serve the current hand order perfectly, line by line.
const serveOne = async () => {
  await page.waitForSelector('.pour-wrap .readout', { timeout: 15000 });
  for (let k = 0; k < 4; k++) {
    await page.click('text=Perfect pour');
    const b = page.locator('.pour-side button.good');
    const label = await b.textContent();
    await b.click();
    if (/Serve/.test(label)) break;
  }
};

await step('first customers', async () => {
  await serveOne();
  await page.waitForSelector('#toasts .result-card', { timeout: 2000 });
  const y0 = await topOf('.pour-wrap');
  await serveOne(); await serveOne();
  await page.waitForSelector('.pour-wrap .readout', { timeout: 15000 });
  const y1 = await topOf('.pour-wrap');
  if (Math.abs(y1 - y0) > 1) errors.push(`the pour area moved ${y1 - y0}px between customers`);
});
await shot('2-counter.png');
await step('automate water: the dispenser serves water customers at the counter', async () => {
  // Only water is known yet, so every customer orders it.
  await page.click('text=Calibrate all');
  await page.click('text=+$100');
  await page.click('button:has-text("Buy water dispenser")');
  const end = Date.now() + 180000;
  while (!(await page.$('.cust.claimed'))) { // keep serving the others until a water customer turns up
    if (Date.now() > end) throw new Error('the dispenser never served anyone');
    if (await page.$('.pour-wrap .readout')) await serveOne(); else await page.waitForTimeout(300);
  }
  await shot('3c-machine-serving.png');
});
await step('Bar shop: the snack machine, then coffee and fizz on the drink machine', async () => {
  for (const m of ['Snack machine', 'Drink machine', 'Drink machine']) {
    await page.click('text=+$100');
    await page.click(`.shop-bar .machine-path:has(h4:has-text("${m}")) .shopitem button`);
    await page.waitForTimeout(200);
  }
  await page.waitForSelector('.recipe:has-text("Breadstick") >> text=Good ones made by hand', { timeout: 3000 });
  await page.waitForSelector('.recipe:has-text("Ration Fizz") >> text=Good ones made by hand', { timeout: 3000 });
  if (!/\?\?\?/.test(await page.textContent('.shop-bar'))) errors.push('no locked ??? items in the Bar shop');
});
await step('click a number, then √', async () => {
  await page.waitForSelector('.pour-wrap .readout', { timeout: 15000 });
  await page.fill('.calc-in', '');
  await page.locator('.order-card .num').first().click();
  const n = await page.inputValue('.calc-in');
  if (!/^\d+(\.\d+)?$/.test(n)) errors.push(`clicking a number typed "${n}"`);
  await page.fill('.calc-in', '1225');
  await page.click('.calc-keys button:has-text("√")');
  const v = await page.inputValue('.calc-in');
  if (v !== '35') errors.push(`√ of 1225 gave "${v}"`);
  await page.click('.calc-keys button:has-text("x²")');
  if (await page.inputValue('.calc-in') !== '1225') errors.push('x² did not square the entry');
  await page.fill('.calc-in', '');
  await page.mouse.click(10, 10);
});
await step('unit card opens under the calculator', async () => {
  await page.waitForSelector('.pour-wrap .readout', { timeout: 15000 });
  const gy = await topOf('.readout');
  await page.click('button:has-text("Units")');
  const card = await page.locator('#unit-note').boundingBox(), calc = await page.locator('.pane.calc').boundingBox();
  if (!(card.y > calc.y + calc.height - 1 && Math.abs(card.x - calc.x) < 2)) errors.push('unit card is not under the calculator');
  if (Math.abs(await topOf('.readout') - gy) > 1) errors.push('the unit card moved the glass');
  await shot('2b-units-and-toast.png');
  await page.click('#unit-note button:has-text("Got it")');
});
await step('calculator clears on submit', async () => {
  await page.waitForSelector('.pour-wrap .readout', { timeout: 15000 });
  await page.fill('.calc-in', '12*3');
  await page.click('text=Perfect pour');
  await page.click('.pour-side button.good');
  const v = await page.inputValue('.calc-in');
  if (v !== '') errors.push(`calculator kept "${v}" after a submit`);
});
// Pick the customer who ordered this, waiting for one if needed.
const pickCustomer = async name => {
  // Seat one through the debug panel rather than wait for a random customer (one recipe in a dozen).
  const rid = await page.$$eval('select[aria-label="seat a customer for"] option', (os, n) => os.find(o => o.textContent.includes(n))?.value, name);
  if (rid) await page.selectOption('select[aria-label="seat a customer for"]', rid).catch(() => {});
  const end = Date.now() + 120000, seen = [];
  while (Date.now() < end) {
    const now = (await page.$$eval('.cust .cust-order', els => els.map(e => e.textContent))).join('|');
    if (seen.at(-1) !== now) seen.push(now);
    const c = page.locator(`.cust:has-text("${name}")`).first();
    if (await c.count()) { await c.click(); return; }
    if (await page.$('.warnbox button[data-cost]')) { // out of an ingredient: buy more
      await page.click('text=+$100'); await page.locator('.warnbox button[data-cost]').click({ timeout: 3000 }).catch(() => {}); continue;
    }
    if (await page.$('.pour-wrap .readout')) await serveOne(); // keep the counter moving
    else await page.waitForTimeout(300);
  }
  throw new Error(`no ${name} order turned up; counter over time: ${seen.slice(-15).join(' / ')}`);
};
const hold = async ms => { await page.mouse.click(10, 10); await page.keyboard.down('Space'); await page.waitForTimeout(ms); await page.keyboard.up('Space'); };
await step('snack extruder', async () => {
  await pickCustomer('Breadstick');
  await page.waitForSelector('.extruder', { timeout: 2000 });
  await hold(1000);
  const r = await page.textContent('.readout');
  if (!/cm/.test(r) || !(parseFloat(r) > 3)) errors.push(`extruder did nothing (readout ${r})`);
  await shot('3b-breadstick.png');
});
await step('coffee in a cL mug', async () => {
  await pickCustomer('Instant Coffee');
  await page.waitForSelector('.gauge.v-mug', { timeout: 2000 });
  if (!/parts hot water/.test(await page.textContent('.order-text'))) errors.push('coffee order has no parts text');
  await hold(600);
  const r = await page.textContent('.readout');
  if (!/cL/.test(r) || !(parseFloat(r) > 1)) errors.push(`hold to pour did nothing in the mug (readout ${r})`);
});
await shot('3-coffee.png');
await step('a crisis gets its own slot at the counter', async () => {
  await page.click('text=Trigger crisis');
  await page.click('.crisis-card', { timeout: 4000 });
  await page.waitForSelector('.crisis', { timeout: 4000 });
});
await shot('4-crisis.png');
// Answer the open case with the debug solver and wait for its stamp; returns once it closes.
const solveCase = async (name) => {
  await page.waitForSelector('.case input.ans', { timeout: 3000 });
  if (name) await shot(name);
  await page.click('text=Solve (case)');
  const typed = await page.inputValue('.case input.ans');
  await page.click('.case button:has-text("Rest my case")');
  await page.waitForTimeout(250);
  if (await page.$('.case.lost')) throw new Error(`the case solver's answer "${typed}" lost: ${(await page.textContent('.case')).slice(0, 300)}`);
};
// A restoration's permit case: open it from the repair screen's note and win it.
const winPermit = async (tab) => {
  await page.waitForSelector('button:has-text("Argue it")', { timeout: 4000 });
  await page.click('button:has-text("Argue it")');
  await solveCase();
  await page.waitForTimeout(700);
  await page.click(`.tab:has-text("${tab}")`);
};
await step('the Lawyer\'s office opens after the crisis: its lawsuit is a cross-examination', async () => {
  if (!(await page.$('.tab.mystery-tab:has-text("???")'))) errors.push('the office is not ??? before the first crisis');
  await serveOne(); // resolves the crisis
  await page.waitForSelector('.tab:has-text("Office")', { timeout: 4000 });
  await page.click('.tab:has-text("Office")');
  await page.waitForSelector('.folder.lawsuit', { timeout: 3000 });
  await shot('10a-docket.png');
  await page.click('.folder.lawsuit');
  await solveCase('10b-case-file.png');
  if (!(await page.$('.case'))) errors.push('the lawsuit closed after one question (it should cross-examine)');
  await page.waitForTimeout(1600); // let the SUSTAINED stamp clear
  await solveCase();
  await page.waitForTimeout(200);
  await shot('10c-stamp.png');
  await page.waitForTimeout(1500);
  if (!/📜 3/.test(await page.textContent('#top'))) errors.push(`no permits after the lawsuit: ${await page.textContent('#top .permit-chip')}`);
  // lose one on purpose: appeal and settle are offered
  await page.click('text=+10 permits');
  await page.waitForSelector('.shop-office button:has-text("File")', { timeout: 2000 });
  await page.click('.shop-office .shopitem:has-text("Fourth bar stool") button');
  await page.click('.tab:has-text("Bar")');
  if ((await page.$$('.counter .cust')).length < 5) errors.push('the fourth stool did not add a seat at the counter');
  await shot('10d-four-seats.png');
});
const solveJob = async (n, solver, name) => {
  for (let k = 0; k < n; k++) {
    await page.waitForSelector('.job input.ans', { timeout: 3000 });
    if (k === 1) await shot(`${name}-exam.png`);
    await page.click(`text=${solver}`);
    const typed = await page.inputValue('.job input.ans');
    await page.click('.job button:has-text("Fix it")');
    await page.waitForTimeout(200);
    if (await page.$('.job .steps')) throw new Error(`${name} step ${k + 1}: the solver's answer "${typed}" was marked wrong (${await page.textContent('.job')})`);
  }
};
await step('restore the cargo hold (Chapter 1), fill an order, launch it, open the crate', async () => {
  await page.click('text=+$10k');
  if (!(await page.$('.tab.mystery-tab:has-text("???")'))) errors.push('Hydroponics is not ??? before Cargo opens');
  await page.click('.tab:has-text("Cargo")');
  await shot('8-cargo-dark.png');
  await winPermit('Cargo');
  await page.click('button:has-text("Start the repair")');
  await page.waitForSelector('.job input.ans', { timeout: 3000 });
  await page.fill('.job input.ans', '1'); await page.click('.job button:has-text("Fix it")');
  await page.waitForSelector('.job .steps', { timeout: 2000 });
  await shot('8a-cargo-miss.png');
  await page.click('button:has-text("new numbers")');
  await solveJob(4, 'Solve (cargo)', '8a-cargo');
  await page.waitForSelector('.contract', { timeout: 3000 });
  await page.click('text=+10 produce'); await page.click('text=+$10k');
  await page.waitForSelector('.contract.ready button', { timeout: 3000 });
  await page.click('.contract.ready button');
  await page.waitForSelector('.launch input.ans', { timeout: 3000 });
  await page.click('text=Solve (cargo)');
  await page.click('.launch button:has-text("Launch")');
  await page.waitForTimeout(600);
  await shot('8b-launch.png');
  await page.waitForSelector('.crate-overlay .crate-box', { timeout: 4000 });
  if (!/Caught/.test(await page.textContent('.crate-overlay'))) errors.push('a solved launch was not caught');
  await shot('8c-crate-closed.png');
  await page.click('.crate-box');
  await page.waitForSelector('.crate-overlay button:has-text("Collect"):visible', { timeout: 5000 });
  if (!(await page.$$('.loot')).length) errors.push('the crate had no loot');
  await shot('8d-crate-open.png');
  await page.click('.crate-overlay button:has-text("Collect")');
  if (await page.$('.crate-overlay')) errors.push('the crate overlay did not close');
  if (!/Sheet Pizza/.test(await page.textContent('.shop-cargo'))) errors.push('the Cargo shop does not sell Sheet Pizza');
  await page.click('.tab:has-text("Bar")');
  if (/\+20 coffee concentrate/.test(await page.textContent('#playside'))) errors.push('the Bar still buys ingredients after Cargo opened');
});
await step('restore the hydroponics bay (Chapter 2, vectors)', async () => {
  await page.click('text=+$10k'); await page.click('text=Unlock all'); // relay and drift launches, pizza, licorice
  await page.click('.tab:has-text("Hydroponics")');
  await shot('6a-hydro-dark.png');
  await winPermit('Hydroponics');
  await page.click('button:has-text("Start the repair")');
  await solveJob(6, 'Solve (hydro)', '6b-hydro');
  try { await page.waitForSelector('.tray', { timeout: 3000 }); }
  catch { throw new Error(`no tray after the repair: ${(await page.textContent('#seat')).slice(0, 400)}`); }
});
await step('harvest a tray', async () => {
  const before = await page.textContent('.produce');
  await page.click('text=Solve (hydro)');
  await page.click('.tray button:has-text("Start timer")');
  await page.waitForTimeout(1500);
  await shot('6c-growing.png');
  await page.waitForSelector('.tray button:has-text("Start timer")', { timeout: 6000 });
  const after = await page.textContent('.produce');
  if (after === before) errors.push(`harvest gave nothing (${before} → ${after})`);
  if (!/Perfect|✨/.test(await page.textContent('#toasts'))) errors.push('a solved harvest was not perfect');
  await shot('6d-harvested.png');
  await page.click('text=+$10k'); await page.click('text=+10 produce'); await page.click('text=Unlock all'); // every plant and recipe
  await page.selectOption('select[aria-label="tray 1 plant"]', 'basil');
  if (!/ago and is/.test(await page.textContent('.tray .tag'))) errors.push('basil tag has no two readings');
  await page.selectOption('select[aria-label="tray 1 plant"]', 'berry');
  if (!/trellis leans/.test(await page.textContent('.tray .tag'))) errors.push('berry tag has no trellis');
  await page.selectOption('select[aria-label="tray 1 plant"]', 'tea');
  await page.waitForSelector('.tray svg.growth polyline', { timeout: 2000 });
  await shot('6e-tea-graph.png');
  await page.selectOption('select[aria-label="tray 1 plant"]', 'chili');
  if (!/speeds up by/.test(await page.textContent('.tray .tag'))) errors.push('chili tag has no acceleration');
  await page.selectOption('select[aria-label="tray 1 plant"]', 'mint');
  await page.click('.tab:has-text("Bar")');
  await page.waitForSelector('.counter', { timeout: 2000 });
});
await step('pizza press: hold too long and it becomes a carpet', async () => {
  await pickCustomer('Sheet Pizza');
  await page.waitForSelector('.press-frame', { timeout: 2000 });
  await hold(8000);
  const note = await page.textContent('.press .offnote');
  if (!/carpet|rug|jammed/i.test(note)) errors.push(`no carpet after 8 s of pressing (note: "${note}")`);
  await shot('3a-carpet.png');
  await page.click('.pour-side button.good');
});
await step('mint cooler at the counter', async () => {
  await page.click('text=+10 produce'); // harvests alone may not have left enough mint
  await pickCustomer('Mint Cooler');
  await page.waitForSelector('.gauge', { timeout: 2000 });
  if (!/g of mint syrup/.test(await page.textContent('.order-text'))) errors.push('cooler order has no mass text');
  await shot('7-cooler.png');
  await serveOne();
});
await step('restore the launch tower (Chapter 3); Chapter 4 opens', async () => {
  await page.click('text=+$10k');
  await page.click('.tab:has-text("Cargo")');
  await page.click('.tower button');
  await winPermit('Cargo');
  if (!(await page.$('.job'))) await page.click('.tower button');
  await page.click('button:has-text("Start the repair")');
  await solveJob(6, 'Solve (cargo)', '9a-tower');
  await page.waitForSelector('.launch, .orders', { timeout: 3000 });
  if (await page.$('.panel.tower')) errors.push('the tower is still offline after its repair');
  await page.click('text=+$10k'); await page.click('text=+10 produce'); await page.click('text=+10 produce'); await page.click('text=Unlock all');
  await page.click('.tab:has-text("Hydroponics")');
  await page.selectOption('select[aria-label="tray 1 plant"]', 'puffball');
  if (!/fires seeds sideways/.test(await page.textContent('.tray .tag'))) errors.push('puffball tag has no seed pod');
  await shot('9b-puffball.png');
  await page.selectOption('select[aria-label="tray 1 plant"]', 'mint');
  await page.click('.tab:has-text("Cargo")');
  await shot('9c-cargo-ch4.png');
});
await step('skip', () => page.click('text=Skip 10 min'));
await page.waitForTimeout(300);
await shot('5-skip.png');

await browser.close();
if (errors.length) { console.error('Smoke test FAILED:\n' + errors.join('\n')); process.exit(1); }
console.log('Smoke test passed.');
