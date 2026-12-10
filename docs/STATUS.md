# Status

## Current milestone

**Restarted 2026-12-09:** the code was wiped (docs and fonts kept) and rebuilt from M0 in Sonnet.
**M0 — Scaffold: done.** **M0b — PS1 renderer and title scene: code and tests done (19–21 pass); not yet checked in a browser** (starting a local server was denied in this session, so frame rate, console errors and the look still need a manual check: run `python3 -m http.server` and open http://localhost:8000). **M1 — Headless combat engine: done** (tests 1–12 and 18 pass, 27 tests in all). **M2 — Battle screen with ghost previews: done** (see below). Next: M3 (real enemies, intent telegraphs, complete battles, tutorial).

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

## Checked in the browser (built-in pane, localhost)
- Title scene renders with no console errors and the Pixelify Sans window font loads. Fixed: oversized near-camera ground
  triangles smeared a yellow band across the bottom (they are now skipped).
- Still to judge by eye: wobble/warp/dither strength, and "reduce motion" stopping the camera drift.

## Notes
- Tests: `npm test`. Node is not on PATH on the owner's Mac; Raycast bundles one (see memory note).
- GitHub is paused: commits stay local.
- Not built yet in the engine: projectiles and hazards (M4), `unparryable`/`crossup` are honored, but enemy AI scripts (M3).
