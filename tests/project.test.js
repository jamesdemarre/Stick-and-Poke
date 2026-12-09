// @ts-check
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRouter } from '../src/ui/router.js';

const root = fileURLToPath(new URL('../', import.meta.url));

/** @param {string} dir @returns {string[]} */
function jsFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return jsFiles(full);
    return name.endsWith('.js') ? [full] : [];
  });
}

test('package.json is an ES module with a test script and no dependencies', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.type, 'module');
  assert.match(pkg.scripts.test, /^node --test /);
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});

test('every source file starts with // @ts-check', () => {
  for (const file of jsFiles(join(root, 'src'))) {
    assert.ok(readFileSync(file, 'utf8').startsWith('// @ts-check'), file);
  }
});

test('src/core and src/data stay pure (no DOM, Math.random, Date, storage)', () => {
  const banned = /\b(document|window|localStorage|sessionStorage|performance|Math\.random|Date)\b/;
  for (const dir of ['src/core', 'src/data']) {
    for (const file of jsFiles(join(root, dir))) {
      // Ignore the header comment; check the code.
      const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      assert.doesNotMatch(code, banned, file);
      assert.doesNotMatch(code, /render\/assets\.js/, `${file} imports render/assets.js`);
    }
  }
});

test('index.html and style.css use only relative paths', () => {
  for (const name of ['index.html', 'style.css']) {
    const text = readFileSync(join(root, name), 'utf8');
    const refs = [...text.matchAll(/(?:src|href)="([^"]+)"|url\(['"]?([^'")]+)/g)].map((m) => m[1] ?? m[2]);
    assert.ok(refs.length > 0, `${name} has no references`);
    for (const ref of refs) assert.match(ref, /^\.\//, `${name}: "${ref}" is not relative`);
  }
});

test('router shows one screen at a time and runs cleanup', () => {
  const calls = /** @type {string[]} */ ([]);
  const fakeRoot = /** @type {HTMLElement} */ (/** @type {unknown} */ ({
    dataset: {},
    replaceChildren() { calls.push('clear'); },
  }));
  const router = createRouter(fakeRoot);
  router.register('a', () => { calls.push('show a'); return () => calls.push('cleanup a'); });
  router.register('b', () => { calls.push('show b'); });
  router.show('a');
  router.show('b');
  assert.deepEqual(calls, ['clear', 'show a', 'cleanup a', 'clear', 'show b']);
  assert.equal(router.current, 'b');
  assert.equal(fakeRoot.dataset.screen, 'b');
  assert.throws(() => router.show('nope'), /Unknown screen/);
});
