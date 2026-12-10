# Stick and Poke

A single-player, turn-based 2D fighting game with roguelite runs, in the browser. Every enemy move is telegraphed, and
hovering one of your own moves plays a ghost preview of the exact result before you commit. It looks like a mid-90s
PlayStation 1 game in an 80s fantasy world, with every model and texture drawn in code.

Live (once published): https://jamesdemarre.github.io/Stick-and-Poke/

## Run it

```
python3 -m http.server
```

then open http://localhost:8000. No build step.

## Test it

```
npm test
```

(`node --test "tests/**/*.test.js"`, Node 22 or newer, no dependencies.)

## Docs

`docs/GAME_SPEC.md` is the full spec, `docs/STATUS.md` the progress, `docs/DECISIONS.md` the decisions.

## Publishing

Deploys are manual while the repo is private: make it public, set Settings → Pages → Source to GitHub Actions, then run
the workflow from the Actions tab.
