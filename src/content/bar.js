// Names, icons and colours for the Bar. Numbers live in B.recipes / B.stock / B.shop.
export const RECIPES = {
  water: { name: 'Station Water', icon: '💧', blurb: 'Recycled, filtered, mostly fine.' },
  coffee: { name: 'Instant Coffee', icon: '☕', blurb: 'Hot water and a shot of concentrate. The recipe card is in centilitres.' },
  juice: { name: 'Synth Juice', icon: '🧃', blurb: 'Concentrate, topped up with water. Some of it is written in litres.' },
  fizz: { name: 'Ration Fizz', icon: '🥤', blurb: 'From an old Earth ration manual: everything is in fluid ounces and cups.' },
};
export const RECIPE_ORDER = ['water', 'coffee', 'juice', 'fizz'];

export const COLOURS = {
  water: '#9fd8ff', 'hot water': '#d8eef8', 'coffee concentrate': '#5a3418', 'juice concentrate': '#ff9a3c',
  'ration syrup': '#d03a7a', 'soda water': '#cfeeff',
};

export const SHOP = {
  glasses: { name: 'Real glasses', icon: '🥛', blurb: 'Paper cups are fine for water. Anything else needs a glass.' },
  slot3: { name: 'Counter extension', icon: '🪑', blurb: 'Room for a third drink on the menu.' },
  slot4: { name: 'Second counter', icon: '🪑', blurb: 'Room for a fourth drink on the menu.' },
};

export const MACHINES = {
  water: 'Water dispenser', coffee: 'Coffee maker', juice: 'Juice mixer', fizz: 'Fizz fountain',
};

// Customers at the seat. Purely flavour.
export const CUSTOMERS = ['a tired engineer', 'a botanist (no plants yet)', 'a cargo tech', 'a lost tourist', 'the night janitor',
  'a medic on break', 'a very quiet miner', 'someone in a spacesuit', 'a security officer, off duty', 'the station accountant'];

// Crises (see docs/CRISES.md). Each picks a running machine to take offline.
export const CRISES = {
  firmware: {
    name: 'Firmware Update',
    story: m => `The ${m} installed an update overnight and refuses to pour until it's recalibrated. It now displays everything in centilitres and won't say why.`,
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
