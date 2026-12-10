import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMeta, unlockEverything, hearthOpen, classOf } from '../src/core/meta.js';
import { tutorialChain } from '../src/ui/tutorial.js';
import { FIRST_STEPS } from '../src/data/puzzles/firstSteps.js';
import { CHARACTERS } from '../src/data/hearth.js';

test('a new save has the tutorial pending and the Hearth closed', () => {
  const m = createMeta();
  assert.equal(m.intro.done, false);
  assert.equal(hearthOpen(m), false);
  m.stats.runs = 1;
  assert.equal(hearthOpen(m), true);
});

test('the guided fight is the First Steps chain; lessons 1 and 2 are the simple view; the last lesson ends it', () => {
  let c = tutorialChain(0, FIRST_STEPS);
  const seen = [];
  while (c) { seen.push([c.step, c.simple, !c.next]); c = c.next; }
  assert.equal(seen.length, FIRST_STEPS.length);
  assert.deepEqual(seen.filter((x) => x[1]).map((x) => x[0]), [1, 2]);
  assert.equal(seen.at(-1)[2], true);
});

test('Unlock everything (temporary): every character, skips the tutorial, opens the Hearth', () => {
  const m = createMeta();
  unlockEverything(m);
  for (const c of CHARACTERS.filter((x) => x.built)) assert.ok(m.characters.includes(c.id), c.id);
  assert.equal(m.intro.done, true);
  assert.equal(hearthOpen(m), true);
  assert.ok(m.embers >= 5000);
  assert.equal(classOf(m), 'fighter');
});

test('docs/CORE_LOOP.md exists and states the one-sentence idea', () => {
  const t = readFileSync(new URL('../docs/CORE_LOOP.md', import.meta.url), 'utf8');
  assert.match(t, /See what they will do\. Pick your move\. Watch both play out\./);
});

test('every lesson names its concept and has coach marks that point at real parts of the screen', () => {
  const targets = new Set(['puzzle', 'intent', 'movebar', 'tl-wrap', 'p-sta', 'commit']);
  FIRST_STEPS.forEach((p, i) => {
    assert.ok(p.coach && p.coach.length >= 1, p.id);
    for (const c of p.coach) { assert.ok(targets.has(c.target), `${p.id}: ${c.target}`); assert.ok(c.text.length > 20 && c.text.length < 260, p.id); }
    if (i > 0) assert.match(p.text, new RegExp(`^Lesson ${i + 1}`), p.id);
  });
  // the timeline and stamina are hidden in lessons 1 and 2, so they are introduced in lesson 3 and not before
  for (const p of FIRST_STEPS.slice(0, 2)) assert.ok(!p.coach.some((c) => c.target === 'tl-wrap' || c.target === 'p-sta'), p.id);
  assert.ok(FIRST_STEPS[2].coach.some((c) => c.target === 'tl-wrap') && FIRST_STEPS[2].coach.some((c) => c.target === 'p-sta'));
});

test('first-run tips are plain, short and cover each screen of a run', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/ui/guide.js', import.meta.url), 'utf8');
  for (const k of ['map', 'fight', 'reward', 'shop', 'rest', 'event', 'hearth']) assert.match(src, new RegExp(`\\n  ${k}: '`), k);
});

test('Hearth copy is plain: each building and upgrade says what it does, and jargon is explained', async () => {
  const { BUILDINGS, UPGRADES } = await import('../src/data/hearth.js');
  for (const b of Object.values(BUILDINGS)) assert.ok(b.blurb.length > 40, b.name);
  const yard = UPGRADES.filter((u) => u.building === 'yard').map((u) => u.text).join(' ');
  assert.match(yard, /health/); assert.match(yard, /stamina pays for most moves/); assert.match(yard, /guard is how much blocking/);
  for (const u of UPGRADES) assert.ok(!/\bloadout\b|\btier\b/i.test(u.text), `${u.id} still uses jargon`);
});
