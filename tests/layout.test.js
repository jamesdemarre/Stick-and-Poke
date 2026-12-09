// @ts-check
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

/** @param {string} dir @returns {string[]} */
function allFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === '.git' || name === 'node_modules') return [];
    const full = join(dir, name);
    return statSync(full).isDirectory() ? allFiles(full) : [full];
  });
}

/**
 * Reads the repository tree in docs/GAME_SPEC.md, Section 1.2, and returns every listed `src/**.js` path.
 * @returns {string[]}
 */
function specSourceFiles() {
  const spec = readFileSync(join(root, 'docs/GAME_SPEC.md'), 'utf8');
  const block = spec.slice(spec.indexOf('### 1.2'), spec.indexOf('### 1.3'));
  /** @type {string[]} */
  const stack = [];
  /** @type {string[]} */
  const files = [];
  for (const line of block.split('\n')) {
    const m = line.match(/^([│ ]*)[├└]── (\S+)/);
    if (!m) continue;
    const depth = m[1].length / 4;
    const name = m[2];
    stack.length = depth;
    if (name.endsWith('/')) stack.push(name.slice(0, -1));
    else if (name.endsWith('.js') && stack[0] === 'src') files.push([...stack, name].join('/'));
  }
  return files;
}

test('every source module in the spec layout (Section 1.2) exists', () => {
  const listed = specSourceFiles();
  assert.ok(listed.length > 50, `parsed only ${listed.length} files from the spec tree`);
  for (const file of listed) assert.ok(existsSync(join(root, file)), `missing ${file}`);
});

test('no image files are shipped: all art is drawn in code (Section 10.1)', () => {
  const images = allFiles(root)
    .map((f) => relative(root, f))
    .filter((f) => /\.(webp|png|jpe?g|gif|bmp|avif)$/i.test(f));
  assert.deepEqual(images, []);
});

test('every font in assets/fonts has its license file next to it', () => {
  const dir = join(root, 'assets/fonts');
  const names = readdirSync(dir);
  for (const font of names.filter((n) => /\.(ttf|otf|woff2?)$/.test(n))) {
    const family = font.split(/[.-]/)[0];
    assert.ok(names.includes(`${family}-OFL.txt`), `no license for ${font}`);
  }
});
