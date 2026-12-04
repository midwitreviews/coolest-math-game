// Boss list in order (SPEC §4.6, §5.3, §6.3). `types` alternate per roll; certs have phases.
// reward: { '§': n, items: {id: n}, unlock: [flags] }. Chapter 1 bosses unlock systems,
// never stats (SPEC §2.3); a starter gift is allowed. Some wait for a job level: B.bossRequires.
export const BOSSES = [
  { id: 'b1.3a', ch: 1, section: '1.3', name: 'The Health Inspector', types: ['unit-volume'],
    blurb: 'A clipboard-wielding inspector demands proof that your pours match the regulations. Every measurement, in different units.',
    reward: { items: { dough: 5, salt: 5 }, unlock: ['snacks', 'kitchen'] }, unlockText: 'Snacks at the Bar; Cargo sells dough, salt, bun, synthmeat and cheese' },
  { id: 'b1.3b', ch: 1, section: '1.3', name: 'The Syrup Smuggler', types: ['density'],
    blurb: 'Someone is watering down the syrup. Weigh it, measure it, and catch them in the act.',
    reward: { unlock: ['tourists', 'barTier2'] }, unlockText: 'Earth tourists: US units (fl oz, cup, tbsp, tsp), and tourists tip double' },
  { id: 'b1.3c', ch: 1, section: '1.3', name: 'The Overgrown Lab', types: ['unit-rate'],
    blurb: 'The hydroponics lab is out of control. Time the growth spurts before the vines reach the vents.',
    reward: { unlock: ['greenhouse', 'hydroTier2'] }, unlockText: 'Greenhouse wing: +2 trays, sugarcane (Hydroponics Lv 6) and Sugar Rush (Bar Lv 6)' },
  { id: 'b1.4', ch: 1, section: '1.4', name: 'The Pedantic Auditor', types: ['dimensional'],
    blurb: 'An auditor insists every formula in your paperwork is dimensionally consistent. Every. Single. One.',
    reward: { unlock: ['shipping', 'quartermaster'] }, unlockText: 'Shipping Desk (with Kepler Mining)' },
  { id: 'b1.5', ch: 1, section: '1.5', name: 'The Supply Requisition', types: ['fermi'],
    blurb: 'Corporate wants estimates for next quarter. Get within a factor of 2 or the form bounces.',
    reward: { unlock: ['cargoTier2', 'shopTier2', 'customsOffice'] }, unlockText: 'Cargo tier 2 (bulk packs, tier 2 gear) and the Customs Office outpost' },
  { id: 'b1.6', ch: 1, section: '1.6', name: 'The Rounding Error', types: ['sigfigs'],
    blurb: 'A rogue accounting subroutine reports numbers with absurd precision. Round it to what the data can support.',
    reward: { unlock: ['precision'] }, unlockText: 'Precision damage bonus: answers within 0.1% deal ×1.5, within 0.5% ×1.2' },
  { id: 'cert1', ch: 1, section: 'Ch1', name: 'The Gala', cert: true, phases: ['unit-volume', 'density', 'unit-length', 'sigfigs'],
    blurb: 'The Station Gala: Meridian executives are aboard. Serve, weigh, cut and report flawlessly, in four rounds.',
    reward: { unlock: ['chapterEnd'] }, unlockText: 'Chapter 2 (coming soon)' },
];
export function bossById(id) { return BOSSES.find(b => b.id === id); }
