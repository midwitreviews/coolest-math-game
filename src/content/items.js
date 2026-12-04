// Item definitions. Numbers that affect balance (prices, buffs) come from balance.js.
import { B } from '../balance.js';

const I = {};
function def(id, o) { I[id] = { id, ...o, sell: o.sell ?? B.prices[id]?.sell ?? 1, buy: B.prices[id]?.buy }; }

// Gear: slot, massPct (fraction, e.g. 0.05 = +5% Mass), bonus { key: value } for utility effects.
// Gear never adds raw Mass or Accel.
def('grey_jumpsuit', { name: 'Grey Jumpsuit', icon: '🥼', type: 'gear', slot: 'suit', sell: 1 });
def('rubber_gloves', { name: 'Rubber Gloves', icon: '🧤', type: 'gear', slot: 'gloves', bonus: { barTol: B.bar.rubberGlovesTolMult - 1 }, desc: 'Bar tolerance +5%' });
def('padded_vest', { name: 'Padded Vest', icon: '🧥', type: 'gear', slot: 'suit', massPct: 0.10 });
def('hard_hat', { name: 'Hard Hat', icon: '⛑️', type: 'gear', slot: 'head', massPct: 0.04 });
def('work_boots', { name: 'Work Boots', icon: '🥾', type: 'gear', slot: 'boots', massPct: 0.05 });
def('oxygen_tank', { name: 'Oxygen Tank', icon: '🛢️', type: 'gear', slot: 'back', massPct: 0.08 });
def('golden_jigger', { name: 'Golden Jigger', icon: '🏆', type: 'gear', slot: 'trinket', rare: true, bonus: { barTol: B.bar.goldenJiggerTolMult - 1 }, desc: 'Pour tolerance +25%' });
// Shipping Desk gear: outpost gear tables
def('lead_apron', { name: 'Lead Apron', icon: '🛡️', type: 'gear', slot: 'suit', massPct: 0.12 });
def('miners_helmet', { name: "Miner's Helmet", icon: '🔦', type: 'gear', slot: 'head', massPct: 0.08 });
def('chefs_hat', { name: "Chef's Hat", icon: '🎩', type: 'gear', slot: 'head', bonus: { snackMass: 0.20 }, desc: 'Snacks give +20% Mass' });
def('green_thumb_gloves', { name: 'Green Thumb Gloves', icon: '🧤', type: 'gear', slot: 'gloves', bonus: { bonusSeed: 0.15 }, desc: 'Seed refund chance +15%' });
def('watering_pack', { name: 'Watering Pack', icon: '🎒', type: 'gear', slot: 'back', massPct: 0.06, bonus: { perfectProduce: 1 }, desc: '+1 produce on perfect harvests' });
def('bartenders_vest', { name: "Bartender's Vest", icon: '👔', type: 'gear', slot: 'suit', massPct: 0.06, bonus: { tips: 0.25 }, desc: 'Tips +25%' });
def('lucky_dice', { name: 'Lucky Dice', icon: '🎲', type: 'gear', slot: 'trinket', rare: true, bonus: { gearRolls: 1 }, desc: 'Gold crates: +1 gear roll' });
def('sun_visor', { name: 'Sun Visor', icon: '🧢', type: 'gear', slot: 'head', massPct: 0.04, bonus: { growSpeed: 0.15 }, desc: 'Crops grow 15% faster' });
def('velvet_apron', { name: 'Velvet Apron', icon: '👘', type: 'gear', slot: 'suit', massPct: 0.10, bonus: { tips: 0.15 }, desc: 'Tips +15%' });
def('clipboard', { name: 'Clipboard', icon: '📋', type: 'gear', slot: 'trinket', bonus: { scrapBonus: 2 }, desc: '+2 Scrap from every crate' });
def('auditors_monocle', { name: "Auditor's Monocle", icon: '🧐', type: 'gear', slot: 'trinket', bonus: { ch1Tol: 0.10 }, desc: 'Chapter 1 tolerance +10%' });
def('scrap', { name: 'Scrap', icon: '🔩', type: 'material', desc: 'Tempers gear in the Locker. Comes from crates and dismantled gear.' });
// Gear rarity comes from the outposts' crate tables.
for (const o of Object.values(B.outposts)) for (const [id, rarity] of o.gear) I[id].rarity = rarity;

// Bar supplies (Cargo) and imports (Shipping Desk). Station Water is free and never stocked.
for (const [id, name, icon] of [['dough', 'Dough', '🍞'], ['salt', 'Salt', '🧂'], ['bun', 'Bun', '🥯'], ['synthmeat', 'Synthmeat', '🥩'], ['cheese', 'Cheese', '🧀']])
  def(id, { name, icon, type: 'supply' });
for (const [id, name, icon] of [['liqueur_set', 'Liqueur Set', '🍶'], ['whiskey_essence', 'Whiskey Essence', '🥃'], ['vacuum_vanilla', 'Vacuum Vanilla', '🍦']])
  def(id, { name, icon, type: 'supply' }); // Bar basics, bought on the seat card
for (const [id, name, icon, rare] of [['moon_salt', 'Moon Salt', '🌙'],
  ['comet_ice', 'Comet Ice', '☄️', true], ['nebula_syrup', 'Nebula Syrup', '🍯', true]])
  def(id, { name, icon, type: 'import', rare });
def('sugarcane', { name: 'Sugarcane', icon: '🎋', type: 'produce' });

// Produce (sold at the Cargo Shop)
def('lime', { name: 'Lime', icon: '🍋', type: 'produce' });
def('wheat', { name: 'Wheat', icon: '🌾', type: 'produce' });
def('berries', { name: 'Berries', icon: '🍓', type: 'produce' });
def('coffee_beans', { name: 'Coffee Beans', icon: '☕', type: 'produce' });
def('starfruit', { name: 'Starfruit', icon: '⭐', type: 'produce' });
def('mutant_starfruit', { name: 'Mutant Starfruit', icon: '🌟', type: 'produce', rare: true });

// Seeds
for (const [c, name] of [['lime', 'Lime'], ['wheat', 'Wheat'], ['sugarcane', 'Sugarcane'], ['berries', 'Berry'], ['coffee', 'Coffee'], ['starfruit', 'Starfruit'], ['mutant_starfruit', 'Mutant Starfruit']])
  def('seed_' + c, { name: `${name} Seed`, icon: '🌱', type: 'seed', crop: c, rare: c === 'mutant_starfruit' });

def('cheat_sheet', { name: 'Cheat Sheet', icon: '📝', type: 'consumable', desc: 'Use on a boss to reveal the worked steps one at a time' });

// Snacks: served to Kitchen customers; used for names and icons only (never in the inventory).
def('food_hotdog', { name: 'Hotdog', icon: '🌭', type: 'food', snack: 'hotdog' });
def('food_pretzel', { name: 'Pretzel', icon: '🥨', type: 'food', snack: 'pretzel' });
def('food_sandwich', { name: 'Sandwich', icon: '🥪', type: 'food', snack: 'sandwich' });
def('food_sub', { name: 'Space Sub', icon: '🥖', type: 'food', snack: 'sub' });

// Crates and ice
def('salvage_crate', { name: 'Salvage Crate', icon: '📦', type: 'crate' });
def('ice', { name: 'Ice', icon: '❄️', type: 'supply' });


export const ITEMS = I;

// Lookup with quality suffix support: "food_hotdog@0.8".
export function itemDef(id) {
  const [base, q] = String(id).split('@');
  const d = I[base];
  if (!d) return { id, name: id, icon: '❓', type: 'unknown', sell: 0 };
  if (q === undefined) return d;
  const quality = Number(q);
  return { ...d, id, baseId: base, quality, name: `${d.name} (${Math.round(quality * 100)}%)`, sell: Math.max(1, Math.round(d.sell * quality)) };
}
export const SLOTS = ['head', 'suit', 'gloves', 'boots', 'back', 'trinket1', 'trinket2'];
export function slotAccepts(slot, def) { return def.type === 'gear' && (def.slot === slot || (def.slot === 'trinket' && slot.startsWith('trinket'))); }
