# Stick and Poke — Game Specification and Build Plan

> **Audience:** an AI coding agent building this game in this repository, one milestone at a time.
> **Owner:** the repository owner makes all design calls. When this spec is ambiguous, pick the simplest option that keeps the
> core rules (Section 2) intact, write the decision down in `docs/DECISIONS.md`, and keep going.
> **Status file:** keep `docs/STATUS.md` up to date. It should say which milestone is done, what is in progress, and known issues.

---

## 0. One-paragraph pitch

**Stick and Poke** is a single-player, turn-based 2D fighting game that runs in the browser. Each exchange is a small,
fully-solvable puzzle. The enemy's next move is **telegraphed** before you choose, so you have **perfect information**.
When you hover one of your own moves, a **ghost preview** plays out exactly what will happen, tick by tick, before you commit.
Fights are strung together into **roguelite runs** across a branching map. Between runs you return to a **home base**
(the Hearth) and spend a persistent currency on permanent upgrades, new moves and new classes. You can **change your
moveset** (loadout) at home and at rest stops. You start as an original Fighter; every **unlockable character is an
affectionate homage to a famous fighter archetype from fiction** (a card-dueling anime kid, a power-up-forms martial
artist, a reality-show dungeon survivor in boxers…), each with a completely different way to play (Section 9). It looks like a **mid-90s PlayStation 1 game** with a twist (the **character style addendum**, 10.4a): the worlds are small low-poly stages rendered at low resolution with chunky pixels, wobbly vertices, warping
textures and dithered color, while the **characters are crude low-poly action figures with tiny, blocky photo-textured faces**, drawn clean and smooth on top, in an **80s fantasy** world of burning sunsets, purple mountains, chrome-gold lettering,
horned helmets and capes (Section 10).

**Genre references are for genre only.** Do not copy names, characters, art, UI layouts, text or numbers from any existing
game. Every name, move, enemy and visual in this project must be original. The homage characters are **original
characters that nod to a well-known archetype**; the rules for how close they may get are in Section 9.3 and are strict.

---

## 1. Technology and project rules

### 1.1 Stack (do not change without writing a decision record)

- **Plain JavaScript (ES2022 modules)**, **HTML** and **CSS**. **No build step, no bundler, no framework, no npm runtime
  dependencies.** The repository *is* the website.
- **Canvas 2D** draws the battle arena and every 3D scene (title, Hearth, portraits) through a small homemade
  low-poly renderer that fakes the PlayStation 1 look (Section 10.3). **No WebGL.** **HTML/CSS (DOM)** draws menus, the
  map frame, the loadout editor, tooltips and the battle UI panels around the arena, styled as PS1-era RPG windows
  (10.6). DOM is easier to lay out and is accessible.
- Type safety comes from **JSDoc type annotations** plus a `// @ts-check` header in every file. Do not add TypeScript
  compilation. Note that `@ts-check` only reports errors in an editor; nothing enforces it in CI. Before finishing a
  milestone, run `npx -p typescript tsc --noEmit --allowJs --checkJs --target es2022 --module es2022 src/main.js`
  locally if it's available and fix what it reports. This is a check only; it adds no dependency.
- **Tests:** Node's built-in test runner (`node --test`). The core game logic is pure ES modules with no DOM, so Node can
  import it directly. A `package.json` exists only to hold `"type": "module"` and a `test` script. It has **no dependencies**.
- **Hosting:** GitHub Pages, deployed by a GitHub Actions workflow that runs the tests first. The live URL is
  `https://jamesdemarre.github.io/Stick-and-Poke/` (the capitals matter: the repository is named `Stick-and-Poke`),
  so **every path in the site must be relative** (`./src/main.js`, never
  `/src/main.js`).
- **Fonts** are self-hosted in `assets/fonts/`. Only use fonts with an open license (SIL OFL), and keep each license file
  next to its font: *Cinzel* for the logo, a pixel-style face (*Pixelify Sans*) for the UI, and *Alegreya* for the
  "Readable text" setting (10.6). If a font cannot be downloaded, fall back to `monospace` (UI) or `Georgia, serif`
  (logo and readable text) and carry on. There are **no image files** except the tiny character **face photos** in `assets/faces/` (10.4a): all other art is drawn in code (10.1).
- **Target:** current desktop Chrome, Firefox and Safari. Mouse and keyboard first; touch should work (tap = click) but is
  not optimized until Milestone 9.

### 1.2 Repository layout

```
/
├── index.html                 # single page; loads src/main.js as a module
├── style.css                  # global styles, theme variables, DOM UI
├── package.json               # {"type":"module","scripts":{"test":"node --test \"tests/**/*.test.js\""}}
├── CLAUDE.md                  # short agent instructions; points here
├── assets/
│   ├── fonts/                 # OFL fonts + license files (no image files: art is drawn in code)
│   ├── faces/                 # the only images: owner-supplied face photos, <id>.png (10.4a)
│   └── audio/                 # (optional, later) generated or CC0 sounds
├── docs/
│   ├── GAME_SPEC.md           # this file
│   ├── STATUS.md              # milestone progress, known issues
│   └── DECISIONS.md           # short dated decision records
├── src/
│   ├── main.js                # boot: load save, build screen router, start title screen
│   ├── core/                  # PURE LOGIC. No DOM, no window, no Date.now, no Math.random.
│   │   ├── rng.js             # seeded PRNG (mulberry32 or sfc32), serializable state
│   │   ├── types.js           # JSDoc typedefs only
│   │   ├── battleState.js     # create/clone battle state
│   │   ├── sim.js             # tick engine: stepTick, runUntilHalt
│   │   ├── rules.js           # hit/block/parry/grab/armor resolution helpers
│   │   ├── moves.js           # move lookup, parameter expansion, upgrades
│   │   ├── preview.js         # ghost preview = sim on a cloned state
│   │   ├── turn.js            # battle turn controller (state machine)
│   │   ├── ai.js              # enemy intent selection from behavior scripts
│   │   ├── run.js             # run state: map generation, node resolution, rewards
│   │   ├── meta.js            # home base progression, unlocks, currency
│   │   ├── save.js            # serialize/deserialize/migrate (storage-agnostic)
│   │   ├── hash.js            # canonical-JSON FNV-1a state hash (replays, desync checks)
│   │   ├── replay.js          # record / encode / decode / verify replays (Section 18.3)
│   │   ├── daily.js           # daily challenge seed and rules (18.1)
│   │   ├── puzzle.js          # puzzle setup, goals, verification (18.2)
│   │   ├── rival.js           # rival progression and dialogue selection (18.4)
│   │   ├── heat.js            # heat modifiers (18.5)
│   │   ├── stages.js          # arena edges, ring-outs, breakable walls (18.6)
│   │   ├── fusion.js          # move fusion rules (18.7)
│   │   └── classes/
│   │       ├── classApi.js    # the ClassModule interface (Section 9)
│   │       ├── fighter.js     # launch class
│   │       ├── ascendant.js   # homage class: forms and energy blasts (Section 9.5)
│   │       ├── contestant.js  # homage class: hype, sponsor crates, traps (Section 9.6)
│   │       ├── duelist.js     # homage class: card-game subgame (Section 9.4)
│   │       └── rogue.js       # dice class, reference still to be chosen (Section 9.7)
│   ├── data/                  # PURE DATA (plain objects). Balance lives here.
│   │   ├── tuning.js          # global numbers: HP, stamina, scaling, arena width…
│   │   ├── faces.js           # which character ids have a photo in assets/faces/
│   │   ├── moves.fighter.js
│   │   ├── moves.core.js      # Hold, Step, Guard (every class has these)
│   │   ├── enemies.act1.js
│   │   ├── enemies.act2.js
│   │   ├── enemies.act3.js
│   │   ├── charms.js
│   │   ├── events.js
│   │   ├── hearth.js          # home-base buildings and upgrade costs
│   │   ├── stages.js          # stage definitions per act
│   │   ├── heat.js            # the 10 heat modifiers
│   │   ├── fusionTraits.js    # what each move can donate in a fusion
│   │   ├── rival.js           # rival kit, levels, dialogue lines
│   │   └── puzzles/           # one .js module per puzzle chapter (exports plain objects)
│   ├── render/                # Canvas drawing only; reads state, never mutates it
│   │   ├── canvas.js          # sizing, DPR, logical 960×540 space, LOW_RES, palette
│   │   ├── gfx3d.js           # pure 3D math: matrices, projection, snapping, sorting, lighting, 15-bit dither
│   │   ├── screen.js          # low-res frame buffer, triangle drawing (affine textures), upscale
│   │   ├── meshes.js          # low-poly primitives: prism, ball, box, cone, quad strips
│   │   ├── textures.js        # small textures painted by code at boot; getTexture(id)
│   │   ├── background.js      # low-poly stages per act; title and Hearth scenes
│   │   ├── skeleton.js        # joints and low-poly limb parts, pose interpolation
│   │   ├── poses.js           # pose keyframes per move phase
│   │   ├── fighterDraw.js     # fighter models: body parts, accessories, weapons, ghost style
│   │   ├── telegraph.js       # danger cells, tick numbers, height icons
│   │   ├── fx.js              # hit sparks, screen shake, damage numbers
│   │   ├── portrait.js        # close-up portrait renders of a character's model
│   │   ├── icons.js           # 16×16 pixel icons (charms, map nodes) defined in code
│   │   └── arenaView.js       # composes everything for one frame
│   ├── ui/                    # DOM screens and widgets
│   │   ├── router.js          # show one screen at a time
│   │   ├── title.js
│   │   ├── hearth.js          # home base
│   │   ├── loadout.js         # moveset editor
│   │   ├── map.js             # run map
│   │   ├── battle.js          # battle screen: move bar, timeline, intent panel
│   │   ├── timeline.js        # tick timeline strip widget
│   │   ├── reward.js
│   │   ├── shop.js
│   │   ├── rest.js
│   │   ├── event.js
│   │   ├── runEnd.js          # victory / defeat summary
│   │   ├── settings.js
│   │   ├── mainMenu.js        # Continue / New Run / Daily / Puzzles / Versus / Replays / Settings
│   │   ├── daily.js
│   │   ├── puzzles.js
│   │   ├── replayViewer.js
│   │   ├── versus.js          # setup, pass-the-device screens
│   │   ├── fusion.js
│   │   └── tooltip.js
│   └── platform/
│       ├── storage.js         # localStorage wrapper (the only file that touches it)
│       ├── codec.js           # browser-only compression + base64url for replay codes
│       └── input.js           # keyboard shortcuts
├── tests/                     # node --test files, *.test.js
└── .github/workflows/pages.yml
```

### 1.3 Hard rules for the agent

1. **`src/core/` and `src/data/` must never touch the DOM, `window`, `document`, `localStorage`, `Date`, `performance` or
   `Math.random`.** All randomness goes through `core/rng.js`, and its state lives inside the game state that gets saved.
2. **Integers only** in game state: HP, damage, positions, ticks and currency. Where a percentage is needed, use integer math
   with an explicit rounding rule (`Math.floor`), and always keep a minimum of 1 damage on a hit.
3. **The preview and the real resolution run the same code.** `preview.js` clones the state and calls the same `sim.js`
   functions. Never write a second "estimate" path. A test enforces this (Section 13).
4. **State is plain JSON-serializable data.** No classes with methods inside state, no `Map`/`Set`, no functions. Behavior
   lives in modules that take state and return new state (or mutate a clone they own).
5. **Data-driven content.** Moves, enemies, charms, events and costs live in `src/data/`. Adding a move must not require
   engine changes unless it needs a new mechanic tag; if it does, add the tag to the engine, document it in Section 4.6 of
   this spec, and test it.
6. **No external network requests at runtime.** No CDNs, analytics or remote fonts.
7. **Every milestone ends green:** `npm test` passes, the page loads with no console errors, `docs/STATUS.md` is updated,
   and the work is committed with a clear message.
8. **Don't gold-plate.** Models stay simple (a few primitives each) until the polish milestone (M9). Build exactly what
   the milestone asks for.

---

## 2. Core design pillars (the rules everything else serves)

1. **Perfect information.** At every decision you can see everything that will happen up to the next point where somebody
   has to make a new choice: what the enemy has committed to, when its attack becomes active, which cells it will hit, at
   what height, and for how much damage. Randomness, where it exists (later classes), is **rolled and shown before you
   choose**, never after. **The only exception is Local Versus mode (18.8)**, where two humans pick in secret at the same
   time, and set traps show their location but not their identity to the opponent; everything else (frame data,
   loadouts, resources) stays visible there too.
2. **Chess-like exchanges with a fighting-game feel.** Time moves in **ticks**. Moves have startup, active and recovery
   ticks; hitstun and blockstun create **advantage** (who acts first next). Spacing, heights (low/overhead/mid), throws,
   guards, parries, armor, knockback and walls all matter.
3. **Ghost previews.** Hovering a move shows a translucent ghost of both fighters acting out the exact simulated result,
   plus a timeline strip and a plain-language summary ("You parry; Goblin is stunned; you are +3").
4. **Enemies are puzzles, not mind-readers.** Each enemy has a readable personality (a behavior script) and a small move
   list. The difficulty comes from what the enemy commits to (armor, reach, unblockables, multi-hits, hazards) and from your
   own limited resources (stamina, guard, HP, the six moves you brought), not from hidden information.
5. **Roguelite progression on two layers.** Inside a run you gain moves, upgrades and charms, which are lost when the run
   ends. At home you spend persistent Embers on permanent upgrades, on unlocking moves so they can show up in runs, and on
   unlocking classes.
6. **Your moveset is your deck.** You bring a limited **loadout** of moves into a fight. Building and changing the loadout
   is a central decision.

---

## 3. The arena and fighters

### 3.1 Arena

- The arena is a horizontal line of **`ARENA_WIDTH = 12` cells** by default, numbered `0`–`11`. Cells `0` and `11` are next
  to the edges. **The width and the type of each edge come from the stage** (`state.stage`, Section 18.6), so never
  hard-code 12 or assume walls; read `state.stage.width` and `state.stage.edges`.
- The player starts at cell `3` facing right; the enemy starts at cell `8` facing left (distance 5). Bosses can override this.
- Only one grounded fighter can occupy a cell. Airborne fighters may pass over a grounded one (Section 4.4).
- **Distance** `d = |enemy.pos − player.pos|`. Adjacent means `d = 1`.
- Fighters always **face each other**. Facing is recomputed at the end of movement each tick. If two fighters share a cell
  (only possible mid-air), each keeps its previous facing.
- Later acts add **hazard cells** (Section 7.4): telegraphed area effects such as falling rocks, fire or poison pools.

### 3.2 Fighter state (JSON)

```js
/** @typedef {Object} FighterState
 * @property {string} id            // 'player' | 'enemy'
 * @property {string} defId         // class id or enemy id
 * @property {number} pos           // 0..ARENA_WIDTH-1
 * @property {1|-1}  facing         // +1 faces right
 * @property {number} hp, maxHp
 * @property {number} stamina, maxStamina   // player only (enemies ignore)
 * @property {number} guard, maxGuard
 * @property {'stand'|'crouch'|'air'|'down'} posture
 * @property {ActionState|null} action      // what it is doing now
 * @property {StunState|null}   stun        // hitstun/blockstun/guardbreak/parried/knockdown
 * @property {number} airTicks              // remaining airborne ticks
 * @property {QueuedAction|null} queued     // committed next action (enemy intent / player choice)
 * @property {number} comboHitsTaken        // resets after 4 ticks out of hitstun (Section 3.3)
 * @property {number} ticksOutOfHitstun
 * @property {number} regenTicks            // tick counters for stamina/guard regen
 * @property {Object<string,number>} statuses // e.g. {empowered: 1}
 * @property {Object} classData             // class subsystem state (Section 9)
 */
```

```js
/** @typedef {Object} ActionState
 * @property {string} moveId
 * @property {Object} params       // e.g. {dir:'fwd', cells:2, stance:'crouch', duration:2}
 * @property {number} tick         // 1-based tick within the move
 * @property {boolean} hasHit      // for single-hit moves
 * @property {number} armorLeft
 */
/** @typedef {Object} StunState
 * @property {'hit'|'block'|'guardbreak'|'parried'|'knockdown'} kind
 * @property {number} ticksLeft
 */
```

A fighter is **actionable** when `action === null`, `stun === null`, `airTicks === 0` and `posture !== 'down'`.

### 3.3 Starting numbers (in `data/tuning.js`, all to be tuned)

| Value | Number |
|---|---|
| Player max HP | 30 |
| Player max stamina / starting stamina | 5 / 3 |
| Stamina regen | +1 for every 3 ticks that pass (cap at max), tracked by a per-fighter tick counter |
| Player max guard | 6 |
| Guard regen | +1 for every 4 consecutive ticks without blocking |
| Guard break stun | 5 ticks, then guard resets to max |
| Parried stun | 4 ticks |
| Knockdown duration (default) | 4 ticks (invulnerable except to `otg` moves) |
| Wall splat | +2 hitstun, +1 damage, once per combo |
| Combo damage scaling | hit *n* in a combo deals `max(1, floor(base × max(40, 100 − 15×(n−1)) / 100))` |
| Combo hitstun decay | hitstun − `floor((n−1) / 3)`, minimum 1 |
| Tick cap per resolution | 40 ticks (safety; should never be reached) |
| Starting loadout slots | 6 (Hearth upgrades can raise this to 8) |
| Combo ends | When the defender has been out of hitstun for 4 consecutive ticks; then `comboHitsTaken` resets to 0 |

**Resource rule (applies to every class, charm and mode):** resources are gained **per tick that passes** or **per game
event** (a hit, a block, a knockdown), **never per decision point**. Otherwise a player could Hold for 1 tick over and
over to farm stamina, guard, Ki, Ankhs, cards or dice rerolls. Test 18 in Section 13 enforces this.

---

## 4. Moves

### 4.1 Move definition schema

```js
/** @typedef {Object} MoveDef
 * @property {string} id
 * @property {string} name
 * @property {string} text               // one-line rules text shown in tooltips
 * @property {'strike'|'grab'|'guard'|'parry'|'movement'|'utility'} kind
 * @property {number} cost               // stamina, paid on commit
 * @property {number} startup            // ticks before active (≥0)
 * @property {number} active             // active ticks (0 for non-attacks)
 * @property {number} recovery           // ticks after active
 * @property {Hit|null} hit
 * @property {number[]} motion           // per-tick forward displacement (+fwd / −back), indexed from tick 1; missing = 0
 * @property {'stand'|'crouch'|'air'} posture  // posture during the move
 * @property {number} [airTicks]         // for jumps: ticks airborne, starting tick 1
 * @property {number} [armor]            // hits absorbed without stun during startup+active
 * @property {number[]} [invuln]         // ticks (1-based) with full invulnerability
 * @property {Param[]} [params]          // player-chosen options, e.g. Step direction
 * @property {string[]} tags             // mechanics flags, see 4.6
 * @property {Upgrade[]} [upgrades]      // up to 2 upgrade levels
 * @property {'common'|'uncommon'|'rare'} rarity
 * @property {string} [classId]          // 'fighter', 'core', …
 */
/** @typedef {Object} Hit
 * @property {[number,number]} range     // cells in front of the attacker: [min,max]; 1 = adjacent
 * @property {'mid'|'low'|'overhead'|'grab'} height
 * @property {number} damage
 * @property {number} guardDamage
 * @property {number} hitstun
 * @property {number} blockstun
 * @property {number} knockback          // cells pushed away on hit (half, floored, on block)
 * @property {number} [pull]             // cells pulled toward the attacker on hit (stops adjacent)
 * @property {boolean} [multi]           // can hit on every active tick
 */
```

**Total duration** = `startup + active + recovery`. Ticks `1..startup` are startup, the next `active` ticks are active, and the
rest are recovery. A move with `startup: 2, active: 1, recovery: 2` is active on tick 3 and finishes after tick 5, so the
fighter is actionable from tick 6.

### 4.2 Heights and guards

| Attack height | Blocked by standing guard | Blocked by crouching guard | Hits airborne? | Hits knocked-down? |
|---|---|---|---|---|
| mid | yes | yes | yes | only with `otg` |
| low | **no** | yes | **no** (whiffs) | only with `otg` |
| overhead | yes | **no** | yes | only with `otg` |
| grab | **no** (unblockable) | **no** | **no** | no |

Grabs also **whiff** against a fighter in hitstun, blockstun or knockdown, or one that is invulnerable.

### 4.3 Core moves (every class has these; they don't use loadout slots)

| Move | Kind | Cost | Timing | Effect |
|---|---|---|---|---|
| **Hold** | utility | 0 | duration 1–3 ticks (param) | Stand still. Useful to wait out an attack that will whiff. |
| **Step** | movement | 0 | 1 tick moving + 1 tick recovery | Move 1 cell forward or back (param). |
| **Guard** | guard | 0 | duration 1–4 ticks (param), 0 startup | Stance param: `stand` or `crouch`. Blocks matching heights (4.2). Blockstun extends the guard. |

### 4.4 Movement and collision (resolved every tick, in single-cell sub-steps)

1. Each fighter's motion for this tick (from `motion[tick-1]` of its action, converted to an absolute direction using its
   facing at the start of the tick) is split into single-cell sub-steps. Run `max(|motionA|, |motionB|)` sub-steps.
2. In each sub-step, every fighter with motion left proposes moving 1 cell.
   - A proposal into a wall (outside `0..ARENA_WIDTH-1`) is dropped, along with any remaining motion that tick.
   - If both propose the **same** cell and neither is airborne, neither moves, and both lose that sub-step.
   - If a grounded fighter proposes the other fighter's current cell and the other isn't moving away this sub-step, it
     doesn't move.
   - An **airborne** fighter may enter or pass through a grounded fighter's cell (this is how fighters cross sides).
3. **Landing:** when `airTicks` reaches 0, if the fighter is on an occupied cell, it is pushed 1 cell in the direction it was
   traveling. If that cell is a wall, the *other* fighter is pushed 1 cell the opposite way instead.
4. **Knockback/pull** happens instantly when a hit lands, using the same sub-step rules. Knockback that is stopped by a wall
   with at least 1 cell remaining causes a **wall splat** (Section 3.3).
5. Recompute facing.

### 4.5 Tick resolution order (the heart of the engine; implement exactly and test each step)

For each tick:

1. **Begin queued actions.** Any actionable fighter with a `queued` action starts it (`action.tick = 1`, pay nothing — cost
   was paid when it was committed) and clears `queued`.
2. **Movement** for the current tick of each action (4.4).
3. **Hit detection.** For each fighter whose action is in an active tick (and either hasn't hit yet, or is `multi`): the hit
   cells are `pos + facing × k` for `k` in `range`. A hit **connects** if the defender is on one of those cells, isn't
   invulnerable on this tick, and the height can hit the defender's posture (4.2). Collect every connecting hit from both
   sides **before applying any**, so two attacks connecting on the same tick trade.
4. **Interaction resolution** for the collected hits:
   - **Strike vs grab connecting on the same tick:** the strike wins and the grab is cancelled.
   - **Grab vs grab:** a "tech": no damage; both are pushed apart to distance 2 and both actions end.
   - **Parry:** if the defender's action is a parry in its active window and the incoming hit is a strike (not a grab), the
     hit is nullified, the attacker gets `parried` stun (4 ticks), and the defender's parry ends immediately (actionable next
     tick).
   - **Block:** if the defender is in a guard action whose stance blocks this height: no damage; `guard −= guardDamage`;
     the defender gets blockstun and half knockback (floored). If guard ≤ 0, the defender is guard-broken instead.
   - **Armor:** if the defender's current move has `armorLeft > 0` and is in startup or active: the defender takes damage
     (scaled normally) but no stun or knockback; `armorLeft −= 1`; its move continues.
   - **Clean hit:** the defender takes damage (combo-scaled), its current action is cancelled, it gets hitstun
     (decayed), then knockback or pull. If the defender was airborne, it falls: `airTicks = 0`, posture `down`, knockdown 4
     ticks. A move tagged `knockdown` also knocks down.
   - **Trade:** if both fighters land clean hits, apply both.
   - Mark `hasHit = true` on the attacker's action.
5. **Advance timers:** `action.tick += 1`; finish actions whose duration is complete; decrement stun and `airTicks`. When a
   knockdown ends, posture becomes `stand`. **Stun applied during this tick is not decremented this tick**, so hitstun 3
   applied on tick 2 means the defender can't act on ticks 3, 4 and 5 and is actionable on tick 6. (Worked example: Jab
   1/1/2 is active on tick 2, and the attacker is actionable on tick 5, so Jab is +1 on hit and ±0 on block.)
6. **KO check:** a fighter at HP ≤ 0 is KO'd. If both are KO'd on the same tick: in single-player modes **the player
   wins**; in Local Versus the round is a **draw and is replayed** (it doesn't count toward best of 3).
7. **Record a frame snapshot** for rendering and preview (Section 5.3).

**Halting rules for `runUntilHalt(state, mode)`:** after each tick:
- If the **player** is actionable (and not queued) → halt with reason `playerDecision`.
- Else if the **enemy** is actionable with nothing queued:
  - In `live` mode, ask the AI for a new intent, queue it, and continue.
  - In `preview` mode, halt with reason `horizon` (the preview can't know a choice the enemy hasn't made yet). The UI shows
    a "the enemy chooses here" marker at that tick.
- KO → halt with reason `ko`.
- Tick cap → halt with reason `cap`, and log an error (tests assert this never happens).

### 4.6 Mechanic tags (the engine must support all of these by the end of Milestone 4)

| Tag | Meaning |
|---|---|
| `knockdown` | A clean hit knocks the defender down. |
| `otg` | Can hit a knocked-down fighter. |
| `antiAir` | +2 damage and +2 hitstun against airborne targets. |
| `crossup` | The jump may pass over the opponent (airborne crossing). |
| `wallBounce` | A wall splat also bounces the defender 1 cell back out, and the hitstun bonus becomes +3. |
| `guardCrush` | Double guard damage. |
| `empower` | Utility: the next strike this fight deals +N damage (`statuses.empowered`). |
| `restoreStamina` | Utility: restore N stamina at the end of the move. |
| `projectile` | Spawns a projectile entity instead of a direct hitbox (Section 4.7). |
| `swapSides` | Grab: after a hit, swap the two fighters' positions. |
| `selfStunOnWhiff` | If the move's active window ends without connecting, the user is stunned N ticks (big enemy moves). |
| `unparryable` | Parries don't work against this move (it can still be blocked, unless it's a grab). **Every elite and boss has at least one unparryable move**, and `multi` moves are unparryable after their first hit. |

### 4.7 Projectiles (needed in Act 2; build in Milestone 4)

Projectiles live in `state.projectiles[]`: `{ownerId, pos, dir, speed, ticksLeft, hit: Hit}`. Each tick, after fighter
movement, each projectile moves `speed` cells in single-cell sub-steps, checking for the opposing fighter on each cell. Blocks,
parries and armor apply as in 4.5. Grabs can't hit projectiles, and two projectiles meeting cancel each other. Projectiles are
drawn in previews and telegraphs exactly like attacks.

### 4.8 Frame advantage (shown everywhere)

After a resolution (or a preview), **advantage** = (the tick the enemy next becomes actionable) − (the tick the player next
becomes actionable). Show it as `+3` (green), `−2` (red) or `±0`. In the preview, if the enemy reaches its horizon first,
show `?`.

### 4.9 Fighter move pool (launch class). All numbers are starting points; tuning lives in the data file.

Format: startup/active/recovery, cost, range, height, damage, guard damage, hitstun, blockstun, knockback.

**Starting loadout (6):**

| Move | S/A/R | Cost | Range | Height | Dmg | GDmg | HS | BS | KB | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| **Jab** | 1/1/2 | 1 | 1–1 | mid | 1 | 1 | 3 | 2 | 0 | Fast; +1 on hit, ±0 on block. Combo starter. Costs 1 so it can't loop forever. |
| **Poke** | 2/1/3 | 1 | 1–2 | mid | 3 | 2 | 4 | 2 | 1 | The signature stick poke. |
| **Shin Rake** | 3/1/4 | 1 | 1–2 | low | 2 | 2 | 6 | 2 | 0 | `knockdown`. Crouching posture. −2 on block. |
| **Skull Tap** | 4/1/3 | 1 | 1–1 | overhead | 4 | 3 | 4 | 2 | 1 | Beats crouching guard. |
| **Collar Grab** | 2/1/4 | 1 | 1–1 | grab | 3 | — | — | — | 2 | `knockdown`, `swapSides` (param: throw forward or backward). |
| **Vault** | jump | 1 | — | — | — | — | — | — | — | `crossup`; `airTicks` 4; motion param 0/1/2 forward over ticks 1–2; 1 tick landing recovery. |

**Reward pool (unlocked via the Hearth Weaponsmith or found in runs):**

| Move | S/A/R | Cost | Range | Height | Dmg | GDmg | HS | BS | KB | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| **Lunge** | 3/1/4 | 2 | 1–1 | mid | 4 | 3 | 4 | 1 | 1 | `motion: [1,1]` (moves 2 cells during startup). −3 on block. |
| **Riposte** (parry) | 1/2/3 | 2 | — | — | — | — | — | — | — | Parries strikes in the active window. Can't be used if your previous move was Riposte. Doesn't work on `unparryable` moves. Whiffing leaves you −3. |
| **Rising Crook** | 2/2/5 | 2 | 1–1 | mid | 3 | 2 | 5 | 2 | 0 | `antiAir`, invulnerable on ticks 1–2 against airborne attackers only. |
| **Shoulder Ram** | 4/1/3 | 2 | 1–1 | mid | 3 | 4 | 4 | 3 | 2 | `armor: 1`, `motion: [0,1]`. |
| **Haymaker** | 5/1/5 | 2 | 1–1 | mid | 7 | 5 | 6 | 3 | 2 | `wallBounce`. Huge risk. |
| **Hook and Haul** | 3/1/3 | 1 | 2–3 | mid | 1 | 1 | 4 | 2 | — | `pull: 2` (drags the target adjacent). Ranged combo starter. |
| **Back-Step Poke** | 2/1/3 | 1 | 1–2 | mid | 2 | 1 | 3 | 2 | 1 | `motion: [-1]` (steps back 1, then pokes). |
| **Stomp** | 4/1/4 | 1 | 1–1 | low | 3 | 2 | 4 | 2 | 0 | `otg`. |
| **Whirling Staff** | 3/3/4 | 2 | 1–1 | mid | 1 | 1 | 2 | 1 | 0 | `multi` (up to 3 hits). Beats single armor. |
| **Leaping Cleave** | 2/1/3 | 2 | 1–1 | overhead | 4 | 3 | 5 | 2 | 1 | `airTicks: 3`, `motion: [1,1]`; airborne on ticks 1–3, active on tick 3. |
| **Battle Cry** | 0/0/3 | 1 | — | — | — | — | — | — | — | `empower: 2`. |
| **Second Wind** | 0/0/3 | 0 | — | — | — | — | — | — | — | `restoreStamina: 3`. |
| **Pommel Bash** | 2/1/3 | 1 | 1–1 | mid | 2 | 3 | 3 | 3 | 0 | `guardCrush`. |
| **Dash** | 2 ticks move + 1 rec | 1 | — | — | — | — | — | — | — | Move 2 cells forward or back. |

**No strike costs 0 stamina.** Free moves are limited to the core moves (Hold, Step, Guard) and utilities like Second Wind.

**Upgrades:** each move has up to 2 upgrade levels defined in data as small diffs (for example Poke+: damage 4; Poke++: range
1–3). An upgraded move shows `+` or `++` after its name.

---

## 5. The battle turn: intent, preview, commit, resolve

### 5.1 Turn controller state machine (`core/turn.js`)

```
BATTLE_START
  → ENEMY_PLAN        AI picks an intent if the enemy has none queued (it may already be mid-action)
  → PLAYER_PLAN       UI waits; the player hovers moves to preview, chooses params, confirms
  → RESOLVE           runUntilHalt(live); the UI animates the recorded frames
  → CHECK_END         KO? → BATTLE_END ; else → ENEMY_PLAN (at the next player decision point)
BATTLE_END → result {won, hpLeft, turns, damageDealt, perfect?}
```

- **Decision points** are the moments when the player is actionable. No resources are gained at decision points
  (Section 3.3, resource rule).
- **Stamina check:** moves that cost more than the current stamina are greyed out, with the reason shown in the tooltip.
- **Commit:** pay the stamina cost and set `player.queued = {moveId, params}`.
- **No undo after commit.** The preview is exact, so undo isn't needed. (A charm may grant one "Rewind" per fight; see
  Section 8.)

### 5.2 Enemy intent (the telegraph)

At `ENEMY_PLAN`, the enemy's intent is shown on the arena and in the **Intent panel**:

- A **red-tinted ghost** of the enemy performing the move (as if the player did Hold).
- **Danger cells** under the arena, drawn on every cell the move will threaten, labeled with the **tick numbers** when it is
  active there and an **icon for the height**: ▼ low, ▲ overhead, ◆ mid, ✋ grab. Use pattern fills (stripes for low, dots for
  overhead) as well as color, so color-blind players can read them.
- Panel text: move name, damage, height, startup (tick it becomes active), special properties ("Armored: absorbs 1 hit",
  "Unblockable", "Stunned 4 if it misses").
- If the enemy is in stun or recovery, the panel says: "Recovering: actionable in 3 ticks. Then: Club Swing."

### 5.3 The ghost preview (the player's tool)

When the player hovers (or keyboard-selects) a move with chosen params:

1. `preview(state, playerChoice)` clones the battle state, queues the player's choice, and runs `runUntilHalt(clone, 'preview')`.
   It returns `{frames: FrameSnapshot[], haltReason, haltTick, events: BattleEvent[], advantage}`.
2. The **arena** shows a translucent **blue ghost** of the player and a **red ghost** of the enemy at the *final* frame, with
   faint motion trails connecting their positions at each tick.
3. The **timeline strip** (below the arena) shows one row per fighter and one column per tick: startup in yellow, active in
   red, recovery in grey, hitstun in purple, blockstun in blue, knockdown in black, and actionable as an empty cell. Icons
   mark the tick where a hit, block, parry, armor or wall splat happens. A vertical marker shows the `horizon` if there is one.
4. **Scrubbing:** dragging across the timeline, or using ←/→, moves both ghosts to that tick's frame.
5. **Summary line** in plain language, generated from `events`, for example:
   - "Your Poke hits on tick 3 for 3. Goblin is knocked back to distance 2. You are +1."
   - "Club Swing's armor absorbs your Jab. You take 6. You are knocked down."
   - "You block the low. Guard 6→4. You are −1."
6. **Delta chips:** HP, stamina and guard changes for both fighters (for example `Enemy HP 16→13`, `Your Guard 6→4`).

`FrameSnapshot` is a small object: `{tick, fighters:[{pos, facing, posture, moveId, phase, phaseTick, stunKind, hp, guard}], projectiles:[…], events:[…]}`.
The renderer draws any frame from it.

### 5.4 Battle UI layout (960×540 logical; scales to fit the window, letterboxed)

```
┌──────────────────────────────────────────────────────────────────────┐
│ [Player HP ███████░░ 24/30] [Stamina ●●●○○] [Guard ▮▮▮▮▮▮]   Turn 7  │
│                                   [Enemy name] [HP ████░░ 13/16]      │
│                                                                       │
│                ARENA CANVAS (sky, mountains, ground, cells)            │
│          fighters, ghosts, danger cells, projectiles, FX              │
│                                                                       │
│  [ Timeline strip: P row / E row, ticks 1..N, scrubbable ]            │
├──────────────────────────────────────────────────────────────────────┤
│ Intent panel (left)   │ Move bar: [Hold][Step][Guard] | 6 loadout     │
│ "Club Swing ◆ 6 dmg   │ moves with cost pips, hotkeys 1–9             │
│  active t5, armored"  │ Params row: ◀Fwd/Back▶  ◀1–3 ticks▶  Stance   │
│                       │ Summary line…                [ COMMIT ⏎ ]     │
└──────────────────────────────────────────────────────────────────────┘
```

### 5.5 Controls

| Input | Action |
|---|---|
| Mouse hover / click a move | Preview / select it |
| `1`–`9` | Select a move (core moves are `1`–`3`, the loadout is `4`–`9`) |
| `Q` / `E` | Cycle the first param (direction or stance) |
| `A` / `D` | Cycle the second param (cells or duration) |
| `←` / `→` | Scrub the preview timeline |
| `Space` or `Enter` | Commit |
| `Esc` | Clear the selection / open the pause menu |
| `F` | Fast-forward the resolve animation |

### 5.6 Resolve animation

Play the recorded live frames at **8 ticks per second** by default (setting: 4/8/16/instant). Ease positions between frames.
Add hit-stop (the next 2 animation frames freeze) on clean hits, a screen shake of 2–6 px scaled by damage, floating damage
numbers, and a "BLOCK", "PARRY!", "ARMOR", "WALL SPLAT!" or "TECH" callout. A "reduce motion" setting turns off shake and flashes.

---

## 6. Enemy AI (behavior scripts)

### 6.1 Philosophy

Enemies don't search the game tree. Each has a **readable personality**: an ordered list of rules. The first rule whose
condition matches picks the intent. The randomness used for weighted choices comes from the seeded battle RNG, but the
**result is always shown** before the player acts, so perfect information holds. Difficulty comes from the moves the enemy
owns and how its rules combine them.

### 6.2 Enemy definition schema

```js
/** @typedef {Object} EnemyDef
 * @property {string} id, name, title       // "Grubb", "Goblin Cutpurse"
 * @property {number} hp, guard
 * @property {number} act                   // 1..3
 * @property {'common'|'elite'|'boss'} tier
 * @property {MoveDef[]} moves              // its own moves (same schema as player moves)
 * @property {Rule[]} behavior
 * @property {Object} [passives]            // e.g. {regenIfNotHit: 2}
 * @property {Phase[]} [phases]             // bosses: {atHpPct, replaceBehavior, addMoves, banner}
 * @property {Look} look                    // model: colors, accessory meshes, weapon, scale (10.4)
 * @property {number} embers, gold          // rewards
 * @property {string} flavor                // one line of 80s-fantasy flavor text
 */
/** @typedef {Object} Rule
 * @property {Condition} [if]
 * @property {string|WeightedPick[]} do     // moveId, or [{move:'x', w:3}, {move:'y', w:1}]
 * @property {Object} [params]
 */
```

**Every enemy also has the core moves** Hold, Step and Guard (4.3), so behavior rules can always use them.

**Condition vocabulary** (all fields optional; all present fields must hold):
`dist`, `distGte`, `distLte`, `selfHpPctLte`, `foeHpPctLte`, `foePosture`, `foeGuardLte`, `foeInCorner` (the player is
within 1 cell of a wall), `selfInCorner`, `turnMod: [n, r]` (turn index mod n equals r), `lastMoveWas`, `lastMoveWasNot`,
`foeLastMoveWas` (the player's previous committed move, which the player knows about), `cooldownReady: moveId`
(moves may have a `cooldown` in turns).

### 6.3 Act 1 enemies: The Wildwood (full numbers)

**Goblin Cutpurse** — HP 12, guard 4. *"It wants your purse, your boots, and probably your teeth."*
- Moves: **Shiv** 1/1/2 range 1 mid dmg 2 (HS 3, BS 2); **Ankle Slice** 2/1/3 range 1–2 low dmg 2; **Scurry**: motion 2
  forward over 2 ticks.
- Behavior: `distGte 3 → Scurry`; `dist 2 → Ankle Slice`; `dist 1, turnMod [2,0] → Shiv`; `dist 1 → Ankle Slice`.
- Lesson: crouch-guard lows, punish the slow Ankle Slice.

**Skeleton Pikeman** — HP 16, guard 6. *"Two hundred years dead and still drilling."*
- Moves: **Pike Thrust** 3/1/3 range 2–3 mid dmg 3, KB 1; **Shove** 2/1/3 range 1 mid dmg 1, KB 2; **Shield Up**: guard
  stand 2 ticks; **Shuffle Back**: motion −1.
- Behavior: `dist 1 → Shove`; `distGte 4 → Step forward`; `foeLastMoveWas 'poke' → Shield Up`; `else → Pike Thrust`.
- Lesson: spacing; get inside its reach.

**Bog Troll** — HP 24, guard 8, passive `regenIfNotHit: 2`. *"It smells you before it sees you. It does not see well."*
- Moves: **Club Swing** 5/1/4 range 1–2 mid dmg 6, KB 2, `armor 1`; **Mire Stomp** 4/1/4 range 1–2 low dmg 3;
  **Lumber**: motion 1.
- Behavior: `distGte 3 → Lumber`; `turnMod [3,2] → Mire Stomp`; `else → Club Swing`.
- Lesson: armor (multi-hit or a grab before the armor window, or just get out of range).

**Elite — Brigand Captain** — HP 28, guard 8. *"Wears a cape stolen from a dead prince. Fights like he earned it."*
- Moves: **Saber Cut** 2/1/3 range 1–2 mid dmg 3; **Lunging Cut** 4/1/3 range 1–3 mid dmg 4 `unparryable`; **Low Sweep** 3/1/4 range 1–2 low dmg 2, `knockdown`; **Hilt Throw**
  2/1/4 grab dmg 4; **Counter Stance** (parry) 1/2/3; **Feint Step** back 1.
- Behavior: `foeLastMoveWas any strike, cooldownReady 'counterStance' → Counter Stance`; `dist 1, foePosture 'stand' → [Hilt Throw w2, Saber Cut w1]`;
  `dist 1 → Low Sweep`; `dist 2 → Saber Cut`; `else → Step forward`.
- Lesson: parries punish predictable strikes; respond to the shown counter with a grab or Hold.

**Boss — The Horned Warden** — HP 45, guard 10, starts at cell 9. *"Keeper of the stone maze. Its axe is older than the maze."*
- Moves: **Maze Charge** 3/4/2 `multi` motion 1 per active tick, range 1 mid dmg 5 KB 3, `selfStunOnWhiff 4`;
  **Axe Fall** 5/2/4 range 1–2 overhead dmg 7 `unparryable`; **Gore** 2/1/4 grab dmg 5 `knockdown`; **Snort** utility 0/0/2 (gains `empower 2`).
- Phase 1 behavior: `distGte 4 → Maze Charge`; `dist 1 → [Gore w1, Axe Fall w1]`; `turnMod [4,3] → Snort`; `else → Axe Fall`.
- Phase 2 (at 50% HP, banner "THE WARDEN BELLOWS"): adds `foeInCorner → Maze Charge` and Axe Fall becomes 4/2/4.
- Lesson: dodge the charge (Vault over it), punish its self-stun, crouch-guard is wrong against Axe Fall.

### 6.4 Acts 2 and 3 (design briefs; fill in numbers in Milestone 7)

**Act 2: The Drowned Fens** (purple fog, a green moon). New mechanics: projectiles, airborne enemies, hazard cells.
- *Fen Harpy*: spends most turns airborne; dives with overheads; vulnerable to `antiAir`.
- *Hex Acolyte*: keeps distance and throws Hex Bolts (projectile, speed 2); teaches closing distance and parrying projectiles.
- *Bog Mummy*: slow, grabs a lot, and its grab has range 1–2. Teaches stepping back and punishing.
- *Elite — Twin Lantern Wisps*: two small foes fought as one entity with two hitboxes. Optional stretch; if it complicates
  the engine, replace it with a single wisp that teleports (a telegraphed destination cell).
- *Boss — The Witch-Queen of the Fens*: summons **poison pools** (hazard cells telegraphed one turn ahead) and swaps
  sides with teleport strikes.

**Act 3: The Obsidian Peaks** (a red sky, a volcano, a castle).
- *Knight of Ash*: high guard, frequent parries, guard-crush attacks.
- *Gargoyle*: **Stone Form** (invulnerable for 3 ticks, then a big counter) — teaches Hold and timing.
- *Fire Imp*: projectile spam plus fire cells.
- *Elite — Iron Golem*: two armor on everything; weak to `multi` and grabs.
- *Final Boss — The Ember Wyrm*: arena-wide **breath attacks** that cover telegraphed cells (safe cells exist), tail sweeps
  (low, range 1–3), and wing gusts that push the player toward a wall.

### 6.5 AI tests

- Each enemy's behavior always returns a legal intent for every reachable state (fuzz 2,000 random states per enemy).
- Same seed + same state → same intent.

---

## 7. Roguelite run structure

### 7.1 Run state

```js
/** @typedef {Object} RunState
 * @property {string} seed
 * @property {Object} rng            // serialized RNG state
 * @property {string} classId
 * @property {number} act            // 1..3
 * @property {MapState} map
 * @property {string|null} currentNodeId
 * @property {number} hp, maxHp
 * @property {number} gold           // run currency, lost at run end
 * @property {number} embersEarned   // persistent currency, banked at run end (win or lose)
 * @property {OwnedMove[]} collection  // {moveId, level}; every move owned this run
 * @property {string[]} loadout      // indices into collection; length ≤ slots
 * @property {string[]} charms
 * @property {Object} stats          // fights won, damage dealt, perfect fights…
 */
```

### 7.2 Map generation (per act, seeded)

- **7 floors + a boss floor.** Each floor has 2–4 nodes. Each node links to 1–2 nodes on the next floor; paths may not cross.
- **Node types and weights:** Fight 45%, Elite 12%, Event 18%, Shop 10%, Rest 10%, Treasure 5%.
- **Constraints** (test these over 1,000 seeds):
  - Floor 1 is all Fights.
  - Floor 7 (just before the boss) is all Rests.
  - No Elite on floors 1–2; no Elite directly after another Elite on the same path.
  - At least one Shop is reachable on every act's map.
  - Every node is reachable from floor 1, and every node reaches the boss.
- **Map screen:** the nodes are drawn as icons on an aged parchment, with an ink path, a compass rose and a little stick
  figure for the player. Only nodes connected to the current node can be clicked. Hovering shows the node type, and for
  fights the act's possible enemy pool.

### 7.3 Nodes

| Node | What happens |
|---|---|
| **Fight** | A random common from the act pool (no repeats until the pool is exhausted). Reward screen: gold 8–14, then choose **1 of 3** (new move / upgrade an owned move / +10 gold instead). |
| **Elite** | An elite. Reward: gold 20–30, a **charm** choice (1 of 2), and a move choice weighted toward uncommon/rare. |
| **Rest** | Choose one: **heal 30% max HP**, **upgrade a move**, or **retrain** (edit the loadout and also drop one move from the collection). The loadout can be edited for free at every Rest regardless of the choice. |
| **Shop** | 3 moves (40/70/110 gold by rarity), 2 charms (90–150), 1 upgrade service (60), a heal of 8 HP (30), and a "forget a move" service (50). |
| **Event** | A short text vignette with 2–3 choices and visible outcomes (Section 7.5). |
| **Treasure** | A free charm (1 of 2). |
| **Boss** | The act boss. Reward: heal 50%, a rare move choice, a charm, and +15 Embers. Then the next act; after Act 3, victory. |

**Losing a fight** ends the run. Show a defeat screen with stats, then bank `embersEarned` and return to the Hearth.

### 7.4 Hazard cells (Acts 2–3)

`state.hazards[]`: `{cells:[…], activeOnTick, damage, kind:'rock'|'fire'|'poison', telegraphTurns}`. Hazards are announced
4 ticks ahead (or more), drawn as pulsing patterned cells with a tick countdown, and included in previews. They hit **both**
fighters (players can bait enemies into them).

### 7.5 Events (write at least 8 for launch; 80s fantasy tone)

The schema is `{id, title, text, choices:[{label, requires?, outcome}]}`, where outcomes are data (`{gold:+20, hp:-5}`,
`{gainMove:'random_uncommon'}`, `{upgradeRandom:1}`, `{charm:'random'}`, `{fight:'enemyId'}`). **Outcomes are always shown
on the button** (perfect information applies to events too). Examples:
- *The Wishing Well of Bones*: give 15 gold → upgrade a random move; give 5 HP → gain a random charm; leave.
- *A Wounded Sellsword*: share your rations (−6 HP) → gain the move Pommel Bash; rob him (+25 gold, fight a Brigand); leave.
- *The Mirror Pool*: duplicate one owned move (the copy can be upgraded separately); leave.

### 7.6 Charms (passive relics; at least 16 for launch)

Schema: `{id, name, text, rarity, hooks:{…}}`. Hooks are named engine events the charm subscribes to:
`onBattleStart`, `onDecisionPoint`, `onHitDealt`, `onHitTaken`, `onBlock`, `onParry`, `onKO`, `onRest`, `modifyMove`.
Every hook is a pure function `(state, ctx) => state`. Examples:

| Charm | Effect |
|---|---|
| Whetstone Fragment | Your first clean hit each fight deals +3. |
| Hare's-Foot Boots | Step moves 2 cells (param still allows 1). |
| Troll-Hide Vest | +6 max HP. |
| Ember Lantern | Start each fight with full stamina. |
| Iron Gauntlet | +2 max guard. |
| Raven Feather | Once per fight, Rewind: undo your last committed turn. |
| Cracked Hourglass | Your blockstun is 1 shorter. |
| Wolf-Tooth Necklace | +1 damage on hits while you are at or below 50% HP. |
| Gilded Purse | +25% gold from fights. |
| Stone of the Patient | Stamina regenerates twice as fast while you Hold. |
| Dragon-Scale Buckler | The first guard break each fight is prevented. |
| Gravedigger's Spade | Your `otg` hits deal +2. |

---

## 8. The home base: The Hearth

### 8.1 Concept

A smoky mountain stronghold drawn as a low-poly side-view scene (10.5). Click a building to open its panel. It shows the current Ember count,
the "Begin a Run" gate, and the class selector.

### 8.2 Persistent currency

**Embers** are earned during runs: Fight +2, Elite +5, Boss +15, first-ever kill of an enemy type +3, and on defeat, +1 for
every floor reached. They are kept whether the run is won or lost.

### 8.3 Buildings (data in `data/hearth.js`; costs escalate)

| Building | Purchases |
|---|---|
| **Training Yard** | +3 max HP (5 tiers: 10/20/35/55/80); +1 starting stamina (2 tiers: 25/60); +1 max guard (3 tiers: 15/35/60). |
| **Weaponsmith** | Unlock a move so it can appear in runs (common 8, uncommon 15, rare 25). Unlocked moves can also go into the **starting loadout**. |
| **War Table** | Loadout slots +1 (2 tiers: 40/90); Rest nodes heal +10% (30); see one extra move option in rewards (50). |
| **Shrine of Masks** | Unlock characters. The Fighter is unlocked from the start. Each homage character (Section 9) appears as a masked silhouette with a hint line, showing "Coming soon" until its milestone is built. Once built: The Ascendant 60, The Contestant 80, The Duelist 100, the Rogue 60. Each character also has its own upgrade track here (forms, sponsor perks, card packs; see its section). |
| **Quartermaster** | Start each run with one charm from a choice of two commons (45); start with 25 gold (20). |
| **Chronicle Hall** | Read-only: a bestiary (enemy cards with their moves and frame data, unlocked by encountering them), run history, and lifetime stats. |

### 8.4 Loadout editor (also used at Rest nodes)

- Left: the **collection** (at home: unlocked moves for the chosen class; in a run: moves owned this run) as cards showing
  name, cost pips, a frame-data mini-bar (S/A/R), height icon, damage and tags.
- Right: the **loadout slots**. Drag and drop, or click to add/remove. Core moves are shown pinned and can't be removed.
- **Practice preview:** clicking a card plays its animation on a training dummy in a small canvas, with its hit cells
  highlighted. This reuses the battle preview code with a dummy enemy that Holds.
- Validation: the loadout can't be empty and can't have duplicate move instances.

---

## 9. Classes and the class framework

### 9.1 ClassModule interface (`core/classes/classApi.js`)

Every class implements:

```js
/** @typedef {Object} ClassModule
 * @property {string} id, name, tagline
 * @property {(meta) => ClassStart} start        // starting HP mod, loadout, classData
 * @property {string[]} movePool                 // move ids this class can find
 * @property {(state, fighter) => MoveOption[]} [availableMoves]   // default: core + loadout
 * @property {(state, fighter) => state} [onDecisionPoint]         // e.g. roll dice, draw cards
 * @property {(move, state, fighter) => MoveDef} [modifyMove]      // e.g. apply the dice result
 * @property {(state) => HudSpec} [hud]          // extra HUD widgets (dice tray, hand, mana)
 * @property {(state, choice) => PreviewNote[]} [previewNotes]     // extra preview text
 */
```

The battle code calls these hooks. It must never check `classId === 'rogue'`.

### 9.2 Fighter (launch)

*"A wanderer with a stick and a grudge."* The baseline: no subsystem. Its moves are Section 4.9. Its twist is
**Momentum**: each clean hit in a combo gives +1 stamina immediately (max +2 per combo). This rewards learning combos.

### 9.3 The homage roster (the unlockable-character gimmick)

Every unlockable character is a **loving reference to a fighter archetype from fiction**: recognizable to fans at a glance
through silhouette, attitude and especially **how they play**, but clearly **not** that character. The player should grin
and think "ha, that's the card-game guy", never "that's a copy". Each one gets a **unique gameplay subsystem** built from
its archetype; they should feel like different games sharing one engine.

**Homage rules (all mandatory; check each one when adding or changing a character):**
1. **Original name.** No names, surnames or nicknames from the source, and no near-misspellings of them. A light pun or
   a nod is fine (see each character).
2. **Original design** with at least three clear differences from the source: color scheme, the signature item, outfit
   details, hair. Keep the *archetype* (lanky card kid with a ridiculous necklace), change the *specifics*.
3. **No logos, symbols or marks** from the source (no eye symbols, kanji emblems, show logos or card-back designs).
4. **No catchphrases, quotes, attack names, card names or companion characters** from the source. Write original dialogue,
   attack names and card names in the character's spirit.
5. **No copied rules.** The Duelist's card game is our own design, not the source's card game.
6. **Never print the source's name anywhere in the game** (UI, data shown to players, tooltips, credits). The internal field
   `inspiration` in the class data is for developers and is never displayed.
7. **Design notes describe the archetype only.** Model descriptions, code comments and data never name the source
   character or work (Section 10.7).
8. Gameplay must still obey the core pillars: **perfect information inside a fight**, deterministic previews, telegraphed
   everything.

**Roster and build order** (the owner may reorder):

| # | Character | Archetype it nods to | Subsystem | Milestone |
|---|---|---|---|---|
| 0 | **The Fighter** (starter, original) | — | Momentum combos | M1–M4 |
| 1 | **Taro Sunwu, The Ascendant** | A cheerful, buff, always-hungry martial artist with a monkey tail who fires energy blasts and powers up into new forms | Ki meter, charged beams, transformation forms | M10 |
| 2 | **Hank Boxley, The Contestant** | A sarcastic everyman dumped into a televised death dungeon, wearing a leather jacket and boxer shorts | Hype (audience) meter, sponsor crates, improvised weapons, bombs and traps | M11 |
| 3 | **Rami Sunada, The Duelist** | A lanky, Egyptian-themed anime kid who settles everything with a trading card game and wears a ridiculous necklace | A full card game inside the fight: deck, summoned guardians, spells and face-down traps | M12 |
| 4 | **The Rogue** (dice) | *To be chosen by the owner* | Fortune dice, shown before you choose | M13 |

### 9.4 Rami Sunada, The Duelist: **a card game inside the fight**

*"Believe in your deck, and your deck believes in you. Probably."*

**Look:** very tall, very lanky, slightly stooped teenager; a school blazer worn open over an Egyptian-print hoodie
(lapis blue and gold zigzags); sandals; a towering sand-colored pompadour. **The necklace:** a comically huge golden
**scarab beetle** pendant, nearly the size of his head, on a heavy chain. He has to hold it up with both hands to draw
dramatically, and it clonks against his knees when he moves. He narrates every play with total sincerity.
Low-poly version: extra-long thin limb prisms with a stoop, a tall wedge-shaped pompadour, a big gold scarab
(a flattened gold ball with two wing plates) on the chest, and a fan of card quads in one hand.

**Body:** physically weak. HP 22, guard 4. His own strikes are feeble (**Deck Slap**: Jab with 1 damage). He wins through
cards. Core moves (Hold, Step, Guard) stay available, so he is never stuck.

**Resources**
- **Deck:** starting deck of 20 cards; minimum 15. **Hand:** draw 5 at battle start, then 1 card for every 4 ticks that
  pass (maximum hand 7). The **top card of the deck is always face up**, so you know your next draw. Deck order is seeded.
- **Ankh points** (the card resource): +1 for every 2 ticks that pass, carry over, maximum 8. Each card costs 0–6 Ankhs.
- Playing a card is a **move**: Rami does a "draw and slam" casting animation with its own startup/active/recovery
  (usually 2/1/2), so card play still lives on the tick timeline and is previewed like any move.

**Card types**
- **Guardian cards (summons).** Place a guardian creature on an empty cell within 2 cells in front of Rami. Guardians are
  board **entities** (Section 9.8): they occupy their cell, block enemy movement, and have **Power** (damage) and
  **Toughness** (HP). Each guardian card has a fixed **role** printed on it (there are no player-toggled positions):
  - *Striker*: attacks the enemy on its own schedule when in range (the schedule is shown on the timeline).
  - *Bulwark*: never attacks; enemy attacks and projectiles that pass through its cell hit it instead of Rami.
  - *Totem*: doesn't attack or block; gives a passive aura while it stands (for example +1 Ankh every 4 ticks, or +1
    damage to Rami's spells).
  - **Command:** once per decision, Rami may spend 1 Ankh to make one guardian act right now, outside its schedule
    (a Striker strikes, a Bulwark steps 1 cell, a Totem pulses its aura).
  Guardians last until destroyed or until the fight ends. Maximum 3 on the board. **Bigger guardians need an Offering:**
  remove 1 or 2 of your guardians from the board to play them. (Summoning by sacrifice is a common trading-card-game idea,
  so the owner chose to keep it; everything else about the card game is our own.)
- **Spell cards.** Immediate effects performed by Rami: projectiles, pushes, healing, card draw, Ankh gain, swapping
  places with a guardian.
- **Snare cards (face-down traps).** Set on a cell, shown to the player with a face-down card icon. They trigger when the
  enemy enters the cell, or attacks into it. The enemy AI walks into snares unless it has the `wary` trait (some elites
  and bosses do; this is shown on their intent panel). Triggered effects are fully previewed.
- **The Scarab Stirs** (once per fight): if your hand is empty at a decision point, the giant scarab necklace wakes up,
  clicks its mandibles, and lets you search your deck for any one card. A golden glow and a dramatic banner.

**Starter card ideas (all original):** *Dune Jackal* (1 Ankh, a Striker, Power 2 / Toughness 3), *Sandstone Sentinel*
(3 Ankhs, a Bulwark, Toughness 8), *The Great Sun Beetle* (6 Ankhs + Offering of 2: a Striker, 6 / 12, its strike
hits 2 cells), *Obelisk of Plenty* (2 Ankhs, a Totem: +1 Ankh every 4 ticks), *Sunbeam Lance* (spell: projectile, speed 3, 4 damage), *Shifting Sands* (spell: push the enemy 2 cells),
*Pharaoh's Gambit* (spell: draw 2 cards), *Quicksand Snare* (snare: the enemy is rooted 3 ticks), *Mummy's Wrap* (snare:
the enemy's next strike is cancelled), *Tomb Echo* (spell: return a destroyed guardian to your hand).

**Runs:** card rewards replace move rewards (choose 1 of 3 cards). **Booster Packs** in shops (60 gold): open a pack
of 5 and keep 2. Rest nodes can remove a card. **At the Hearth:** unlock new cards into his pool; start-of-run deck
choices (an aggressive deck, a defensive deck).

**HUD:** the hand of cards replaces the move bar, the Ankh gems and draw/discard counts, the face-up top card, a role
icon and schedule above each guardian, and a Command button. Card text uses the same tooltip system as moves.

### 9.5 Taro Sunwu, The Ascendant: **energy, charging and forms**

*"Whoa, you hit HARD! Again! Again! …Wait, is that a sandwich?"*

**Look:** huge, muscular, cheerful, wide-eyed; a sleeveless training gi in **teal and gold** with a rope belt, wristbands,
bare feet, wild black hair, and a **long monkey tail** that waves when he's happy. Always hungry. His name nods to the
ancient Monkey King legend. Low-poly version: thicker limb prisms and broad shoulders, a spiky
cluster of black cones for hair, a curling tail made of a short chain of prisms, and an aura of dithered, see-through
shells around the body that grow with Ki. Forms change his markings (texture), eyes, skin color and aura, never his hair.

**Body:** HP 34, guard 6. Strong, straightforward martial-arts strikes (rapid punches, a rising kick, a tail sweep).

**Ki meter (0–10)**
- +1 for every 3 ticks that pass, +1 for each clean hit he lands.
- **Power Up** (replaces Hold for him): stand and yell. +2 Ki per tick held (1–3 ticks), but he **takes +50% damage**
  (rounded down, minimum +1) from anything that hits him while powering up, and can't Guard on the tick after. The aura
  grows as Ki fills. The classic "charging while the enemy watches" moment, made into a perfect-information gamble.

**Energy moves**
- **Ki Pellet:** 1 Ki, projectile, speed 3, 2 damage. Spammable poke.
- **Dawnbreaker Wave:** a chargeable beam. Param: charge time 2–6 ticks (that's its startup). When it fires, it hits **every
  cell in a line** in front of him on one tick. Damage = 2 × charge ticks. Costs 4 Ki. The whole line is telegraphed in the
  preview, and the enemy AI sees the charge too (some enemies will rush or jump it).
- **Flash Step:** 2 Ki, teleport to the cell behind the enemy (crosses over; startup 2, 1 tick invulnerable).

**Forms (the upgrade path):** transforming is a move (startup 3, invulnerable during it, so the hilariously long
transformation can't be interrupted). Each form costs Ki to enter and **drains Ki as ticks pass**. When Ki hits
0 he **reverts** and is **Exhausted** for 1 turn (stamina 0, guard −2). Forms are unlocked **permanently at the Hearth**
(Shrine of Masks) and can then be used in any run:

| Form | Unlock (Embers) | Enter / Drain | Look | Effect |
|---|---|---|---|---|
| Base | — | — | No aura | Normal |
| **Kindled** | 40 | 4 Ki / 1 per 3 ticks | Glowing orange tattoo-like markings spread across his arms; ember sparks drift off him | +1 damage on all hits; Ki Pellet becomes speed 4 |
| **Tempest** | 90 | 6 Ki / 1 per 2 ticks | A swirling storm-cloud aura around his body; his eyes glow white; his tail crackles with static | All moves −1 startup (minimum 1); unlocks **Thunder Palm** (guard-crushing strike) |
| **Ascended** | 160 | 8 Ki / 1 per tick | His skin turns pale like carved stone with glowing gold cracks; he floats slightly off the ground | +2 damage, armor 1 on all strikes; Dawnbreaker Wave hits twice |

**His hair never changes in any form** (it stays wild and black). Famous anime transformations are mostly about hair color
and hair shape, so the forms here change his markings, aura shape, eyes and skin instead.

**Tail:** **Tail Sweep** (low, range 1–2, also hits the cell behind him). His weakness: **enemy grabs deal +2 stun** to him
(they grab the tail). A Hearth upgrade, **Tail Training** (30 Embers), removes the weakness.

**Runs:** Rest nodes heal him +10% more (he eats everything at camp). Rewards offer his moves plus Ki-related charms.

**HUD:** the Ki bar with form threshold marks, the current form badge, and an Exhausted warning when a revert is coming
(the preview shows the exact tick Ki will run out).

### 9.6 Hank Boxley, The Contestant: **play to the crowd, open the crates, blow things up**

*"Great. Fantastic. I'm on TV in my underwear and a goblin is trying to eat my shoes."*

**Look:** an ordinary, unshaven guy in his thirties; a battered **leather jacket**, **boxer shorts** with a loud cartoon
hot-dog print, untied work boots, no pants, and a permanently exasperated expression. A small **floating camera orb**
follows him everywhere (it represents the audience; it doesn't fight or talk). No animal companion. Low-poly version:
a boxy jacket with a popped collar, boxer shorts with a tiny hot-dog texture, chunky boots, and the camera orb (a small
ball with a glowing lens) bobbing above.

**Body:** HP 30, guard 6. A dirty street brawler: big **kicks** are his best moves (*Steel-Toe Punt*, *Dropkick*,
*Curb Stomp*, which is `otg`), plus clumsy punches.

**Hype meter (the audience, 0–20)**
- Gains: landing a move you haven't used yet this fight (+2), wall splats (+3), knockdowns (+2), bombs hitting the enemy
  (+3), **Taunt** (core move for him: +3 Hype, leaves him wide open for 3 ticks).
- Losses: using the same move twice in a row (−2), blocking more than twice in a row (−2, "BORING!").
- The camera orb glows brighter as Hype rises, and fake chat-bubble reactions pop up from the edge of the screen.

**Sponsor Crates:** when Hype crosses 5, 10 and 15, a sponsor crate is **announced**: its **landing cell and contents
are shown immediately** (perfect information) and it drops 4 ticks later (with a countdown), damaging anyone standing under it.
Walk onto it to open it. Contents are one-use items, for example: an improvised weapon (*Frying Pan*, *Toilet Seat*,
*Stop Sign*, *Rubber Chicken*), each adding a temporary move with durability; a *Health Potion (Expired)*; a *Bag of
Firecrackers*; an *Ominous Button*. The enemy can smash an unopened crate on its cell (it's an entity, Section 9.8).

**Explosives and traps** (his loadout moves):
- **Lit Bomb:** place a bomb on an adjacent cell with a 3-tick fuse (the countdown is shown); it hits the bomb's cell and
  both neighbors, **hurting anyone, including Hank**.
- **Punt:** kick an adjacent bomb or crate 2–4 cells (param). The core trick: set it, then kick it at the enemy.
- **Tripwire:** a hidden-to-the-enemy trap on a cell; the enemy trips (knockdown) when it walks over.

**Achievements:** silly in-fight achievements grant bonus gold, for example *"Wall Pancake"* (wall splat with a crate),
*"Bombs Away"* (3 bomb hits in one fight), *"Fashion Victim"* (win while at 1 HP). Each fires once per run with a loud
banner. The list is visible in his Chronicle page.

**Runs and Hearth:** shops have a **Sponsor Offers** shelf (crate contents for sale). At the Hearth, **Sponsor Deals**
upgrades raise the quality of crate contents and add a fourth crate threshold.

**HUD:** the Hype bar with crate thresholds, the next crate's contents preview, the equipped improvised weapon with
durability pips, and the achievement tracker.

### 9.7 The Rogue: **dice, with chance shown up front** (reference to be chosen)

*Owner decision pending:* which fictional fighter this dice class nods to. Possible archetypes: a lucky gambler gunslinger,
a dice-obsessed tabletop gamer who thinks the fight is a campaign, a cursed fortune-teller. Until chosen, keep the
mechanics below with neutral naming and don't build the art.

- The Rogue has **2 Fortune Dice (d6)**, always shown face up. A die is **rerolled only after a move uses it** (when that
  move finishes); unused dice keep their faces. So the values are always **known before choosing**, perfect
  information holds, and you can't farm new rolls by waiting. Chance shapes your options, not your outcomes.
- Rogue moves have **dice slots**, for example *Loaded Stab: damage = the higher die*, *Snake Eyes Feint: only usable if a
  die shows 1; becomes unblockable*, *Gambler's Dash: move as many cells as the lower die*.
- **Reroll:** spend 1 stamina to reroll one die (the new roll is shown before you commit).
- Charms and upgrades for the class add dice faces, set dice, or extra dice.
- HUD: a dice tray beside the move bar; previews show the exact effect of the current dice.

### 9.8 Engine features the homage classes need (build them generically)

These characters need some engine features the Fighter doesn't. Build each as a **general, data-driven feature**, never
as a special case for one class, and include all of them in previews, telegraphs, save files and tests.

| Feature | Used by | Requirements |
|---|---|---|
| **Board entities** (`state.entities[]`) | Duelist guardians, Contestant crates and bombs, future summons | `{id, ownerId, kind, pos, hp, blocksMovement, blocksAttacks, schedule, data}`. Entities take hits, can be destroyed, can act on a schedule shown on the timeline, and can be targeted by enemy AI rules (new condition `entityInRange`). Projectiles and hazards may be refactored into this system. |
| **Player-owned hazards and traps** | Contestant bombs and tripwires, Duelist snares | Hazards gain an `ownerId` and a `harms: 'all' \| 'enemies'` field. Enemy AI ignores hidden traps unless it has the `wary` trait. |
| **Class resources** | Ki, Hype, Ankhs, dice | Stored in `fighter.classData`; gained and spent through class hooks; shown in the HUD and in preview delta chips. |
| **Chargeable moves** | Dawnbreaker Wave | A param that sets the startup length, with damage derived from it in the move data. |
| **Forms** | Ascendant | A form = a set of move replacements, stat modifiers and an upkeep cost per tick (for example 1 Ki per 3 ticks), applied through `modifyMove`. Reverting is automatic and previewed. |
| **Hand and deck** | Duelist | Seeded order, a visible top card, draw/discard/exile piles. Saved mid-battle. |
| **Line attacks** | Dawnbreaker Wave, Ember Wyrm breath | A hit whose range is "every cell from 1 to the wall", resolved on a single tick. |
| **Per-run and per-fight event counters** | Achievements, Hype, The Scarab Stirs | Generic counters fed by battle events (hit, splat, knockdown, move used). |

Add hooks to the `ClassModule` interface as needed (for example `onBattleEvent(state, event)` and `entityDefs`), and
document each new hook here. The rule from 9.1 still holds: battle code never checks for a specific class id.

### 9.9 Future homage candidates (not scheduled)

Ideas in the same spirit, to be picked by the owner: a stoic wandering swordsman who only strikes once (all-in counter
attacks), a magical girl whose transformation sequence is a full turn of invulnerability, a mech pilot fighting from a
slow armored suit that can be destroyed, a ninja who leaves shadow clones (decoy entities). Each must follow the homage
rules in 9.3.

---

## 10. Art direction: pseudo-PlayStation 1

### 10.1 Mood and style

The game looks like a **mid-90s PlayStation 1 game set in an 80s fantasy world**: low-poly jointed fighters on small
low-poly stages, rendered at a low resolution and scaled up with chunky pixels, with the period's tell-tale flaws done on
purpose: vertices that snap and wobble, textures that warp across big polygons, flat shading, distance fog, and colors
crushed to 15 bits with ordered dithering. The world keeps the 80s fantasy mood: burning sunsets, purple mountains, teal
shadows, horned helmets, capes and chrome-gold titles.

**Everything is drawn in code, except the character faces (10.4a).** Models are built from primitive shapes, and textures are small
images painted by code at boot. `assets/` holds only fonts (and, later, generated audio if needed).

**Readability beats authenticity.** Perfect information (Section 2) comes first. Anything the player needs to read
(danger cells, tick numbers, height icons, the timeline, damage numbers, text) is drawn crisply on top of the low-res
scene, never warped, dithered or fogged. The PS1 effects apply only to the world.

The style is a genre reference to the look of that era in general. Don't copy any specific game's models, stages, UI or
textures (Section 0).

### 10.2 Palette (CSS variables in `style.css`; mirrored in `render/canvas.js`)

| Name | Hex | Use |
|---|---|---|
| Night Violet | `#1b0f2e` | Deepest background, UI windows, fog at night |
| Dusk Purple | `#3d1f5c` | Distant mountains, window gradients |
| Wizard Teal | `#1f6f78` | Cool shadows, the player's ghost tint |
| Sunset Magenta | `#c2306e` | Sky gradient middle, fog at dusk |
| Ember Orange | `#f0803c` | Sky horizon, key light |
| Molten Gold | `#f5c542` | Titles, selected items, cursor, currency |
| Bone | `#efe3c8` | Text, the fighters' base color |
| Blood Red | `#b3202a` | Danger cells, the enemy's ghost tint, damage |
| Moss | `#5f8a3a` | Healing, positive deltas |

Models and textures may use darker and lighter shades of these colors; after 15-bit quantization they will shift
slightly, which is part of the look.

### 10.3 The low-poly renderer (`render/gfx3d.js`, `render/screen.js`, `render/meshes.js`, `render/textures.js`)

A small homemade software renderer on top of **Canvas 2D**. No WebGL, no libraries.

- **Low-res frame buffer.** The world is drawn into an offscreen canvas of **480×270** (`LOW_RES` in `render/canvas.js`;
  a tuning constant), then scaled ×2 to the 960×540 logical arena with image smoothing turned off.
- **Fixed side camera.** A perspective camera looks at the fighting line from the side, slightly above it (about 8°
  down, field of view about 40°). The 12 cells lie along the x axis on the ground plane (z = 0 is the fighting line). One
  function, `projectCell(cell)`, gives each cell's screen quad; the world drawing and the crisp overlays both use it, so
  they always line up. Zoom and camera moves are limited to the resolve animation (a small push-in on big hits) and are
  turned off by "reduce motion".
- **Vertex snapping.** Projected vertices are rounded to whole low-res pixels. This is what makes edges shimmer and
  models wobble as they move.
- **Painter's algorithm, no depth buffer.** Triangles are sorted back to front by average depth (an "ordering table"),
  so the occasional sorting glitch at a joint is acceptable. Back faces are culled.
- **Flat shading.** One directional key light (Ember Orange tint), one ambient term (Dusk Purple tint) and one rim light
  from behind the camera so fighters separate from the background. One color per triangle.
- **Affine texture mapping.** Textured triangles are drawn with `setTransform` + clip + `drawImage`, which is affine by
  nature: textures warp on large polygons, just like the real thing. Ground and wall quads are subdivided a little to
  keep the warp charming rather than confusing.
- **Distance fog.** Triangles fade toward the act's fog color with depth.
- **15-bit color and dithering.** After the world is drawn, the frame is quantized to 5 bits per channel with a 4×4
  ordered (Bayer) dither, on the low-res `ImageData`.
- **Semi-transparency** (ghosts, auras, fog banks) uses a 50% screen-door dither pattern rather than smooth alpha.
- **Textures** are tiny (16×16 to 64×64) and painted by code at boot from the palette: grass, packed earth, stone,
  bark, wood, cloth, parchment, metal. Nearest-neighbor only. Texture generation that needs variety uses the seeded RNG
  from `core/rng.js` with a fixed seed, so it is identical every load.
- **Pure where possible.** The math in `gfx3d.js` (matrices, projection, snapping, sorting, lighting, quantization and
  dithering) works on plain arrays and never touches the DOM, so Node tests can check it (Section 13). Only the final
  canvas calls live in `screen.js`.
- **Static scenery is cached:** the stage behind the fighters is rendered once per battle into its own low-res buffer
  and reused every frame, unless the camera moves.
- **Budget:** about 350 triangles per fighter and 2,000 for a stage; 60 fps on an ordinary laptop.

### 10.4 Fighters: low-poly jointed figures (`render/skeleton.js`, `render/poses.js`, `render/fighterDraw.js`)

- **The skeleton:** head, neck, shoulders, elbows, hands, pelvis, knees, feet, plus a **weapon** attached to the leading
  hand. A **pose** is a set of joint angles (mostly in the side plane, with a little depth so limbs don't overlap
  exactly). Each move has keyframe poses for **windup** (startup), **strike** (active) and **recover** (recovery); the
  renderer interpolates by `phaseTick / phaseLength` with ease-in-out. Generic poses: idle (a gentle breathing bob),
  guard-stand, guard-crouch, hitstun, blockstun, knockdown, airborne and KO.
- **The body is a set of separate rigid parts, like early PS1 models:** each bone is a thin low-poly prism (4 to 6
  sides), the head is a low-poly ball (about 20 faces), and the joints aren't welded, so small gaps and overlaps at the
  elbows and knees are part of the charm. That keeps the "stick" in Stick and Poke.
- **Accessories show identity** (each is a few primitive meshes attached to a bone, with a small texture or flat color):
  the Fighter has a headband with two trailing tails and a long staff; the Goblin has big ears and a dagger; the Skeleton
  has visible ribs and a pike; the Troll is scaled 1.4× and hunched with a club; the Brigand has a cape and saber; the
  Warden has horns and a double axe. Capes and tails are short chains of quads that swing with the pose.
- **Ghost style:** the same model drawn with the 50% screen-door dither, tinted (teal for the player, red for the enemy),
  plus a crisp 1 px dashed outline in the overlay layer so ghosts stay readable on any stage.
- **Scale:** one cell is about 70 px wide in the 960×540 arena; a standing figure is about 120 px tall.
- An enemy's `look` (6.2) lists its colors, accessory meshes, weapon and scale. Homage characters describe their models
  in their own sections (9.4–9.6).

### 10.4a Character style addendum: crude action figures with photo faces (owner-approved 2026-12-09)

Applies to **characters and their portraits only**. Stages, the title world, the Hearth, the map and menus keep the PS1
look of 10.3. A character is a crude late-90s model with a real person's face pasted on, drawn clean on top of the world.

- **Face:** a photo wrapped flat onto a flat plane on the head, shrunk to **48×48** and enlarged with **no smoothing**,
  so the pixels are hard squares. Eyes, teeth and mouth stay readable but blocky. The face is a flat texture, with no
  modeled features. Expressions come only from the face photo.
- **Head and hair:** a faceted low-poly head (visible polygon edges). Hair is a few big flat planes in one solid color,
  with no strands. The head is turned about 55° toward the camera so the face reads from the side-on battle view.
- **Body:** simple low-poly shapes in solid flat colors (a teal shirt, a lab coat, a dark green jacket), no fabric
  detail. Hands are mitten-like boxes. Poses are stiff and toy-like; expressions are not animated.
- **Rendering:** the model is crude but the render is clean: characters are drawn in a **separate full-resolution
  layer** (`LowResScreen` with `clean: true`) over the chunky world: smooth edges, **no vertex snapping, no jitter, no
  dither**, soft even studio lighting (`CLEAN_LIGHT`: high ambient, gentle key, no rim) and a faint soft ground shadow.
  The ghost style (10.4) still applies in battle.
- **Props** are as low-poly as characters, but may carry a more detailed texture (a parchment map, a screen).
- **Photos:** only photos the owner owns or has rights to. Drop `<id>.png` in `assets/faces/` and list the id in
  `src/data/faces.js`; the game shrinks it at load. Until then a **placeholder face painted by code** is used
  (`paintFace` in `render/textures.js`), so nothing is ever missing. Never source or pick a real person's face
  automatically. Enemies and homage characters keep original designs (Section 9.3): their faces are the owner's call.
- **Avoid:** high-poly or realistic 3D, smooth or blurry faces, cartoon or anime styling, detailed clothing, dramatic
  lighting. Funny, a bit uncanny and deliberately low-budget.

### 10.5 Stages and scenes (`render/background.js`)

Each act has a small low-poly stage, seen from the fixed battle camera. From back to front:
- **Sky:** a full-screen gradient (Night Violet → Magenta → Ember Orange at the horizon) with soft dithered bands and a
  large flat sun or moon billboard.
- **Distant ridges:** two or three mountain-ridge meshes (shapes generated with the battle seed), in Dusk Purple shades,
  mostly swallowed by fog.
- **Act dressing:** Act 1 *the Wildwood*: cone-and-cylinder pines and a mossy rock; Act 2 *the swamp*: dead trees, a
  leaning ruined tower in green fog and a green moon; Act 3 *the volcano*: a glowing volcano cone and a dark castle built
  from boxes and cones. Stage features (18.6) add cliffs, cracked walls and pits.
- **The ground:** a textured strip with **12 cell tiles**. The tiles and their gold separators are part of the world, but
  their numbers, danger colors and hover highlights are drawn crisply in the overlay layer.
- **Readability:** the scenery is drawn slightly darker and foggier than the fighters (about 25% toward the fog color),
  so fighters, ghosts and danger cells stand out. Check every act with every ghost tint.

**Other scenes reuse the same renderer:**
- **Title screen:** the Fighter, staff in hand and headband tails blowing, stands on a rock outcrop looking toward a
  castle under a huge setting sun. The camera drifts slowly (no drift with "reduce motion"). The "STICK AND POKE" logo
  is chrome-gold styled text in the empty upper third (10.6), and the menu sits in a PS1-style window below.
- **The Hearth:** a low-poly mountain stronghold in side view (8.1). Each building is a small group of meshes. Its
  clickable area is the screen rectangle of its projected meshes, computed by the renderer, not typed in by hand.
  Hovering a building lights it with a gold rim and shows its name in a window. Buildings: Training Yard (fenced yard
  with dummies), Weaponsmith (glowing forge), War Table (striped tent), Shrine of Masks (stone shrine), Quartermaster
  (supply wagon), Chronicle Hall (stone cottage with lit windows), the Begin a Run stairs, and the campfire (class
  select). The DOM bar along the top still has the Ember count and "Begin a Run", so everything works by keyboard.
- **The run map:** a flat parchment texture painted by code (stains and creases from a fixed seed), drawn at low res with
  the same dither. Nodes are small pixel icons; paths are dotted ink lines.
- **Portraits** (`render/portrait.js`): close-up renders of a character's own model (head and shoulders, three-quarter
  view) into a small low-res buffer, framed by a window border. Used for the enemy intent panel, battle intro cards, the
  Chronicle bestiary, class select, the Shrine of Masks and the Ascendant's form badge. No separate portrait art.
- **Charm icons** (`render/icons.js`): 16×16 pixel icons defined in code as rows of palette letters, drawn at an integer
  scale. One per charm, all original. A charm without a custom icon gets a generic gem icon in its rarity color.

### 10.6 Menus and text (`style.css`)

Menus look like **PS1-era RPG windows**, in the game's palette:
- **Windows:** a vertical gradient fill (Dusk Purple at the top to Night Violet at the bottom), a 2 px bevelled border
  (light gold top and left, dark bottom and right), and small square rivets at the corners. Window panels open with a
  quick 3-frame grow (instant with "reduce motion").
- **Cursor:** a small pointing-hand or arrow sprite next to the focused item, bobbing gently. Mouse hover and keyboard
  focus move the same cursor. Selected items turn Molten Gold.
- **Font:** a pixel-style font under the SIL OFL, self-hosted with its license next to it: **Pixelify Sans** (the
  `@fontsource/pixelify-sans` npm package is a convenient source of the file: copy the file and license, don't add a
  dependency). Fallbacks: **VT323**, then `monospace`. Use whole-pixel sizes, and a 1 px dark drop shadow on light text.
- **The logo** "STICK AND POKE" stays in **Cinzel**, chrome-gold, with a vertical gradient and a dark drop shadow. It is
  the only place Cinzel is used.
- **Readable text setting:** Settings → "Readable text" switches all body text to **Alegreya** at a larger size, for
  players who find the pixel font hard to read.
- Buttons are small windows of their own. Numbers (HP, stamina, damage, frame data) use the pixel font with tabular
  digits.

### 10.7 Rules for new art

- New models, textures and icons are built in code from the palette and follow 10.3–10.6. Don't add image files, except
  character face photos under 10.4a.
  If the owner later wants hand-made pixel textures, add a decision record first.
- Homage characters follow homage rule 7: design notes, code comments and data describe the **archetype** only and never
  name the source character or work.
- The painted WebP images used before 2026-12-09 were removed when the style changed (see `docs/DECISIONS.md`). They
  are still in Git history (`git log --diff-filter=D -- assets/art`) but are not part of the game.

---


## 11. Audio (optional, Milestone 9)

Generate simple sounds with WebAudio (no files needed): a short noise burst for hits, a ping for blocks, a rising chime for
parries, and a low thud for knockdowns. Music is out of scope for now. Provide a mute toggle and volume slider; respect a
saved setting.

---

## 12. Saving

- `platform/storage.js` wraps `localStorage` under the key `stick-and-poke/save`. `core/save.js` serializes and migrates.
- Save shape: `{version, meta:{embers, unlocks, upgrades, bestiary, stats, history}, run: RunState|null, settings}`.
- **When to save:** after every node is resolved, after every Hearth purchase, and on settings change. Mid-battle, save at
  each player decision point (the battle state is part of the run), so refreshing the page resumes the battle.
- **Versioning:** `version` is an integer. `migrate(save)` upgrades older versions step by step. Unknown or corrupted saves
  are backed up under `stick-and-poke/save-corrupt-<n>` and the player starts fresh with a notice.
- Settings menu: **Export save** (downloads JSON), **Import save** (file picker, validated), **Delete save** (confirm twice).

---

## 13. Testing requirements

Run with `npm test` (`node --test "tests/**/*.test.js"`). Minimum tests by the end of Milestone 6:

**Engine**
1. Determinism: the same initial state + the same choices → identical frames (deep-equal) across 100 random seeds.
2. **Preview equals reality:** for random states and random legal player choices, `preview()` frames up to its halt tick
   deep-equal the live `runUntilHalt()` frames for the same ticks.
3. Frame data: Jab is active on tick 2, actionable on tick 5; Jab on hit gives +1 and on block ±0, against an opponent who Holds.
4. Height table (4.2): every height × posture combination.
5. Strike beats grab on the same tick; grab vs grab techs to distance 2.
6. Parry nullifies a strike and stuns the attacker 4 ticks; a parry doesn't stop a grab or an `unparryable` move; Riposte
   can't be used twice in a row.
7. Armor absorbs exactly `armor` hits during startup/active and not during recovery.
8. Knockback into a wall → wall splat, once per combo.
9. Combo scaling and hitstun decay match the formulas exactly for hits 1–8.
10. Movement: two fighters stepping into the same cell both stop; a jump crosses over; landing push-out.
11. Guard break at guard ≤ 0, then the guard resets.
12. Simultaneous KO → the player wins (single player); a draw that replays the round (versus).
13. **Fuzz:** 500 full battles per enemy with a random legal player policy — no exceptions, no `cap` halts, every battle ends
    within 200 turns.

**Resource rule**
18. Holding for 1 tick six times in a row gives exactly the same stamina, guard (and, for later classes, Ki, Ankhs,
    cards and dice) as Holding for 6 ticks at once.

**Run and meta**
14. Map generation constraints over 1,000 seeds (7.2).
15. Rewards never offer a locked move or a duplicate in the same choice.
16. Save round-trip: serialize → deserialize → deep-equal; migration from every older version fixture.
17. Embers are banked on both victory and defeat.

**Renderer** (the pure math in `render/gfx3d.js`; no DOM)
19. `projectCell` is monotonic: cell 0 is left of cell 1 … cell 11, all inside the arena, for the battle camera.
20. Vertex snapping returns whole pixels, and the painter's sort orders triangles back to front.
21. 15-bit quantization with the 4×4 dither is deterministic and maps each palette color to the same output every time.

**Browser smoke test** (in CI, using Playwright with the preinstalled Chromium if available; otherwise a documented manual
checklist in `docs/STATUS.md`): load the page, start a run, play a fight to the end with the keyboard, check for no console errors.

---

## 14. Deployment

`.github/workflows/pages.yml`:

- Triggers on pushes to `main` and manual dispatch.
- Job 1, **test**: `actions/checkout`, `actions/setup-node` (Node 22), `npm test`.
- Job 2, **deploy** (needs test): `actions/configure-pages`, `actions/upload-pages-artifact` with `path: .` (exclude `tests/`,
  `docs/` and `.github/` via a staging copy step), `actions/deploy-pages`. Permissions: `pages: write`, `id-token: write`.
- **One-time manual step for the owner:** in the GitHub repo, go to *Settings → Pages → Build and deployment → Source* and
  choose **GitHub Actions**. Note this in `docs/STATUS.md` and in the README.
- A `README.md` with: the game's one-paragraph pitch, the live link, how to run it locally
  (`python3 -m http.server` in the repo root, then open `http://localhost:8000`), and how to run tests.

---

## 15. Milestones (build in order; each ends playable or testable, committed, with STATUS.md updated)

This is a long roadmap (M0–M21). Expect the owner to cut, reorder or change milestones after playing the first fights.
Always follow the latest version of this spec, and stop for owner feedback after each milestone.

### M0 — Scaffold and deploy
- Create the layout from 1.2 (empty modules with `// @ts-check` and a header comment), `index.html` with a canvas and DOM
  root, `style.css` with the palette variables, `package.json`, the workflow, `README.md`, `STATUS.md`, `DECISIONS.md`.
- The title screen shows "STICK AND POKE" in gold over a sunset drawn in code, with a "Begin" button that does nothing yet.
- One passing placeholder test.
- **Done when:** `npm test` passes, the page loads locally with no console errors, the workflow file is valid.
- *Done 2026-12-09. Amended the same day for the PS1 style: the painted images and their loader were removed.*

### M0b — The PS1 renderer and title scene
- `render/canvas.js`, `gfx3d.js`, `screen.js`, `meshes.js`, `textures.js` (10.3); the skeleton and low-poly body parts
  with the Fighter's model and idle pose (10.4).
- The title screen becomes the low-poly scene from 10.5, with the logo and a PS1-style window (10.6) holding the
  "Begin" button. Add the pixel font.
- Tests 19–21 from Section 13.
- **Done when:** the title scene renders at a steady frame rate with no console errors, the PS1 effects (snapping,
  affine warp, fog, 15-bit dither) are visible, "reduce motion" stops the camera drift, and tests 19–21 pass.

### M1 — Headless combat engine
- `rng.js`, `battleState.js`, `sim.js`, `rules.js`, `moves.js`, `preview.js`, plus `moves.core.js` and the Fighter
  starting loadout and the Goblin in data.
- Implement 4.1–4.5 and 4.8 fully (projectiles and hazards may wait for M4).
- **Build in the early-architecture requirements from 18.0 now** (controllers, stage object, choice log, state hash).
- Tests 1–12 from Section 13.
- **Done when:** all of them pass. No rendering in this milestone.

### M2 — Battle screen with ghost previews (against a training dummy)
- The Act 1 stage (10.5), the training dummy's model, poses for the Fighter's 6 starting moves and the generic poses,
  ghosts, danger cells and the crisp overlay layer, the timeline strip, the move bar with params, the summary line,
  commit, the resolve animation, all in PS1-style windows.
- The enemy is a **training dummy** (HP 99) with a scripted cycle: Hold → Poke → Shin Rake → Collar Grab.
- **Done when:** you can play the dummy with mouse and keyboard; hovering each move shows the correct ghost; scrubbing works;
  the timeline matches the frames.

### M3 — Real enemies, intent telegraphs, complete battles
- `ai.js` and `turn.js`; the intent panel; KO and win/lose screens; the three Act 1 commons; the **Fight Reel** replay (Section 19).
- **Tutorial, built once:** a minimal puzzle runner (`core/puzzle.js` with the schema from 18.2: fixed setup, scripted
  enemy, goal check, undo) and the 6 *First Steps* puzzles from 18.2. A new save is offered the tutorial before its first
  fight, and it can be skipped. Each step highlights the relevant UI (read the intent → hover a move → read the ghost →
  commit). M15 later adds the rest of Puzzle Mode on top of this runner.
- **Done when:** you can beat or lose to each Act 1 common; AI tests from 6.5 pass; the fuzz test (13) passes for these enemies.

### M4 — Full Fighter kit and mechanics
- All Fighter reward-pool moves, all tags from 4.6, projectiles (4.7), the Brigand Captain elite, the Horned Warden boss
  with phases, and move upgrades.
- **Done when:** every move has a pose set, a tooltip and at least one engine test for its special tag; the boss is beatable.

### M5 — The run
- `run.js`: map generation and the map screen; Fight, Elite, Rest, Shop, Event and Treasure nodes; rewards; gold; charms
  (at least 12 implemented via hooks); 8 events; the loadout editor at Rests; run victory and defeat screens. Act 1 only.
- **Done when:** a full Act 1 run can be played start to finish; tests 14–15 pass.

### M6 — The Hearth and saving
- `meta.js`, `save.js`, `storage.js`; the Hearth scene and all buildings from 8.3; Embers; the starting-loadout editor; the
  Chronicle bestiary; save/resume including mid-battle; settings (animation speed, reduce motion, volume placeholder,
  export/import/delete save).
- **Done when:** closing the tab and reopening resumes exactly; tests 16–17 pass; the full loop of Hearth → run → defeat →
  Hearth upgrades → new run works.

### M7 — Acts 2 and 3
- Hazard cells; the Act 2 and Act 3 enemies, elites and bosses from 6.4 with full numbers; the Act 2 and Act 3 stages; the
  remaining charms (16+ total); a run victory after the Ember Wyrm.
- **Done when:** a full 3-act run is winnable by a skilled player; the fuzz test passes for every enemy.

### M8 — Balance pass
- Add a headless **balance harness** script (`tests/tools/simulate.js`, not part of `npm test`) that plays N runs with a
  simple greedy policy using `preview()` to pick the best outcome each turn, and reports the win rate per act, average HP
  lost per enemy, and the most- and least-picked moves. Use it to tune `data/` so the greedy bot wins Act 1 ~70% of the
  time but rarely beats Act 3 without Hearth upgrades.
- **Tune the Ember economy.** As written, a failed Act 1 run earns about 10–20 Embers while the Hearth costs well over
  1,000 in total. Targets: the first homage character unlockable after about 5–8 runs, the core Hearth upgrades (Training
  Yard, War Table) done in about 25–35 runs. Adjust Ember rewards and costs in `data/` to hit these, and report the
  harness's estimate of Embers per run.
- Record the results in `docs/STATUS.md`.

### M9 — Juice, accessibility and polish
- Hit-stop, shake, particles, callouts, WebAudio sounds, settings for them; a pass over every model's detail and
  textures; the "Readable text" setting; a color-blind-safe check of every telegraph;
  full keyboard play; focus outlines; a basic touch layout (move bar wraps; tap to preview, tap again to commit); a loading
  state; a credits screen listing font licenses.

### M10 — The Ascendant (homage character 1)
- Class resources, chargeable moves, line attacks and forms (9.8); Ki HUD; at least 12 Ascendant moves; the three forms with
  Hearth unlocks; Tail Training; unlock at the Shrine. Tests: form upkeep and revert are previewed exactly; a charged beam's
  line is telegraphed and resolved on one tick.

### M11 — The Contestant (homage character 2)
- Board entities and player-owned hazards (9.8); the Hype meter; sponsor crates with announced contents; at least 8
  improvised weapons; bombs, Punt and Tripwire; achievements; Sponsor Offers in shops; Sponsor Deals at the Hearth.
  Tests: a bomb hurts both sides; a crate's landing and contents are identical in preview and resolution.

### M12 — The Duelist (homage character 3)
- Hand and deck (9.8); guardians as entities with roles and Command; Offerings; snares and the `wary` trait; The Scarab Stirs; at
  least 30 cards; card rewards, Booster Packs and deck editing in runs; starting deck choices at the Hearth. Tests:
  draw/discard determinism, guardian schedules in previews, snare triggers, and the Ankh/draw rates are tick-based.

### M13 — The Rogue
- Only after the owner chooses its reference (9.7). Dice tray HUD; at least 14 moves; dice charms. Preview, perfect-
  information and determinism tests extended to cover dice.

Before each homage milestone, re-read the homage rules in 9.3 and run the checklist in Section 16.

---

## 16. Definition of "good" for each fight (design checklist for new enemies and moves)

Before adding content, check:

- [ ] Can the player always see what will happen until the next decision? (No hidden rolls, no unshown reactions.)
- [ ] Does every enemy intent have **at least two** reasonable answers from the starting loadout? (Block and avoid count.)
- [ ] Does the enemy teach one clear lesson, written in its data as `lesson`?
- [ ] Is there a way to win without taking damage, even if it's hard?
- [ ] Do the danger cells, tick numbers and height icons describe the move fully?
- [ ] Is every name and visual original?
- [ ] For homage characters: does it pass every homage rule in 9.3 (original name, 3+ design differences, no logos,
      catchphrases, attack or card names, companions or copied rules, and the source never named in game)?

---

## 17. Glossary

| Term | Meaning |
|---|---|
| Tick | The smallest unit of game time. |
| Startup / Active / Recovery | The phases of a move: before it can hit, when it can hit, and after it can hit. |
| Hitstun / Blockstun | Ticks a fighter can't act after being hit / after blocking. |
| Advantage | How many ticks earlier you can act than the enemy (+ is good). |
| Intent / Telegraph | The enemy's committed next action, shown before you choose. |
| Ghost preview | A translucent simulation of the outcome of a move you're considering. |
| Horizon | The tick where a preview stops because the enemy must make a new choice. |
| Decision point | A moment when the player is actionable and must choose. |
| Loadout | The moves you bring into a fight (plus the three core moves). |
| Collection | All moves you own in the current run. |
| Embers | Persistent currency, spent at the Hearth. |
| Gold | Run currency, spent at shops; lost when a run ends. |
| Charm | A passive relic that changes rules for the rest of a run. |
| Wall splat | Being knocked into a wall: extra hitstun and damage. |
| OTG | "Off the ground": an attack that can hit a knocked-down fighter. |
| Homage character | An original unlockable character that nods to a famous fiction archetype (Section 9.3). |
| Entity | A non-fighter object on the board: a guardian, crate or bomb (Section 9.8). |
| Stage | The arena for one fight: its width, edge types (wall, cliff, breakable) and features (18.6). |
| Ring-out | Being knocked past a cliff edge: an instant KO. |
| Heat | Optional stacking difficulty levels unlocked after the first win (18.5). |
| Replay | The setup plus every choice; replays a fight exactly (18.3). |
| Fusion | Combining a base move with one trait from a donor move (18.7). |

---

## 18. Extra modes and features (approved by the owner)

The owner approved these eight additions. Build them after the core game unless a milestone says otherwise. Two ideas were
**considered and declined**: assist calls (calling another character in mid-fight) and a cosmetic shop. Don't add them.

### 18.0 Early-architecture requirements (build these into M1–M5 so nothing needs rewriting later)

| Requirement | Why | When |
|---|---|---|
| Each fighter has `controller: 'human' \| 'ai'`. Halting rules (4.5) are written in terms of controllers: the sim halts when any **human**-controlled fighter becomes actionable; AI-controlled fighters with nothing queued ask their AI (live) or mark a horizon (preview). | Local Versus has two human fighters. | M1 |
| `state.stage = {id, width, edges: {left, right}, features: []}`. The default stage is width 12 with two `wall` edges. All movement, knockback and hit code reads the stage. | Ring-outs, breakable walls, bridges. | M1 |
| Every committed choice is appended to `state.choiceLog` as `{turn, fighterId, moveId, params}`. | Replays and puzzles. | M1 |
| `core/hash.js`: a stable hash of canonical JSON (sorted keys) for any state. | Replay verification, desync detection, tests. | M1 |
| A battle can be created from a **complete, self-contained setup object** (stage, fighters with loadouts/charms/statuses, enemy, seed), and the run layer only *builds* that object. | Replays, puzzles and versus all start battles without a run. | M3 |
| Map nodes carry a `stageId` and the node-type list is data-driven. | Stage icons on the map; Rival and Forge Altar nodes. | M5 |
| The main menu (title screen) lists modes, with unbuilt ones hidden. | Daily, Puzzles, Versus, Replays. | M6 |

### 18.1 Daily Challenge

- **One fixed run per day, identical for every player.** The seed is `daily-YYYY-MM-DD` using the **UTC** date. The date is
  read in `platform/` and passed into `core/daily.js` (core never reads the clock).
- **Equal footing:** daily runs ignore Hearth upgrades and use base stats. The character is picked by the day's seed from
  all *built* characters (even ones the player hasn't unlocked; they're "on trial" for the day). One **daily modifier** is
  also picked from the Heat list (18.5) and shown up front.
- **One scored attempt per day.** The player can replay it afterward, marked "practice". The result is stored in the save.
  Completing it gives +5 Embers (once per day).
- **Share text**, copied to the clipboard with one button, never containing personal data:
  ```
  Stick and Poke · Daily 2026-12-09
  The Contestant · reached Act 2, floor 5 💀
  ⚔️⭐⚔️👑⚔️🐉 ⚔️⚔️💀
  Damage taken 41 · Turns 87
  ```
  Legend: ⚔️ fight won, ⭐ fight won without taking damage, 👑 elite won, 🐉 boss won, 💀 the fight lost, 🏆 run won.
  A space separates acts.
- The daily screen shows today's character, modifier, a countdown to the next daily (local display only), and your
  streak of days completed.
- No leaderboard (there's no server). If one is wanted later, it would need a backend; record that in DECISIONS.md.

### 18.2 Puzzle Mode (and the new tutorial)

Hand-authored "win this exchange" problems. Perfect information makes every one solvable by thinking.

**Puzzle file schema** (`src/data/puzzles/<chapter>.js`, each exporting an array of plain objects; not `.json`, because
importing JSON files directly isn't reliable across browsers without a build step):
```js
{ id, chapter, order, title,
  text,                    // "The Troll's Club Swing is armored. Win in 2 turns."
  setup,                   // a full battle setup object (18.0): stage, fighters, hp, stamina, guard, positions, loadout
  enemyScript,             // a fixed list of intents, one per enemy decision, so the puzzle never varies
  goal: { type: 'ko' | 'survive' | 'noDamage' | 'advantage' | 'ringOut', turns, value? },
  hint,                    // one gentle hint, revealed on request
  solution }               // a list of player choices that achieves the goal (verified by tests)
```

- **Rules in puzzle mode:** unlimited retries and an **Undo** button (undo the last turn). Stars: ★ solved, ★★ solved
  without the hint, ★★★ solved in the minimum number of turns.
- **Chapters (30 puzzles at launch):** 1 *First Steps* (6, this is the tutorial), 2 *Heights* (4), 3 *Grabs and Parries* (4),
  4 *Armor* (4), 5 *Walls and Ring-outs* (4), 6 *Combos* (4), 7 *Boss Moments* (4). Later, one chapter per homage
  character (for example, Duelist puzzles about guardian roles and Commands).
- **Tutorial:** Chapter 1 *is* the tutorial, and its runner and puzzles are built early, in M3. A new save is offered it
  before its first run. Each step highlights the relevant UI (the intent panel, the ghost, the timeline).
- **Rewards:** first-time ★ gives +2 Embers, and finishing a chapter unlocks one move at the Weaponsmith for free.
- **Tests:** every puzzle's `solution` must achieve its goal. A dev tool `tests/tools/solve.js` brute-forces all choice
  sequences up to the turn limit and reports how many solutions exist; a puzzle with none fails, and a puzzle with "too
  many" solutions is flagged as too easy in the report.
- **Dev puzzle editor:** with `?dev=1` in the URL, a "Save as puzzle" button in any battle exports the current state as a
  puzzle skeleton (JavaScript object text to paste into a chapter file). Hidden from normal players.

### 18.3 Replays and share codes

- **A replay is the setup plus the choices:** `{v, engineVersion, kind: 'battle'|'puzzle'|'daily'|'versus', setup,
  choiceLog, finalHash}`. Because the engine is deterministic, this reproduces the fight exactly.
- **Encoding:** canonical JSON (built in `core/replay.js`) → `CompressionStream('deflate-raw')` → base64url. The
  compression step lives in `platform/codec.js` because `CompressionStream` is a browser feature; `core/` stays runnable
  in Node, and tests use Node's `zlib` for the same step. Share links use the URL **fragment** so
  nothing is sent to a server: `https://jamesdemarre.github.io/Stick-and-Poke/#replay=<code>`. Opening a link goes straight
  to the replay viewer.
- **Verification:** playback recomputes `finalHash`. If `engineVersion` differs or the hash doesn't match, show "This
  replay was made with a different version and may not play back correctly" and continue anyway.
- **Viewer:** play/pause, step one turn, step one tick, speed 0.5×–4×, and at each player decision it shows the enemy intent
  and the ghost of the move that was chosen.
- **Saved locally:** the last 20 fights automatically, plus any the player stars ("Keep replay" on the result screen).
- **Bug reports:** Settings → "Copy debug replay" copies the current or last battle's replay. Saved bug replays go in
  `tests/replays/*.json`, and a test replays each one and checks its stored `finalHash` (a permanent regression suite).
- `engineVersion` is a constant in `core/` that must be increased whenever a change alters simulation results.

### 18.4 The Rival

**Ser Dorian Vale, the Self-Appointed Champion.** An homage to the classic anime **rival archetype**: arrogant, rich,
convinced he's the hero of the story, always one step behind you and furious about it. He follows the homage rules (9.3):
original look and name, no source named. **Look:** a polished silver breastplate, a long crimson cape he keeps adjusting,
a sneer, slicked-back pale hair, a fancy rapier with a jewel in the pommel.

- **Where:** a **Rival node** (crest icon) appears once per act on the map, on an optional branch (never forced). It
  replaces one Elite node. Beating him gives elite rewards plus 8 Embers.
- **He mirrors you:** his kit is his signature moves (*Glorious Thrust*, *Cape Flourish* — a parry that also pushes 1
  cell, *Champion's Riposte*) plus **copies of the 3 moves you used most in your previous run**, taken from the save's
  history. He only copies moves he can use: standard moves from the shared pool (Fighter-style moves and core moves).
  Class-specific actions (cards, Ki moves, crates, dice moves) are replaced by his own signature moves, and his card says
  "He couldn't make sense of your cards, so he'll just stab you." Before the fight, a card shows "He's been studying you: Poke, Vault, Shin Rake."
- **He levels up:** rival level 1–5 is stored in the meta save and goes up by 1 each time you beat him (more HP, upgraded
  moves, one extra counter-rule in his AI aimed at your most-used move). His intents are still fully telegraphed.
- **He remembers:** before and after each fight he says one line picked from data by conditions about the meta history:
  your class, the last result between you, how many times you've beaten him, what killed you last run ("A *goblin*? You
  lost to a *goblin*?"), your heat level, and whether you used a move he taught you to fear. Write at least 40 lines.
- **Rivalry Settled:** beating him at level 5 in Act 3 plays a short epilogue scene (a close-up render of his model + text). He
  grudgingly hands over his legendary move **Vale's Gambit**, which is unlocked for every character from then on.
- **Art needed:** his model and `look` (10.4); his portrait is rendered from it (10.5).

### 18.5 Heat levels (unlocked by your first full victory)

After the first win, a **Heat** selector (0–10) appears at the Begin a Run gate. Each level adds the next modifier, and
all lower ones stay on. Embers earned get **+10% per heat level**. The Chronicle shows the best heat cleared per character.

| Heat | Modifier |
|---|---|
| 1 | Enemies have +15% HP. |
| 2 | Rest nodes heal 20% instead of 30%. |
| 3 | Elites appear more often, and each elite's biggest move gains armor 1. |
| 4 | Shop prices +25%. |
| 5 | Enemy strikes deal +1 damage. |
| 6 | Start each run at 80% HP. |
| 7 | Bosses gain a third phase (each boss defines a `heatPhase` in its data). |
| 8 | Reward screens offer 2 choices instead of 3. |
| 9 | −1 max stamina. |
| 10 | *Champion's Gauntlet*: every normal fight in Act 3 is an elite. |

Heat modifiers are data in `data/heat.js`; each is a set of hooks like charms, so the engine needs nothing new.

### 18.6 Interactive stages and ring-outs

Each battle happens on a **stage** (`data/stages.js`). The map shows each fight node's stage icon, so you know before you
choose a path.

**Edge types:**
- `wall`: the default; wall splats as in Section 3.3.
- `cliff`: there's no wall. Knockback that would push a fighter past the last cell is a **RING-OUT** and an instant KO, for
  either side. Bosses are `heavy`: they can only be rung out below 25% HP (shown on their intent panel). The preview shows
  ring-outs in big red letters, and fighters standing on the last cell before a cliff have a warning glow.
- `breakable`: a wall with 3 HP. Each wall splat removes 1. When it breaks, a big crash and the edge becomes a `cliff` for
  the rest of the fight (shown as a crack meter on the wall).

**Stage features:** `pit` cells (a fighter knocked onto one falls: 3 damage, knockdown, placed back on the nearest safe cell),
a narrow `bridge` stage (width 8), and act-specific dressing.

**Launch stages:** Act 1 *Forest Clearing* (walls), *Ravine Ledge* (cliff on the right), *Old Mill* (breakable wall on the
left); Act 2 *Rotten Bridge* (width 8, cliffs on both sides), *Sunken Graveyard* (2 pit cells); Act 3 *Volcano Rim* (cliff
on one side, a lava pit), *Castle Gate* (breakable walls on both sides). Bosses get their own stage.

- **AI:** add conditions `foeNearCliff` and `selfNearCliff`. Most enemies avoid standing next to a cliff; `reckless`
  enemies don't.
- **Charm:** *Grappling Hook*: once per fight, a ring-out leaves you on the last cell at 1 HP instead.
- **Art:** cliff edges, cracked walls and pits are low-poly parts of the stage (10.5); the crack meter is drawn in the
  crisp overlay layer.

### 18.7 Move fusion

Fuse two moves into a hybrid. It's a run-only decision, like other run upgrades.

- **Rule:** choose a **base** move and a **donor** move. The result is the base move plus **one fusion trait** from the
  donor. Each move lists the traits it can donate in `data/fusionTraits.js`, for example: Vault → *airborne approach*,
  Lunge → *2-cell advance*, Shoulder Ram → *armor 1*, Shin Rake → *knockdown*, Hook and Haul → *pull 2*, Riposte →
  *parry window on tick 1*, Pommel Bash → *guard crush*. Each trait lists which move kinds may receive it (no armor on
  grabs, for example), and a move can't receive a trait it already has.
- **Cost of fusing:** both moves are consumed. The fused move costs the base's stamina + 1 and has +1 startup. The fused
  move's name combines `fusionPrefix` of the donor and the base's name, for example "Vaulting Poke" or "Armored Haymaker".
  The upgrade level is the higher of the two.
- **Perfect information:** the fusion screen shows the resulting move's full card and a ghost demo before you confirm.
- **Where:** a new rare map node, **Forge Altar** (weight 4%), and a **Fusion service** in shops (80 gold).
- **Hearth:** at the Weaponsmith, *Fusion Codex* (20 Embers) records every fusion you discover in the Chronicle, and
  discovered fusions can then show up as rare rewards.
- **Homage characters:** the Duelist fuses cards (same trait system, cards donate traits), the Ascendant can fuse energy
  moves, and the Contestant can fuse an improvised weapon into a move permanently.

### 18.8 Local Versus (two players, one computer)

- **Setup:** each player picks a character and a loadout from all unlocked characters (or turn on "everything unlocked"
  for versus), then a stage. Best of 3 rounds.
- **Turn flow:** when **both** fighters are actionable, each picks in secret: Player 1 chooses and confirms, a full-screen
  "Pass to Player 2 — Player 1 look away" card appears, Player 2 chooses, then both resolve at once. When only **one**
  fighter is actionable (because of frame advantage), only that player picks, openly.
- **What stays visible:** both loadouts, frame data, resources and the timeline. What's hidden: only the opponent's pick
  at a simultaneous decision.
- **Preview in versus:** your ghost preview shows your own move against a **"what if" opponent move** that you choose
  from their loadout (default: Hold). This lets players reason through the mind game the same way the single-player
  preview lets them solve puzzles.
- **Engine:** uses the `controller: 'human'` support from 18.0; the opponent's hidden pick is only stored in the state
  after both confirm, so the preview can never leak it.
- **Traps:** in versus, snares and tripwires are shown to the opponent **face down**: they can see that a trap is on a cell,
  but not which one.
- **Not included:** online play (it would need a server), and versus against AI. Record either as a future decision.
- Balance between characters is best-effort; versus is a fun extra, not a competitive mode.

### 18.9 Milestones for these features

Recommended order (each can be pulled forward once its dependencies exist; Replays and Puzzles can follow M6 directly):

- **M14 — Replays and share codes** (18.3). Done when a shared link replays a fight with a matching hash, and the
  `tests/replays/` suite runs in `npm test`.
- **M15 — Puzzle Mode** (18.2). The puzzle menu, stars, hints, rewards, the remaining 24 puzzles, the solver tool and the
  dev editor, on top of the runner and tutorial chapter built in M3.
- **M16 — Daily Challenge** (18.1).
- **M17 — Heat levels** (18.5).
- **M18 — Interactive stages and ring-outs** (18.6). Includes the launch stages and the Puzzle chapter about walls and ring-outs.
- **M19 — The Rival** (18.4).
- **M20 — Move fusion** (18.7).
- **M21 — Local Versus** (18.8).

---

## 19. Fight Reel: replay your whole fight (owner-approved 2026-12-09)

Once a battle is over, the player can **re-watch the whole fight at full speed**, as a cool cut of what just happened.

- **Where:** on the victory and defeat screens, a **"Watch replay"** button (key `R`). It works for every battle (runs,
  practice fights, puzzles) and is available until the screen is left.
- **What plays:** every exchange of the fight back to back, in order, **with no decision pauses**: no intent panel, no
  previews, no timeline. Only the arena, the HP bars and the callouts stay. The reel is the recorded frames of the real
  fight (the same frames the resolve animation played), so it always matches what happened.
- **Full speed, but cinematic:** it plays faster than the normal resolve animation (12 ticks per second, and the player
  can hold `F` for 24). It adds film touches: letterbox bars and a "REPLAY" tag, a quick **camera push-in** toward the
  action on every clean hit, hit-stop and shake as in the resolve animation, a **slow-motion finish** on the KO blow,
  and the callouts ("PARRY!", "WALL SPLAT!"). Nothing in it changes the game state.
- **Controls:** `Space`/`Enter`/`Esc` skip back to the result screen, `R` restarts the reel, `F` speeds it up.
- **Accessibility:** "reduce motion" turns off the push-in, shake, hit-stop and slow motion; the reel then plays plainly
  at full speed.
- **Engine:** the reel is built from the frames of each `runUntilHalt` call during the fight (plus the starting frame),
  kept in memory for the current battle only. Later, the replay codes of 18.3 can rebuild the same reel from a choice log.
- **Tests:** the reel's frames, concatenated, start at the first tick of the fight and end at the KO tick with no gaps
  (each frame's tick is one more than the last).
- **Milestone:** built in **M3**, together with the victory and defeat screens.


## 20. Pulled forward after the first playtest (owner-approved 2026-12-09)

- **Starting loadout is 8 moves** (loadout slots 6 -> 8): Jab, Poke, Shin Rake, Skull Tap, **Riposte** (parry), **Rising Crook**
  (anti-air), Collar Grab, Vault. The parry and the anti-air are there from the first fight.
- **Aerial enemies in Act 1:** the **Carrion Crow** (10 HP). It hovers (airborne Flutter) and dives with an airborne overhead
  (Talon Dive); Rising Crook hits it hard. The Fen Harpy in Act 2 remains.
- **Stat charms (first set):** Deep Satchel (+1 max stamina), Bandolier of Breaths (+2 max stamina), Ember Lantern (start
  fights with full stamina), Troll-Hide Vest (+6 max HP), Iron Gauntlet (+2 max guard). They change starting stats only;
  the event-hook charms of 7.6 come with the run system. Until the run exists, charms are toggled in the practice menu.
