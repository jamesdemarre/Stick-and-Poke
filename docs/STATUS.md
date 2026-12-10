# Status

## Current milestone

**Restarted 2026-12-09:** the code was wiped (docs and fonts kept) and rebuilt from M0 in Sonnet.
**M0 — Scaffold: done.** **M0b — PS1 renderer and title scene: code and tests done (19–21 pass); not yet checked in a browser** (starting a local server was denied in this session, so frame rate, console errors and the look still need a manual check: run `python3 -m http.server` and open http://localhost:8000). **M1 — Headless combat engine: done** (tests 1–12 and 18 pass, 27 tests in all). **M2 — Battle screen with ghost previews: done** (see below). **M3 — Real enemies and complete battles: done** (see below). Next: M4.

## Done
- **M0:** scaffold, placeholder modules for the whole layout, title screen, tests, Pages workflow (manual deploy).
- **M0b:** `gfx3d.js` (camera, projection, vertex snapping, painter's sort, flat light, fog, affine matrices, 15-bit dither),
  `screen.js`, `meshes.js`, `textures.js`, the skeleton and the Fighter model, the low-poly title scene. Tests 19–21.
- **M1:** `rng`, `battleState`, `sim` (the tick engine), `rules`, `moves`, `preview`, `hash`, data for core moves, the
  Fighter pool and the Goblin. 18.0 hooks are in: controllers, `state.stage`, `choiceLog`, state hash.

## M2 — what is in
- Battle screen vs a training dummy (HP 99, cycle Hold, Poke, Shin Rake, Collar Grab): HUD, Act 1 stage, photo-face
  figures with poses for the 6 starting moves plus guard, hitstun, blockstun, knockdown and jump poses, blue and red
  ghosts, danger cells with tick numbers and height icons, scrubbable timeline, move bar with params, summary line,
  delta chips, commit, resolve animation (8 ticks/s, hit-stop, shake, damage numbers and callouts, F fast-forward).
- Keys: 1-9 select, Q/E and A/D params, left/right scrub, Space/Enter commit, F fast, Esc clear or pause.
- Also added: `ai.js` (condition vocabulary and `cycle` rules), `intent.js`, `summary.js`, `poses.js`, `telegraph.js`, `fx.js`,
  `arenaView.js`, `ui/timeline.js`, `ui/battle.js`; the title's Begin button opens the battle.
- Not done in M2: the dashed outline on ghosts (ghosts are tinted and half transparent), the red "intent ghost" of the
  enemy (the danger cells and the panel show the intent), the settings menu (animation speed, reduce motion follows the
  system setting).

## M3 — what is in
- Act 1 commons: Goblin Outpurse, Skeleton Pikeman, Bog Troll (armored Club Swing, regenerates when unhit); `turn.js`
  (start battle, take turn, result), battle stats (damage dealt/taken), victory and defeat screens.
- Menu hub (temporary until the run map): practice fights and the First Steps puzzles.
- Puzzle runner (`puzzle.js`): scripted enemy, goals (ko / survive / noDamage), brute-force solver, hint, restart,
  coach marks on puzzle 1, solved marks saved in localStorage. Six First Steps puzzles, each verified by tests
  (`node tests/tools/solve.js` lists solution counts).
- Fight Reel (spec 19): Watch replay (R) on end screens, 12 ticks/s (F = 24), letterbox, REPLAY tag, push-in on hits,
  slow-motion on the KO, skip with Space/Enter/Esc; reduce-motion makes it plain.
- Tests: AI legality (2,000 states per enemy), determinism, fuzz 13 (500 battles per common), puzzles, reel gaplessness.
- Not done: Act 1 elites/boss, run map and rewards (M4+), the reel's full-battle look has only been checked on short fights.

## Checked in the browser (built-in pane, localhost)
- Title scene renders with no console errors and the Pixelify Sans window font loads. Fixed: oversized near-camera ground
  triangles smeared a yellow band across the bottom (they are now skipped).
- Still to judge by eye: wobble/warp/dither strength, and "reduce motion" stopping the camera drift.

## Notes
- Tests: `npm test`. Node is not on PATH on the owner's Mac; Raycast bundles one (see memory note).
- GitHub is paused: commits stay local.
- Not built yet in the engine: projectiles and hazards (M4), `unparryable`/`crossup` are honored, but enemy AI scripts (M3).

## Pulled forward (2026-12-09)
Riposte and Rising Crook in the starting loadout (8 slots, hotkeys 1-9 and 0), Carrion Crow (airborne Act 1 common), stat charms
(`src/data/charms.js`, toggled in the practice menu) and the menu now scrolls. 45 tests pass. Event-hook charms and run rewards wait for the run system.

## M4 — Full Fighter kit and mechanics: done
- Engine: projectiles (spawn on the first active tick, 2 cells a tick, block/parry/armor apply, parry destroys the bolt without stunning
  the caster, opposing bolts cancel), Momentum (+1 stamina per clean hit, 2 per combo), boss phases (HP threshold, banner,
  move overrides, new behavior), AI conditions `cooldownReady` and `foeLastKind`.
- Data: all 20 pool moves have a tooltip, 2 upgrade levels and a pose set. Enemies: Brigand Captain (elite), Horned Warden (boss, 2 phases),
  Hex Acolyte (projectile caster, an Act 2 enemy added early to exercise projectiles).
- Practice menu: choose any 8 pool moves, upgrade level (none, +, ++), charms, any enemy.
- Tests (69 in total): one per mechanic tag, projectiles, phases, cooldowns, upgrades, poses, fuzz and AI legality for the new
  enemies, and a lookahead bot that beats the Captain and the Warden.
- Not done: danger-cell timing for projectiles is approximate (the whole path is shown, labeled with the spawn tick); the bosses
  have no portraits or special stage; balance is untuned (the lookahead bot wins without taking damage, so the elite and boss will
  need a difficulty pass when runs exist).

## M5 — The run (Act 1): done
- `core/run.js`: seeded map generation (8 floors, constraints checked over 1,000 seeds), nodes (fight, elite, event, shop, rest, treasure, boss),
  rewards (1 of 3 moves, or an upgrade, or +10 gold; elite and boss charm choices), gold, HP carried between fights, shop, rest,
  events, loadout editor (free at rests and in the shop), run victory and defeat with embers banked in the run summary.
- 12 charms (5 stat charms and 7 using engine hooks: damage, block, guard break, per-tick, gold), 8 events.
- UI (`ui/run.js`): parchment map, node screens, end screen; the menu has "Begin a run: Act 1". A fight inside a run ends with Continue.
- Tests: 14 (map), 15 (rewards), a 40-seed run flow to victory, defeat, shop, rest, events, one per charm hook (88 tests in total).
- Not done: saving a run in progress (M6), embers are shown but not stored (M6), the Raven Feather and Hare's-Foot charms.
- Dev hook: open the page with `#dev` to reach `window.sap.router`.

## M6 — Hearth and saving: done
- `core/meta.js` (Embers, upgrades, unlocked moves, bestiary, stats, history, starting loadout, `bankRun`), `core/save.js` (versioned save, migration from the v0 fixture, validation), `platform/storage.js` (the only `localStorage` user; corrupt saves are kept as `save-corrupt-<n>`), `data/hearth.js`.
- Hearth scene (`render/hearth.js`): six buildings in low-poly, click areas computed from projected meshes. Panels: Training Yard, Weaponsmith (unlocks and starting-loadout editor), War Table, Shrine of Masks (all other characters "Coming soon"), Quartermaster, Chronicle Hall (bestiary, history, stats). Settings: animation speed, reduce motion, volume placeholder, export, import, delete (two clicks).
- Hearth bonuses reach runs: HP, starting stamina, guard, loadout slots (up to 10), rest heal, extra reward option, starting gold, starting charm choice.
- Saving: after every step of a run, and at every decision point in a battle, so a reload resumes exactly. Abandoning a run counts as a defeat and banks Embers.
- Tests 16 and 17 plus Hearth, Weaponsmith, bonus and storage tests (99 in total).
- Not done: the per-character upgrade tracks at the Shrine (no other characters yet), the "Readable text" setting, and the Chronicle shows only enemy stats from the data, not full move frame bars.

## M7 — Acts 2 and 3: done
- Hazard cells in the engine (`state.hazards`, `owner`, `harms`), created by moves (`hazard` field), drawn with countdowns, shown in the intent before the move starts and in ghost previews. Teleport moves (`teleport: 'behindFoe'`) show their landing cell.
- Act 2 (Drowned Fens): Fen Harpy, Hex Acolyte, Bog Mummy, Lantern Wisp (elite, a single teleporting wisp, the spec's fallback), the Witch-Queen (poison pools, warp strikes, a phase). Act 3 (Obsidian Peaks): Knight of Ash, Gargoyle (Stone Form), Fire Imp, Iron Golem (elite), the Ember Wyrm (breath with safe cells, tail sweep, wing gust, a phase).
- Runs now have three acts: each boss opens the next act's map; only the Wyrm ends the run in victory. Stage themes for each act (swamp with dead trees and a green moon; volcano and castle).
- 5 more charms (17 total): Ember Heart, Ashen Cloak, Bloodstone, Iron-Shod Boots, Tallow Candle.
- Tests: hazards, teleports, Stone Form, armor, fuzz of every enemy, 3-act run flow, Act 2/3 map constraints (116 in total).
- Not done: the Wisp is single, not a pair. Numbers are first drafts for M8 to tune. "Winnable by a skilled player" is not yet shown by a bot.

## M8 — Balance pass: done
- `tests/tools/simulate.js` (not in `npm test`; one smoke test runs it): plays whole 3-act runs with a bot and reports win rate per act, HP lost per enemy, most and least picked moves and Embers per run. Options: `--bot=skilled|lookahead|preview`, `--mistakes=0.1`, `--hearth=none|core|max`, `--enemy=<id>` for single-enemy fights.
- Bots: `preview` uses only the ghost preview (a naive player: it loses to Pikemen), `lookahead` plays each turn on a clone and sees the enemy's next answer (beats nearly everything with no damage), `skilled` is the lookahead bot that plays a random legal move on 10% of turns (default). The spec's pure-preview bot turned out too weak to calibrate anything, so the default is a fallible expert. This is a deviation from the spec text.
- Results with the default bot (100 runs, no Hearth): Act 1 cleared 58%, Act 2 16% of all runs, whole run won 2%. With the core Hearth upgrades: Act 1 92%, run victory 84%. A typical player (20% mistakes) clears Act 1 15% of the time and earns 21 Embers a run.
- Tuning: Bog Troll regen 2 to 1 and HP 24 to 20; Brigand Captain HP 28 to 21; Horned Warden 45 to 36; Act 2 and 3 commons got more HP (the bot beat them for free) and the Witch-Queen went from 58 to 50 HP.
- Ember economy: Embers per fight/elite/boss are unchanged (2/5/15). The core Hearth upgrades total 605 Embers: about 29 runs at 21 per run (target 25 to 35). Homage characters now cost 120, 160, 200 and 120 (spec 60/80/100/60) so the first is about 6 runs away (target 5 to 8).
- Known: the Hearth is strong (+15 HP at max Training Yard). Bosses are the main wall (Witch-Queen 25%, Wyrm 17% for the default bot); commons in Acts 2 and 3 are still easy for it.

## M9 — Juice, accessibility and polish: done (with gaps listed)
- Sound: `platform/audio.js` makes all effects with WebAudio (hit, block, parry, guard break, knockdown, hazard, phase, KO, UI click); nothing plays before the first click; sound on/off and volume are settings. No audio files.
- Particles: block sparks, a parry ring, dust on knockdowns and wall splats, flames on hazard hits (on top of the existing impact star, shake, hit-stop and callouts). Shake and hit-stop/flash each have a setting; Reduce motion still switches all of them off.
- Readable text setting (Alegreya, larger body text), credits screen listing the three fonts and their licenses, loading state, focus outlines on every button, touch layout (move bar wraps, bigger targets, tap to preview and tap again to commit).
- Color-blind safety: every telegraph kind has its own pattern and mark (mid solid, low diagonal stripes, overhead dots, grab crosshatch and G, poison rings and P, fire vertical lines and F, rock grid and R); a test checks they are all different.
- Tests: `tests/m9.test.js` (123 tests in total).
- Not done: the "pass over every model's detail and textures" is not done (the models are unchanged). Full keyboard play works for battles, the map and menus through Tab and hotkeys, but I did not test every screen by keyboard alone. Touch behavior was not tried on a real touch device.

## M10 — The Ascendant: done (with gaps listed)
- Engine (generic, no class id checks in battle code): class resource `classData.ki` (+1 per 3 ticks in base form, +1 per clean hit, held-move gain), `kiCost` on moves, chargeable moves (`paramKind: 'charge'`, startup and damage follow the charge), line attacks (range up to the whole board), forms (a move that sets `classData.form`, Ki drain per form, revert plus Exhausted), `requiresForm`, `vulnerable` (+50% damage taken while powering up), `hit.behind`, `tailWeak` (+2 grab stun). Form effects live in `data/moves.ascendant.js` `applyForm` and are applied inside `getMoveDef`, so previews and real turns match.
- Content: 15 moves (spec asked for 12 or more) including Ki Pellet, Dawnbreaker Wave, Flash Step, Power Up, three forms and Thunder Palm; HP 34, guard 6; rest heals +10% more.
- Meta and Hearth: the Shrine of Masks sells the character (120 Embers), the three forms (40, 90, 160) and Tail Training (30); "Play as" picks who the next run plays; each character has its own saved starting loadout; rewards come from the character's own pool (never form moves).
- Look: teal and gold gi, spiky cone hair, a waving chain tail, a translucent aura behind him that grows with Ki and changes color per form (skin and clothes change per form, hair never does). The face is the code-painted one until a photo is supplied (`assets/faces/ascendant.png` plus the id in `src/data/faces.js`).
- UI: Ki bar with threshold marks (4, 6, 8) and a form badge, Ki shown in the preview chips, unusable moves show why (needs 4 Ki, needs the Tempest form).
- Tests: `tests/m10.test.js` (14 tests; 133+ in total).
- Not done: "can't Guard on the tick after Power Up" is not implemented; the enemy AI does not react to a charge by rushing it (it sees the line in the intent only); the line telegraph is the normal danger-cell strip across the board; no practice-menu character picker (he is played through runs); form-specific unlock of Hearth-only art is limited to color.

## M11 — The Contestant: done (with gaps listed)
- Engine: board entities (`state.entities[]`: bombs, crates, tripwires; each with owner, position, hp and a schedule), player-owned bombs and traps, class hooks in `core/contestant.js` (called from the sim; they do nothing without `classData.hype`), event counters via `classData`, achievements recorded on `state.achieved`. Snapshots and previews carry entities, so a crate's landing cell and contents are the same in the preview and the real turn (tested).
- Content: 11 moves, 8 improvised weapons with durability (Frying Pan, Toilet Seat, Stop Sign, Rubber Chicken, Trash Can Lid, Plunger, Traffic Cone, Garden Rake), 11 crate contents, 3 achievements (Wall Pancake, Bombs Away, Fashion Victim; each once per run for gold, listed in the Chronicle).
- Hype 0-20 as specced; crates are announced at 5, 10 and 15 (and 20 with Sponsor Deals) with cell and contents shown at once and a 4-tick fall that hurts anyone under it.
- Run and Hearth: Sponsor Offers shelf in shops (items apply at the start of the next fight), Sponsor Deals at the Shrine (crate quality, fourth crate), character unlock 160 Embers.
- HUD: Hype bar with threshold marks, weapon and durability text, crate announcements, entity drawing on the board (bomb blast cells, crate countdown, wire). Look: jacket with a popped collar, boxer shorts with a print, camera orb that brightens with Hype.
- Tests: `tests/m11.test.js` (14 tests).
- Not done: enemy AI `entityInRange` condition and enemies smashing crates on purpose (a crate is smashed only if an enemy walks onto it); the `wary` trait is M12; Taunt sits in the starting loadout instead of being a separate always-on core move; chat-bubble reactions; achievement banner is a plain bar on the reward screen, not an in-fight banner.

## M12 — The Duelist: done (with gaps listed)
- Engine (generic hooks in `core/duelist.js`, nothing in battle code checks the class id): seeded deck, hand, discard and exile piles with a face-up top card; +1 Ankh per 2 ticks and a card per 4 ticks (tick-based); playing a card is a move on the tick timeline (2/1/2) paid when chosen; guardians as entities (hp, power, role, schedule) that block the enemy's walking; Striker, Bulwark (takes melee hits and projectiles passing its cell) and Totem roles; Command (1 Ankh); Offerings; face-down snares (root, cancel next strike, damage, guard loss, knockdown); the `wary` enemy trait (Lantern Wisp and the Witch-Queen refuse to step on snares, and the intent panel says so); The Scarab Stirs (once per fight, empty hand, search the deck); AI condition `entityInRange`.
- Content: 32 original cards (14 guardians, 12 spells, 6 snares; 8 locked behind the Shrine), two starter decks of 20 (Aggressive, Defensive), HP 22 and guard 4, Deck Slap, Command and Scarab as his fixed moves.
- Runs and Hearth: card rewards (1 of 3), Booster Packs (60 gold, keep 2 of 5), card removal at shops and rests (never below 15), deck shown in the loadout panel, Shrine sells the character (200 Embers), cards (8 / 15 / 25) and chooses the starting deck.
- HUD and look: the hand replaces the move bar (duplicates show as xN), Ankh gems, hand/deck/discard counts, the face-up next card, guardian markers with role shapes (triangle, square, diamond), hp and schedule countdowns, snares as face-down cards; tall lanky figure with a pompadour, big gold scarab and a card fan.
- Tests: `tests/m12.test.js` (18 tests).
- Not done: Offering victims are chosen automatically (the weakest guardian) instead of by the player; guardians cannot be targeted by enemy attacks except through Bulwark interception; the Totem aura "+1 damage to spells" variant is not used; the Duelist cannot be played in the practice menu (he is played through runs); no card-play animation beyond the existing cast pose; offerings events are not shown at commit time.

## M14 — Replays and share codes: done (with gaps listed)
- `core/replay.js`: `ENGINE_VERSION` (raise it whenever a change alters simulation results), `makeReplay` (setup + the player's choices + final hash; every battle state now keeps its own `setup`), `playReplay` (recomputes the hash and reports version and hash mismatches), canonical text, `pushReplay` (newest 20 plus starred).
- `platform/codec.js`: deflate-raw plus base64url through `CompressionStream`, checked against Node's zlib both ways.
- Share links use the fragment (`#replay=<code>`) and open straight into the viewer. The viewer plays and pauses, steps a tick or a turn, runs at 0.5x to 4x, and at each decision shows the move chosen with the enemy's intent, plus a ghost of the chosen move; a version or hash mismatch shows the warning and still plays.
- Saved locally: every finished fight is stored (last 20 plus starred) in the save (older saves load with an empty list); Replays screen from the Hearth header with Watch, Keep, Copy link and "open a code"; the result screen has Keep replay and Copy share link; Settings has "Copy debug replay".
- Regression suite: `tests/replays/*.json` (four replays, one per class) are replayed by `tests/m14.test.js` and must reproduce their stored hash; `tests/tools/makeReplay.js` records new ones.
- Tests: `tests/m14.test.js` (8 tests).
- Not done: replay kinds other than 'battle' (puzzle, daily, versus replays are not recorded yet; puzzles and the daily arrive with M15 and later milestones); the viewer's ghost is the pose of the chosen move at its third tick rather than its exact active frame; mid-battle resumed fights saved before this milestone have no setup so they cannot be recorded.

## M15 — Puzzle Mode: done (with gaps listed)
- 30 puzzles in 7 chapters (First Steps 6, then Heights, Grabs and Parries, Armor, Walls and Ring-outs, Combos, Boss Moments with 4 each) in `src/data/puzzles/`, listed by `index.js`.
- `tests/tools/solve.js` brute-forces every puzzle (`--print` shows the shortest solution as paste-ready JS; ids can be passed to check only some). `tests/m15.test.js` checks that every stored solution wins within its turn limit, is a shortest solution, that every puzzle has a solver solution and none has more than 60 (too easy).
- Stars: 1 solved, 2 without the hint, 3 without the hint in the fewest turns (the stored solution's length). First star on a puzzle pays +2 Embers; finishing a chapter unlocks one Weaponsmith move for free, once. Stored in `meta.puzzles`.
- The Puzzle menu lists chapters with stars and a total; puzzles have Hint, Undo (takes back the last turn), Restart; the result shows stars and rewards; the next puzzle continues within the chapter.
- Dev editor: open the game with `?dev=1`; the puzzle bar and battles show "Save as puzzle", which copies a puzzle skeleton with the current setup (the bar currently appears only in puzzle battles).
- Not done: the Duelist and other character puzzle chapters (spec: later); puzzle goal types `advantage` and `ringOut` are not implemented (all 24 new puzzles use ko, noDamage and the turn limit; the ring-out puzzles use wall damage); puzzles from before this milestone that were marked solved in localStorage count one star in the menu but do not pay embers; Chapter 1 is not yet offered automatically to new saves; the puzzle bar overlaps the HP panel on small screens (it can be dragged).

## M13 — The Rogue: done (with gaps listed)
- Mechanics (spec 9.7): two Fortune Dice (d6) from the seeded RNG, always face up; a die is rerolled only after a move that used it finishes; Reroll (1 stamina, one chosen die) and Palm Trick (flip a die to its opposite) are in her kit. Moves read the dice through `getMoveDef`, so the move bar, intent text, previews and the real fight all show the same numbers ("now: N" in the move text); dice conditions (`requiresDie`) are checked in `moveBlocker`.
- Her character hook: the **Duskcloak** (blows and coins pass through her for a few ticks; grabs still catch her) and **Fortune Coins** (projectile moves whose damage comes from the dice). Hooks in `core/rogue.js`; nothing in battle code checks the class id.
- 15 moves (Quick Shiv, Loaded Stab, Coin Flick, Twin Coins, Snake-Eyes Feint, Gambler's Dash, Rooftop Roll, Lucky Strike, Duskcloak, Dusk Step, Dust Toss, Jackpot Toss, Cutpurse Grab, Palm Trick, Reroll, Slip Knife) and 3 dice charms (Weighted Die, Loaded Pair, Grifter Ring), offered only to the Rogue. Shrine: unlock cost 120 Embers.
- HUD: a dice tray in the player panel plus Die 1 / Die 2 chips in previews; a figure with a trailing dark cloak, hood and a gold coin; callouts for SLIPPED, DUSKCLOAK and DICE.
- Tests: `tests/m13.test.js` (11 tests: content, seeded dice, dice-driven moves, reroll timing, conditions, dash, cloak, charms and class rules, determinism with replays, fuzz).
- Not done: the Rogue's own Shrine upgrade track and face photo (owner supplies `assets/faces/rogue.png`); no extra-dice charm (a third die); the cloak is not drawn see-through (the renderer has no alpha triangles); Reroll shows its result after the turn resolves rather than before commit, because the roll comes from the seeded RNG (the preview chips do show it).

## Clarity pass (after M15): started
- `docs/CORE_LOOP.md`: the game in one page (the one-sentence idea, a fight in four steps, a run in four steps, what a new player learns in order, rules from the research, sources). Every screen and tutorial line should be explainable from it.
- Title screen: a pitch line, and the first Begin starts a guided fight (the First Steps puzzles as the tutorial; lessons 1 and 2 show only the intent panel, the moves and Commit, then the timeline, stamina and guard appear). "Skip tutorial" is always there.
- The Hearth is closed (just "Begin a Run" and a welcome note) until the first run is finished; then buildings, Replays and Practice appear.
- A "?" How it works card on every screen.
- **Temporary:** "Unlock everything" on the title screen and in Settings (every character, form, move, card and upgrade, tutorial skipped, Hearth open). Remove before release: `unlockEverything` in `core/meta.js` and the two buttons.
- Not done yet: lesson text for later lessons is still the old puzzle text; the first-run guidance (a hint after each fight about what to do next) and a plain-language rewrite of the Hearth and shop panels; the guided fight's instruction box still overlaps the arena on very tall or narrow windows; a real new-player playtest.

### Clarity pass, part 2: lesson text and first-run guidance
- Lessons 2 to 6 are rewritten: each opens with "Lesson N, <concept>:" (distance, height, whiffs, grabs, parries) and has coach marks that point at the screen part involved. Lesson 3 is where the timeline and stamina first appear. Tests check the targets and wording.
- `ui/guide.js`: one short plain tip the first time the player reaches the map, a run fight, a reward, a shop, a rest, an event and the opened Hearth. Each has a "Got it" button, is stored in the save (`meta.intro.tips`) and never returns; "Unlock everything" silences them.
- Still to do: plain-language rewrite of the Hearth and shop panels, a real new-player playtest, and removing the temporary unlock button.

### Clarity pass, part 3: plain-language Hearth and shop copy
- Building blurbs and every upgrade description now say what they do and explain the jargon where it first appears (HP, stamina, guard, charm). "Loadout" and "tier" are gone from player-facing text (a test checks upgrades).
- Hearth panels: "Moves you start each run with", "Moves you can unlock (costs Embers)", an Embers hint. Run screens: "Pick one new move to add to your kit" with an Add button, charms described as passive bonuses, the shop opens with "everything costs gold, nothing is required", rests say you can only do one thing.
- Not changed: the Chronicle's bestiary move lines still show raw frame numbers; character-specific panels (forms, decks) keep their own wording. A real new-player playtest is still the real test.

## M17 — Heat levels: done
- `data/heat.js` (ten levels), `core/heat.js` (`heatMods`, `heatModsFor` for a single modifier, `runMods`, prices). The Heat selector appears at the Begin gate after the first win; Embers +10% per level; best Heat cleared per character in the Chronicle. Boss `heatPhase` data added to the three bosses. Tests: `tests/m17.test.js`.

## M16 — Daily Challenge: done (built after M17, since its modifier is a Heat level)
- `core/daily.js` (seed `daily-YYYY-MM-DD`, character and modifier from the seed, base stats, one scored attempt, +5 Embers once, streak, share text, day arithmetic without `Date`), `platform/clock.js` (the UTC date and countdown), `ui/daily.js` (reached from the Hearth's Daily button), run end screen with Copy result. Tests: `tests/m16.test.js`.
- Not done: no leaderboard (needs a server; recorded in DECISIONS.md).

## M18 — Interactive stages and ring-outs: done
- `data/stages.js` (10 stages: Forest Clearing, Ravine Ledge, Old Mill, Rotten Bridge (width 8), Sunken Graveyard, Volcano Rim, Castle Gate, three boss stages), `core/stages.js` (cliff ring-out = instant KO, bosses heavy below 25% HP, breakable walls with 3 HP that become cliffs, pits for 3 damage and knockdown), Grappling Hook charm, AI keeps off cliff edges (`foeNearCliff`/`selfNearCliff` conditions; `reckless` enemies ignore), map nodes show a stage glyph and tooltip, crisp overlay for cliffs, pits, wall cracks and the red edge glow. Tests: `tests/m18.test.js`.
- Ring-outs appear in the preview summary and as a RING-OUT callout; the cliff edge cell glows red with an "EDGE: KO" label.

## M19 — The Rival: done
- Ser Dorian Vale (`data/rival.js`, `core/rival.js`): one Rival node per act (an elite spot, crest glyph on the map), studies your three most-used shared moves from the previous run (class moves are replaced and the card says so), 5 levels stored in the save, 40+ conditional lines, 8 Embers, Rivalry Settled epilogue and Vale's Gambit for every non-card character. Intro card `rivalIntro`. Tests: `tests/m19.test.js`.
- Simplifications: Cape Flourish is a plain parry (no push); the epilogue is a text panel rather than a rendered close-up; Duelist does not receive Vale's Gambit (no loadout).

## M20 — Move fusion: done
- `data/fusionTraits.js` (8 traits), `core/fusion.js` (fused ids `fz:<base>:<donor>` rebuilt from the id alone, so they work in battles, saves and replays), Forge Altar map node (weight 4, one free fusion), shop Fusion service (80 gold), full result card before confirming, Hearth Fusion Codex (20 Embers) listing discoveries in the Chronicle. Tests: `tests/m20.test.js`.
- Not done: no ghost demo on the fusion screen (the result card shows full stats); Duelist cards, Ascendant energy moves and Contestant weapons do not fuse (the altar says so); "discovered fusions appear as rewards" is not wired.

## M21 — Local Versus: done
- Two players on one computer, best of 3 (`core/versus.js`, `ui/versus.js`, versus mode in `ui/battle.js`): any built character with its starting kit, any normal stage, hidden simultaneous picks with a "Pass to Player N" card, only the actionable player picks otherwise, "what if" opponent preview (queued on a clone only), traps shown face down. Reached from the Hearth's Versus button and the practice menu. Tests: `tests/m21.test.js` (all 25 character pairs play a round).
- Not done: players cannot choose custom loadouts (starting kits only); the HUD swaps sides with the chooser while the fighters stay put; no replays of versus rounds.

## Final quality pass (after M21)
- Playthrough bot tests (`tests/playthrough.test.js`): every character at Heat 0 and 10 plays whole runs through the core (maps, fights, rewards, events, rests, bosses, the Rival, the Forge) without errors; a "tough bot" variant reaches Act 3 and the final boss.
- Browser checks: title screen button no longer wraps to four lines; the Commit button no longer covers the 11th move; cliff edges are clearly marked; first-run tips exist for the Forge Altar, the Rival and cliff stages; the map legend lists the Rival; Daily, Versus, fusion picker and Hearth Heat selector load with no console errors.
- Comparison notes (Slay the Spire, Into the Breach, Hades, Balatro): telegraphed enemy intent and free previews (Breach) are the core; run-shaping choices every node (StS); permanent Hearth growth and a Heat ladder (Hades); a daily seed with a copyable result (StS/Balatro). All present.
- Still open: a real new-player playtest, balance numbers after real play, removing the temporary Unlock-everything button, sound and music polish, Duelist/Contestant/Ascendant fusions, and custom loadouts in Versus.
