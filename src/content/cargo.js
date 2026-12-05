// Names and words for Cargo. Numbers live in B.cargo / B.cargoShop / B.restore.cargo.
export const MATERIAL_INFO = {
  scrap: { name: 'scrap metal', icon: '🔩' },
  wire: { name: 'wiring', icon: '🔌' },
  gears: { name: 'gears', icon: '⚙️' },
  circuits: { name: 'circuit boards', icon: '💾' },
  cells: { name: 'power cells', icon: '🔋' },
};
export const RARITY = [
  { name: 'Common', colour: '#b9c3cf' },
  { name: 'Uncommon', colour: '#5fd38a' },
  { name: 'Rare', colour: '#6fb6ff' },
  { name: 'Epic', colour: '#c58bff' },
];

export const TWIST_INFO = {
  fixed: { contract: 'Courier run', name: 'Point-to-point', icon: '🎯', blurb: 'The ship is at a known offset: aim straight at it.',
    pitch: 'Small parcels for whoever is passing. Cargo\'s bread and butter, and the Bar\'s dough and coffee.' },
  relay: { contract: 'Relay freight', pitch: 'Bigger loads routed through the relay buoy. The soda syrup comes this way.', name: 'Relay buoy', icon: '📡', blurb: 'Packages go by a relay buoy: add the two legs to find where the ship really is.',
    flavor: 'Cargo\'s union rep says the relay buoy\'s keeper hasn\'t been paid since the station went dark. Cash fixes that. Nobody has ever seen the keeper. The money vanishes anyway, and bigger orders start arriving.' },
  drift: { contract: 'Drift haul', pitch: 'Long hauls while the station drifts. Brings tonic syrup for the Tap Tonic, and circuit boards.', name: 'Drift correction', icon: '🌀', blurb: 'The station drifts while the package flies, and the package keeps that drift: aim at the ship minus the drift.',
    flavor: 'Cargo\'s navigator wants a "consulting fee" before she\'ll teach the rail about drift. She spends it on a hat. The hat is, admittedly, very good. The orders get bigger.' },
  moving: { contract: 'Rendezvous', pitch: 'Meet ships that won\'t stop. Somebody keeps sending Puffball seeds.', name: 'Moving ship', icon: '🛸', blurb: 'The ship keeps flying while the package is on its way: aim at where it will be, not where it is.',
    flavor: 'The tower\'s tracking computer refuses to lead a moving target "on an empty stomach". It has no stomach. Cargo feeds berries into its disk drive anyway, one at a time, and the computer starts predicting where ships will be. It hums a little tune while it does it. Nobody taught it the tune.' },
  current: { contract: 'Cross-current convoy', pitch: 'Convoys across the current: the biggest loads, and power cells.', name: 'Cross-current', icon: '🌊', blurb: 'The station drifts sideways while the package flies, carrying it along: point upstream so it goes straight.',
    flavor: 'Cargo\'s oldest pilot says you can\'t read a cross-current sober. Puffball spores are, she insists, "not technically a substance". She breathes in a pod, stares into the middle distance for a long minute, and points: "There." It is exactly the right angle. Bigger clients start calling.' },
};

// Bar recipes Cargo sells for materials (B.unlocks[*].mats).
export const RECIPE_FLAVOR = {
  pizza: 'The press came out of a crate marked "INDUSTRIAL SHEET-METAL STAMPER". It makes pizza now. Nobody has told the original owners.',
  licorice: 'An extruder from a wire factory. The licorice comes out in perfect, regulation-gauge ropes, and sometimes with a faint taste of copper.',
};

export const UPGRADE_INFO = {
  servos: { dept: 'bar', name: 'Overclocked servos', icon: '🦾', blurb: 'Bar machines make each order faster.',
    flavor: 'Lifted from a racing drone that "wasn\'t using them". The water dispenser now pours with a faint engine whine.' },
  coldtap: { dept: 'bar', name: 'Cold-plated taps', icon: '🧊', blurb: 'Machines trained badly still make better drinks (a higher quality floor).',
    flavor: 'Gold-plated, technically. Cargo says the gold was "redistributed". Do not ask from whom.' },
  foil: { dept: 'hydro', name: 'Reflector foil', icon: '✨', blurb: 'Automated trays grow faster.',
    flavor: 'Peeled off a luxury yacht\'s sun deck. The yacht\'s owner is now very tanned and very angry.' },
  cryo: { dept: 'bar', name: 'Cryo hold', icon: '❄️', blurb: 'Crates bring half again as many Bar ingredients.',
    flavor: 'A refrigerated hold from a convoy that "won\'t be needing it". The crates come out frosted and smelling faintly of fish.' },
  hopper: { dept: 'hydro', name: 'Bigger hoppers', icon: '🧺', blurb: 'Each automatic harvest gives one more plant.',
    flavor: 'Formerly ore bins from a mining barge. They still rattle when the mint goes in.' },
};

export const AUTOPILOT_FLAVOR = 'Cargo swears the autopilot was "liberated from an oppressive shipping conglomerate". The serial numbers have been filed off and replaced with a hand-drawn star.';

export const CLIENTS = ['the freighter Unpaid Overtime', 'a mining barge with no name', 'the Free Asteroid Commune', 'a suspiciously quiet yacht',
  'Cargo\'s "cousin"', 'a survey ship that lost its survey', 'the ice hauler Tuesday', 'a courier who won\'t give a name', 'a hospital ship (definitely)',
  'the Workers\' Orbital Cooperative', 'a smuggler pretending to be a florist'];

// The cargo hold repair job (DESIGN.md §11.3): Chapter 1 (units, density), what the Bar taught.
export const CARGO_JOB = {
  title: 'Restoring the cargo hold',
  story: 'The hold has been stuck since the station went dark: belts frozen mid-crate, the launch rail cold. Cargo\'s crew lounges on a pile of unmarked boxes. "Fix it and we\'ll cut you in," says the one in the beret. "No questions about where the crates come from."',
  steps: [
    { system: 'Ballast tanks', done: 'The tanks fill and the hold stops listing to one side. A crate slides back where it belongs.' },
    { system: 'Fuel mix', done: 'The launch rail\'s fuel mixer burbles happily. It smells like the Fizz.' },
    { system: 'Docking clamps', done: 'The clamps snap shut on a test crate labelled DEFINITELY NOT STOLEN.' },
    { system: 'Counterweights', done: 'The crane balances. The crew applauds, then goes back to lounging.' },
  ],
};

// Cargo's launch tower (DESIGN.md §11.3): Chapter 3, motion along a line, what Botany taught.
// Restoring it opens the Chapter 4 launches (moving ships, cross-currents).
export const TOWER_JOB = {
  title: 'Restoring the launch tower',
  story: 'Above the hold stands the launch tower, the one that can hit a moving ship. Its tracking systems all think in motion along a line, and they\'ve forgotten how. "The plants taught you this," says the one in the beret. "Speed, acceleration, graphs. Prove it and the big clients come back."',
  steps: [
    { system: 'Conveyor belt', done: 'The belt lurches forward. A crate labelled DEFINITELY NOT STOLEN rolls past.' },
    { system: 'Slide sensors', done: 'The deck sensors blink green and start logging every loose crate.' },
    { system: 'Loading ramp', done: 'The ramp unfolds with a groan and locks into place.' },
    { system: 'Belt motor', done: 'The motor spins up smoothly instead of with a bang. The crew looks disappointed.' },
    { system: 'Launch rail', done: 'The rail hums. Someone has already painted a slogan on it.' },
    { system: 'Drone tracking', done: 'The tracking screen lights up with ships, moving ones too, all of them waiting for packages.' },
  ],
};
