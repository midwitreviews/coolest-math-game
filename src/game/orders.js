// Drink orders (DESIGN.md §7.2): each recipe teaches its own move, and each is poured into a
// vessel whose markings may be in a different unit from the recipe.
//   water  — read the glass (an amount in mL, or a fraction of the glass)
//   coffee — parts: "1 part concentrate to 4 parts hot water, 25 cL in total", into a cL mug
//   juice  — strength: "4× concentrate, make 0.2 L", into a mL glass
//   fizz   — a metric recipe poured into a tumbler marked in fl oz
// Crisis orders (Firmware Update, The Purist) state every amount in a set unit.
// Pure functions of (rng); targets are kept in mL. tests/orders.test.mjs rechecks every target by
// reading the numbers back out of the text the player sees.
import { B } from '../balance.js';
import { INGREDIENTS } from '../content/bar.js';
import { VOL_ML } from '../problems/unit-volume.js';
import { clamp } from '../lib/grading.js';

export { VOL_ML };
export const fmt = x => String(Number(x.toFixed(6)));
export const FRACTION_WORDS = { '1/3': 'A third', '1/2': 'Half', '2/3': 'Two-thirds', '3/4': 'Three-quarters' };
const stepPick = (rng, [lo, hi, step]) => Number((lo + step * rng.int(0, Math.floor((hi - lo) / step + 1e-9))).toFixed(6));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

export const vesselOf = o => B.vessels[o.vessel];
export const capOf = vessel => B.bar.fillMax * B.vessels[vessel].ml;
// mL → the vessel's marking unit.
export const inVessel = (ml, vessel) => ml / VOL_ML[B.vessels[vessel].unit];

function line(ing, ml, shown = null) { return { ing, ml, shown, poured: 0 }; }
function order(kind, rid, vessel, text, params, lines, extraUnits = []) {
  const units = [...new Set([B.vessels[vessel].unit, ...extraUnits, ...lines.filter(l => l.shown).map(l => l.shown.split(' ').slice(1).join(' '))])];
  return { kind, rid, vessel, text, params, lines, units, cur: 0 };
}

const MAKERS = {
  water(rng, d) {
    if (rng.chance(d.fractionChance)) {
      const [num, den] = rng.pick(d.fractions);
      const ml = B.vessels[d.vessel].ml * num / den;
      return order('drink', 'water', d.vessel, `${FRACTION_WORDS[`${num}/${den}`]} of a glass, please.`, { num, den }, [line('water', ml)]);
    }
    const ml = stepPick(rng, d.ml);
    return order('drink', 'water', d.vessel, '', { amount: ml, unit: 'mL' }, [line('water', ml, `${fmt(ml)} mL`)]);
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
  juice(rng, d) {
    const cap = capOf(d.vessel);
    for (;;) {
      const n = rng.int(...d.strength), c = stepPick(rng, d.concML), V = n * c;
      if (V > cap || V < d.minML) continue;
      const unit = rng.chance(d.litreChance) ? 'L' : 'cL';
      const shown = fmt(V / VOL_ML[unit]);
      const [conc, water] = INGREDIENTS.juice;
      return order('drink', 'juice', d.vessel, `${n}× concentrate: 1 part makes ${n} parts of juice. Make ${shown} ${unit}.`,
        { n, total: Number(shown), unit }, [line(conc, c), line(water, V - c)], [unit]);
    }
  },
  fizz(rng, d) {
    const syrup = rng.int(...d.syrupCL), soda = stepPick(rng, d.sodaML);
    const [s1, s2] = INGREDIENTS.fizz;
    return order('drink', 'fizz', d.vessel, 'The tumbler is marked in fluid ounces.', { syrupCL: syrup, sodaML: soda },
      [line(s1, syrup * 10, `${syrup} cL`), line(s2, soda, `${fmt(soda)} mL`)]);
  },
};

export function drinkOrder(rid, rng) {
  const d = B.recipes[rid];
  for (let i = 0; ; i++) {
    const o = MAKERS[rid](rng, d);
    if (o.lines.reduce((a, l) => a + l.ml, 0) <= capOf(o.vessel) + 1e-9 || i > 50) return o;
  }
}

// Firmware Update: three samples of the recipe's first ingredient, in cL, L and mL, into a glass.
export function firmwareOrder(rid, rng) {
  const ing = INGREDIENTS[rid][0];
  const lines = rng.shuffle(['cL', 'L', 'mL']).map(u => {
    const ml = stepPick(rng, B.crisis.sampleML);
    return line(ing, ml, `${fmt(ml / VOL_ML[u])} ${u}`);
  });
  return order('crisis', rid, 'glass', 'Three calibration samples, poured one after another.', {}, lines);
}
// The Purist: the recipe's ingredients, every amount in fl oz, into a glass marked in mL.
export function puristOrder(rid, rng) {
  const ings = INGREDIENTS[rid];
  const lines = ings.map(ing => {
    const oz = stepPick(rng, B.crisis.puristFlOz) * (ings.length === 1 ? 2 : 1);
    return line(ing, oz * VOL_ML['fl oz'], `${fmt(oz)} fl oz`);
  });
  return order('crisis', rid, 'glass', 'Everything in fluid ounces. The glass is in millilitres.', {}, lines);
}

// ---- grading -------------------------------------------------------------------------
export function gradeLine(targetML, pouredML) {
  const err = Math.abs(pouredML - targetML) / targetML;
  return { err, acc: clamp(1 - err / B.bar.lineTol, 0, 1), perfect: err <= B.bar.perfectErr };
}
// Grade every line of an order (mutates each line's .grade). Returns the average accuracy and
// whether every line was perfect.
export function gradeOrder(o) {
  for (const l of o.lines) l.grade = gradeLine(l.ml, l.poured);
  return { accuracy: o.lines.reduce((a, l) => a + l.grade.acc, 0) / o.lines.length, perfect: o.lines.every(l => l.grade.perfect) };
}
