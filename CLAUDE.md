# Stick and Poke: agent instructions

A single-player, turn-based 2D fighting game with roguelite runs that plays in the browser and is hosted on GitHub Pages.

- **The full spec is `docs/GAME_SPEC.md`.** Read it before working. Build the milestones in Section 15, in order.
- Track progress in `docs/STATUS.md` and record design decisions in `docs/DECISIONS.md`.
- Plain JavaScript ES modules, HTML and CSS. No build step and no runtime dependencies. Use JSDoc with `// @ts-check`.
- `src/core/` and `src/data/` are pure: no DOM, no `Math.random`, no `Date`. All randomness goes through the seeded RNG in state.
- The ghost preview must run the same simulation code as the real resolution.
- Use only relative paths, because the site is served from `/stick-and-poke/`.
- Run `npm test` (`node --test tests/`) before every commit. Each milestone ends green and committed.
- All names, art and content must be original. Other games are genre references only.
