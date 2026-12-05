// Names and words for Botany and restoration. Numbers live in B.plants / B.botany / B.restore.
export const PLANTS = {
  mint: { name: 'Mint', icon: '🌿', colour: '#3fd18a', blurb: 'Its tag gives the growth rate. For Mint Coolers.' },
  basil: { name: 'Basil', icon: '🍃', colour: '#7bc043', blurb: 'Its tag gives two height readings: work out how fast it grows first. For Herb Pizza.' },
  berry: { name: 'Berries', icon: '🍓', colour: '#e0405a', blurb: 'Climbs a slanted trellis: only the upward part of its speed counts. For Berry Cordial.' },
  chili: { name: 'Chili', icon: '🌶️', colour: '#ff5a2a', blurb: 'Fertilized: it speeds up as it grows (constant acceleration). For Fire Sticks.' },
  puffball: { name: 'Puffball', icon: '🍄', colour: '#e8d8b0', blurb: 'Its pod fires seeds sideways; catch them when they land. Sideways speed doesn\'t change the fall time.' },
  tea: { name: 'Tea', icon: '🍵', colour: '#9bc86a', blurb: 'The lamps change partway, and so does its rate: read its growth graph. For Station Tea.' },
};
export const PLANT_ORDER = ['mint', 'basil', 'berry', 'chili', 'tea', 'puffball'];

// Quality grades α to ω (DESIGN.md §8.2).
export const GRADES = ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'ο', 'π', 'ρ', 'σ', 'τ', 'υ', 'φ', 'χ', 'ψ', 'ω'];

export const HARVEST_SAYS = {
  perfect: ['A perfect harvest. The plant looks smug.', 'Right on the line. Bonus bunch!', 'Textbook. Literally.'],
  good: ['Close enough: a good harvest.', 'Nicely timed.', 'Good crop.'],
  early: ['A bit early: smaller leaves.', 'Picked it young.'],
  late: ['A bit late: it bolted.', 'Overgrown, but edible.'],
};

// The hydroponics repair job (DESIGN.md §11.3): a tutorial-sized exam in three steps.
export const HYDRO_JOB = {
  title: 'Restoring the hydroponics bay',
  story: 'The bay went dark when the reclamation pumps failed. Every pipe, lamp and drone in here was laid out by someone who thought in arrows. A note taped to the console: "Whoever fixes this: the mint is still alive in tray 1. Probably. Cargo says you know vectors now."',
  steps: [
    { system: 'Irrigation pipe', done: 'Water gurgles through the new pipe and drips exactly where it should.' },
    { system: 'Pollinator drone', done: 'The drone buzzes off its charger, does a lap, and lands where it started.' },
    { system: 'Grow lamps', done: 'The lamps swivel to point at the seedlings. One by one they come on.' },
    { system: 'Nutrient line', done: 'The doser clicks into rhythm. The air smells faintly of fertilizer.' },
    { system: 'Leak sensor', done: 'The leak is found and patched. The floor is merely damp now.' },
    { system: 'Cleaning bot', done: 'The cleaning bot rolls straight across the bay. Something green is still alive in tray 1.' },
  ],
};
