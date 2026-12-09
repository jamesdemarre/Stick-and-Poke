# Stick and Poke

**Stick and Poke** is a single-player, turn-based 2D fighting game that runs in the browser. Each exchange is a small,
fully solvable puzzle: the enemy's next move is telegraphed before you choose, and hovering one of your own moves plays a
ghost preview of exactly what will happen, tick by tick, before you commit. Fights are strung together into roguelite
runs across a branching map. Between runs you return to the Hearth, spend Embers on permanent upgrades, new moves and
new classes, and change your moveset. You start as an original Fighter; every unlockable character is an affectionate
homage to a famous fighter archetype from fiction, each with a completely different way to play. It looks like a
mid-90s PlayStation 1 game set in an 80s fantasy world: low-poly jointed stick fighters, chunky pixels, wobbly vertices
and dithered sunsets, all drawn in code.

**Play it:** https://jamesdemarre.github.io/Stick-and-Poke/ (not published yet; run it locally for now)

Status: early development. See [docs/STATUS.md](docs/STATUS.md) for progress and
[docs/GAME_SPEC.md](docs/GAME_SPEC.md) for the full design.

## Run it locally

There is no build step. Serve the repository root with any static file server:

```bash
python3 -m http.server
```

Then open http://localhost:8000.

## Run the tests

Tests use Node's built-in test runner (Node 22 or later). There are no dependencies to install.

```bash
npm test
```

## Deployment

Every push to `main` runs the tests (`.github/workflows/pages.yml`). Deploying to GitHub Pages is manual for now:
start the workflow from the Actions tab ("Run workflow").

**One-time setup before the first deploy:** the repository must be public (or on a paid plan), and in the GitHub
repository, *Settings → Pages → Build and deployment → Source* must be set to **GitHub Actions**.

## Credits

- Fonts: [Cinzel](assets/fonts/Cinzel-OFL.txt) and [Alegreya](assets/fonts/Alegreya-OFL.txt), both under the SIL Open
  Font License.
- All art is drawn in code; the game ships no image files.
