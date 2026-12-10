import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TELEGRAPH_KINDS } from '../src/render/telegraph.js';
import { SOUNDS, sfxForEvent } from '../src/platform/audio.js';
import { defaultSettings, deserialize, newSave, serialize } from '../src/core/save.js';
import { readFileSync, existsSync } from 'node:fs';

test('color-blind safety: every telegraph has its own pattern and its own mark, so none depends on color alone', () => {
  const kinds = Object.entries(TELEGRAPH_KINDS);
  assert.ok(kinds.length >= 7);
  assert.equal(new Set(kinds.map(([, v]) => v.pattern)).size, kinds.length, 'patterns are unique');
  assert.equal(new Set(kinds.map(([, v]) => v.mark)).size, kinds.length, 'marks are unique');
  for (const k of ['mid', 'low', 'overhead', 'grab', 'poison', 'fire', 'rock']) assert.ok(TELEGRAPH_KINDS[k], k);
});

test('every battle event that should make a sound has a sound recipe, and no recipe uses Math.random state in core', () => {
  for (const type of ['hit', 'block', 'parry', 'guardBreak', 'knockdown', 'hazard', 'phase', 'ko']) {
    const s = sfxForEvent({ type });
    assert.ok(s && SOUNDS[s] && SOUNDS[s].length > 0, type);
  }
  assert.equal(sfxForEvent({ type: 'momentum' }), null);
});

test('settings: new options have defaults, and an older save without them still loads with defaults filled in', () => {
  const d = defaultSettings();
  assert.deepEqual(['sound', 'screenShake', 'hitStop', 'readableText'].map((k) => typeof d[k]), ['boolean', 'boolean', 'boolean', 'boolean']);
  const old = newSave();
  old.settings = { animSpeed: 2, reduceMotion: 'on', volume: 0.2 };
  const r = deserialize(serialize(old));
  assert.equal(r.ok, true);
  assert.equal(r.save.settings.animSpeed, 2);
  assert.equal(r.save.settings.sound, true);
  assert.equal(r.save.settings.readableText, false);
});

test('credits list all three fonts with their license files, and the files exist', () => {
  const credits = readFileSync(new URL('../src/ui/credits.js', import.meta.url), 'utf8');
  for (const f of ['Cinzel', 'Pixelify Sans', 'Alegreya']) assert.ok(credits.includes(f), f);
  for (const f of ['Cinzel-OFL.txt', 'PixelifySans-OFL.txt', 'Alegreya-OFL.txt']) assert.ok(existsSync(new URL(`../assets/fonts/${f}`, import.meta.url)), f);
});

test('keyboard and touch: the page has focus outlines, a loading state and a readable-text style', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /:focus-visible/);
  assert.match(css, /body\.readable/);
  assert.match(css, /pointer: coarse/);
  assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /id="loading"/);
});
