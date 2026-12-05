// Unit glossary: shown the first time a unit appears in a problem, and as a manual page.
// Keys are units as written in \unit{...} (see src/tex.js). Compound units that are not listed
// here (e.g. "cm/h") are explained through their parts, read as "per".
export const UNITS = {
  // volume
  mL: { name: 'millilitre', kind: 'volume', what: 'A thousandth of a litre: about 20 drops. 1 mL is the same as 1 cm³.' },
  cL: { name: 'centilitre', kind: 'volume', what: 'A hundredth of a litre: 1 cL = 10 mL.' },
  L: { name: 'litre', kind: 'volume', what: 'A big bottle of water: 1 L = 1000 mL.' },
  'fl oz': { name: 'US fluid ounce', kind: 'volume', what: 'An American bar measure: 1 fl oz = 29.5735 mL.' },
  cup: { name: 'US cup', kind: 'volume', what: 'A kitchen measure: 1 cup = 236.588 mL (8 fl oz).' },
  tbsp: { name: 'tablespoon', kind: 'volume', what: 'A kitchen spoon: 1 tbsp = 14.7868 mL (3 tsp).' },
  tsp: { name: 'teaspoon', kind: 'volume', what: 'A small spoon: 1 tsp = 4.92892 mL.' },
  'cm³': { name: 'cubic centimetre', kind: 'volume', what: 'A cube 1 cm on each side, a sugar cube. Exactly the same as 1 mL.' },
  'dm³': { name: 'cubic decimetre', kind: 'volume', what: 'A cube 10 cm on each side: 1 dm³ = 1 L = 1000 cm³.' },
  'm³': { name: 'cubic metre', kind: 'volume', what: 'A cube 1 m on each side: 1 m³ = 1000 L = 1 000 000 mL.' },
  // mass
  g: { name: 'gram', kind: 'mass', what: 'The mass of about one paperclip. 1000 g = 1 kg.' },
  kg: { name: 'kilogram', kind: 'mass', what: 'The SI unit of mass: 1 kg = 1000 g.' },
  // length
  mm: { name: 'millimetre', kind: 'length', what: 'A thousandth of a metre: 10 mm = 1 cm.' },
  cm: { name: 'centimetre', kind: 'length', what: 'A hundredth of a metre, about a fingernail wide: 100 cm = 1 m.' },
  m: { name: 'metre', kind: 'length', what: 'The SI unit of length, about one long stride. A small ² or ³ after it means area (m²) or volume (m³).' },
  km: { name: 'kilometre', kind: 'length', what: '1000 m.' },
  in: { name: 'inch', kind: 'length', what: 'An imperial length: exactly 2.54 cm.' },
  ft: { name: 'foot', kind: 'length', what: 'An imperial length: 12 in = exactly 30.48 cm.' },
  yd: { name: 'yard', kind: 'length', what: 'An imperial length: 3 ft = exactly 91.44 cm.' },
  // time
  s: { name: 'second', kind: 'time', what: 'The SI unit of time. A ² after it (s²) comes from dividing by time twice, as in acceleration.' },
  min: { name: 'minute', kind: 'time', what: '60 s.' },
  h: { name: 'hour', kind: 'time', what: '60 min = 3600 s.' },
  day: { name: 'day', kind: 'time', what: '24 h = 1440 min.' },
  // derived
  'g/mL': { name: 'grams per millilitre', kind: 'density', what: 'Density: how many grams each millilitre weighs. Water is 1 g/mL.' },
  'g/cm³': { name: 'grams per cubic centimetre', kind: 'density', what: 'Density. Since 1 cm³ = 1 mL, 1 g/cm³ = 1 g/mL.' },
  'kg/m³': { name: 'kilograms per cubic metre', kind: 'density', what: 'The SI unit of density. Water is 1000 kg/m³, so 1 g/mL = 1000 kg/m³.' },
  'cm/s': { name: 'centimetres per second', kind: 'speed', what: 'Speed: centimetres covered each second. 100 cm/s = 1 m/s.' },
  'm/s': { name: 'metres per second', kind: 'speed', what: 'Speed or velocity: metres covered each second. Walking is about 1.4 m/s.' },
  'km/h': { name: 'kilometres per hour', kind: 'speed', what: 'A road speed: 1 km/h = 1/3.6 m/s.' },
  'm/s²': { name: 'metres per second squared', kind: 'acceleration', what: 'Acceleration: how many m/s your speed changes by each second. Gravity on Earth is 9.8 m/s².' },
  'ft/s²': { name: 'feet per second squared', kind: 'acceleration', what: 'Acceleration in imperial units: 1 ft/s² = 0.3048 m/s².' },
  N: { name: 'newton', kind: 'force', what: 'The SI unit of force: 1 N = 1 kg·m/s², the push that speeds up 1 kg by 1 m/s every second.' },
  W: { name: 'watt', kind: 'power', what: 'The SI unit of power: 1 W = 1 J/s, one joule every second.' },
  kPa: { name: 'kilopascal', kind: 'pressure', what: 'Pressure: 1 kPa = 1000 Pa = 1000 N/m². Air at sea level is about 101 kPa.' },
  mg: { name: 'milligram', kind: 'mass', what: 'A thousandth of a gram: 1000 mg = 1 g. A grain of salt is about 0.06 mg.' },
  J: { name: 'joule', kind: 'energy / work', what: 'The SI unit of energy: 1 J = 1 N·m, a 1 N push over 1 m.' },
  yr: { name: 'year', kind: 'time', what: 'About 365.25 days, or 3.156 × 10⁷ s.' },
  mol: { name: 'mole', kind: 'amount', what: 'A count of particles: 1 mol is about 6.02 × 10²³ of them. g/mol is the mass of one mole.' },
  mi: { name: 'mile', kind: 'length', what: 'An imperial length: 1 mi = 1.609 km.' },
  lbm: { name: 'pound-mass', kind: 'mass', what: 'An imperial mass: 1 lbm = 0.4536 kg.' },
  'mi/h': { name: 'miles per hour', kind: 'speed', what: 'An imperial road speed: 1 mi/h = 1.609 km/h.' },
  '%': { name: 'percent', kind: 'ratio', what: 'Per hundred: 15% means 15/100 = 0.15.' },
  prefix: { name: 'metric prefixes', kind: 'prefixes', what: 'A prefix multiplies a unit by a power of ten: f (femto) 10⁻¹⁵, p (pico) 10⁻¹², n (nano) 10⁻⁹, μ (micro) 10⁻⁶, m (milli) 10⁻³, c (centi) 10⁻², k (kilo) 10³, M (mega) 10⁶, G (giga) 10⁹, T (tera) 10¹², P (peta) 10¹⁵. So 5 μs = 5 × 10⁻⁶ s.' },
  '°': { name: 'degree', kind: 'angle', what: 'A full turn is 360°. Angles here are measured counter-clockwise from the +x axis.' },
};

// Normalise "cm^3" → "cm³" so lookups match what players see.
export function normUnit(u) { return String(u).trim().replace(/\^\{?2\}?/g, '²').replace(/\^\{?3\}?/g, '³'); }
// Glossary keys that explain a unit: itself if listed, else its parts ("cm/h" → cm, h; "m²" → m).
export function unitKeys(u) {
  const n = normUnit(u);
  if (!n) return [];
  if (UNITS[n]) return [n];
  const keysOf = x => {
    if (UNITS[x]) return [x];
    const y = x.replace(/[²³]$/, '');
    if (UNITS[y]) return [y];
    const m = /^(P|T|G|M|k|c|m|μ|n|p|f)(s|m|g|L|J|N)$/.exec(y); // a prefixed SI unit
    return m ? ['prefix', m[2]] : null;
  };
  const parts = n.split('/').map(x => x.trim()).map(keysOf);
  if (parts.every(Boolean)) return [...new Set(parts.flat())];
  return null; // not a unit we know (e.g. Fermi counts like "sheets")
}
