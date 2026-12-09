// @ts-check
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MANIFEST, getImage } from '../src/render/assets.js';

const root = fileURLToPath(new URL('../', import.meta.url));

test('every image in the manifest exists on disk', () => {
  for (const [id, path] of Object.entries(MANIFEST)) {
    assert.ok(existsSync(new URL(path, `file://${root}`)), `missing file for "${id}": ${path}`);
  }
});

test('manifest paths are relative WebP files under assets/art/', () => {
  for (const [id, path] of Object.entries(MANIFEST)) {
    assert.match(path, /^\.\/assets\/art\/[a-z0-9_]+\.webp$/, `bad path for "${id}"`);
    assert.equal(path, `./assets/art/${id}.webp`, `id and file name differ for "${id}"`);
  }
});

test('every image in assets/art/ is in the manifest', () => {
  const listed = new Set(Object.values(MANIFEST));
  const files = readdirSync(new URL('assets/art/', `file://${root}`)).filter((f) => f.endsWith('.webp'));
  for (const file of files) {
    assert.ok(listed.has(`./assets/art/${file}`), `${file} is not in the manifest`);
  }
});

test('getImage returns null for images that have not loaded or do not exist', () => {
  assert.equal(getImage('title'), null);
  assert.equal(getImage('no_such_image'), null);
});
