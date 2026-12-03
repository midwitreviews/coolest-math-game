// Item definitions. Numbers that affect balance (prices, buffs) come from balance.js.
import { B } from '../balance.js';

const I = {};
function def(id, o) { I[id] = { id, ...o, sell: o.sell ?? B.prices[id]?.sell ?? 1, buy: B.prices[id]?.buy }; }

// Gear: slot, massPct (fraction, e.g. 0.05 = +5% Mass), bonus { key: value } for utility effects.
// Chapter 1 gear never adds raw Mass or Accel (SPEC §4.5). Shelved gear keeps its old mass/accel.
def('grey_jumpsuit', { name: 'Grey Jumpsuit', icon: '🥼', type: 'gear', slot: 'suit', sell: 1 });
def('id_assistant', { ch: 2, name: 'Assistant ID', icon: '💳', type: 'gear', slot: 'id', bonus: { autoSlots: 1 }, sell: 0 });
def('id_technician', { ch: 2, name: 'Technician ID', icon: '💳', type: 'gear', slot: 'id', bonus: { autoSlots: 2 }, sell: 0 });
def('id_engineer', { ch: 2, name: 'Engineer ID', icon: '💳', type: 'gear', slot: 'id', bonus: { autoSlots: 3 }, sell: 0 });
def('id_quartermaster', { ch: 2, name: 'Quartermaster ID', icon: '💳', type: 'gear', slot: 'id', bonus: { autoSlots: 4 }, sell: 0 });
def('rubber_gloves', { name: 'Rubber Gloves', icon: '🧤', type: 'gear', slot: 'gloves', bonus: { barTol: B.bar.rubberGlovesTolMult - 1 }, desc: 'Bar tolerance +5%' });
def('padded_vest', { name: 'Padded Vest', icon: '🧥', type: 'gear', slot: 'suit', massPct: 0.10 });
def('hard_hat', { name: 'Hard Hat', icon: '⛑️', type: 'gear', slot: 'head', massPct: 0.04 });
def('work_boots', { name: 'Work Boots', icon: '🥾', type: 'gear', slot: 'boots', massPct: 0.05 });
def('oxygen_tank', { name: 'Oxygen Tank', icon: '🛢️', type: 'gear', slot: 'back', massPct: 0.08 });
def('mag_boots', { ch: 2, name: 'Mag-Boots', icon: '🧲', type: 'gear', slot: 'boots', mass: 4, accel: 0.5, bonus: { courierPay: 0.10 }, desc: 'Courier pay +10%', sell: 60 });
def('mining_laser', { ch: 2, name: 'Mining Laser', icon: '🔫', type: 'gear', slot: 'tool', mass: 3, bonus: { turretOre: B.turret.miningLaserOre }, desc: 'Turret ore +15%', sell: 60 });
def('welding_visor', { ch: 2, name: 'Welding Visor', icon: '🥽', type: 'gear', slot: 'head', mass: 2, bonus: { turretWindow: B.turret.visorWindowMult - 1 }, desc: 'Turret hit window +10%', sell: 40 });
def('eva_suit', { ch: 2, name: 'EVA Suit', icon: '👨‍🚀', type: 'gear', slot: 'suit', mass: 15, bonus: { oreYield: 0.10 }, desc: 'Ore yield +10%', sell: 80 });
def('jetpack', { ch: 2, name: 'Jetpack', icon: '🚀', type: 'gear', slot: 'back', mass: 10, accel: 1.0, bonus: { podPay: 0.10 }, desc: 'Pod pay +10%', sell: 120 });
def('chefs_apron', { ch: 2, name: "Chef's Apron", icon: '🥄', type: 'gear', slot: 'suit', mass: 1, bonus: { kitchenPay: 0.20 }, desc: 'Snack Extruder pay +20%', sell: 30 });
def('golden_jigger', { name: 'Golden Jigger', icon: '🏆', type: 'gear', slot: 'trinket', rare: true, bonus: { barTol: B.bar.goldenJiggerTolMult - 1 }, desc: 'Pour tolerance +25%' });
// Shipping Desk gear (SPEC §4.5): outpost gear tables
def('lead_apron', { name: 'Lead Apron', icon: '🛡️', type: 'gear', slot: 'suit', massPct: 0.12 });
def('miners_helmet', { name: "Miner's Helmet", icon: '🔦', type: 'gear', slot: 'head', massPct: 0.08 });
def('chefs_hat', { name: "Chef's Hat", icon: '🎩', type: 'gear', slot: 'head', bonus: { snackMass: 0.20 }, desc: 'Snacks give +20% Mass' });
def('green_thumb_gloves', { name: 'Green Thumb Gloves', icon: '🧤', type: 'gear', slot: 'gloves', bonus: { bonusSeed: 0.15 }, desc: 'Perfect-harvest bonus seed chance +15%' });
def('watering_pack', { name: 'Watering Pack', icon: '🎒', type: 'gear', slot: 'back', massPct: 0.06, bonus: { perfectProduce: 1 }, desc: '+1 produce on perfect harvests' });
def('bartenders_vest', { name: "Bartender's Vest", icon: '👔', type: 'gear', slot: 'suit', massPct: 0.06, bonus: { tips: 0.25 }, desc: 'Tips +25%' });
def('comet_heart', { ch: 2, name: 'Comet Heart', icon: '☄️', type: 'gear', slot: 'trinket', mass: 40, rare: true, sell: 800 });
def('health_plaque', { ch: 2, name: 'Health Code Plaque', icon: '📜', type: 'gear', slot: 'trinket', bonus: { forceMult: 0.10 }, desc: 'Force ×1.10', sell: 0 });
def('drone_core', { ch: 2, name: 'Drone Core', icon: '🤖', type: 'gear', slot: 'trinket', bonus: { forceMultAuto: 0.10 }, desc: 'Force ×1.10 while ≥1 module runs', sell: 0 });
def('couriers_medal', { ch: 2, name: "Courier's Medal", icon: '🎖️', type: 'gear', slot: 'trinket', bonus: { forceMult: 0.15 }, desc: 'Force ×1.15', sell: 0 });
def('lucky_dice', { name: 'Lucky Dice', icon: '🎲', type: 'gear', slot: 'trinket', rare: true, bonus: { gearRolls: 1 }, desc: '★★★ shipments: +1 gear roll' });

// Pod engines (installed in the pod, not worn)
def('engine_mk1', { ch: 3, name: 'Pod Engine Mk I', icon: '🔧', type: 'engine', sell: 0 });
def('engine_mk2', { ch: 3, name: 'Pod Engine Mk II', icon: '⚙️', type: 'engine', desc: 'v = 60 m/s, a = 6 m/s²; Ice Ring access', sell: 120 });
def('engine_mk3', { ch: 3, name: 'Pod Engine Mk III', icon: '🛠️', type: 'engine', desc: 'v = 150 m/s, a = 15 m/s²; Deep Field access', sell: 300 });

// Bar supplies (Cargo) and imports (Shipping Desk). Station Water is free and never stocked.
for (const [id, name, icon] of [['dough', 'Dough', '🍞'], ['salt', 'Salt', '🧂'], ['bun', 'Bun', '🥯'], ['synthmeat', 'Synthmeat', '🥩'], ['cheese', 'Cheese', '🧀']])
  def(id, { name, icon, type: 'supply' });
for (const [id, name, icon, rare] of [['whiskey_essence', 'Whiskey Essence', '🥃'], ['vacuum_vanilla', 'Vacuum Vanilla', '🍦'], ['moon_salt', 'Moon Salt', '🌙'],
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
def('gravmelon', { ch: 3, name: 'Gravmelon', icon: '🍈', type: 'produce' });

// Seeds
for (const [c, name] of [['lime', 'Lime'], ['wheat', 'Wheat'], ['sugarcane', 'Sugarcane'], ['berries', 'Berry'], ['coffee', 'Coffee'], ['starfruit', 'Starfruit'], ['mutant_starfruit', 'Mutant Starfruit'], ['gravmelon', 'Gravmelon']])
  def('seed_' + c, { name: `${name} Seed`, icon: '🌱', type: 'seed', crop: c, rare: c === 'mutant_starfruit', ch: c === 'gravmelon' ? 3 : undefined });

def('cheat_sheet', { name: 'Cheat Sheet', icon: '📝', type: 'consumable', desc: 'Use on a boss to reveal the worked steps one at a time' });

// Snacks: served to Kitchen customers; used for names and icons only (never in the inventory).
def('food_hotdog', { name: 'Hotdog', icon: '🌭', type: 'food', snack: 'hotdog' });
def('food_pretzel', { name: 'Pretzel', icon: '🥨', type: 'food', snack: 'pretzel' });
def('food_sandwich', { name: 'Sandwich', icon: '🥪', type: 'food', snack: 'sandwich' });
def('food_sub', { name: 'Space Sub', icon: '🥖', type: 'food', snack: 'sub' });
def('food_gravmelon_tart', { ch: 3, name: 'Gravmelon Tart', icon: '🥧', type: 'food', snack: 'gravmelon_tart' });

// Crates, ores, refined, components
def('salvage_crate', { name: 'Salvage Crate', icon: '📦', type: 'crate' });
for (const [id, name, icon] of [['iron_ore', 'Iron Ore', '🌑'], ['copper_ore', 'Copper Ore', '🔶'], ['silicate', 'Silicate', '⬜'], ['gold_ore', 'Gold Ore', '🌕']])
  def(id, { ch: 2, name, icon, type: 'ore' });
def('ice', { name: 'Ice', icon: '❄️', type: 'supply' }); // a chapter 1 Bar supply (also a shelved chapter 2 ore)
def('exotic_matter', { ch: 2, name: 'Exotic Matter', icon: '🔮', type: 'ore', rare: true, desc: `Absorb at the Refinery for +${B.stats.exoticMassEach} kg permanent Mass` });
for (const [id, name, icon] of [['iron_ingot', 'Iron Ingot', '🧱'], ['copper_wire', 'Copper Wire', '🧵'], ['glass', 'Glass', '🔷'], ['coolant', 'Coolant', '🧪'], ['gold_leaf', 'Gold Leaf', '🥇'],
  ['plating', 'Plating', '🛡️'], ['circuit', 'Circuit', '💾'], ['fuel_cell', 'Fuel Cell', '🔋']])
  def(id, { ch: 2, name, icon, type: 'material' });

// Automation modules
def('mod_auto_dispenser', { ch: 2, name: 'Auto-Dispenser', icon: '🍶', type: 'module', desc: 'Serves Bar customers on its own' });
def('mod_auto_extruder', { ch: 2, name: 'Auto-Extruder', icon: '🏭', type: 'module', desc: 'Serves Snack Extruder customers on its own' });
def('mod_hydro_timer', { ch: 2, name: 'Hydro-Timer', icon: '⏲️', type: 'module', desc: 'Harvests trays at 90% accuracy and replants the same seed' });
def('mod_targeting', { ch: 2, name: 'Targeting Computer', icon: '🎯', type: 'module', desc: 'Mines the selected asteroid field' });
def('mod_autopilot', { ch: 2, name: 'Autopilot', icon: '🛰️', type: 'module', desc: 'Runs burn-flip-brake deliveries' });

// Blueprints (consumed on use: learn the recipe)
for (const [id, rec] of [['bp_eva_suit', 'eva_suit'], ['bp_chefs_apron', 'chefs_apron'], ['bp_mag_boots', 'mag_boots'], ['bp_mining_laser', 'mining_laser'],
  ['bp_welding_visor', 'welding_visor'], ['bp_jetpack', 'jetpack']])
  def(id, { ch: 2, name: `Blueprint: ${I[rec].name}`, icon: '📘', type: 'blueprint', recipe: rec, sell: 40 });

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
export const SLOTS = ['head', 'suit', 'gloves', 'boots', 'back', 'tool', 'id', 'trinket1', 'trinket2'];
export function slotAccepts(slot, def) { return def.type === 'gear' && (def.slot === slot || (def.slot === 'trinket' && slot.startsWith('trinket'))); }
