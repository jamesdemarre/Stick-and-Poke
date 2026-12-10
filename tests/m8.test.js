import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { UPGRADES, CHARACTERS } from '../src/data/hearth.js';

const sum = (u) => u.costs.reduce((a, b) => a + b, 0);

test('Ember economy: the core Hearth upgrades cost 605 in total (about 29 runs at the 21 Embers a typical player earns); the first character about 6 runs', () => {
  const core = UPGRADES.filter((u) => ['yardHp', 'yardStamina', 'yardGuard', 'slots', 'restHeal', 'extraOption'].includes(u.id));
  const total = core.reduce((a, u) => a + sum(u), 0);
  assert.equal(total, 605);
  const perRun = 21;                       // measured by tests/tools/simulate.js --mistakes=0.2, see STATUS.md
  assert.ok(total / perRun >= 25 && total / perRun <= 35, `${total / perRun} runs`);
  const first = Math.min(...CHARACTERS.filter((c) => c.id !== 'fighter').map((c) => c.cost));
  assert.ok(first / perRun >= 5 && first / perRun <= 8, `${first / perRun} runs`);
});

test('the balance harness runs (quick single-enemy mode) and reports a win rate and HP lost', () => {
  const out = execFileSync(process.execPath, ['tests/tools/simulate.js', '3', '--enemy=goblin'], { encoding: 'utf8' });
  assert.match(out, /goblin: 3 fights, win \d+%, average HP lost [\d.]+/);
});
