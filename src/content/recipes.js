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
