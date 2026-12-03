// Names and icons for the Bar's drink recipes and snacks (numbers live in B.recipes / B.snacks).
export const RECIPES = {
  wheat_beer: { name: 'Wheat Beer', icon: '🍺' },
  margarita: { name: 'Margarita', icon: '🍸' },
  berry_smash: { name: 'Berry Smash', icon: '🍹' },
  sugar_rush: { name: 'Sugar Rush', icon: '🥤' },
  irish_coffee: { name: 'Irish Coffee', icon: '☕' },
  starfruit_sling: { name: 'Starfruit Sling', icon: '🍷' },
  comet_cooler: { name: 'Comet Cooler', icon: '🍧' },
  nebula_nectar: { name: 'Nebula Nectar', icon: '🌌' },
  void_float: { name: 'Void Float', icon: '🍨' },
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
  'vacuum cream': '#fffaf0',
};
