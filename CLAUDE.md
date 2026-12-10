# Stick and Poke: agent instructions

A single-player, turn-based 2D fighting game with roguelite runs that plays in the browser and is hosted on GitHub Pages.

- **The full spec is `docs/GAME_SPEC.md`.** Read it before working. Build the milestones in Section 15 (M0, M0b, M1–M13), then Section 18.9 (M14–M21), in order. Section 18.0 lists engine requirements that start in M1.
- Track progress in `docs/STATUS.md` and record design decisions in `docs/DECISIONS.md`.
- Plain JavaScript ES modules, HTML and CSS. No build step and no runtime dependencies. Use JSDoc with `// @ts-check`.
- `src/core/` and `src/data/` are pure: no DOM, no `Math.random`, no `Date`. All randomness goes through the seeded RNG in state.
- The ghost preview must run the same simulation code as the real resolution.
- Use only relative paths, because the site is served from `/Stick-and-Poke/` (capitals matter).
- Run `npm test` (`node --test "tests/**/*.test.js"`) before every commit. Each milestone ends green and committed.
- All names, art and content must be original. Other games are genre references only.
- The look is pseudo-PlayStation 1 (spec Section 10): low-poly models and textures drawn in code by our own Canvas 2D
  renderer. No WebGL. No image files, except the tiny owner-supplied character face photos in `assets/faces/`.
  Characters follow spec 10.4a: crude low-poly action figures with blocky photo faces, drawn clean (no jitter or dither). Telegraphs and text stay crisp and readable.
- The unlockable characters are homages to archetypes from fiction. They must follow the homage rules in spec Section 9.3:
  original names and designs, and the source is never named in the game, in design notes or in code.
