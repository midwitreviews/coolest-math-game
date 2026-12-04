// Names and icons for the Bar's drink recipes and snacks (numbers live in B.recipes / B.snacks).
export const RECIPES = {
  wheat_beer: { name: 'Wheat Beer', icon: '🍺' },
  margarita: { name: 'Margarita', icon: '🍸' },
  berry_smash: { name: 'Berry Smash', icon: '🍹' },
  sugar_rush: { name: 'Sugar Rush', icon: '🥤' },
  irish_coffee: { name: 'Irish Coffee', icon: '☕' },
  starfruit_sling: { name: 'Starfruit Sling', icon: '🍷' },
  layered_shooter: { name: 'Layered Shooter', icon: '🥃' },
};
export function recipeName(id) { return RECIPES[id]?.name ?? id; }
export const SNACKS = {
  pretzel: { name: 'Pretzel', icon: '🥨' },
  hotdog: { name: 'Hotdog', icon: '🌭' },
  sandwich: { name: 'Sandwich', icon: '🥪' },
  sub: { name: 'Space Sub', icon: '🥖' },
  lunar_pretzel: { name: 'Lunar Pretzel', icon: '🌙' },
};
// Colour of each poured line's layer in the glass.
export const LAYER_COLOURS = {
  'wheat mash': '#e8b84a', 'station water': '#9fd8ff', 'lime juice': '#b8f04a', 'crushed ice': '#e8f8ff', 'berry purée': '#c8285a',
  'cane syrup': '#d8a040', 'cold brew': '#5a3418', 'ground coffee': '#3a2210', 'whiskey essence': '#c8781e', 'starfruit pulp': '#ffe040',
  'vanilla cream': '#fff4d8', 'comet meltwater': '#7ae8ff', 'nebula syrup': '#a050ff', 'berry juice': '#e0407a', 'vanilla extract': '#8a5a2a',
  'vacuum cream': '#fffaf0', grenadine: '#d0103a', 'coffee liqueur': '#4a2412', 'reactor-blue curaçao': '#2a8cff',
  'cream liqueur': '#f2e2c4', 'space whiskey': '#d8902a', meltwater: '#cfeeff',
};

// Bottles on the mise-en-place shelf: what each poured line comes from, with its density (g/mL), and a
// look-alike that sits next to it (SPEC §4.1: "lime juice vs lime cordial"). Densities are roughly real.
export const BOTTLES = {
  'wheat mash': { rho: 1.04, twin: { name: 'barley mash', rho: 1.06 } },
  'station water': { rho: 1.00, twin: { name: 'tonic water', rho: 1.03 } },
  'lime juice': { rho: 1.03, twin: { name: 'lime cordial', rho: 1.30 } },
  'crushed ice': { rho: 0.92, twin: { name: 'shaved dry ice', rho: 1.56 } },
  'berry purée': { rho: 1.05, twin: { name: 'berry coulis', rho: 1.15 } },
  'cane syrup': { rho: 1.33, twin: { name: 'corn syrup', rho: 1.38 } },
  'cold brew': { rho: 1.00, twin: { name: 'cold tea', rho: 1.01 } },
  'ground coffee': { rho: 0.40, twin: { name: 'instant coffee', rho: 0.30 } },
  'whiskey essence': { rho: 0.94, twin: { name: 'whiskey flavouring', rho: 1.10 } },
  'starfruit pulp': { rho: 1.08, twin: { name: 'starfruit nectar', rho: 1.12 } },
  'vanilla cream': { rho: 1.02, twin: { name: 'vanilla custard', rho: 1.10 } },
  grenadine: { rho: 1.27, twin: { name: 'cherry syrup', rho: 1.31 } },
  'coffee liqueur': { rho: 1.16, twin: { name: 'coffee syrup', rho: 1.25 } },
  'reactor-blue curaçao': { rho: 1.09, twin: { name: 'blue raspberry soda', rho: 1.04 } },
  'cream liqueur': { rho: 0.99, twin: { name: 'single cream', rho: 1.01 } },
  'space whiskey': { rho: 0.94, twin: { name: 'space vodka', rho: 0.95 } },
};

// Bar fixtures (numbers in B.fixtures): what each one does, and how it looks at each tier (SPEC §4.3).
export const FIXTURES = {
  glassware: { name: 'Glassware', icon: '🥃', does: 'every drink pays more', looks: ['paper cups', 'tumblers', 'cut glass', 'crystal'] },
  tipjar: { name: 'Tip Jar', icon: '🏺', does: 'tips are bigger', looks: ['a tin can', 'a glass jar', 'a brass urn', 'a floating safe'] },
  neon: { name: 'Neon Sign', icon: '💡', does: 'VIPs, tourists and tables walk in more often', looks: ['a flickering tube', 'a sign', 'a marquee', 'a hologram'] },
  chalkboard: { name: 'Chalkboard', icon: '📋', does: 'a higher streak cap', looks: ['chalk', 'a whiteboard', 'an LED board', 'a holo-board'] },
  press: { name: 'Press', icon: '🍋', does: 'a chance a drink doesn\'t use up its produce', looks: ['a hand squeezer', 'a juicer', 'a press', 'a centrifuge'] },
};
export const TIER_NAMES = { dive: 'Dive Bar', lounge: 'Lounge', cocktail: 'Cocktail Bar', orbital: 'Orbital Lounge' };
export const CUSTOMER_TYPES = {
  crew: { name: 'Crew', icon: '👷' },
  intern: { name: 'Intern', icon: '🎓', note: 'the simplest recipe, ×0.6 pay' },
  table: { name: 'Table', icon: '👥', note: 'a round for the whole table' },
  vip: { name: 'VIP', icon: '💎', note: '×3 pay, ×2 star progress' },
  tourist: { name: 'Earth tourist', icon: '🌍', note: 'US units, tips ×2' },
};
