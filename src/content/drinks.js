// Bar content (SPEC §4.1): customers, silly drink names and ingredients. Orders are built at
// random from these lists; the maths (units, densities) is what stays consistent.

export const CUSTOMERS = [
  'a sleepy Botanist', 'the Clown', 'a Security Officer on break', 'the Chief Engineer', 'a nervous Intern',
  'the Captain (incognito, badly)', 'a Cargo Tech covered in packing foam', 'the Chaplain', 'a Janitor with opinions',
  'two Atmos Techs sharing a straw', 'a Mime (pointing)', 'the Quartermaster', 'a Doctor on hour 30 of a shift',
  'a visiting Auditor', 'a Roboticist and their robot', 'the Head of Personnel', 'someone in a full gas mask',
  'a Chemist who smells of lemons', 'a Lawyer billing by the minute', 'the station cat (somehow)',
  'a Miner fresh off the asteroid belt', 'a Geneticist with too many arms', 'the AI\'s maintenance drone',
  'a Courier who is late for something', 'a Scientist holding a smoking beaker',
];

const A = ['Nebula', 'Plasma', 'Airlock', 'Quantum', 'Gravity', 'Singularity', 'Meteor', 'Warp', 'Ion', 'Cryo',
  'Supernova', 'Zero-G', 'Red Alert', 'Docking', 'Orbital', 'Reactor', 'Hull Breach', 'Wormhole', 'Clown Car',
  'Pulsar', 'Comet', 'Mutiny', 'Spacewalk', 'Fusion', 'Antimatter', 'Blue Shift', 'Escape Pod', 'Space Lawyer'];
const N = ['Sour', 'Punch', 'Fizz', 'Mule', 'Spritz', 'Slammer', 'Sling', 'Smash', 'Cooler', 'Toddy', 'Highball',
  'Flip', 'Julep', 'Daiquiri', 'Colada', 'Shandy', 'Grog', 'Nog', 'Martini', 'Sunrise', 'Tonic', 'Float',
  'Surprise', 'Special', 'Meltdown', 'Incident', 'Regret'];
export function drinkName(rng) { return `${rng.pick(A)} ${rng.pick(N)}`; }

// Measured by volume.
export const LIQUIDS = [
  'gin', 'rum', 'vodka', 'space whiskey', 'tonic water', 'lime juice', 'soda', 'cola', 'ginger beer',
  'glow juice', 'nebula nectar', 'food-grade coolant (allegedly)', 'clown tears', 'cream', 'cold brew',
  'orange juice', 'mint tea', 'lemonade', 'liquid starlight', 'tomato juice', 'coconut water', 'hydroponic kale water',
  'reactor-blue curaçao', 'recycled water (do not ask)',
];

// Given by mass, so the player needs the density. rho in g/mL (roughly real where a real thing exists).
export const DENSE = [
  { name: 'syrup', rho: 1.33 }, { name: 'honey', rho: 1.42 }, { name: 'berry purée', rho: 1.05 },
  { name: 'molasses', rho: 1.40 }, { name: 'ground coffee', rho: 0.40 }, { name: 'chocolate sauce', rho: 1.30 },
  { name: 'mango pulp', rho: 1.08 }, { name: 'grenadine', rho: 1.27 }, { name: 'whipped cream', rho: 0.25 },
  { name: 'nanite slurry', rho: 1.60 }, { name: 'protein gel', rho: 1.20 }, { name: 'maple syrup', rho: 1.32 },
];
