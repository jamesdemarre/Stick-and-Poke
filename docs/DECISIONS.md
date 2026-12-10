# Decisions

Short, dated records of design and technical decisions. Newest first.

## 2026-12-09 — M3 choices

- "Take no damage" puzzle goals judge the damage an attack will do after it lands (the runner Holds forward on a copy),
  so a puzzle cannot be passed by ending the turn mid-attack.
- Puzzle 4 (Punish the Whiff) is solved by stepping in, then two Pokes; the Jab line from the first draft did not kill in time.
- Puzzle HUD hides the turn counter to make room for the goal text.
- Fight Reel records the frames of every run in memory; it is not saved.

## 2026-12-09 — M2 choices

- **Intent display:** the dummy's next move is shown by danger cells and the intent panel; the spec's red "intent ghost" is
  not drawn yet. Preview ghosts are tinted and half transparent, without the dashed outline.
- **Ticks are shown relative** (1 = the first tick of the run) in the timeline and the summary; the engine keeps global ticks.
- **The camera is aimed below the ground line** so the arena sits in the top half and the panels in the bottom half.
- **Triangles far off screen are skipped** by the software renderer (they smeared across the frame).
- **The snapshot carries `tickPhase`** (what each fighter was doing during that tick) so the timeline matches the frames.

## 2026-12-09 — Character style addendum: photo-faced action figures (spec 10.4a)

The owner added a style brief for characters: crude low-poly figures with a real photo face shrunk to very low resolution,
flat colors, stiff toy-like poses, clean render, soft studio light. Choices made with the owner:

- **Scope:** characters and portraits only. Stages, the title world, the Hearth, the map and menus keep the PS1 look.
- **Photos:** the owner supplies photos they own. This lifts "no image files" for faces only: `assets/faces/<id>.png`,
  listed in `src/data/faces.js`, shrunk to 48x48 at load, enlarged without smoothing. Until a photo exists, a blocky face
  painted by code is used. I never source or pick real people's faces.
- **Rendering:** characters draw in a separate clean full-resolution layer over the low-res world (no snapping, no dither).
- **Order:** the spec was updated first, then M2 is built in this style.

## 2026-12-09 — Restart in Sonnet: M0 to M1 rebuilt, with these engine choices

The owner asked for a fresh build of the spec in Sonnet. The code was wiped (docs, fonts and Git history kept) and M0, M0b
and M1 were rebuilt. Where the spec was ambiguous in M1:

- **Armor applies to strikes only.** Grabs go through armor (the Troll's lesson mentions a grab beating armor).
- **Knockdown duration** is the move's `hitstun` when the move has the `knockdown` tag and a hitstun value (Shin Rake: 6),
  otherwise 4 ticks. Knockdown does not decay with the combo.
- **Collar Grab:** `dir: 'fwd'` throws the foe 2 cells away; `dir: 'back'` swaps sides. Both knock down.
- **Tech (grab vs grab):** both actions end and the fighters separate to distance 2. The left fighter moves left first;
  if it is against a wall, the right one moves right.
- **Frame advantage** = (tick the foe can act) minus (tick the human can act). If the foe became free during this exchange
  its recorded free tick is used; otherwise the ticks it still needs are counted.
- **Guard** is an action with `active = duration`; a block cancels the action and leaves a `block` stun in the same stance,
  so the guard carries on through blockstun.
- **Scurry** (Goblin) is 2 startup ticks of movement plus 1 recovery tick (the spec gave no recovery).
- **The AI is an injected callback** in M1 (`runUntilHalt(state, mode, {ai})`); the behavior-script interpreter (`ai.js`)
  arrives in M3. The Goblin's behavior rules are already in data.
- **Tests register extra enemies and moves** (an armored Test Bruiser, a long-hitstun move) in `tests/engine-helpers.js`.
- **Pixelify Sans** was downloaded (with its OFL license) from the Google Fonts repository after the owner said yes.
- **M2 is built before M3** (the owner confirmed), since M3's intent panel and battle screens sit on the M2 battle screen.
- **The tutorial puzzles** (6 First Steps) are authored by Claude and verified by a solver test.

## 2026-12-09 — Art style: pseudo-PlayStation 1, everything drawn in code

The owner moved the game away from the AI-generated painted images and toward a **pseudo-PS1 look**. Choices made:

- **Rendering:** a small homemade low-poly renderer on **Canvas 2D** (no WebGL): a 480×270 world buffer scaled ×2,
  vertex snapping, painter's sort, flat shading, affine texture warp, distance fog, 15-bit color with 4×4 ordered
  dither. Its math lives in `render/gfx3d.js`, free of the DOM, so Node can test it. Readable information (telegraphs,
  numbers, text) is drawn crisply on top and never gets the PS1 effects.
- **Fighters:** low-poly **jointed figures** made of separate rigid parts (thin prisms and a ball head), which keeps
  the "stick" figure idea and the planned skeleton-and-poses system.
- **The 32 painted images were removed** from the repo and the game, with their loader (`render/assets.js`) and the
  Gemini art workflow in the spec. They remain in Git history. Portraits are now close-up renders of each model; charm
  icons are 16×16 pixel icons defined in code; the map's parchment is a texture painted by code.
- **Menus:** PS1-era RPG windows (gradient fill, bevelled border, bobbing cursor) with a pixel font (Pixelify Sans,
  OFL). Cinzel stays for the logo only. Alegreya stays as the "Readable text" accessibility setting.
- **New milestone M0b** (the renderer and a low-poly title scene) goes between M0 and M1, so the new look can be
  checked early and on its own. M1 (the headless engine) doesn't depend on it.
- Spec sections changed: 0, 1.1, 1.2, 1.3, 6.2, 8.1, 9.3 (rule 7), 9.4–9.6, all of 10, 13 (renderer tests 19–21),
  15 (M0, M0b, M2, M7, M9), 18.4, 18.6.

## 2026-12-09 — Deploys are manual while the repo is private

The owner is keeping the repository private and checking milestones locally for now. Pages on a private repository
needs a paid plan, so an automatic deploy on every push would fail and mark every commit red. The workflow still runs
the tests on every push to `main`; the deploy job runs only when started by hand (Actions tab → Run workflow).
To go live later: make the repository public (or upgrade), set Settings → Pages → Source to GitHub Actions, and either
run the workflow by hand or remove the `if:` line from the deploy job to deploy on every push again.

## 2026-12-09 — M0 scaffold choices

- **Test script is `node --test "tests/**/*.test.js"`, not `node --test tests/`.** Node 22 treats a bare directory
  argument as a file and fails. The quoted glob is expanded by Node itself, so it works the same on every OS and won't
  pick up helper scripts such as `tests/tools/solve.js`.
- **The stage is a 16:9 box sized with CSS** (`min(100vw, 100vh × 16/9)`) and DOM sizes use container units (`cqw`), so
  menus scale with the 960×540 arena without any JavaScript resize code.
- **The palette lives in `render/canvas.js` from M0**, because the title screen's code fallback needs it; the rest of
  `canvas.js` (DPR, sizing) is still M2.
- **Preloading never blocks for long:** `preloadAll()` resolves when every image has settled or after 8 seconds, and a
  failed image only logs a warning. Late images still become available to `getImage()`.
- **The deploy job copies the site into `_site/`** (without `tests/`, `docs/`, `.github/`, `package.json` and
  `CLAUDE.md`) and uploads that folder, rather than uploading `.` directly.

## 2026-12-09 — Spec review fixes

The owner approved these fixes after a review of `GAME_SPEC.md`:

- **Resources are gained per tick or per event, never per decision point.** Otherwise holding for 1 tick at a time farms
  stamina, guard, Ki, Ankhs, cards and dice rerolls.
- **Jab costs 1 stamina, and no strike is free.** A combo ends only after the defender has been out of hitstun for 4 ticks,
  which stops infinite Jab loops.
- **Riposte (parry) costs 2,** can't be used twice in a row, and doesn't work on `unparryable` moves. Every elite and boss has one.
- **The Ascendant's Power Up has a drawback:** +50% damage taken, and he can't Guard on the next tick.
- **Homage characters made more distinct:**
  - "Heart of the Deck" became "The Scarab Stirs", and "Thousand-Year Scarab" became "Great Sun Beetle".
  - Guardian positions became fixed card roles (Striker, Bulwark, Totem) plus Command. Summoning by sacrifice is kept.
  - The Ascendant's forms change markings, aura, eyes and skin, never hair, and his quote is new.
- **Versus:** a simultaneous KO replays the round, and traps are shown face down to the opponent.
- **The Rival** copies only standard moves; class-specific actions are replaced by his signature moves.
- **Fixed** Leaping Cleave frame data and the Pikeman's Step; every enemy has the core moves.
- **The live URL uses the capitalized repository name:** `/Stick-and-Poke/`.
- **Technical:**
  - Puzzle chapters are `.js` modules, not `.json`.
  - Replay compression lives in `platform/codec.js`.
  - The TypeScript check is optional and runs locally only.
- **The tutorial is built once,** as the first puzzle chapter, in M3.
- **Ember economy targets** were added to the M8 balance pass.

## 2026-12-09 — Playtest feedback after M3

- Intent: the intent panel now opens with a red warning line; the enemy's queued attack is drawn as a red ghost at its strike moment.
- Puzzle bar no longer overlaps its own buttons and can be dragged.
- Hits: impact star, white screen flash, bigger shake and a longer hit-stop. Blocks get a small spark.
- Figures are stockier (broad chest, thicker limbs, bigger hands). Enemies use their own `look` (colors and scale); the goblin is 0.72 tall.
- Open design notes from the owner (aerial combat, a parry in the starting kit, run items such as extra stamina) are already in
  the spec at later milestones (Vault/`antiAir`/airborne enemies in Act 2, Riposte, Charms 7.6); see the owner's call on pulling them forward.

## 2026-12-09 — Pulled forward: parry, anti-air, aerial enemy, stat charms

See spec Section 20. The move bar now shows up to 8 loadout moves (hotkeys 1-9 and 0). Charms are plain data applied when a battle is created (`applyCharmStats`).

## 2026-12-09 — M4 choices

- Warden phase 1 and 2 add `dist 3 -> step forward`; without it the Warden whiffed Axe Fall from 3 cells forever against a passive player.
- A projectile parried by the target is destroyed and the caster is not stunned (the parry window is a defence, not a punish).
- `cooldownReady` means: not used in the previous 3 turns.
- The Hex Acolyte (an Act 2 enemy in the spec) lives in `enemies.act1.js` for now so projectiles can be played before Act 2 exists.
- Boss phase changes are announced with a `phase` event (banner text) and a callout.
- Upgrade diffs for every pool move are first drafts, in `moves.fighter.js`; tuning is a later pass.

## 2026-12-09 — M5 choices

- Fight reward: three distinct unowned moves to pick from, or "upgrade a move" or "+10 gold" instead (one pick only). Elite and boss rewards add a charm pick.
- Loadout is capped at 8; a learned move goes to the collection and joins the loadout while there is room.
- Events never kill: HP loss stops at 1. Event fights pay no standard reward (a Crow event pays 25 gold on a win).
- Forgetting or retraining is refused below 4 owned moves.
- Embers: fight 2, elite 5, boss 15; on defeat plus 1 per floor reached. Shown on the end screen; stored in M6.
- Charms Raven Feather and Hare's-Foot Boots are left out of the first 12 (they need a rewind and a step-parameter change).
- Map links: each node links to 1 or 2 on the next floor with no crossing; every node on the next floor has at least one parent.

## 2026-12-09 — M6 choices

- Starter unlocks: only Back-Step Poke, Battle Cry and Pommel Bash are open from the first run. Every other pool move is bought at the Weaponsmith (8/15/25 by rarity). The spec leaves the starting set open.
- Title now leads to the Hearth. Practice fights and First Steps live behind the Hearth's "Practice" button.
- Abandoning a run is a defeat that banks Embers (fight and elite Embers plus one per floor reached).
- First-kill bonus (+3) is banked when the run ends, once per enemy type, using the run's killed list.
- A run in progress is stored in the save as `run`; the live battle is stored as `run.battle` and replaced at every decision point.
- Save version 1; a flat version-0 object (embers, unlocks, settings) migrates up. Newer or malformed saves are never loaded and never overwritten blindly.

## 2026-12-09 — M7 choices

- Hazards spawn when the enemy's move starts and hurt `delay` ticks later (5 to 6 ticks, so the player always has a decision point to react). The intent panel shows the planned cells with a dashed outline before the move starts.
- Airborne fighters are not hurt by ground hazards, so Vault is always one answer to hazards and breath.
- The Wyrm's breath covers every cell but two safe cells (offsets from the player's cell at the time it starts). Second phase: shorter warning, safe cells shift.
- The Lantern Wisp is a single teleporting wisp (the spec's stated fallback for the pair).
- All elites and bosses have at least one unparryable move (checked by a test).
- Act gold is scaled by 1.35x and 1.7x in Acts 2 and 3. Embers per fight stay 2/5/15 until M8.

## M10 decisions
- Forms apply the moment the transform move starts (he is invulnerable for its three startup ticks, so nothing is lost), not when it ends.
- Passive Ki gain pauses while in a form, otherwise the drain would cancel the gain and forms would never end.
- Dawnbreaker damage is 2 per charge tick (base 4 in the move table is only the minimum shown before params apply).
- Aura is a 2D translucent glow behind the figure rather than see-through 3D shells, because the software renderer has no alpha triangles.
- Moves are looked up across classes with `playerMove(id)` (ids are unique) instead of a per-class table, so tests that inject moves still work.

## M11 decisions
- A bomb's 3-tick fuse starts when the placing move ends, otherwise "place it, then Punt it" cannot work (Lit Bomb takes 3 ticks and Punt has startup 2).
- A crate smashed by the enemy stepping on it gives nothing; opening needs Hank on the cell.
- Entity ids come from `state.nextEntityId`, so they are stable across saves and previews.

## M12 decisions
- Cards are chosen as moves with the id `card:<cardId>`; the Ankh cost and the card leaving the hand happen when the card is chosen (like stamina), the effect happens on the first active tick.
- `playerMove(id)` also returns a plain record for a bare card id so shared reward, shop and list screens work without special cases.
- Offerings sacrifice the weakest guardian automatically (a deterministic rule, shown in the card text) to keep the move bar simple.
- The Scarab's search offers every distinct card in the deck as its parameter, so the choice appears in the same param row as everything else.
- Display names are "The Duelist" only; the spec's personal names are not shown in the game.

## M14 decisions
- `engineVersion` starts at 1 here. Earlier milestones changed results freely, so nothing older can be replayed.
- A battle state keeps a copy of its own setup (`state.setup`) so the replay can be made from any state, including one restored from a save.
- The Replays list lives in the save as `replays: [{replay, kept, label}]`, filled in by `deserialize` for older saves.

## M15 decisions
- The new puzzles were drafted as setups and the solver then decided their turn limits and enemy HP; every stored `solution` is the shortest one the solver found, which is what "three stars" means.
- Puzzle text is generated to match the goal, so the number of turns in the text must be edited together with `goal.turns`.
- Stars and chapter rewards live in the save (`meta.puzzles`), not in the old localStorage list, so they follow Settings export and import.

## M13 decisions
- The owner chose the reference privately. Per the homage rules (9.3) it is not named anywhere in the game, notes or code: the class is "The Rogue", the cloak is the "Duskcloak" and the thrown projectiles are "Fortune Coins". Mechanics keep the spec's dice; the cloak and the coin projectiles are the added flavour.
- Dice are applied inside `getMoveDef` (a live lookup), so no other system needed to know about them; the dice only change between moves, never during one, which keeps previews exact.
- Dice charms are tagged `cls: 'rogue'` and `rollCharms` filters on it, so other classes' seeded draws are unchanged.

## M16/M17 decisions
- Heat levels are cumulative in a normal run but the Daily uses one level on its own (`heatModsFor([n])`), as the spec says "one daily modifier".
- Daily runs do not bank normal Embers or stats; they pay only the one-time +5 and update the daily streak.
- A leaderboard would need a backend; it is deliberately not built (no server).

## M18 decisions
- A heavy (boss) fighter above 25% HP splats against a cliff like a wall rather than going over.
- Stage choice is stored on the map node when the map is generated, so it is deterministic from the run seed.

## M19–M21 decisions
- The Rival is an elite-slot node flagged `rival`; his definition is built per fight and registered as the enemy `rival` (it travels in the setup, so saved fights resume).
- Fusion ids encode their parts (`fz:base:donor`), so a fused move can be rebuilt anywhere with no registry.
- Versus: online play (needs a server) and AI opponents are future decisions, not built. Versus uses starting kits to keep setup short.
