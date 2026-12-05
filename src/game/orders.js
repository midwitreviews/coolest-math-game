// Orders (DESIGN.md §7.2, §7.7): each recipe teaches its own move, made at one of three stations.
//   pour    — a vessel with markings in its own unit (glass in mL, mug in cL, tumbler in fl oz)
//     water  — read the glass (an amount in mL, or a fraction of the glass)
//     coffee — parts: "1 part concentrate to 4 parts hot water, 25 cL in total", into a cL mug
//     fizz    — density: soda syrup by mass with ρ in g/mL (V = m ÷ ρ), topped up to a total
//     cooler  — the same with ρ in kg/m³ (convert first), mint from Botany
//     cordial — a metric recipe poured into a tumbler marked in fl oz (berries from Botany)
//   extrude — the snack extruder, along a ruler in cm
//     breadstick — a length in mm, cm or m (metric prefixes)
//     licorice   — a length in inches or feet, on a ruler in cm
//     firestick  — a length in scientific notation (m, mm or cm)
//     tea        — volumes in cubic units (cm³, dm³, m³), into a mL glass
//   press   — the pizza press: a square sheet pizza grows while you hold; its ruler reads the side in cm
//     pizza  — an area in cm² or m²: work out the side (and remember area units square the factor)
// Crisis orders (Firmware Update, The Purist) state every amount in a set unit.
// Pure functions of (rng). Every target is kept in its station's base unit: mL (pour), cm (extrude)
// or cm² (press). tests/orders.test.mjs rechecks every target by reading the numbers back out of
// the text the player sees.
import { B } from '../balance.js';
import { INGREDIENTS } from '../content/bar.js';
import { clamp } from '../lib/grading.js';

// Size of one unit in its station's base unit (mL, cm or cm²).
export const BASE = { mL: 1, cL: 10, L: 1000, 'fl oz': 29.5735, mm: 0.1, cm: 1, m: 100, in: 2.54, ft: 30.48, 'cm³': 1, 'dm³': 1000, 'm³': 1e6, 'cm²': 1, 'm²': 10000 };
export const VOL_ML = BASE; // (pour units are a subset)
export const fmt = x => String(Number(x.toFixed(6)));
// Scientific notation as the player reads it: 0.235 → "2.35 × 10⁻¹".
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export function sci(x) {
  const n = Math.floor(Math.log10(Math.abs(x)) + 1e-9), m = Number((x / 10 ** n).toFixed(6));
  return `${fmt(m)} × 10${String(n).split('').map(c => SUP[c]).join('')}`;
}
export const FRACTION_WORDS = { '1/3': 'A third', '1/2': 'Half', '2/3': 'Two-thirds', '3/4': 'Three-quarters' };
const stepPick = (rng, [lo, hi, step]) => Number((lo + step * rng.int(0, Math.floor((hi - lo) / step + 1e-9))).toFixed(6));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

export const vesselOf = o => B.vessels[o.vessel];
export const kindOf = o => B.vessels[o.vessel].kind;
// Largest total an order may ask for, in base units.
export function capOf(vessel) {
  const v = B.vessels[vessel];
  return v.kind === 'press' ? (B.bar.fillMax * v.max) ** 2 : B.bar.fillMax * v.max;
}
// Base units → what the station's ruler or markings read: the side in cm for the press.
export function inVessel(base, vessel) {
  const v = B.vessels[vessel];
  return v.kind === 'press' ? Math.sqrt(base) : base / BASE[v.unit];
}

function line(ing, target, shown = null) { return { ing, target, shown, poured: 0 }; }
const unitOf = shown => shown.split(' ').slice(1).join(' ');
function order(kind, rid, vessel, text, params, lines, extraUnits = []) {
  const units = [...new Set([B.vessels[vessel].unit, ...extraUnits, ...lines.filter(l => l.shown).map(l => unitOf(l.shown))])];
  return { kind, rid, vessel, text, params, lines, units, cur: 0 };
}

const MAKERS = {
  water(rng, d) {
    if (rng.chance(d.fractionChance)) {
      const [num, den] = rng.pick(d.fractions);
      const ml = B.vessels[d.vessel].max * num / den;
      return order('drink', 'water', d.vessel, `${FRACTION_WORDS[`${num}/${den}`]} of a glass, please.`, { num, den }, [line('water', ml)]);
    }
    const ml = stepPick(rng, d.ml);
    return order('drink', 'water', d.vessel, '', { amount: ml, unit: 'mL' }, [line('water', ml, `${fmt(ml)} mL`)]);
  },
  breadstick(rng, d) {
    const cm = stepPick(rng, d.cm);
    const unit = pickUnit(rng, d.units);
    return order('snack', 'breadstick', d.vessel, '', { cm, unit }, [line('breadstick', cm, `${fmt(cm / BASE[unit])} ${unit}`)]);
  },
  pizza(rng, d) {
    const side = rng.int(...d.side), area = side * side;
    const unit = pickUnit(rng, d.units);
    return order('snack', 'pizza', d.vessel, 'A square sheet pizza. The ruler measures its side.', { side, unit },
      [line('pizza', area, `${fmt(area / BASE[unit])} ${unit}`)], ['cm']);
  },
  // Ration Fizz and Mint Cooler (density, Chapter 1): syrup measured by mass, so V = m ÷ ρ; then top up
  // to a total. The cooler gives ρ in kg/m³ (1 g/mL = 1000 kg/m³).
  fizz: densityOrder('fizz'),
  cooler: densityOrder('cooler'),
  firestick(rng, d) {
    const cm = stepPick(rng, d.cm), unit = pickUnit(rng, d.units);
    return order('snack', 'firestick', d.vessel, 'Written in scientific notation.', { cm, unit },
      [line('fire stick', cm, `${sci(cm / BASE[unit])} ${unit}`)], ['cm']);
  },
  tonic(rng, d) {
    let r, t;
    do { r = stepPick(rng, d.rate); t = stepPick(rng, d.sec); } while (r * t > d.maxML);
    const cL = rng.chance(d.cLChance);
    return order('drink', 'tonic', d.vessel, `The tonic tap runs at ${cL ? fmt(r / 10) : fmt(r)} ${cL ? 'cL/s' : 'mL/s'}. Pour for ${fmt(t)} s.`, { r, t, cL },
      [line('tonic', r * t)], cL ? ['cL'] : []);
  },
  tea(rng, d) {
    const V = stepPick(rng, d.extractML), total = stepPick(rng, d.totalML);
    const vu = rng.pick(['m³', 'cm³']), tu = vu === 'cm³' ? 'dm³' : rng.pick(['dm³', 'cm³']);
    const show = (ml, u) => (u === 'm³' ? sci(ml / BASE[u]) : fmt(ml / BASE[u]));
    return order('drink', 'tea', d.vessel, `Tea extract first, then hot water up to ${show(total, tu)} ${tu} in total.`, { V, total, vu, tu },
      [line('tea extract', V, `${show(V, vu)} ${vu}`), line('hot water', total - V)], [tu]);
  },
  licorice(rng, d) {
    const unit = pickUnit(rng, d.units);
    const amount = stepPick(rng, unit === 'in' ? d.inch : d.ft);
    return order('snack', 'licorice', d.vessel, 'An old Earth recipe. The ruler is in cm.', { amount, unit },
      [line('licorice rope', amount * BASE[unit], `${fmt(amount)} ${unit}`)], ['cm']);
  },
  // Herb Pizza (area): a square with the same area as a rectangular tray, so side = √(l × w).
  herbpizza(rng, d) {
    for (;;) {
      const side = rng.int(...d.side), A = side * side;
      const ws = []; for (let w = d.minSide; w < side; w++) if (A % w === 0 && A / w <= d.maxSide) ws.push(w);
      if (!ws.length) continue;
      const w = rng.pick(ws), l = A / w;
      const show = cm => (rng.chance(d.mmChance) ? `${fmt(cm * 10)} mm` : `${fmt(cm)} cm`);
      const [a, b] = [show(w), show(l)];
      return order('snack', 'herbpizza', d.vessel, `A square herb pizza with the same area as a ${a} × ${b} tray.`, { w, l },
        [line('herb pizza', A)], [a.split(' ')[1], b.split(' ')[1], 'cm²']);
    }
  },
  coffee(rng, d) {
    const capCL = capOf(d.vessel) / 10;
    for (;;) {
      const a = rng.int(...d.concParts), b = rng.int(...d.waterParts), m = rng.int(...d.partCL);
      if (gcd(a, b) !== 1 || (a + b) * m > capCL || (a + b) * m < d.minTotalCL) continue;
      const total = (a + b) * m;
      const [conc, water] = INGREDIENTS.coffee;
      return order('drink', 'coffee', d.vessel,
        `${a} part${a > 1 ? 's' : ''} concentrate to ${b} parts hot water, ${total} cL in total.`,
        { a, b, total, unit: 'cL' }, [line(conc, a * m * 10), line(water, b * m * 10)], ['cL']);
    }
  },
  cordial(rng, d) {
    const syrup = rng.int(...d.syrupCL), soda = stepPick(rng, d.waterML);
    const [s1, s2] = INGREDIENTS.cordial;
    return order('drink', 'cordial', d.vessel, 'The tumbler is marked in fluid ounces.', { syrupCL: syrup, waterML: soda },
      [line(s1, syrup * 10, `${syrup} cL`), line(s2, soda, `${fmt(soda)} mL`)]);
  },
};
function densityOrder(rid) {
  return (rng, d) => {
    const V = stepPick(rng, d.syrupML), rho = rng.pick(d.rho), total = stepPick(rng, d.totalML);
    const gPerML = d.rhoUnit === 'kg/m³' ? rho / 1000 : rho;
    const mass = Number((V * gPerML).toFixed(6));
    const [syrup, top] = INGREDIENTS[rid];
    return order('drink', rid, d.vessel, `${fmt(mass)} g of ${syrup} (ρ = ${fmt(rho)} ${d.rhoUnit}), topped up with ${top} to ${fmt(total)} mL.`,
      { mass, rho, total }, [line(syrup, V), line(top, total - V)], ['g', d.rhoUnit]);
  };
}
// units: { unit: weight }
function pickUnit(rng, units) {
  const e = Object.entries(units), total = e.reduce((a, [, w]) => a + w, 0);
  let x = rng.float(0, total);
  for (const [u, w] of e) { x -= w; if (x < 0) return u; }
  return e.at(-1)[0];
}

export function makeOrder(rid, rng) {
  const d = B.recipes[rid];
  for (let i = 0; ; i++) {
    const o = MAKERS[rid](rng, d);
    if (o.lines.reduce((a, l) => a + l.target, 0) <= capOf(o.vessel) + 1e-9 || i > 50) return o;
  }
}

// Firmware Update: three samples of the recipe's first ingredient, each in a different unit, at the
// recipe's own station (a glass for drinks).
const SAMPLE = {
  pour: { vessel: 'glass', units: ['cL', 'L', 'mL'], range: () => B.crisis.sampleML },
  extrude: { vessel: 'ruler', units: ['mm', 'cm', 'm'], range: () => B.crisis.sampleCM },
  press: { vessel: 'board', units: ['cm²', 'cm²', 'm²'], range: () => B.crisis.sampleSide },
};
export function firmwareOrder(rid, rng) {
  const kind = B.vessels[B.recipes[rid].vessel].kind, sp = SAMPLE[kind];
  const ing = INGREDIENTS[rid][0];
  const lines = rng.shuffle(sp.units).map(u => {
    const x = stepPick(rng, sp.range());
    const target = kind === 'press' ? x * x : x;
    return line(ing, target, `${fmt(target / BASE[u])} ${u}`);
  });
  const what = kind === 'pour' ? 'poured one after another' : kind === 'extrude' ? 'one stick each' : 'one pizza each';
  return order('crisis', rid, sp.vessel, `Three calibration samples, ${what}.`, {}, lines);
}
// The Purist (drinks only): the recipe's ingredients, every amount in fl oz, into a glass marked in mL.
export function puristOrder(rid, rng) {
  const ings = INGREDIENTS[rid];
  const lines = ings.map(ing => {
    const oz = stepPick(rng, B.crisis.puristFlOz) * (ings.length === 1 ? 2 : 1);
    return line(ing, oz * BASE['fl oz'], `${fmt(oz)} fl oz`);
  });
  return order('crisis', rid, 'glass', 'Everything in fluid ounces. The glass is in millilitres.', {}, lines);
}

// ---- grading -------------------------------------------------------------------------
// A line's accuracy falls linearly to zero at lineTol relative error (× the station's tolMult: the
// press grades the area, whose relative error is about twice the side's).
export function gradeLine(target, poured, tolMult = 1) {
  const err = Math.abs(poured - target) / target;
  return { err, acc: clamp(1 - err / (B.bar.lineTol * tolMult), 0, 1), perfect: err <= B.bar.perfectErr * tolMult };
}
// Grade every line of an order (sets each line's .grade). Returns the average accuracy and
// whether every line was perfect.
export function gradeOrder(o) {
  const tm = vesselOf(o).tolMult ?? 1;
  for (const l of o.lines) l.grade = gradeLine(l.target, l.poured, tm);
  return { accuracy: o.lines.reduce((a, l) => a + l.grade.acc, 0) / o.lines.length, perfect: o.lines.every(l => l.grade.perfect) };
}
