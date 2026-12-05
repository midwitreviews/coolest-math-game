// Names, icons and colours for the Bar. Numbers live in B.recipes / B.stock / B.shop.
// Icons are kept to emoji that Windows 10 shows (Emoji 11 or older, no new ZWJ sequences).
export const RECIPES = {
  water: { name: 'Station Water', icon: '💧', blurb: 'Recycled, filtered, mostly fine. Read the glass.' },
  breadstick: { name: 'Breadstick', icon: '🥖', blurb: 'From the snack extruder, along a ruler in cm. Orders come in mm, cm or m.' },
  coffee: { name: 'Instant Coffee', icon: '☕', blurb: 'Concentrate and hot water in parts: "1 to 4, 25 cL". The mug is marked in centilitres.' },
  pizza: { name: 'Sheet Pizza', icon: '🍕', blurb: 'A square pizza from the pizza press, ordered by area. Hold too long and it gets… large.' },
  licorice: { name: 'Licorice Rope', icon: '🍬', blurb: 'An old Earth recipe in inches and feet. The extruder\'s ruler is in cm.' },
  fizz: { name: 'Ration Fizz', icon: '🥤', blurb: 'The soda syrup is measured by mass: use its density to find the volume, then top up with soda water.' },
  cordial: { name: 'Berry Cordial', icon: '🍷', blurb: 'Berry syrup and water by a metric recipe, poured into an old Earth tumbler marked in fluid ounces. Better berries, better price.' },
  herbpizza: { name: 'Herb Pizza', icon: '🌿', blurb: 'A square pizza with the same area as the tray the customer names. Better basil, better price.' },
  firestick: { name: 'Fire Stick', icon: '🔥', blurb: 'A chili breadstick, ordered in scientific notation (2.35 × 10⁻¹ m). Better chili, better price.' },
  tea: { name: 'Station Tea', icon: '🍵', blurb: 'Tea extract and hot water, ordered in cubic units: cm³, dm³ and m³. Better tea, better price.' },
  tonic: { name: 'Tap Tonic', icon: '🥂', blurb: 'The tonic tap runs at a steady rate: pour for the time the customer asks. Volume = rate × time.' },
  cooler: { name: 'Mint Cooler', icon: '🍹', blurb: 'Mint syrup by mass, its density in kg/m³ this time, topped up with soda. Better mint, better price.' },
};
// Ingredients of each recipe, in pouring order.
export const INGREDIENTS = {
  water: ['water'], breadstick: ['breadstick'], pizza: ['pizza'], coffee: ['coffee concentrate', 'hot water'], cordial: ['berry syrup', 'water'],
  licorice: ['licorice rope'], fizz: ['soda syrup', 'soda water'], cooler: ['mint syrup', 'soda water'], herbpizza: ['herb pizza'], firestick: ['fire stick'], tea: ['tea extract', 'hot water'],
  tonic: ['tonic'],
};
export const RECIPE_ORDER = ['water', 'breadstick', 'coffee', 'pizza', 'fizz', 'licorice', 'cordial', 'herbpizza', 'cooler', 'firestick', 'tea', 'tonic'];
// What each station is called on screen.
export const STATIONS = { glass: 'glass', mug: 'mug', tumbler: 'tumbler', ruler: 'snack extruder', board: 'pizza press' };
// The pizza press, overdone: [side in cm, what it's become].
export const PRESS_SIZES = [[60, 'It no longer fits on the board.'], [100, "That's a tablecloth."], [200, "That's a carpet."],
  [350, "That's a rug for the cargo bay."], [550, 'The press has jammed. Someone call Cargo.']];

export const COLOURS = {
  water: '#9fd8ff', 'hot water': '#d8eef8', 'coffee concentrate': '#5a3418', 'berry syrup': '#8a1f4a', 'licorice rope': '#3a1020',
  'soda syrup': '#d03a7a', 'soda water': '#cfeeff', breadstick: '#e2b36b', pizza: '#e8a33c', 'mint syrup': '#3fd18a', 'fire stick': '#d8452a', 'tea extract': '#8a5a1c', tonic: '#e6f7d0', 'herb pizza': '#e8a33c',
};

export const SHOP = {
  hydroponics: { name: 'Hydroponics bay', icon: '🌱', blurb: 'Dark since the accident. Fresh mint and basil need it.' },
  slot3: { name: 'Counter extension', icon: '🔧', blurb: 'Room for a third machine on the menu.' },
  slot4: { name: 'Second counter', icon: '🔧', blurb: 'Room for a fourth machine on the menu.' },
};

export const MACHINES = {
  water: 'Water dispenser', breadstick: 'Auto-extruder', pizza: 'Pizza robot', coffee: 'Coffee maker', cordial: 'Cordial doser', licorice: 'Rope extruder',
  fizz: 'Fizz fountain', cooler: 'Cooler tap', herbpizza: 'Herb press', firestick: 'Fire extruder', tea: 'Tea urn', tonic: 'Auto-tap',
};

// Customers at the counter. Purely flavour.
export const CUSTOMERS = ['a tired engineer', 'a botanist (no plants yet)', 'a cargo tech', 'a lost tourist', 'the night janitor',
  'a medic on break', 'a very quiet miner', 'someone in a spacesuit', 'a security officer, off duty', 'the station accountant'];

// Crises (see docs/CRISES.md). Each picks a running machine to take offline.
export const CRISES = {
  firmware: {
    name: 'Firmware Update',
    story: m => `The ${m} installed an update overnight and refuses to pour until it's recalibrated. It now displays everything in random units and won't say why.`,
    task: 'Pour three calibration samples, each written in a different unit.',
    reward: 'The update turns out to be good: that machine works faster from now on.',
  },
  purist: {
    name: 'The Purist',
    story: m => `A retired freighter captain refuses to drink anything "squirted out of a robot" and has handcuffed himself to the ${m}. He orders in fluid ounces, because of course he does.`,
    task: 'Hand-pour his order. Every line is in fluid ounces.',
    reward: 'He pays like it\'s 2150.',
  },
};

// One-line reactions after a hand-made drink (DESIGN.md §7.4). Purely flavour.
export const REACTIONS = {
  perfect: ['"…That\'s exactly right. How?"', '"Perfect. I\'m telling everyone."', '"You could calibrate machines with that pour."', '"Chef\'s kiss. Bartender\'s kiss?"'],
  good: ['"Nice, thanks."', '"That hits the spot."', '"Good stuff."', '"Cheers."', '"Better than the last station."'],
  bad: ['"This is… not what I ordered."', '"Did you measure that with your eyes closed?"', '"I\'ll pass."', '"Try again, maybe?"'],
  walkout: ['got tired of waiting and left.', 'gave up and went back to work.', 'wandered off muttering.', 'left for the vending machine.'],
};

// Customer types (numbers in B.customers). hint: what the card says about them.
export const CUSTOMER_TYPES = {
  crew: { name: 'Crew', icon: '👷', hint: 'a regular' },
  cadet: { name: 'Cadet', icon: '🧒', hint: 'very patient, small budget' },
  engineer: { name: 'Engineer', icon: '🔧', hint: 'tips ×3' },
  tourist: { name: 'Tourist', icon: '📸', hint: 'pays well' },
  officer: { name: 'Officer', icon: '🎖️', hint: 'needs 90%' },
};
