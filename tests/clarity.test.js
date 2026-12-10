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
