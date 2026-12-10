# Status

## Current milestone

**Restarted 2026-12-09:** the code was wiped (docs and fonts kept) and rebuilt from M0 in Sonnet.
**M0 — Scaffold: done.** **M0b — PS1 renderer and title scene: code and tests done (19–21 pass); not yet checked in a browser** (starting a local server was denied in this session, so frame rate, console errors and the look still need a manual check: run `python3 -m http.server` and open http://localhost:8000). In progress: M1.

## Notes
- Tests: `npm test`. Node is not on PATH on the owner's Mac; see the memory note about Raycast's bundled Node.
- Pixelify Sans is not downloaded yet; the UI falls back to VT323, then monospace (spec 1.1 allows this).
- GitHub is paused: commits stay local.
