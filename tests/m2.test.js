import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle } from '../src/core/battleState.js';
import { commitChoice, runUntilHalt, planIntents } from '../src/core/sim.js';
import { preview } from '../src/core/preview.js';
import { chooseIntent } from '../src/core/ai.js';
import { describeIntent } from '../src/core/intent.js';
import { summarize } from '../src/core/summary.js';
import { poseFor, GENERIC, STAND } from '../src/render/poses.js';
import { FIGHTER_START_LOADOUT } from '../src/data/moves.fighter.js';
import { calloutFor } from '../src/render/fx.js';

const AI = { ai: chooseIntent };
const dummyBattle = () => {
  const s = createBattle({ seed: 'training', player: { defId: 'fighter' }, enemy: { defId: 'dummy' } });
  planIntents(s, 'live', AI);
  return s;
};

test('the training dummy cycles Hold, Poke, Shin Rake, Collar Grab, then repeats', () => {
  const s = createBattle({ seed: 'training', player: { defId: 'fighter' }, enemy: { defId: 'dummy' } });
  const names = Array.from({ length: 8 }, () => chooseIntent(s, s.fighters[1]).moveId);
  assert.deepEqual(names, ['hold', 'poke', 'shinRake', 'collarGrab', 'hold', 'poke', 'shinRake', 'collarGrab']);
});

test('the dummy battle runs to a player decision with an intent already queued', () => {
  const s = dummyBattle();
  assert.equal(s.fighters[1].queued.moveId, 'hold');
  commitChoice(s, 'player', 'step', { dir: 'fwd' });
  const r = runUntilHalt(s, 'live', AI);
  assert.equal(r.haltReason, 'playerDecision');
  assert.equal(s.fighters[0].pos, 4);
});

test('intent: danger cells, active ticks and heights for the dummy poke', () => {
  const s = dummyBattle();
  s.fighters[1].queued = { moveId: 'poke', params: {} };
  const it = describeIntent(s);
  assert.equal(it.name, 'Poke');
  assert.deepEqual(it.cells.map((c) => c.cell), [7, 6]);
  assert.deepEqual(it.activeTicks, [3]);
  assert.equal(it.cells[0].height, 'mid');
  s.fighters[1].queued = { moveId: 'shinRake', params: {} };
  assert.equal(describeIntent(s).cells[0].height, 'low');
  assert.ok(describeIntent(s).notes.includes('Knocks down'));
});

test('summary reads in plain language and the preview matches it', () => {
  const s = createBattle({ seed: 'x', player: { defId: 'fighter', pos: 5 }, enemy: { defId: 'dummy', pos: 6 } });
  s.fighters[1].queued = { moveId: 'poke', params: {} };
  const pv = preview(s, { moveId: 'jab' });
  assert.ok(pv.ok);
  const text = summarize(s, pv);
  assert.match(text, /Your Jab hits on tick 2 for 1/);
  assert.ok(pv.frames.every((f) => f.fighters.every((x) => typeof x.tickPhase === 'string')));
});

test('every Fighter start move has a pose; knockdown and guard poses exist', () => {
  for (const id of FIGHTER_START_LOADOUT) {
    const pose = poseFor({ defId: 'fighter', moveId: id, params: {}, phase: 'active', phaseTick: 3, posture: 'stand', stunKind: null }, 0);
    assert.ok(pose && typeof pose.lean === 'number', id);
  }
  assert.equal(poseFor({ defId: 'fighter', moveId: null, params: null, phase: 'knockdown', phaseTick: 1, posture: 'down', stunKind: 'knockdown' }), GENERIC.knockdown);
  assert.equal(poseFor({ defId: 'fighter', moveId: null, params: null, phase: 'idle', phaseTick: 0, posture: 'stand', stunKind: null }), STAND);
  const vault = poseFor({ defId: 'fighter', moveId: 'vault', params: { cells: 1 }, phase: 'recovery', phaseTick: 2, posture: 'air', stunKind: null });
  assert.ok(vault.lift > 0);
});

test('callouts exist for the events the resolve animation announces', () => {
  for (const t of ['hit', 'block', 'parry', 'armor', 'wallSplat', 'tech', 'guardBreak', 'ko']) assert.ok(calloutFor({ type: t, tick: 1, damage: 3 }), t);
});
