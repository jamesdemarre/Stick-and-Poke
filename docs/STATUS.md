# Status

## Current milestone

**M0 — Scaffold and deploy: done** (2026-12-09), then amended the same day for the new **pseudo-PS1 art style**
(see `docs/DECISIONS.md`). Waiting for owner review. Next up is **M0b — the PS1 renderer and title scene**.

## Done

### M0 — Scaffold and deploy
- `index.html` (stage, arena canvas, screen root), `style.css` (palette variables from Section 10.2, self-hosted Cinzel
  and Alegreya, placeholder buttons), `package.json` (ES modules, `npm test`, no dependencies).
- `src/main.js` builds the router and shows the title screen; `src/ui/router.js` shows one screen at a time.
- `src/ui/title.js`: "STICK AND POKE" as chrome-gold styled text over a sunset drawn in code; a "Begin" button that
  does nothing yet. M0b replaces the sunset with the low-poly scene and the button with a PS1-style window.
- `src/render/canvas.js`: logical size, the low-res buffer size and the palette mirror.
- Placeholder modules for the whole layout in Section 1.2, including the new renderer files.
- `.github/workflows/pages.yml`: tests on Node 22 on every push; deploying is manual (see Publishing).
- Tests (`tests/`): every module in the spec layout exists; no image files are shipped; every font has its license;
  `@ts-check` headers; purity of `src/core` and `src/data`; relative paths only; the router; `package.json` shape.

### Amended for the PS1 style
- Removed the 32 painted images, the image loader (`render/assets.js`) and the loading screen.
- Rewrote the spec for the new style (Section 10 and the places listed in `docs/DECISIONS.md`).

### Checked in the browser (Playwright, Chromium)
- Served under `/Stick-and-Poke/` like GitHub Pages: no console errors or warnings, no failed requests, the title and
  fonts render, and the 16:9 stage letterboxes in a narrow window.
- The optional TypeScript check (Section 1.1) passes with no errors.

## Publishing (not live yet, by choice)

- The repository is private and the owner checks each milestone locally. Tests run on every push; deploying only runs
  when started by hand (see `docs/DECISIONS.md`).
- To go live later: make the repository public (GitHub Pages on a private repository needs a paid plan), set
  **Settings → Pages → Build and deployment → Source** to **GitHub Actions**, then run the workflow from the Actions tab.

## Next

- **M0b — The PS1 renderer and title scene** (after owner review of M0), then **M1 — Headless combat engine**.

## Known issues

- None.
