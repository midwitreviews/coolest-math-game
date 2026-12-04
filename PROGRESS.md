# Progress

`SPEC.md` (approved by the owner on 2026-12-04) is what to build. Build milestones N1–N7 in order (SPEC §11). Each
one ends playable, tested, committed and pushed (see `CLAUDE.md`). Earlier milestones (the first build, R1–R8), their
notes, decisions and feedback are in git history before commit `02aac00`.

## Milestones (Chapter 1 demo)

### N1: Cleanup and the new look
- [x] Delete all Chapter 2–3 code (minigames, generators, items, bosses, tests), automation, incidents, concept checks, blueprints
- [x] New save version 4 (older saves wiped with the "Station refurbished" notice)
- [x] Space-station look from `docs/mockups/station.css`: bundled OFL fonts, stroke outlines, plates, LCD stat bar

### N2: Bosses
- [x] Template framework, mistake diagnosis, the 7 bosses' templates with independent answer tests, hit juice

### N3: Bar
- [x] Seats with customer types and Dismiss, mise en place, fixtures and the Lounge renovation, Signature milestones, new levels

### N4: Hydroponics
- [x] Instant grading, real-time growth, new crops and levels, trays as the offline cap, Greenhouse fixtures and Wing, Strains

### N5: Shipping and crates
- [x] Order board, Fermi forms, crates, gear tables, pity, Locker, Tempering, Dock fixtures

### N6: New concepts
- [x] Kitchen and snacks, Nutrient Lab (1.4), receipts and the Precision Scale (1.6)

### N7: Sound, juice and balance
- [x] Synthesized sounds with mute, feedback juice, balance pass against SPEC §9

## How to test the latest milestone

**N7 (sound, juice, balance):** click anywhere once (browsers only start audio after a click), then play.
- **Sounds:** pour hiss and extruder hum while you hold, a chime plus coin on serve (rising for Perfect, a buzz on a miss),
  plant/harvest, bag right/wrong, crate rattle then a rarity-scaled fanfare, boss hit/miss/defeat, level up, unlock, buy, renovate, receipt.
- **Settings → Sound:** mute and volume (the slider plays a coin). Saved with the game.
- **Juice:** the stat bar now pops +$ as well as +kg and +m/s².
- **Balance:** `node tests/balance-sim.mjs` prints the SPEC §9 targets (purchases in the first 30 min, level-up times, first crate, boss gaps, time split).
  Typical learner run: chapter in 107–139 min (median about 123), expert 47–51 min.

**N6 (new concepts):** in the console, `Object.assign(FS.G.state.unlocks, { snacks: true, nutrientLab: true, receipts: true, scale: true }); FS.G.state.jobs.bar.xp = 3000; FS.G.state.jobs.hydro.xp = 3000`, then reopen the tab.
- **Kitchen:** snack customers sit at the Bar. Pretzels are ordered in inches, Hotdogs in in/ft, Sandwiches in in/ft/yd, Space Subs in ft/yd; extrude in cm.
- **Nutrient Lab:** about half your plantings get a 🧪 nutrient bag on the tray. Pick the units of k (four options) while it grows: right → ×2 produce.
  From Hydroponics Lv 7 some bags ask for one missing power instead.
- **Receipts:** seat cards say "🧾 Wants a receipt". After the pour, write the total volume with the right sig figs (×1.5 pay; the 🧐 Critic ×2).
- **Precision Scale:** mass lines read "44 ± 2 g". Cards that say "⚖️" ask the percent uncertainty after the pour (×2 tip).
- Normally: the Syrup Smuggler opens the Kitchen, the Overgrown Lab the Nutrient Lab, the Supply Requisition receipts and the scale.

**N5 (Shipping and crates):** beat The Health Inspector (or, in the console, `FS.G.state.unlocks.shipping = true`) and open Shipping.
- **Order board:** two slots, always full. Each card shows its outpost and what it wants. With the goods in Cargo, **Fill & Ship**
  opens the customs form in the card: type an estimate (any power of ten is fine). ★★★ within ×3, ★★ ×10, ★ ×30 → Gold / Silver /
  Bronze crate. ✕ dismisses: the slot stays empty for 10 min. The last form's worked solution is under the crate row.
- **Crates:** **Open a crate**: it shakes, then flashes in the item's rarity colour and shows the gear (NEW or +★), imports and Scrap.
- **Dock:** Scanner (α: gear table on the outpost cards, γ: odds per crate tier, ζ: two picks to choose from) and Seal (Gold crates
  can roll a rarity higher). Max both at ζ, then renovate to the Freight Dock ($1,200): 3 slots.
- **Locker (Cargo):** no gear shop any more. Each gear card has **Temper** (Scrap; name turns grade-coloured) and **Dismantle** (Scrap back).
- **Later content:** `FS.G.state.jobs.shipping.xp = 1e5; FS.G.state.unlocks.customsOffice = true; FS.G.state.money = 5000` then reopen:
  four outposts, Fermi forms (★★★ within ×2), Rush orders with a timer, mixed orders.

**N4 (Hydroponics):** open Hydroponics.
- **Planting:** click a seed packet (or a seed on an empty tray), answer the minutes. It's graded at once ("You said 2.58 min, it's 2.39 min: Good, ×1"); the crop then grows for its true time. Cancel gives the seed back; more than 25% off withers at once and shows the working.
- **Harvest:** ripe trays wait; Harvest gives produce and 1–2 seeds. "Worked solution" on any growing tray shows the steps.
- **Stars:** good or perfect timers fill the crop's ★ bar (shown on its packet) and add Mass; at ★5 its Auto-Timer plants it for you.
- **Greenhouse:** Grow Lamps (faster), Soil (more produce), Seed Bank (seed refunds), each with a flavour line per grade. Max all three at ζ, then build the Greenhouse Wing ($1,500): 5 trays and grades up to μ.
- **Harvest All + Replant** ($40, one-off): harvests every ripe tray and replants the same crops with new numbers to answer.
- **Strains:** breed a crop with its own produce; drinks and snacks made with it pay more (the Bar's prices include it).
- **Later content:** in the console, `FS.G.state.jobs.hydro.xp = 1e5; FS.G.state.unlocks.greenhouse = true; FS.G.state.money = 5000`, then reopen
  Hydroponics: seedlings (Lv 3), berries in in/h (Lv 4), two-phase crops ×2 (Lv 5), sugarcane (Lv 6), coffee in m/day (Lv 8), mutations (Lv 9), starfruit (Lv 10).

**N3 (Bar):** start the game (`python3 -m http.server` → http://localhost:8000) and open the Bar.
- **Seats:** two seats, always full. Each card shows the customer type, the pay and its ★ progress. Serve any one; ✕ dismisses (new customer, streak reset).
- **Taking an order:** ingredients go in by themselves; the pour replaces the Seats panel in the same place, and the seats come back after you serve.
- **Tips:** serve fast and accurately for the whole tip; the popup shows "accuracy × speed (seconds)". Fixture names glow in their grade's colour.
- **Serve result:** a popup in the bottom right (drink + tip, Accel, streak) fades after 6 s; hover keeps it, "Worked solutions" opens the line table and steps.
- **Fixtures:** each card shows its current look and the next one. Hover a price to see every seat's pay change. The Menu is always open below.
- **Later content:** to see it quickly, open the debug panel (`` ` ``), set Bar XP high and give money and stock, or use the console:
  `FS.G.state.jobs.bar.xp = 1e5; FS.G.state.unlocks.greenhouse = true; FS.G.state.money = 5000`, then reopen the Bar.
  - Tables order **Rounds** into a pitcher that reads L.
  - VIPs order **layered shooters**: a Layer order step, drop the layers densest first (look-alikes refused); the wrong order mixes them at ×0.5 quality.
  - **Earth tourists** order in fl oz, cups and spoons.
  - **Shaken** drinks add 20% meltwater.
- **Renovation:** max all five fixtures at ζ, then renovate to the Lounge ($2,000). You get 3 seats, +25% pay and a velvet-and-brass look.
- **★5 recipes:** a ⚡ Quick button serves them at 60% pay with no XP.
- **Sims:** `NOBOSS=1 MINUTES=120 node tests/balance-sim.mjs` runs a Bar-only economy.

## Decisions

- 2026-12-04: the version lives in `src/version.js` (not `balance.js`: it isn't a tunable). Bump it when the owner asks.
- 2026-12-04 N7: boss HP now targets about 2–3 correct answers at the Force a learner has on arrival (inspector 120 … rounding 275, Gala 570);
  SPEC §7 updated. With 3–4 the sim learner spent 106 of 136 min on bosses.
- 2026-12-04 N7: cheaper fixtures (bases 5–8 at the Bar, 6–8 in the Greenhouse, Scanner 10, Seal 12), `xpPerServe` 14, crop XP 18–90 and a
  flatter Bar XP table so levels come every 2–8 min.
- 2026-12-04 N7: the sim fights a boss once it falls in 2 hits (3 for an expert, +2 for certification bosses) or after 12 min waiting
  (`B.sim`), ships a quarter of the time, and now answers receipts, the scale and nutrient bags.
- 2026-12-04 N7: `src/audio.js` synthesizes every sound (oscillators and filtered noise); the AudioContext starts on the first click or key;
  it is a no-op in node; mute and volume live in `state.settings`. An unlock sound within 0.5 s of a level-up is skipped.

- 2026-12-04 N6: receipts and uncertainty questions come after the pour, one per order, untimed for the tip; Skip serves without the bonus.
- 2026-12-04 N6: a receipt lists what you actually poured, each line on a measure of 0, 1 or 2 decimal places (at least two different);
  a half-way tie nudges the finest reading by one unit, and a whole-number total ending in 0 is avoided (ambiguous sig figs).
- 2026-12-04 N6: percent uncertainty is accepted within 10% or as its 1-sig-fig rounding. Scale ± is 1/2/5 g (≤30 g, ≤100 g, more).
- 2026-12-04 N6: nutrient bags: 50% of plantings, one try, answered while the crop grows; 9 label formulas; distractors are the usual slips.
  From Hydroponics Lv 7, 60% are typed powers. A right bag gives 15 XP.
- 2026-12-04 N6: the Supply Requisition now unlocks receipts, the scale and the Critic; it keeps Cargo's bulk packs (the old tier-2 gear is gone).
- 2026-12-04 N6: the Critic (weight 1.5) orders a plain drink and always wants a receipt.
- 2026-12-04: the pour readout and the finished-line amounts are the liquid's colour, lightened to luminance ≥ 0.45 so dark coffee stays readable.
- 2026-12-04: an ingredient counts as obtainable if it is in Cargo, is produce whose crop you can plant, is an import seen in a
  crate, or is a basic/supply. Snack and crop "teaches" text is built from their unit data; recipe text lives in `content/recipes.js`.
- 2026-12-04 N5: a 0★ form still ships, in a Bronze crate (the goods are gone either way; Scrap and imports keep it worth it).
- 2026-12-04 N5: Scanner thresholds: α shows the gear table, γ the odds, ζ (the Loading Bay's max) two different picks. SPEC's
  "the top one" became the odds table, which says more.
- 2026-12-04 N5: forms switch from order-of-magnitude to Fermi when the Customs Office opens (boss 4), not at a Shipping level.
- 2026-12-04 N5: imports are 1–3 kinds of 2–4 units (`B.crates`, `B.shipping.importUnits`); Shipping Lv 6 adds a kind.
- 2026-12-04 N5: new gear so every outpost has every rarity it needs: Sun Visor (Verdant), Velvet Apron (Rigel), Clipboard and
  Auditor's Monocle (Customs). Lucky Dice = one extra gear roll from Gold crates. Rarities live in `B.outposts[*].gear`.
- 2026-12-04 N5: Tempering cost `5 × 1.3^n` Scrap, effect × (1 + 0.5 × curve); dismantling gives 2/4/8/16 Scrap by rarity × stars.
- 2026-12-04 N5: a bred crop in an order has a 0.5 × curve(grade) chance to lift its crate a tier (Strains' second effect).
- 2026-12-04 N5: save version 7 resets the Shipping Desk (keeps the imports seen); gear owned is kept.

- 2026-12-04 N4: a withered timer (> 25% off) empties the tray at once and shows the working, instead of growing for nothing.
- 2026-12-04 N4: XP and crop stars are given when the timer is graded (at planting); the Auto-Timer (★5) gives neither, like Muscle Memory.
- 2026-12-04 N4: Grow Lamps shorten the crop's real time; the packet's rate already includes them, so the maths stays the same.
- 2026-12-04 N4: trays come only from the Greenhouse tier (Bench 3, Wing 5); level tray nodes and the boss's +2 trays are gone.
  Lv 3 and Lv 5 are the SPEC twists (transplants, two-phase), Lv 9 mutations drop Mutant Starfruit seeds from perfect two-phase harvests.
- 2026-12-04 N4: a drink's Strain bonus is the sum over its produce ingredients (e.g. wheat + lime); Mutant Starfruit uses starfruit's.
- 2026-12-04 N4: crop ★5 Mass (kg): wheat 1, lime 1.5, berries 2.5, sugarcane 3.5, coffee 5, starfruit 7; 8 good timers per crop.
- 2026-12-04 N4: packets use singular nouns ("The berry bush grows…") and per-crop units from `B.crops`.

_(One line per implementation decision, newest first.)_

- 2026-12-04 N3: boss unlocks now follow SPEC §2. The Inspector opens Shipping, the Smuggler the Kitchen (snacks), the Auditor the
  Customs Office; Earth tourists come with Bar Lv 7 instead of a boss.
- 2026-12-04 N3: Irish Coffee needs cane syrup, so it shares Sugar Rush's Overgrown Lab lock (Bar Lv 8 🔒 Overgrown Lab).
- 2026-12-04 N3: Bar basics (ice, a new Liqueur Set for shooters, Whiskey Essence, Vacuum Vanilla) are bought on the seat card;
  rare recipes (Comet Cooler, Nebula Nectar, Void Float) are gone (SPEC §10). Rigel no longer wants basics.
- 2026-12-04 N3: the layered shooter is its own recipe (Lv 5): berry purée plus 2 of 5 liqueurs, each by mass. Its mise en place
  is choosing the pour order. Bottles don't show ρ for shooters (the card does).
- 2026-12-04 N3: a round consumes one set of ingredients per drink and pays for all; shaken lines are given as % of the finished drink.
- 2026-12-04 N3: Muscle Memory serves keep (don't raise) the streak and don't count toward Signature milestones.
- 2026-12-04 N3: On a Roll = (streak − 1) × 0.2 m/s², fading over 10 min; job levels add 0.01 m/s² per level (SPEC §1).
- 2026-12-04 N3: shelf caps, Shelving, the cargo hold and compost are gone. Shipping Lv 7 is now "bigger contracts" and
  Hydroponics Lv 9 is "+1 produce on perfect harvests" (both rebuilt in N4/N5). Save version 5 resets only the Bar.
- 2026-12-04 N2: boss ids are now inspector, smuggler, overgrown, auditor, requisition, rounding and gala. Unlock rewards
  stay as they are until N3–N6 rewire them to the spec's unlock order.
- 2026-12-04 N2: HP is about 3.5 hits at the expected Force (2 hits minimum; the Gala needs at least 4, so its 4-part
  problems each count). Tries per part: 3, or 2 for guessable kinds (ticking options, exponent boxes, estimates).
- 2026-12-04 N2: an uncertainty answer is accepted within 20% or as the exact 1-sf rounding. Fermi estimates are accepted within ×2.
- 2026-12-04 N2: boss sounds wait for N7 (sound milestone). The visual juice is in now.
- 2026-12-04 (owner): decoration and polish are welcome everywhere (SPEC §0, §13.6, CLAUDE.md updated). Boss problems
  must be at the level of the OpenStax chapter problems (SPEC §7).
- 2026-12-04 cleanup: `REDESIGN.md` became `SPEC.md` with an engineering-rules section (§13) carried over from the old
  spec; the old spec and the archived checklists were removed (git history keeps them). `DESIGN.md` was rewritten as a
  loose whole-game vision that matches the spec. Old `(SPEC §x)` references in code comments were dropped.
- 2026-12-04 N1: the rest of the §10 cut list (arrival timers, shelf caps, cargo hold, compost, the Cargo tab and gear
  shop, imports, hidden mastery) goes when N3 (Bar), N4 (Hydroponics) and N5 (Shipping/Locker) rebuild those systems;
  removing them now would leave the game unplayable between milestones.
- 2026-12-04 N1: fonts live in `fonts/` (OFL licence files beside them); `css/style.css` keeps the game's class names
  and takes its look from `docs/mockups/station.css`. Sidebar tabs get a `d-<dept>` class for their LED colour.
- 2026-12-04 N1: "Shipping Desk" is "Shipping" in the sidebar (it fits; matches the mockups).
- 2026-12-03 (owner, kept in SPEC): bosses give no stats; Mass from crop stars, snacks and gear; Accel from recipe stars,
  job levels and the On a Roll streak buff. Old saves are wiped at the rebuild. No idle CASSIE chatter.

- 2026-12-04 feedback: serve popup lasts `B.bar.noticeMs` (6 s), at most `B.bar.noticeMax` (3) stacked; the tip
  is not multiplied by the VIP's ×3 pay (it is 25% of the menu price), so VIP cards read e.g. "$62 + $5 tip".

- 2026-12-04 tips: accuracy part is linear from 70% (`tipQuality`) to 100%; speed part is 1 within `tipFastSec` (12 s)
  per step, linear down to `tipSpeedFloor` (0.4) at `tipSlowSec` (45 s); steps = pour lines (+1 for a shooter's
  layer order; snacks 1). Timed from `acceptedAt`, since `startedAt` restarts per line. Muscle Memory pays no tip.
  `tipFrac` 0.25 → 0.3 since most serves now tip less than the maximum. Seat cards show "up to"; tips under $10 show cents.

## Known issues

_(Newest first.)_

- N7: in the sim the gap from boss 1 to boss 2 is sometimes about 30 min (target 12–20); the others are 14–26 min.
- N7: the sim shows one gap of about 12 min early on (just after boss 1) with no purchase; other early purchases come every 1–3 min.
- N7: the sim learner never reaches the Lounge ($2,000) or the Greenhouse Wing in Chapter 1; they are post-chapter goals for now.
- N7: about 7 crates by the chapter's end, so a learner owns about 6 gear items.
- N7: sounds were checked for errors in headless Chromium, not listened to: volumes and tones may need an ear.


- N5: in the full sim only about 8 crates are opened by the chapter's end (136 min), so most players will own 6–8 gear items.
  N7 checks crate pace and Scrap against SPEC §9.

- N4: grow times now follow SPEC §5.1 (wheat 2 min … starfruit 3 h), much longer than before. In the Bar-only sim Hydroponics reaches
  Lv 5 by 2 h. N7 checks the check-in rhythm against SPEC §9.

- N3: in the Bar-only sim, all five fixtures reach ζ at about 70 min, but the $2,000 Lounge is only just out of reach at 2 h.
  The full sim still spends most of its time on bosses. N7 tunes fixture bases, prices and the renovation cost.
- N2: pacing runs long in the headless sim (learner 131–147 min against a ~2 h target, expert 64 min against 45). N7 tunes it.
- N2: the job drills (N3–N6) are still easier than the boss problems. They should build up to OpenStax level as they are rebuilt.
- N1: the Bar, Hydroponics, Shipping and Cargo screens are the old systems in the new look (seat cards, shelf, contracts);
  N3–N5 rebuild them as in SPEC.md. Problem prompts use MathML in the browser's maths font, not Exo 2.
- N1: the narrow (< 900 px) layout was not rechecked after the restyle.
- Balance numbers were tuned with a headless simulation, not a human playtest yet. N7 re-tunes against SPEC §9.
- OpenStax URLs could not be verified from the build environment (openstax.org is outside its network allowlist). They
  use the standard slugs (e.g. `pages/1-3-unit-conversion`); check them once in a browser.

## Owner feedback log

_(Paste batched feedback here or in chat, labelled **bug** or **design**. Newest first.)_

- 2026-12-04 **bug**: Shipping forms needed facts you weren't given (how many grams in a litre of water?). **Fixed:** order-of-magnitude
  forms (Shipping Lv 1–3) show a "📋 Station data" line with their facts (SPEC §6 updated). Fermi forms still leave the assumptions to you.

- 2026-12-04 **bug**: Shipping's ingredient chips were white text on a light background. **Fixed:** `.chip` sets its own dark
  text colour (the Bar and Cargo had patched it locally); the smoke test checks every tab's chips.

- 2026-12-04 **design**: approved the N7 boss HP change (2–3 answers); show a version number in Settings, this is v0.13.
  **Done:** `src/version.js` holds `VERSION`; the Settings footer reads "Force Station v0.13".

- 2026-12-04 go-ahead for N7. **Done:** synthesized sounds with mute and volume, money pops, balance pass (boss HP target changed, see Decisions).

- 2026-12-04 **design**: the poured amount should be the liquid's colour; colour the crop buttons too; go-ahead for N6.
  **Done:** the readout and each finished line's amount glow in the liquid's colour; empty-tray crop buttons show the Strain grade; N6 built.

- 2026-12-04 **design**: planted crops and seed packets show their Strain colour and Greek letter; customers asked for berry
  drinks before berries were unlocked, prevent that in every system; hovering the menu should show what each recipe teaches.
  **Done:** tray titles and packets use the grade name and badge; `systems/sources.js` decides what you can get, used by Bar
  customers (seated ones are swapped) and Shipping wants; menu rows and seed packets have a "teaches" tooltip (SPEC §4.2).

- 2026-12-04 go-ahead for N5. **Done.**

- 2026-12-04 **bug**: hovering a fixture could wrap the seat's pay onto 2 lines and make the page jitter. **Fixed:** the
  pay is two fixed-height lines (drink, then "+ up to $X tip") that never wrap. Go-ahead for N4.

- 2026-12-04 **bug**: hovering the Tip Jar didn't preview the bigger tip (the preview compared rounded totals).
  **Fixed:** the preview shows pay and tip apart, e.g. "$4 + up to $1.20 → $1.72 tip".

- 2026-12-04 **design**: tips from a mix of accuracy and speed, multiplied by the customer multipliers; things with
  Greek-letter grades get their name coloured ROYGBIV with a glow that grows. **Done:** tip = 30% of price × customer
  pay × customer tip × Tip Jar/gear × streak × accuracy × speed (SPEC §4.1); fixture names in grade colour with growing
  glow, ω gold and shimmering (SPEC §4.3).

- 2026-12-04 **design**: the Speed Rail is too cheap to matter: remove it and always fill ingredients; the serve result
  should be a popup, not a panel you OK every time; keep the Menu always open; show fixture flavour text per grade
  without hovering (Insaniquarium-style progression); question: how are tips told apart from the drink price?
  **Done:** Speed Rail and mise en place removed (only shooters keep a Layer order step); serve popup with drink/tip split
  and worked solutions on demand; Menu always open; 25 flavour lines per fixture shown on the card with the next one;
  seat cards show "$4 + $1 tip". SPEC §4.1 and §4.3 updated.

- 2026-12-04 **design**: keep the current Bar behaviour where taking an order puts the pour UI in place of the
  seats box. **Done in N3.**
- 2026-12-04 **design**: polish everywhere; N2 go-ahead; boss problems must match the OpenStax chapter problems in
  complexity. **Done in N2 (SPEC §7).**
- 2026-12-04 **design**: clean up the repo; keep `DESIGN.md` as a vague vision but make every design doc match what
  we're building. **Done.**
- 2026-12-04 **design**: Bar layout top to bottom: title/XP, Seats, Pouring, Fixtures. **In SPEC §3, built in N3.**
