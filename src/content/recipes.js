// Names and icons for the Bar's drink recipes and snacks (numbers live in B.recipes / B.snacks).
export const RECIPES = {
  wheat_beer: { name: 'Wheat Beer', icon: '🍺', section: '1.2–1.3', teaches: 'Metric prefixes: the recipe gives each line in cL or L; pour it in mL.' },
  margarita: { name: 'Margarita', icon: '🍸', section: '1.2–1.3', teaches: 'Metric prefixes again, with three lines to pour (the ice line is optional).' },
  berry_smash: { name: 'Berry Smash', icon: '🍹', section: '1.3', teaches: 'Density: the berry purée is given as a mass in g; pour its volume, V = m ÷ ρ.' },
  sugar_rush: { name: 'Sugar Rush', icon: '🥤', section: '1.3', teaches: 'Density in SI units: ρ is in kg/m³, so convert it to g/mL before V = m ÷ ρ.' },
  irish_coffee: { name: 'Irish Coffee', icon: '☕', section: '1.3', teaches: 'Mixed lines: some by volume, some by mass (cane syrup, sometimes ground coffee), each with its own density.' },
  starfruit_sling: { name: 'Starfruit Sling', icon: '🍷', section: '1.3', teaches: 'Two mass lines with different densities (starfruit pulp, vanilla cream) beside volume lines.' },
  layered_shooter: { name: 'Layered Shooter', icon: '🥃', section: '1.3', teaches: 'Comparing densities: layer the liqueurs densest first (look-alikes have different ρ), and pour the purée by mass.' },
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

// Bottles on the shooter shelf: each layer with its density (g/mL) and a look-alike beside it. Densities are roughly real.
export const BOTTLES = {
  'berry purée': { rho: 1.05, twin: { name: 'berry coulis', rho: 1.15 } },
  grenadine: { rho: 1.27, twin: { name: 'cherry syrup', rho: 1.31 } },
  'coffee liqueur': { rho: 1.16, twin: { name: 'coffee syrup', rho: 1.25 } },
  'reactor-blue curaçao': { rho: 1.09, twin: { name: 'blue raspberry soda', rho: 1.04 } },
  'cream liqueur': { rho: 0.99, twin: { name: 'single cream', rho: 1.01 } },
  'space whiskey': { rho: 0.94, twin: { name: 'space vodka', rho: 0.95 } },
};

// Bar fixtures (numbers in B.fixtures): what each one does, and what it looks like at every grade, from no grade
// (index 0) up to ω (24). Dive Bar α–ζ, Lounge η–μ, Cocktail Bar ν–σ, Orbital Lounge τ–ω (SPEC §4.3).
export const FIXTURES = {
  glassware: { name: 'Glassware', icon: '🥃', does: 'every drink pays more', looks: [
    'paper cups with a coffee ring',
    'paper cups, now without holes', 'waxed paper cups', 'mismatched mugs', 'thrift-store tumblers', 'tumblers that all match', 'heavy rocks glasses',
    'stemmed glasses', 'etched highballs', 'frosted coupes', 'copper mugs', 'hand-blown goblets', 'monogrammed cut glass',
    'cut crystal', 'crystal that rings when tapped', 'crystal flutes on a silver tray', 'glasses that chill themselves', 'glasses that glow with the drink', 'zero-g bulbs with straw valves',
    'hand-cut asteroid quartz', 'goblets carved from comet ice', 'force-field cups (the drink just floats)', 'nebula glass, a new colour every sip', 'glasses that refill your confidence', 'a drop of starlight, served in nothing at all'] },
  tipjar: { name: 'Tip Jar', icon: '🏺', does: 'tips are bigger', looks: [
    'a sticky saucer',
    'a tin can that says TIPS', 'a coffee tin, slightly less sticky', 'a pickle jar (rinsed, mostly)', 'a jar with a hand-drawn sign', 'a jar you seeded with your own coins', 'a big glass jar with a lid',
    'a brass bowl', 'a polished brass urn', 'a brass urn with a little bell', 'a velvet-lined box', 'an engraved silver bucket', 'a tip jar with its own spotlight',
    'a card reader that says "Wow! 25%?"', 'a robot that bows when you tip', 'a mechanical bird that sings for coins', 'a tiny vault with a combination', 'a hologram jar that sparkles', 'a floating safe',
    'an anti-grav safe behind a velvet rope', 'a safe guarded by a very small drone', 'a gravity well: coins orbit before they drop', 'a pocket dimension, bigger on the inside', 'a black hole (tips go in, nothing comes out)', 'a jar that tips you back'] },
  neon: { name: 'Neon Sign', icon: '💡', does: 'VIPs, tourists and tables walk in more often', looks: [
    'a handwritten OPEN sign',
    'a flickering tube', 'a tube that flickers less', '"BAR" in red neon (the A is out)', '"BAR", all three letters', 'a neon cocktail glass', 'a neon glass with a blinking olive',
    'a sign with a chasing border', 'a two-colour neon martini', 'an animated pour, four frames', 'a marquee with bulbs', 'your name in lights', 'a marquee that spells your regulars\' names',
    'a hologram cocktail, slowly spinning', 'a hologram bartender who waves', 'a hologram that winks at VIPs', 'a sign you can see from the docking ring', 'a projection across the hull', 'an aurora shaped like a cocktail',
    'a sign you can see from the next station', 'the running lights spell OPEN', 'a nebula rearranged into your logo', 'a sign ships navigate by', 'a pulsar, retimed to blink your name', 'the stars themselves, pointing at your door'] },
  chalkboard: { name: 'Chalkboard', icon: '📋', does: 'a higher streak cap', looks: [
    'a napkin with today\'s special',
    'chalk scrawled on the wall', 'a real chalkboard', 'a chalkboard with coloured chalk', 'a chalkboard with a cat doodle', 'a chalkboard in very neat handwriting', 'an A-frame board out front',
    'a whiteboard', 'a whiteboard with four marker colours', 'a magnetic letter board', 'a flip-dot board that clacks', 'a split-flap board like an old spaceport', 'a split-flap board that clacks in rhythm',
    'an LED ticker', 'an LED board with scrolling specials', 'an LED wall', 'a touchscreen menu', 'a menu that suggests your streak drink', 'a holo-board',
    'a holo-board in 3D', 'a holo-board that reads the room', 'a menu written in the air by drones', 'a menu that updates before you think of it', 'a menu everyone reads in their own language', 'a menu carved into spacetime'] },
  press: { name: 'Press', icon: '🍋', does: 'a chance a drink doesn\'t use up its produce', looks: [
    'your bare hands',
    'a hand squeezer', 'a hinged hand squeezer', 'a ribbed reamer', 'a lever juicer', 'a lever juicer with a foot pedal', 'a cast-iron press',
    'an electric juicer', 'a juicer that doesn\'t splash', 'a cold press', 'a twin-screw press', 'a hydraulic press', 'a hydraulic press with a pressure gauge',
    'a centrifuge', 'a centrifuge that hums in tune', 'an ultrasonic extractor', 'a nanite press (they eat the pulp)', 'a laser zester', 'a vacuum press',
    'a press powered by the station\'s spin', 'a molecular sorter', 'a recycler that gives you the peel back', 'a press that squeezes yesterday\'s limes again', 'a tiny star that squeezes by fusion', 'a press that ends up with more lime than it started with'] },
};
export const TIER_NAMES = { dive: 'Dive Bar', lounge: 'Lounge', cocktail: 'Cocktail Bar', orbital: 'Orbital Lounge' };
export const CUSTOMER_TYPES = {
  crew: { name: 'Crew', icon: '👷' },
  intern: { name: 'Intern', icon: '🎓', note: 'the simplest recipe, ×0.6 pay' },
  table: { name: 'Table', icon: '👥', note: 'a round for the whole table' },
  vip: { name: 'VIP', icon: '💎', note: '×3 pay, ×2 star progress' },
  tourist: { name: 'Earth tourist', icon: '🌍', note: 'US units, tips ×2' },
  critic: { name: 'Critic', icon: '🧐', note: 'wants a receipt with the right sig figs: ×2 pay if it is right' },
};
