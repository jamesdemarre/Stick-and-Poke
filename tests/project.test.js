import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, walk, read } from './helpers.js';

test('package.json is ESM with a test script and no dependencies', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.type, 'module');
  assert.match(pkg.scripts.test, /node --test/);
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});

test('every module in the spec layout exists', () => {
  const files = `index.html style.css CLAUDE.md docs/GAME_SPEC.md docs/STATUS.md docs/DECISIONS.md .github/workflows/pages.yml
    src/main.js src/core/rng.js src/core/types.js src/core/battleState.js src/core/sim.js src/core/rules.js src/core/moves.js
    src/core/preview.js src/core/turn.js src/core/ai.js src/core/hash.js src/core/classes/classApi.js src/data/tuning.js
    src/data/moves.fighter.js src/data/moves.core.js src/data/enemies.act1.js src/render/canvas.js src/render/gfx3d.js
    src/render/screen.js src/render/meshes.js src/render/textures.js src/render/skeleton.js src/render/fighterDraw.js
    src/render/background.js src/ui/router.js src/ui/title.js src/platform/storage.js`.split(/\s+/);
  for (const f of files) assert.ok(existsSync(join(ROOT, f)), `missing ${f}`);
});

test('no image files are shipped, except tiny character faces in assets/faces', () => {
  const bad = walk(ROOT).filter((f) => /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i.test(f) && !relative(ROOT, f).startsWith('assets/faces/'));
  assert.deepEqual(bad.map((f) => relative(ROOT, f)), []);
});

test('every font has its license next to it', () => {
  for (const f of walk(join(ROOT, 'assets/fonts')).filter((p) => /\.(ttf|otf|woff2?)$/.test(p))) {
    assert.ok(existsSync(f.replace(/\.\w+$/, '-OFL.txt')), `no license for ${f}`);
  }
});

test('every source file has a @ts-check header', () => {
  for (const f of walk(join(ROOT, 'src')).filter((p) => p.endsWith('.js'))) {
    assert.match(read(relative(ROOT, f)).slice(0, 40), /@ts-check/, relative(ROOT, f));
  }
});

test('src/core and src/data are pure: no DOM, Date or Math.random', () => {
  const banned = /\b(document|window|localStorage|performance)\b|Date\.now|new Date|Math\.random/;
  for (const dir of ['src/core', 'src/data']) {
    for (const f of walk(join(ROOT, dir)).filter((p) => p.endsWith('.js'))) {
      const code = read(relative(ROOT, f)).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      assert.doesNotMatch(code, banned, relative(ROOT, f));
    }
  }
});

test('only relative paths: no absolute URLs or root-relative paths in the site', () => {
  for (const rel of ['index.html', 'style.css']) {
    const text = read(rel);
    assert.doesNotMatch(text, /(src|href)="\/(?!\/)/, rel);
    assert.doesNotMatch(text, /url\(\s*['"]?\//, rel);
    assert.doesNotMatch(text, /https?:\/\//, rel);
  }
});
