// Names and words for Cargo. Numbers live in B.cargo / B.cargoShop / B.restore.cargo.
export const MATERIAL_INFO = {
  scrap: { name: 'scrap metal', icon: '🔩' },
  wire: { name: 'wiring', icon: '🔌' },
  gears: { name: 'gears', icon: '⚙️' },
  circuits: { name: 'circuit boards', icon: '💾' },
};
export const RARITY = [
  { name: 'Common', colour: '#b9c3cf' },
  { name: 'Uncommon', colour: '#5fd38a' },
  { name: 'Rare', colour: '#6fb6ff' },
  { name: 'Epic', colour: '#c58bff' },
];

export const TWIST_INFO = {
  fixed: { name: 'Point-to-point', icon: '🎯', blurb: 'The ship is at a known offset: aim straight at it.' },
  relay: { name: 'Relay buoy', icon: '📡', blurb: 'Packages go by a relay buoy: add the two legs to find where the ship really is.',
    flavor: 'Cargo\'s union rep explains that the relay buoy runs on "berry-based diplomacy". Its keeper hasn\'t been paid since the station went dark and will only forward packages for fresh fruit. Nobody has ever seen the keeper. The berries vanish anyway, and bigger orders start arriving.' },
  drift: { name: 'Drift correction', icon: '🌀', blurb: 'The station drifts while the package flies, and the package keeps that drift: aim at the ship minus the drift.',
    flavor: 'Cargo\'s navigator says drift correction needs "a certain fire in the belly". She eats the chilies one at a time, sweating, and swears the numbers come to her. The autopilot is not consulted. The orders get bigger, and the nav console smells faintly of smoke.' },
};

export const UPGRADE_INFO = {
  servos: { dept: 'bar', name: 'Overclocked servos', icon: '🦾', blurb: 'Bar machines make each order faster.',
    flavor: 'Lifted from a racing drone that "wasn\'t using them". The water dispenser now pours with a faint engine whine.' },
  coldtap: { dept: 'bar', name: 'Cold-plated taps', icon: '🧊', blurb: 'Machines trained badly still make better drinks (a higher quality floor).',
    flavor: 'Gold-plated, technically. Cargo says the gold was "redistributed". Do not ask from whom.' },
  foil: { dept: 'hydro', name: 'Reflector foil', icon: '✨', blurb: 'Automated trays grow faster.',
    flavor: 'Peeled off a luxury yacht\'s sun deck. The yacht\'s owner is now very tanned and very angry.' },
  hopper: { dept: 'hydro', name: 'Bigger hoppers', icon: '🧺', blurb: 'Each automatic harvest gives one more plant.',
    flavor: 'Formerly ore bins from a mining barge. They still rattle when the mint goes in.' },
};

export const AUTOPILOT_FLAVOR = 'Cargo swears the autopilot was "liberated from an oppressive shipping conglomerate". The serial numbers have been filed off and replaced with a hand-drawn star.';

export const CLIENTS = ['the freighter Unpaid Overtime', 'a mining barge with no name', 'the Free Asteroid Commune', 'a suspiciously quiet yacht',
  'Cargo\'s "cousin"', 'a survey ship that lost its survey', 'the ice hauler Tuesday', 'a courier who won\'t give a name', 'a hospital ship (definitely)',
  'the Workers\' Orbital Cooperative', 'a smuggler pretending to be a florist'];

// The cargo hold repair job (DESIGN.md §11.3): a full exam on what Botany taught, one step per system.
export const CARGO_JOB = {
  title: 'Restoring the cargo hold',
  story: 'The hold has been stuck since the station went dark: belts frozen mid-crate, the launch rail cold. Cargo\'s crew lounges on a pile of unmarked boxes. "Fix it and we\'ll cut you in," says the one in the beret. "No questions about where the crates come from."',
  steps: [
    { system: 'Conveyor belt', done: 'The belt lurches forward. A crate labelled DEFINITELY NOT STOLEN rolls past.' },
    { system: 'Slide sensors', done: 'The deck sensors blink green and start logging every loose crate.' },
    { system: 'Loading ramp', done: 'The ramp unfolds with a groan and locks into place.' },
    { system: 'Belt motor', done: 'The motor spins up smoothly instead of with a bang. The crew looks disappointed.' },
    { system: 'Launch rail', done: 'The rail hums. Someone has already painted a slogan on it.' },
    { system: 'Drone tracking', done: 'The tracking screen lights up with ships, all of them waiting for packages.' },
  ],
};
