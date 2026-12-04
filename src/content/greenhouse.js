// Greenhouse fixtures (SPEC §5.3): name, icon, what it does, and how it looks at each grade (0 = none … 24 = ω).
export const GH_FIXTURES = {
  lamps: {
    name: 'Grow Lamps', icon: '💡', does: 'crops grow faster',
    looks: ['the corridor light, mostly', 'a desk lamp, borrowed', 'two desk lamps, still borrowed', 'a clip-on bulb that hums',
      'a string of fairy lights', 'a proper grow bulb', 'a purple LED strip', 'a rack of purple LEDs', 'a lamp with a dimmer and opinions',
      'a full-spectrum panel', 'panels on a timer', 'panels that follow the sun', 'a sunrise simulator', 'a rented sunbeam',
      'a sunbeam you own outright', 'a pocket sunrise', 'a lamp the plants lean towards on purpose', 'a sun lamp with a tan line',
      'a captive solar flare', 'a small, polite star', 'a star that knows every leaf by name', 'two small stars taking turns',
      'a daylight that never clocks off', 'summer, in a jar', 'a sunrise that waits for you'],
  },
  soil: {
    name: 'Soil', icon: '🌿', does: 'more produce per harvest',
    looks: ['a damp paper towel', 'a wet sponge', 'cotton wool and hope', 'gravel from the car park', 'a bag of potting mix',
      'potting mix with a worm in it', 'a worm with a name tag', 'compost from the canteen', 'compost that smells of victory',
      'clay pebbles, very hydro', 'a mineral wool slab', 'a nutrient film, gently flowing', 'a nutrient mist on a timer',
      'black earth from a real planet', 'black earth with a certificate', 'soil that remembers being a forest',
      'soil that writes thank-you notes', 'loam with a pension plan', 'loam that hums in the dark', 'a substrate with feelings',
      'a substrate that tells jokes', 'the ground of a garden that never was', 'dirt that grows back when you take it',
      'soil from the first garden', 'a handful of the beginning of everything'],
  },
  seedbank: {
    name: 'Seed Bank', icon: '🌰', does: 'harvests can refund a seed',
    looks: ['a shoebox', 'a shoebox with dividers', 'an envelope marked SEEDS', 'a jam jar of envelopes', 'a tackle box',
      'a tackle box with labels', 'a filing cabinet', 'a filing cabinet that locks', 'a fridge drawer, cold and tidy',
      'a seed vault the size of a toaster', 'a vault with a keypad', 'a vault with a librarian', 'a vault with two librarians who disagree',
      'a seed library with late fees', 'a cryo-shelf of every packet', 'a cryo-shelf that hums lullabies',
      'a vault deep in the ice moon', 'a vault that sorts itself', 'a vault that knows what you will plant next',
      'a vault with a waiting list', 'a vault that lends seeds to other vaults', 'an archive of every harvest ever',
      'an archive that grows its own shelves', 'a library of tomorrow', 'a seed for every seed there will ever be'],
  },
};
export const GH_TIER_NAMES = { bench: 'Bench', wing: 'Greenhouse Wing', deck: 'Hydro Deck', farm: 'Orbital Farm' };
