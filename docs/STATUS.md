# Status

## Current milestone

**Restarted 2026-12-09:** the code was wiped (docs and fonts kept) and rebuilt from M0 in Sonnet.
**M0 — Scaffold: done.** **M0b — PS1 renderer and title scene: code and tests done (19–21 pass); not yet checked in a browser** (starting a local server was denied in this session, so frame rate, console errors and the look still need a manual check: run `python3 -m http.server` and open http://localhost:8000). **M1 — Headless combat engine: done** (tests 1–12 and 18 pass, 27 tests in all). Next: M2 (battle screen with ghost previews).

## Done
- **M0:** scaffold, placeholder modules for the whole layout, title screen, tests, Pages workflow (manual deploy).
- **M0b:** `gfx3d.js` (camera, projection, vertex snapping, painter's sort, flat light, fog, affine matrices, 15-bit dither),
  `screen.js`, `meshes.js`, `textures.js`, the skeleton and the Fighter model, the low-poly title scene. Tests 19–21.
- **M1:** `rng`, `battleState`, `sim` (the tick engine), `rules`, `moves`, `preview`, `hash`, data for core moves, the
  Fighter pool and the Goblin. 18.0 hooks are in: controllers, `state.stage`, `choiceLog`, state hash.

## To check by hand (not done in this session)
- **The title scene has never been looked at in a browser** (starting a local server was denied here). Run
  `python3 -m http.server`, open http://localhost:8000 and check: it renders smoothly, no console errors, the PS1 look
  (wobble, warp, fog, dither) is visible, and "reduce motion" stops the camera drift.

## Notes
- Tests: `npm test`. Node is not on PATH on the owner's Mac; Raycast bundles one (see memory note).
- GitHub is paused: commits stay local.
- Not built yet in the engine: projectiles and hazards (M4), `unparryable`/`crossup` are honored, but enemy AI scripts (M3).
