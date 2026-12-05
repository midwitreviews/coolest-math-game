// Names and words for the Lawyer's office (DESIGN.md §10). Numbers live in B.office / B.officeShop.
// Every case is a claim (the joke) plus an exhibit (the problem's prompt) and one question.

export const SOURCE_INFO = {
  claim: { icon: '📄', name: 'Civil claim', stamp: 'GRANTED' },
  crew: { icon: '🏴', name: 'Crew defence', stamp: 'NOT GUILTY', pays: 'a crate of "evidence"' },
  patent: { icon: '💡', name: 'Patent review', stamp: 'PATENT GRANTED', pays: 'a safety waiver' },
  inspection: { icon: '🧪', name: 'Health inspection', stamp: 'PASSED', pays: 'a health-code waiver' },
  lawsuit: { icon: '⚠️', name: 'Lawsuit', stamp: 'CASE DISMISSED' },
  appeal: { icon: '🏛️', name: 'Appeal', stamp: 'UPHELD' },
  restore: { icon: '🏗️', name: 'Restoration permit', stamp: 'APPROVED' },
};
export const LOSS_STAMP = 'DENIED';
export const NEXT_STAMP = 'SUSTAINED';

export const TYPE_INFO = {
  sigfigs: { name: 'Significant figures', ch: 1 },
  uncertainty: { name: 'Uncertainty', ch: 1 },
  dimensional: { name: 'Dimensional analysis', ch: 1 },
  oom: { name: 'Orders of magnitude', ch: 1 },
  fermi: { name: 'Fermi estimate', ch: 1 },
  displacement: { name: 'Distance vs displacement', ch: 2 },
  speeding: { name: 'Speeding ticket', ch: 3 },
  frames: { name: 'Frames of reference', ch: 4 },
};

// The claim on the front of the case file, by concept. One is picked by the case's id.
export const CLAIMS = {
  sigfigs: [
    'My client was billed to more digits than the gauge can read. The court asks for the figure written honestly.',
    'The quartermaster\'s ledger quotes a length to the micrometre from a tape measure. Strike it, and write what the inputs allow.',
    '"Precision theft," the plaintiff calls it: someone rounded wrong. Show the court the right rounding.',
  ],
  uncertainty: [
    'The plaintiff swears the scale is "basically exact". The defence says every reading has a ±. How sure is this one, as a percentage?',
    'A bag of sugar went missing between two weighings. Before anyone is accused, the court wants to know how good the scale is.',
  ],
  dimensional: [
    'The contract\'s formula only holds if the units balance on both sides. Find the power that makes it legal, or the whole thing is void.',
    'An engineer\'s "proof" has been entered as evidence. It stands or falls on its dimensions.',
  ],
  oom: [
    'The claim is inflated, says the defence, by at least a power of ten. The court only needs the order of magnitude.',
    'The insurer wants a number. Not a precise one: the nearest power of ten will do. The station\'s facts are printed on the form.',
  ],
  fermi: [
    'Nobody counted. The judge wants an estimate, and will accept anything within a factor of ten.',
    'The plaintiff demands compensation "per item". Nobody knows how many items. Estimate it, Fermi-style.',
    'The defence calls the figure absurd. Is it? Make your own estimate; the court is generous within a factor of ten.',
  ],
  displacement: [
    'The prosecution added up the walk. The defence says that\'s distance travelled, not how far away you end up.',
    'The restraining order says 150 m. The step log says otherwise. Which is it, as the crow (or drone) flies?',
  ],
  speeding: [
    'The cart was ticketed by the corridor camera. Speed and velocity are not the same thing, and the ticket says which one it means.',
    'The driver says she "went nowhere, on average". The court checks the arithmetic.',
  ],
  frames: [
    'The witness was riding the walkway at the time. Whose frame of reference is the testimony in?',
    '"He was barely moving," says a witness who was also moving. The court converts the testimony to the station\'s frame.',
  ],
};

// Who's involved, for the case title.
export const PARTIES = ['the night janitor', 'a botanist (no plants yet)', 'the quartermaster', 'a lost tourist', 'Cargo\'s union rep',
  'the station cat (represented)', 'an off-duty security officer', 'the vending machine\'s estate', 'the chaplain', 'a man who sells hats'];
export const CREW = ['the anarchist collective', 'Cargo\'s night shift', 'the navigator (and her hat)', 'Cargo\'s oldest pilot', 'a deckhand called Moth'];
export const INVENTIONS = ['a self-stirring mug', 'a hover-tray for the bar', 'a drone that waters itself', 'a breadstick-powered fan',
  'a "perpetual" coffee loop', 'a sock that never gets lost'];

// The first lawsuit, and every one after it, comes from a crisis (DESIGN.md §10.3).
export const LAWSUITS = {
  purist: { title: 'The Purist v. the Bar', claim: 'The Purist is suing for emotional distress after a robot served him. He has brought a lawyer, a folder and a lot of feelings. Cross-examine his evidence.' },
  firmware: { title: 'A customer v. the Bar', claim: 'A customer claims the firmware update "did something" to his order. He would like compensation and an apology from the machine. Cross-examine his evidence.' },
};
export const RESTORE_CASES = {
  cargo: { title: 'In re: the cargo hold', claim: 'Before anyone touches the hold, the station needs a salvage permit. The clerk is happy to stamp it once one small measurement checks out.' },
  hydroponics: { title: 'In re: the hydroponics bay', claim: 'Reopening the bay needs a zoning permit ("agricultural, low-gravity, mostly basil"). One quick check and it\'s yours.' },
  tower: { title: 'In re: the launch tower', claim: 'A launch tower is, legally, "a very tall cannon". The safety board wants one figure checked before it signs.' },
};

export const OVERTURNED = 'A higher court has overturned your precedent. Its cases need arguing again, and its filing cabinet has stopped until you win one on appeal.';

export const WAIVER_INFO = {
  health: { icon: '🧾', name: 'Health-code waiver', blurb: p => `customers accept pours down to ${p} accuracy` },
  safety: { icon: '🦺', name: 'Safety waiver', blurb: () => 'Bar machines run faster (nobody check the guards)' },
};

export const SHOP_INFO = {
  seat4: { icon: '🪑', dept: 'bar', name: 'Fourth bar stool', blurb: 'One more customer at the counter at a time.', flavor: 'The fire marshal approved it. The fire marshal is a vending machine, but the paperwork is in order.' },
  concourse: { icon: '🚶', dept: 'bar', name: 'Concourse signage', blurb: 'Customers arrive more often.', flavor: 'A permit to put up a sign that says BAR with an arrow. The arrow is load-bearing.' },
  slot5: { icon: '📋', dept: 'bar', name: 'Fifth menu slot', blurb: 'Room for one more machine on the menu.', flavor: 'A liquor licence extension, filed in triplicate, for a bar that mostly serves water.' },
  seat5: { icon: '🪑', dept: 'bar', name: 'Fifth bar stool', blurb: 'And another customer at the counter.', flavor: 'This one was "seized evidence" in a previous case. Do not ask which.' },
  tray: { icon: '🪴', dept: 'hydro', name: 'Agricultural expansion', blurb: 'One more hydroponics tray.', flavor: 'Zoning now allows "a little more basil". The bay\'s botanist cried.' },
  rail2: { icon: '🚀', dept: 'cargo', name: 'Second launch rail', blurb: 'Every launch carries two crates\' worth.', flavor: 'Officially, the second rail is "decorative". It launches things anyway.' },
  concourse2: { icon: '🎆', dept: 'bar', name: 'Neon on the concourse', blurb: 'Customers arrive more often again.', flavor: 'Approved under the Festive Lighting Act, which you also wrote.' },
  slot6: { icon: '📋', dept: 'bar', name: 'Sixth menu slot', blurb: 'One more machine on the menu.', flavor: 'The licence now covers "beverages, snacks, and whatever the snack machine is doing".' },
};

export const OFFICE_STORY = 'The station\'s only lawyer is you, on the side. Every claim, patent and lawsuit lands on this desk, and every one turns on a bit of physics. Win cases for permits: bureaucracy is how the station expands.';
export const OFFICE_DARK = 'A derelict office with a desk, a gavel and a filing cabinet full of mould. It will reopen the first time somebody sues the Bar. Somebody will.';
