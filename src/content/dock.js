// Dock fixtures (SPEC §6): name, icon, what it does, how it looks at each grade (0 = none … 24 = ω). Crate and rarity looks.
export const DOCK_FIXTURES = {
  scanner: {
    name: 'Scanner', icon: '🔍', does: 'see what a crate can hold',
    looks: ['squinting at the label', 'a magnifying glass', 'a torch and a magnifying glass', 'a barcode wand that beeps',
      'a wand that beeps politely', 'an X-ray clipboard', 'an X-ray clipboard with a manual', 'a scanning arch', 'an arch that hums',
      'a scanning tunnel', 'a tunnel with mood lighting', 'a crate MRI', 'an MRI that can read handwriting', 'a scanner with a hunch',
      'a scanner that is never wrong', 'a scanner that is smug about it', 'a lens that sees through regret', 'a lens that sees next week',
      'a scanner that knows what you want', 'a scanner that knows before you do', 'a scanner that unpacks in its head',
      'a quantum peek', 'a peek that does not disturb the cat', 'a scanner that dreams of crates', 'a glance from the universe itself'],
  },
  seal: {
    name: 'Seal', icon: '🏷️', does: 'Gold crates can roll one rarity higher',
    looks: ['a strip of sticky tape', 'tape with FRAGILE on it', 'a wax seal, slightly melted', 'a proper wax seal', 'a stamped tag',
      'a holographic sticker', 'a sticker that winks', 'a tamper-proof band', 'a band with a tiny lock', 'a customs-grade seal',
      'a seal with a serial number', 'a seal with a pedigree', 'a seal blessed by an inspector', 'a seal the auditors admire',
      'a seal that hums in a minor key', 'a seal of approval, literally', 'a seal with a small halo', 'a seal that polishes itself',
      'a seal from the Gala', 'a seal that outranks the captain', 'a seal of the first shipment', 'a seal lucky dice envy',
      'a seal made of tomorrow', 'a seal stars line up for', 'the seal at the end of the universe'],
  },
};
export const DOCK_TIER_NAMES = { bay: 'Loading Bay', freight: 'Freight Dock', hub: 'Cargo Hub', port: 'Orbital Port' };
export const CRATE_LOOK = { bronze: { name: 'Bronze crate', icon: '📦', stars: 1 }, silver: { name: 'Silver crate', icon: '📦', stars: 2 }, gold: { name: 'Gold crate', icon: '🎁', stars: 3 } };
export const RARITY_NAMES = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', legendary: 'Legendary' };
