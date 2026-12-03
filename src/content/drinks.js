// Bar recipes (SPEC §4.1). Ingredient order = pour order. `density` marks ingredients given by mass.
export const DRINKS = [
  { id: 'station_water', name: 'Station Water', level: 1, ings: ['water'], item: 'drink_station_water' },
  { id: 'nebula_sour', name: 'Nebula Sour', level: 1, ings: ['gin', 'lime', 'syrup'], item: 'drink_nebula_sour' },
  { id: 'plasma_punch', name: 'Plasma Punch', level: 5, ings: ['rum', 'berries', 'syrup'], item: 'drink_plasma_punch' },
  { id: 'study_coffee', name: 'Study Coffee', level: 8, ings: ['coffee_beans', 'water'], item: 'cheat_sheet' },
  { id: 'engineers_grog', name: "Engineer's Grog", level: 12, ings: ['rum', 'lime', 'syrup', 'soda'], item: 'drink_engineers_grog' },
  { id: 'starfruit_fizz', name: 'Starfruit Fizz', level: 15, ings: ['starfruit', 'soda'], item: 'drink_starfruit_fizz' },
  { id: 'mutant_fizz', name: 'Mutant Starfruit Fizz', level: 15, ings: ['mutant_starfruit', 'soda'], item: 'drink_mutant_fizz' },
];
// Ingredients given by mass (density problem). ρ in g/mL.
export const DENSE = { syrup: { name: 'syrup', rho: 1.33 }, coffee_beans: { name: 'ground coffee', rho: 0.40 }, berries: { name: 'berry purée', rho: 1.05 } };
// Ingredient display names in orders
export const ING_NAME = { water: 'water', gin: 'gin', rum: 'rum', lime: 'lime juice', syrup: 'syrup', soda: 'soda', berries: 'berry purée',
  coffee_beans: 'ground coffee', starfruit: 'starfruit juice', mutant_starfruit: 'mutant starfruit juice' };
