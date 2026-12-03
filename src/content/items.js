// Item definitions. Numbers that affect balance (prices, buffs) come from balance.js.
import { B } from '../balance.js';

const I = {};
function def(id, o) { I[id] = { id, ...o, sell: o.sell ?? B.prices[id]?.sell ?? 1, buy: B.prices[id]?.buy }; }

// Gear: slot, mass (kg), accel (m/s²), bonus { key: value }
def('grey_jumpsuit', { name: 'Grey Jumpsuit', icon: '🥼', type: 'gear', slot: 'suit', mass: 2, sell: 1 });
def('id_assistant', { name: 'Assistant ID', icon: '🪪', type: 'gear', slot: 'id', bonus: { autoSlots: 1 }, sell: 0 });
def('id_technician', { name: 'Technician ID', icon: '🪪', type: 'gear', slot: 'id', bonus: { autoSlots: 2 }, sell: 0 });
def('id_engineer', { name: 'Engineer ID', icon: '🪪', type: 'gear', slot: 'id', bonus: { autoSlots: 3 }, sell: 0 });
def('id_quartermaster', { name: 'Quartermaster ID', icon: '🪪', type: 'gear', slot: 'id', bonus: { autoSlots: 4 }, sell: 0 });
def('rubber_gloves', { name: 'Rubber Gloves', icon: '🧤', type: 'gear', slot: 'gloves', mass: 0.5, bonus: { barTol: B.bar.rubberGlovesTolMult - 1 }, desc: 'Bar tolerance +5%' });
def('hard_hat', { name: 'Hard Hat', icon: '⛑️', type: 'gear', slot: 'head', mass: 1.5, bonus: { refinerySpeed: B.refinery.hardHatSpeed }, desc: 'Refinery speed +10%' });
def('work_boots', { name: 'Work Boots', icon: '🥾', type: 'gear', slot: 'boots', mass: 2, accel: 0.2 });
def('oxygen_tank', { name: 'Oxygen Tank', icon: '🫙', type: 'gear', slot: 'back', mass: 6, accel: 0.1 });
def('mag_boots', { name: 'Mag-Boots', icon: '🧲', type: 'gear', slot: 'boots', mass: 4, accel: 0.5, bonus: { courierPay: 0.10 }, desc: 'Courier pay +10%', sell: 60 });
def('mining_laser', { name: 'Mining Laser', icon: '🔫', type: 'gear', slot: 'tool', mass: 3, bonus: { turretOre: B.turret.miningLaserOre }, desc: 'Turret ore +15%', sell: 60 });
def('welding_visor', { name: 'Welding Visor', icon: '🥽', type: 'gear', slot: 'head', mass: 2, bonus: { turretWindow: B.turret.visorWindowMult - 1 }, desc: 'Turret hit window +10%', sell: 40 });
def('eva_suit', { name: 'EVA Suit', icon: '👨‍🚀', type: 'gear', slot: 'suit', mass: 15, bonus: { oreYield: 0.10 }, desc: 'Ore yield +10%', sell: 80 });
def('jetpack', { name: 'Jetpack', icon: '🚀', type: 'gear', slot: 'back', mass: 10, accel: 1.0, bonus: { podPay: 0.10 }, desc: 'Pod pay +10%', sell: 120 });
def('chefs_apron', { name: "Chef's Apron", icon: '🧑‍🍳', type: 'gear', slot: 'suit', mass: 1, bonus: { foodMass: 0.20 }, desc: 'Food Mass +20%', sell: 30 });
def('golden_jigger', { name: 'Golden Jigger', icon: '🏆', type: 'gear', slot: 'trinket', rare: true, bonus: { ch1Tol: B.bar.goldenJiggerTolMult - 1, pourIngot: 1 }, desc: '+25% tolerance in all ch1 minigames; perfect Refinery pours +1 ingot', sell: 500 });
def('comet_heart', { name: 'Comet Heart', icon: '☄️', type: 'gear', slot: 'trinket', mass: 40, rare: true, sell: 800 });
def('health_plaque', { name: 'Health Code Plaque', icon: '📜', type: 'gear', slot: 'trinket', bonus: { forceMult: 0.10 }, desc: 'Force ×1.10', sell: 0 });
def('drone_core', { name: 'Drone Core', icon: '🤖', type: 'gear', slot: 'trinket', bonus: { forceMultAuto: 0.10 }, desc: 'Force ×1.10 while ≥1 module runs', sell: 0 });
def('couriers_medal', { name: "Courier's Medal", icon: '🎖️', type: 'gear', slot: 'trinket', bonus: { forceMult: 0.15 }, desc: 'Force ×1.15', sell: 0 });
def('lucky_dice', { name: 'Lucky Dice', icon: '🎲', type: 'gear', slot: 'trinket', rare: true, bonus: { crateRolls: 1 }, desc: '+1 salvage crate roll', sell: 300 });

// Pod engines (installed in the pod, not worn)
def('engine_mk1', { name: 'Pod Engine Mk I', icon: '🔧', type: 'engine', sell: 0 });
def('engine_mk2', { name: 'Pod Engine Mk II', icon: '⚙️', type: 'engine', desc: 'v = 60 m/s, a = 6 m/s²; Ice Ring access', sell: 120 });
def('engine_mk3', { name: 'Pod Engine Mk III', icon: '🛠️', type: 'engine', desc: 'v = 150 m/s, a = 15 m/s²; Deep Field access', sell: 300 });

// Bar ingredients and produce
def('water', { name: 'Water', icon: '💧', type: 'ingredient', free: true });
def('gin', { name: 'Gin', icon: '🍸', type: 'ingredient' });
def('rum', { name: 'Rum', icon: '🥃', type: 'ingredient' });
def('soda', { name: 'Soda', icon: '🫧', type: 'ingredient' });
def('syrup', { name: 'Syrup', icon: '🍯', type: 'ingredient' });
def('synthmeat', { name: 'Synthmeat', icon: '🥩', type: 'ingredient' });
def('lime', { name: 'Lime', icon: '🍋', type: 'produce' });
def('wheat', { name: 'Wheat', icon: '🌾', type: 'produce', desc: 'Auto-converted to dough by the Snack Extruder' });
def('berries', { name: 'Berries', icon: '🫐', type: 'produce' });
def('coffee_beans', { name: 'Coffee Beans', icon: '☕', type: 'produce' });
def('starfruit', { name: 'Starfruit', icon: '⭐', type: 'produce' });
def('mutant_starfruit', { name: 'Mutant Starfruit', icon: '🌟', type: 'produce', rare: true });
def('gravmelon', { name: 'Gravmelon', icon: '🍈', type: 'produce' });

// Seeds
for (const [c, name] of [['lime', 'Lime'], ['wheat', 'Wheat'], ['berries', 'Berry'], ['coffee', 'Coffee'], ['starfruit', 'Starfruit'], ['mutant_starfruit', 'Mutant Starfruit'], ['gravmelon', 'Gravmelon']])
  def('seed_' + c, { name: `${name} Seed`, icon: '🌱', type: 'seed', crop: c, rare: c === 'mutant_starfruit' });

// Drinks (buffs in balance)
def('drink_station_water', { name: 'Station Water', icon: '🥛', type: 'drink' });
def('drink_nebula_sour', { name: 'Nebula Sour', icon: '🍹', type: 'drink' });
def('drink_plasma_punch', { name: 'Plasma Punch', icon: '🧃', type: 'drink' });
def('drink_engineers_grog', { name: "Engineer's Grog", icon: '🍺', type: 'drink' });
def('drink_starfruit_fizz', { name: 'Starfruit Fizz', icon: '🥂', type: 'drink' });
def('drink_mutant_fizz', { name: 'Mutant Starfruit Fizz', icon: '🍾', type: 'drink', rare: true });
def('cheat_sheet', { name: 'Cheat Sheet', icon: '📝', type: 'consumable', desc: 'Use on a boss to reveal the worked steps one at a time' });

// Food (quality-suffixed ids: food_hotdog@0.8)
def('food_hotdog', { name: 'Hotdog', icon: '🌭', type: 'food', snack: 'hotdog' });
def('food_pretzel', { name: 'Pretzel', icon: '🥨', type: 'food', snack: 'pretzel' });
def('food_sandwich', { name: 'Sandwich', icon: '🥪', type: 'food', snack: 'sandwich' });
def('food_sub', { name: 'Space Sub', icon: '🥖', type: 'food', snack: 'sub' });
def('food_gravmelon_tart', { name: 'Gravmelon Tart', icon: '🥧', type: 'food', snack: 'gravmelon_tart' });

// Crates, ores, refined, components
def('salvage_crate', { name: 'Salvage Crate', icon: '📦', type: 'crate' });
for (const [id, name, icon] of [['iron_ore', 'Iron Ore', '🪨'], ['copper_ore', 'Copper Ore', '🟠'], ['silicate', 'Silicate', '⬜'], ['ice', 'Ice', '🧊'], ['gold_ore', 'Gold Ore', '🟡']])
  def(id, { name, icon, type: 'ore' });
def('exotic_matter', { name: 'Exotic Matter', icon: '🔮', type: 'ore', rare: true, desc: `Absorb at the Refinery for +${B.stats.exoticMassEach} kg permanent Mass` });
for (const [id, name, icon] of [['iron_ingot', 'Iron Ingot', '🧱'], ['copper_wire', 'Copper Wire', '🧵'], ['glass', 'Glass', '🪟'], ['coolant', 'Coolant', '🧪'], ['gold_leaf', 'Gold Leaf', '🥇'],
  ['plating', 'Plating', '🛡️'], ['circuit', 'Circuit', '💾'], ['fuel_cell', 'Fuel Cell', '🔋']])
  def(id, { name, icon, type: 'material' });

// Automation modules
def('mod_auto_dispenser', { name: 'Auto-Dispenser', icon: '🍶', type: 'module', desc: 'Makes and sells your cheapest unlocked drink' });
def('mod_auto_extruder', { name: 'Auto-Extruder', icon: '🏭', type: 'module', desc: 'Extrudes snacks from wheat (and synthmeat)' });
def('mod_hydro_timer', { name: 'Hydro-Timer', icon: '⏲️', type: 'module', desc: 'Harvests trays at 90% accuracy and replants the same seed' });
def('mod_targeting', { name: 'Targeting Computer', icon: '🎯', type: 'module', desc: 'Mines the selected asteroid field' });
def('mod_autopilot', { name: 'Autopilot', icon: '🛰️', type: 'module', desc: 'Runs burn-flip-brake deliveries' });

// Blueprints (consumed on use: learn the recipe)
for (const [id, rec] of [['bp_eva_suit', 'eva_suit'], ['bp_chefs_apron', 'chefs_apron'], ['bp_mag_boots', 'mag_boots'], ['bp_mining_laser', 'mining_laser'],
  ['bp_welding_visor', 'welding_visor'], ['bp_jetpack', 'jetpack']])
  def(id, { name: `Blueprint: ${I[rec].name}`, icon: '📘', type: 'blueprint', recipe: rec, sell: 40 });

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
