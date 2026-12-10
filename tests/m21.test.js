import { test } from 'node:test';
import assert from 'node:assert/strict';
import { versusSetup, newMatch, recordRound } from '../src/core/versus.js';
import { startBattle } from '../src/core/turn.js';
import { commitChoice, runUntilHalt, isActionable } from '../src/core/sim.js';
import { preview } from '../src/core/preview.js';
import { makeStage } from '../src/core/stages.js';
import { CHARACTERS } from '../src/data/hearth.js';
import { DUELIST_LOADOUT } from '../src/data/moves.duelist.js';
import { hashState } from '../src/core/hash.js';

const kit = (id) => (id === 'duelist' ? { defId: id, loadout: [...DUELIST_LOADOUT] } : { defId: id });
const mk = (a, b, seed = 'v') => startBattle(versusSetup(seed, kit(a), kit(b), makeStage('forestClearing')), {});

test('both fighters are human-controlled and both are actionable at the start', () => {
  const s = mk('fighter', 'fighter');
  assert.deepEqual(s.fighters.map((f) => f.controller), ['human', 'human']);
  assert.ok(s.fighters.every(isActionable));
});

test('the sim does not step until both picks are in (a simultaneous decision), then resolves both at once', () => {
  const s = mk('fighter', 'fighter');
  const t0 = s.tick;
  assert.equal(commitChoice(s, 'player', 'poke', {}).ok, true);
  assert.equal(s.tick, t0, 'committing does not run the sim');
  commitChoice(s, 'enemy', 'jab', {});
  const r = runUntilHalt(s, 'live', {});
  assert.ok(s.tick > t0);
  assert.ok(['playerDecision', 'ko'].includes(r.haltReason));
});

test('the "what if" preview queues the guess only on a clone, so the real hidden pick is never stored', () => {
  const s = mk('fighter', 'fighter');
  const before = hashState(s);
  const r = preview(s, { moveId: 'poke', params: {}, fighterId: 'player', also: [{ fighterId: 'enemy', moveId: 'hold', params: { duration: 1 } }] });
  assert.ok(r.ok && r.frames.length > 0);
  assert.equal(hashState(s), before);
  assert.equal(s.fighters[1].queued, null);
});

test('every pair of characters can play a full round without errors', () => {
  const ids = CHARACTERS.filter((c) => c.built).map((c) => c.id);
  assert.ok(ids.length >= 5);
  for (const a of ids) for (const b of ids) {
    const s = mk(a, b, `${a}-${b}`);
    let n = 0;
    while (!s.result && n++ < 80) {
      for (const f of s.fighters) {
        if (f.queued || !isActionable(f)) continue;
        const r = commitChoice(s, f.id, 'hold', { duration: 1 });
        assert.ok(r.ok, `${a} vs ${b} ${r.reason}`);
      }
      const run = runUntilHalt(s, 'live', {});
      assert.ok(run.haltReason !== 'cap');
    }
    JSON.parse(JSON.stringify(s));
  }
});

test('best of 3: first to two rounds wins, a draw replays the round', () => {
  const m = newMatch();
  recordRound(m, 0); assert.equal(m.over, false);
  recordRound(m, -1); assert.equal(m.over, false); assert.equal(m.round, 2);
  recordRound(m, 1); recordRound(m, 1);
  assert.equal(m.over, true); assert.equal(m.winner, 1); assert.deepEqual(m.wins, [1, 2]);
});
