// Department shops (DESIGN.md §5.4): each department has an upgrades window beside its play area.
// A shop is paid in its own department's currency and sells upgrades for the other departments:
// the Bar's shop takes money and sells plants, trays and auto-harvesters for Hydroponics, Cargo's
// first launch twists and autopilots (plus the Bar's first few recipes); the Hydroponics shop takes
// plants and sells later Bar recipes and Cargo's Chapter 4 launches; the Cargo shop (ui/cargo.js)
// takes materials. Locked things are shown as shadowed "???".
import { B } from '../balance.js';
import { G } from '../game/context.js';
import { RECIPES, SHOP } from '../content/bar.js';
import { PLANTS, PLANT_ORDER } from '../content/botany.js';
import { unlockOpen, canUnlock, unlockRecipe, unlockPrice, soldIn, canBuyShop, buyShop } from '../game/bar.js';
import {
  plantLocked, fromCargo, ownsPlant, ownedPlants, nextPlant, plantCost, buyPlant, canBuyPlant, trayCost, buyTray, canBuyHarvester, buyHarvester,
  gradeCost, gradeName, canUpgradeGrade, upgradeGrade, MAX_GRADE,
} from '../game/botany.js';
import { h, btn } from './dom.js';
import { act, costBtn } from './app.js';
import { gradeBadge, gradedName, boost } from './hydro.js';
import { TWISTS, canBuyLauncher, buyLauncher, twistOpen, canUnlockTwist, unlockTwist } from '../game/cargo.js';
import { TWIST_INFO, AUTOPILOT_FLAVOR } from '../content/cargo.js';

const MACHINE_NAMES = { drink: '🥤 Drink machine', snack: '🥖 Snack machine' };

// A locked item: a shadowed icon, "???", and a hint at what opens it.
export const mystery = (hint, icon = '❔') => h('div.shopitem.mystery', h('div.row', h('span.shadow', icon), h('div', h('b', '???'), hint ? h('div.small.dim', hint) : null)));

function shopHead(title, pays, note) {
  return h('div.shop-head', h('h3', title), h('div.small', h('span.pays', pays), ' ', h('span.dim', note)));
}

// A machine's recipes in order: learned ones, then the next, then ??? for the rest.
function pathStrip(path) {
  const s = G.s, list = B.paths[path];
  const next = list.find(r => !s.recipes[r].unlocked);
  return h('div.path', list.map(r => {
    const known = s.recipes[r].unlocked, show = known || (r === next && unlockOpen(s, r));
    return h('span.step' + (known ? '.done' : show ? '.next' : '.unknown'), { title: show ? RECIPES[r].name : '???' },
      show ? RECIPES[r].icon : h('span.shadow', RECIPES[r].icon));
  }));
}
const nextOn = path => B.paths[path].find(r => !G.s.recipes[r].unlocked) ?? null;
const SHOP_NAME = { bar: '🍸 Bar shop', hydro: '🌱 Hydroponics shop', cargo: '📦 Cargo shop' };
const SHOP_PAYS = { bar: 'money', hydro: 'plants', cargo: 'materials' };
const elsewhere = r => h('div.small.dim', `➜ The next recipe is sold in the ${SHOP_NAME[soldIn(r)]}, for ${SHOP_PAYS[soldIn(r)]}.`);
// Launch twists: the first ones cost money (Bar shop), the Chapter 4 ones plants (Hydroponics shop).
export const twistShop = t => (B.cargo.twists[t].unlock?.plant ? 'hydro' : 'bar');
function twistsFor(shop) {
  const s = G.s;
  if (!s.cargo.open) return [mystery('The cargo hold is dark. Restore it on its tab.', '📦')];
  const next = TWISTS.find(t => !s.cargo.twists[t]);
  if (!next) return [h('div.small.ok', '✓ Every contract unlocked')];
  if (twistShop(next) !== shop) return [h('div.small.dim', `➜ The next contract is sold in the ${SHOP_NAME[twistShop(next)]}.`)];
  const u = B.cargo.twists[next].unlock, tw = TWIST_INFO[next], ch4 = B.cargo.twists[next].ch >= 4;
  if (!twistOpen(s, next)) return [mystery(ch4 && !s.cargo.ch4 ? 'Restore the launch tower (on the Cargo tab) first.' : 'Needs a plant you don\'t grow yet.', tw.icon)];
  const info = h('div', h('b', `${tw.icon} Contract: ${tw.contract}`), h('div.small', `${tw.pitch} The launch: ${tw.blurb.charAt(0).toLowerCase()}${tw.blurb.slice(1)}`), tw.flavor ? h('div.small.dim.flavor', tw.flavor) : null);
  const buy = u.plant ? plantBtn(`Buy · ${plantPrice(u)}`, canUnlockTwist(s, next), st => unlockTwist(st, next))
    : costBtn('Buy', u.money, st => unlockTwist(st, next), 'primary', !twistOpen(s, next));
  return [h('div.shopitem', info, buy), TWISTS.some(t => t !== next && !s.cargo.twists[t]) ? mystery(null, '🌀') : null];
}
const plantPrice = pr => `${pr.n} ${PLANTS[pr.plant].icon} ${PLANTS[pr.plant].name.toLowerCase()}`;

// ---- the Bar's shop (money) ---------------------------------------------------------------
export function barShopSig() {
  const s = G.s;
  return JSON.stringify([Object.values(s.recipes).map(r => r.unlocked), s.owned, s.botany.open, s.botany.trays.length,
    PLANT_ORDER.map(p => [s.botany.plants[p].owned, s.botany.plants[p].harvester]), s.cargo.open, s.cargo.ch4, s.cargo.twists, TWISTS.map(t => s.cargo.launchers[t].owned)]);
}
// Cargo's autopilot launchers, one per twist the hold knows.
function autopilots() {
  const s = G.s;
  if (!s.cargo.open) return [mystery('The cargo hold is dark. Restore it on its tab.', '📦')];
  const list = TWISTS.filter(t => s.cargo.twists[t] && !s.cargo.launchers[t].owned).map(t => h('div.shopitem',
    h('div', h('b', `🤖 Autopilot: ${TWIST_INFO[t].contract}`), h('div.small.dim', `Launches ${TWIST_INFO[t].contract} shipments on its own once the contract is mastered (${B.bar.calibrateRuns} good launches by hand).`),
      h('div.small.dim.flavor', AUTOPILOT_FLAVOR)),
    costBtn('Buy', B.cargo.autopilot[t], st => buyLauncher(st, t), '', !canBuyLauncher({ ...s, money: Infinity }, t))));
  if (TWISTS.some(t => !s.cargo.twists[t])) list.push(mystery('More autopilots come with new contracts.', '🤖'));
  return list.length ? list : [h('div.small.ok', '✓ Every autopilot bought')];
}
export function barShop() {
  const s = G.s;
  const machines = Object.keys(B.paths).map(path => {
    const r = nextOn(path), pr = r && unlockPrice(r);
    let item;
    if (!r) item = h('div.small.ok', '✓ Every recipe learned');
    else if (soldIn(r) === 'bar') {
      const name = r === 'breadstick' ? 'Snack machine' : RECIPES[r].name;
      item = h('div.shopitem', h('div', h('b', `${RECIPES[r].icon} ${name}`), h('div.small.dim', r === 'breadstick' ? `Comes making breadsticks. ${RECIPES[r].blurb}` : RECIPES[r].blurb)),
        costBtn(r === 'breadstick' ? 'Buy' : 'Learn', pr.money, st => unlockRecipe(st, r), 'primary', !unlockOpen(s, r)));
    } else item = (soldIn(r) === 'cargo' ? s.cargo.open : s.botany.open) ? elsewhere(r)
      : mystery('Another department will supply the next recipe.');
    return h('div.machine-path', h('h4', MACHINE_NAMES[path], s.recipes[B.paths[path][0]].unlocked ? null : h('span.small.dim', ' (not bought yet)')), pathStrip(path), item);
  });
  const slots = Object.keys(B.shop).filter(id => !s.owned[id]).slice(0, 1).map(id => h('div.shopitem',
    h('div', h('b', `${SHOP[id].icon} ${SHOP[id].name}`), h('div.small.dim', SHOP[id].blurb)),
    costBtn('Buy', B.shop[id].cost, st => buyShop(st, id), '', !canBuyShop({ ...s, money: Infinity }, id))));

  let hydro;
  if (!s.botany.open) hydro = [mystery(s.cargo.open ? 'The hydroponics bay is dark. Restore it on its tab.' : 'Something green is behind a locked door.', '🌱')];
  else {
    const np = nextPlant(s), tc = trayCost(s);
    hydro = [
      np && fromCargo(np) ? mystery(`Not for sale: its seeds come in Cargo's ${TWIST_INFO[fromCargo(np)].contract} crates.`, PLANTS[np].icon)
        : np && plantLocked(s, np) ? mystery('A Chapter 4 plant. Restore Cargo\'s launch tower first.', PLANTS[np].icon)
        : np ? h('div.shopitem', h('div', h('b', `${PLANTS[np].icon} ${PLANTS[np].name} seedlings`), h('div.small.dim', PLANTS[np].blurb)),
          costBtn('Buy', plantCost(np), st => buyPlant(st, np), 'primary', !canBuyPlant({ ...s, money: Infinity }, np))) : null,
      np && PLANT_ORDER.indexOf(np) < PLANT_ORDER.length - 1 ? mystery('More plants after this one.', '🌱') : null,
      tc !== null ? h('div.shopitem', h('div', h('b', '🪴 Another tray'), h('div.small.dim', `You have ${s.botany.trays.length}. Each tray grows one plant.`)),
        costBtn('Install', tc, st => buyTray(st))) : null,
      ownedPlants(s).filter(p => !s.botany.plants[p].harvester).map(p => h('div.shopitem',
        h('div', h('b', `🤖 ${PLANTS[p].name} auto-harvester`), h('div.small.dim', `Harvests ${PLANTS[p].name.toLowerCase()} trays on its own once calibrated (${B.bar.calibrateRuns} good harvests by hand), even while you're away.`)),
        costBtn('Buy', B.plants[p].harvester, st => buyHarvester(st, p), '', !canBuyHarvester({ ...s, money: Infinity }, p)))),
    ];
  }
  return [shopHead('🛒 Bar shop', '💵 Pays in money', '· sells upgrades for every department'),
    h('div.shop-sec', h('h4.sec', '🍸 For the Bar'), machines, slots),
    h('div.shop-sec', h('h4.sec', '🌱 For Hydroponics'), hydro),
    h('div.shop-sec', h('h4.sec', '📦 For Cargo'), s.cargo.open ? [twistsFor('bar'), autopilots()] : mystery('The cargo hold is dark. Restore it on its tab.', '📦'))];
}

// ---- the Hydroponics shop (plants) -----------------------------------------------------------
export function hydroShopSig() {
  const s = G.s;
  return JSON.stringify([s.botany.open, Object.values(s.recipes).map(r => r.unlocked), PLANT_ORDER.map(p => [Math.floor(s.produce[p]), s.botany.plants[p].owned, s.botany.plants[p].grade]), s.cargo.open, s.cargo.ch4, s.cargo.twists]);
}
function plantBtn(label, ok, fn) {
  const b = btn(label, () => act(fn), 'primary');
  b.disabled = !ok;
  return b;
}
export function hydroShop() {
  const s = G.s;
  if (!s.botany.open) {
    return [shopHead('🛒 Hydroponics shop', '🌿 Pays in plants', '· sells upgrades for every department'),
      mystery('Restore the bay to open this shop.', '🌱'), mystery(null, '🍸')];
  }
  const recipes = Object.keys(B.paths).map(path => {
    const r = nextOn(path);
    let item;
    if (!r) item = h('div.small.ok', '✓ Every recipe learned');
    else if (soldIn(r) !== 'hydro') item = elsewhere(r);
    else if (!unlockOpen(s, r)) item = mystery('Needs a plant you don\'t grow yet. New plants are sold in the Bar shop.', RECIPES[r].icon);
    else {
      const pr = unlockPrice(r);
      item = h('div.shopitem', h('div', h('b', `${RECIPES[r].icon} ${RECIPES[r].name}`), h('div.small.dim', RECIPES[r].blurb)),
        plantBtn(`Learn · ${plantPrice(pr)}`, canUnlock(s, r), st => unlockRecipe(st, r)));
    }
    return h('div.machine-path', h('h4', MACHINE_NAMES[path]), pathStrip(path), item);
  });
  const grades = ownedPlants(s).map(pid => {
    const p = s.botany.plants[pid], P = PLANTS[pid], next = p.grade < MAX_GRADE ? gradeCost(p.grade) : null;
    return h('div.shopitem', h('div', h('b', gradedName(pid, p.grade, `${P.icon} ${P.name}`)), ' ', gradeBadge(p.grade),
      h('div.small.dim', next === null ? 'ω: the best there is.' : `Next: ${gradeName(p.grade + 1)}, ${boost(p.grade + 1)} value for every dish made with it.`)),
    next === null ? null : plantBtn(`Upgrade · ${next} ${P.icon}`, canUpgradeGrade(s, pid), st => upgradeGrade(st, pid)));
  });
  return [shopHead('🛒 Hydroponics shop', '🌿 Pays in plants', '· sells upgrades for every department'),
    h('div.shop-sec', h('h4.sec', '🍸 For the Bar: new recipes'), recipes),
    h('div.shop-sec', h('h4.sec', '📦 For Cargo: contracts'), twistsFor('hydro')),
    h('div.shop-sec', h('h4.sec', '🌿 For Hydroponics: grades'), h('p.small.dim', 'A grade costs the plant itself and raises the value of every dish made with it.'), grades,
      ownedPlants(s).length < PLANT_ORDER.length ? mystery(null, '🌱') : null)];
}
