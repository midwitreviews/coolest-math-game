// CASSIE: Central Administrative Station Supervision Intelligence Entity. Text only, PG, dry.
export const TUTORIALS = {
  bar: ['Welcome to the Bar, newest and most replaceable crew member.',
    'Every seat always has a customer. Serve any one you like. Dismissing one brings someone new, and resets your streak. Customers notice.',
    'Take an order and the ingredients go in by themselves. Then pour. Hold POUR (or Space) or TRICKLE (or Shift). Press Next (or Enter) when that line is done. The glass reads millilitres; the customers do not.',
    'Money buys fixtures. Max all five for the bar you have and you can renovate. More seats, better pay, nicer furniture. I will still be here.',
    'Levels bring tables ordering rounds, VIPs who want layered shooters, Earth tourists with their cups and spoons, and shaken drinks. Each is the same maths, wearing a hat.'],
  hydro: ['Hydroponics. Plants grow at the rates printed on their seed packets, in units chosen by a committee.',
    'Pick a seed packet. Work out the minutes until harvest and enter them. I grade you on the spot, because I enjoy it.',
    'The closer your minutes, the bigger the harvest. The plant grows for its true time whatever you said, also while you are away, unlike your career. When it is ripe, press Harvest. It will wait for you. It is the only thing here that will.',
    'Money buys Greenhouse fixtures. Surplus produce breeds better strains, and better strains make better drinks. Everything here is connected, mostly by paperwork.'],
  shop: ['Cargo. Buy seeds and basic gear. Sell produce and anything else that is not bolted down.',
    'Sell prices drop as you flood the market and recover slowly. Supply and demand: a concept older than this station.'],
  boss: ['This is your current evaluation. Each correct answer deals your Force in damage. Wrong answers deal nothing, and cost nothing.',
    'Every attempt rerolls the numbers. A high Force means fewer solves; you always need at least one.',
    'Press Study to open the Training Manual for this problem type.'],
  manuals: ['Training Manuals. One page per problem type, with a worked example and practice.',
    'Practice here does not count toward mastery. Mastery comes from doing the job. As it should.'],
  shipping: ['The Shipping Desk. Outposts send contracts: they want your surplus produce, you want their imports.',
    'Every shipment needs a customs form: one estimate. Within a factor of about 1.4 earns three stars, double imports and a gear roll. Customs is never wrong. Customs is occasionally approximate.',
    'Contracts never expire, except Rush ones. Your surplus is the only limit. Grow more.'],
  settings: ['Settings: number format, save export and import, and the hard reset. Please do not press the hard reset in anger.'],
};

const QUIPS = {
  bossFail: [
    'Incorrect. The evaluation continues. So does my disappointment.',
    'That answer has been logged. Permanently.',
    'Close is a word for horseshoes and orbital decay.',
    'Your performance has been noted. By whom is classified.',
    'Have you considered the Training Manual? It has pictures. Well, words.',
    'Wrong. But the numbers have been changed, so you can be wrong about something new.',
    'The evaluator is unimpressed. The evaluator is always unimpressed. Keep going.',
    'Units, crew member. Check the units.',
    'Statistically, you will get one eventually.',
    'That is a number. It is not the number.',
  ],
  bossClear: [
    'Evaluation passed. A certificate has been printed and immediately filed where you cannot see it.',
    'Congratulations. Your clearance level has been raised. Your salary has not.',
    'Well done. I have updated your file from "liability" to "provisional asset".',
    'Evaluation complete. Meridian Logistics thanks you for your continued unpaid overtime.',
    'You passed. I have notified nobody, as per policy.',
    'Excellent work. Please do not let it go to your head; helmets are expensive.',
    'Another evaluation down. The next one is harder. That is how evaluations work.',
    'Passed. I will pretend I expected this.',
  ],
  rare: [
    'A rare find. Please report it to HR so they can tax it.',
    'Statistically improbable. I have flagged it for audit.',
    'Lucky. Luck is not a recognised job skill, but I will allow it.',
    'Rare item acquired. Do try not to sell it for soda.',
    'That item is worth more than your contract. Guard it.',
    'Fortune favours the persistent. And the slightly obsessive.',
    'I have recorded this drop. Some of your colleagues will be jealous. I will tell them.',
  ],
  levelup: [
    'Level up. Your responsibilities increase. Your pay grade is under review. Indefinitely.',
    'You are now slightly more qualified. Congratulations on your incremental growth.',
    'New level reached. New recipes, new risks, same uniform.',
    'Level up. I have updated your badge. You will not notice the difference.',
    'Promotion pending. Pending is a permanent state.',
    'Your skill has improved. The station remains on fire in several places, but your skill has improved.',
    'More experience. Fewer excuses.',
    'Excellent. You are now only moderately replaceable.',
  ],
  mastery: [
    'Mastery increased. I have adjusted your Acceleration accordingly. You are welcome.',
    'You are getting good at this. Suspiciously good.',
    'Consistent accuracy detected. Have you been reading the manuals? Unprecedented.',
    'Practice makes permanent. Ideally correct and permanent.',
  ],
  idleReturn: [
    'Welcome back. The station ran without you. Do not take it personally.',
    'You were away. The plants were not. Here is what they did.',
    'Ah, you return. I had started reassigning your bunk.',
    'Welcome back. Productivity reports are below. I have already judged them.',
    'Your absence has been noted and, frankly, not missed by the plants.',
  ],
  misc: [
    'Reminder: smiling is mandatory in public corridors.',
    'The drinks dispenser is not sentient. Please stop apologising to it.',
    'Today\'s safety tip: units are not optional.',
    'Meridian Logistics: delivering tomorrow, measured in today\'s units.',
    'Reminder: the airlocks are not a shortcut.',
    'Hydroponics reports that someone has been talking to the limes again. Please stop. They are listening.',
    'A crew member asked if the station has a gym. The station is the gym. Force is mandatory.',
    'Your break is scheduled for the end of the quarter. Which quarter is unspecified.',
    'Lost property: one left boot, one sense of urgency. Claim at Cargo.',
  ],
};
export const ALL_QUIPS = QUIPS;
export function quip(kind, rng) {
  const arr = QUIPS[kind];
  if (!arr?.length) return null;
  return rng ? rng.pick(arr) : arr[Math.floor(Math.random() * arr.length)];
}
export function quipCount() { return Object.values(QUIPS).reduce((s, a) => s + a.length, 0); }
