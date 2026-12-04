// "What does this teach?" text for menu items and seed packets, built from the numbers in B so it can't drift from the maths.
import { B } from '../balance.js';
import { RECIPES } from './recipes.js';

const list = (a, w = 'and') => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${w} ${a.at(-1)}`);
export function recipeTeaches(id) {
  const r = RECIPES[id];
  return { section: r.section, text: r.teaches };
}
export function snackTeaches(id) {
  const units = B.snacks[id].from.map(u => ({ in: 'inches', ft: 'feet', yd: 'yards' })[u] ?? u);
    return { section: '1.3', text: `Length conversion: the extruder length comes in ${list(units, 'or')}; enter it in cm.${B.snacks[id].from.includes('in') ? '' : ' 1 ft = 12 in, 1 yd = 3 ft, and'}${B.snacks[id].from.length > 1 && B.snacks[id].from.includes('in') ? ' 1 ft = 12 in, 1 yd = 3 ft, and' : ''} 1 in = 2.54 cm exactly.` };
}
export function cropTeaches(id) {
  const c = B.crops[id];
  const rates = c.rateUnits.map(([l, t]) => `${l}/${t}`);
  const same = c.rateUnits.every(([l]) => c.hUnits.includes(l)) && c.rateUnits.every(([, t]) => t === 'min');
  const imperial = [...c.rateUnits.map(([l]) => l), ...c.hUnits].includes('in');
  return {
    section: '1.3',
    text: `Rates: it grows at a rate in ${list(rates, 'or')} to a height in ${list(c.hUnits, 'or')}. Time = height ÷ rate, in minutes`
      + (same ? '.' : `, so convert ${imperial ? 'inches to cm (1 in = 2.54 cm) and ' : ''}the units to match first.`),
  };
}
// Twists that every crop can get, with the Hydroponics level each starts at.
export const HYDRO_TWISTS = () => [
  [B.hydro.transplantLevel, 'Seedlings: subtract the starting height first.'],
  [B.hydro.twoPhaseLevel, 'Two-phase: one rate up to a height, then another; add the two times.'],
];
