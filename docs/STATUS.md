# Status

## Current milestone

**M0 — Scaffold and deploy: done** (2026-12-09). Waiting for owner review before starting M1.

## Done

### M0 — Scaffold and deploy
- `index.html` (stage, arena canvas, screen root, loading screen), `style.css` (palette variables from Section 10.2,
  self-hosted Cinzel and Alegreya, plaque buttons), `package.json` (ES modules, `npm test`, no dependencies).
- `src/main.js` boots: preloads all art behind a loading bar, builds the router, shows the title screen.
- `src/ui/router.js`: one screen at a time, with cleanup.
- `src/render/assets.js`: manifest of all 32 images, `preloadAll()` (never rejects; 8 s cap) and `getImage(id)`, which
  returns `null` for failed, unloaded or unknown images.
- `src/render/canvas.js`: logical size and the palette mirror (the rest is M2).
- `src/ui/title.js`: "STICK AND POKE" as chrome-gold styled text over `title.webp`; a code-drawn sunset if the image is
  missing; a "Begin" button that does nothing yet.
- Placeholder modules for the rest of the layout in Section 1.2 (added the missing `data/tuning.js`,
  `data/puzzles/firstSteps.js`, `platform/storage.js` and `platform/codec.js`).
- `.github/workflows/pages.yml`: tests on Node 22, then deploy to GitHub Pages.
- Tests (`tests/`): every manifest image exists and every art file is listed; `getImage` returns null when not loaded;
  `@ts-check` headers; purity of `src/core` and `src/data`; relative paths only; router behavior; `package.json` shape.

### Checked in the browser (Playwright, Chromium)
- Served under `/Stick-and-Poke/` like GitHub Pages: no console errors, title image and logo render, fonts load.
- With `title.webp` returning 404, and with every image blocked: no page errors, the sunset fallback is drawn.
- Narrow portrait window: the 16:9 stage letterboxes correctly.

## Owner action needed

- In the GitHub repo, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**, or the deploy job
  cannot publish the site. Until then the workflow's test job passes and its deploy job fails at
  `configure-pages` ("Get Pages site failed"). After changing the setting, re-run the workflow (Actions tab →
  "Test and deploy to GitHub Pages" → Run workflow) or push to `main`.
- The repository is **private**. GitHub Pages on a private repository needs a paid GitHub plan, and the published site
  is public either way.

## Next

- **M1 — Headless combat engine** (after owner review of M0).

## Known issues

- None. The optional TypeScript check (Section 1.1) passes with no errors.
