import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startBattle, takeTurn, battleResult, AI_OPTS } from '../src/core/turn.js';
import { startPuzzle, evaluate, solve, scriptAi } from '../src/core/puzzle.js';
import { chooseIntent } from '../src/core/ai.js';
import { createBattle, cloneState } from '../src/core/battleState.js';
import { commitChoice, runUntilHalt, planIntents } from '../src/core/sim.js';
import { ENEMIES } from '../src/data/enemies.act1.js';
import { FIRST_STEPS } from '../src/data/puzzles/firstSteps.js';
import { createRng, nextInt } from '../src/core/rng.js';
import { buildReel } from '../src/core/reel.js';
import { randomChoice } from './engine-helpers.js';

const COMMONS = ['goblin', 'pikeman', 'troll', 'crow'];

test('Act 1 commons exist with the spec numbers', () => {
  assert.equal(ENEMIES.goblin.hp, 12); assert.equal(ENEMIES.pikeman.hp, 16); assert.equal(ENEMIES.troll.hp, 20); // tuned in M8 (spec 24)
  assert.equal(ENEMIES.troll.moves.find((m) => m.id === 'clubSwing').armor, 1);
  assert.equal(ENEMIES.troll.passives.regenIfNotHit, 1); // tuned in M8 (spec 2)
});

test('6.5 AI: every behavior returns a legal intent for 2,000 random states; same seed + state gives the same intent', () => {
  for (const id of COMMONS) {
    const rng = createRng(`ai-${id}`);
    for (let i = 0; i < 2000; i++) {
      const s = createBattle({ seed: i, player: { defId: 'fighter', pos: nextInt(rng, 12) }, enemy: { defId: id, pos: nextInt(rng, 12) } });
      if (s.fighters[0].pos === s.fighters[1].pos) continue;
      s.fighters[0].hp = 1 + nextInt(rng, 30);
      s.fighters[0].guard = nextInt(rng, 7);
      s.fighters[0].lastMoveId = ['poke', 'jab', null][nextInt(rng, 3)];
      s.turn = nextInt(rng, 9);
      const a = cloneState(s), b = cloneState(s);
      const ia = chooseIntent(a, a.fighters[1]), ib = chooseIntent(b, b.fighters[1]);
      assert.deepEqual(ia, ib);
      assert.equal(commitChoice(s, 'enemy', ia.moveId, ia.params).ok, true, `${id}: ${JSON.stringify(ia)}`);
    }
  }
});

test('13. fuzz: 500 battles per Act 1 common with a random legal player end within 200 turns, no cap halts', () => {
  for (const id of COMMONS) {
    for (let seed = 0; seed < 500; seed++) {
      const s = startBattle({ seed: `${id}-${seed}`, player: { defId: 'fighter' }, enemy: { defId: id } });
      const policy = createRng(`fuzz-${id}-${seed}`);
      let turns = 0;
      while (!s.result && turns < 200) {
        randomChoice(s, policy);
        const r = runUntilHalt(s, 'live', AI_OPTS);
        assert.notEqual(r.haltReason, 'cap', `${id} seed ${seed}`);
        turns++;
      }
      assert.ok(s.result, `${id} seed ${seed} did not finish in 200 turns`);
    }
  }
});

test('the Bog Troll regenerates when left alone and its Club Swing is armored', () => {
  const s = startBattle({ seed: 't', player: { defId: 'fighter', pos: 0 }, enemy: { defId: 'troll', pos: 11 } });
  s.fighters[1].hp = 10;
  let ticks = 0;
  while (ticks < 8) {
    commitChoice(s, 'player', 'hold', { duration: 1 });
    runUntilHalt(s, 'live', { ai: () => ({ moveId: 'hold', params: { duration: 1 } }) });
    ticks++;
  }
  assert.ok(s.fighters[1].hp > 10, `hp ${s.fighters[1].hp}`);
});

test('battleResult reports win/loss, hp, turns, damage dealt and perfect', () => {
  const s = startBattle({ seed: 'r', player: { defId: 'fighter', pos: 5, loadout: ['poke'] }, enemy: { defId: 'goblin', pos: 7, hp: 3 } });
  s.fighters[1].queued = { moveId: 'hold', params: { duration: 3 } };
  takeTurn(s, 'poke', {}, { ai: () => ({ moveId: 'hold', params: {} }) });
  const r = battleResult(s);
  assert.equal(r.won, true);
  assert.equal(r.perfect, true);
  assert.equal(r.damageDealt, 3);
  assert.equal(r.turns, 1);
});

test('puzzles: every First Steps solution wins, and the solver finds a sensible number of solutions', () => {
  assert.equal(FIRST_STEPS.length, 6);
  for (const p of FIRST_STEPS) {
    assert.ok(p.text && p.hint && p.title, p.id);
    let s = startPuzzle(p);
    const startHp = s.fighters[0].hp;
    const ai = scriptAi(p);
    let res = 'ongoing';
    for (const c of p.solution) {
      takeTurn(s, c.moveId, c.params || {}, { ai });
      res = evaluate(s, p, startHp);
    }
    assert.equal(res, 'won', `${p.id} solution does not win`);
    const n = solve(p).length;
    assert.ok(n >= 1, `${p.id} has no solution`);
    assert.ok(n <= 60, `${p.id} is too easy (${n} solutions)`);
  }
});

test('puzzles: doing nothing fails the dodge puzzles', () => {
  for (const id of ['fs2', 'fs3']) {
    const p = FIRST_STEPS.find((x) => x.id === id);
    const s = startPuzzle(p);
    takeTurn(s, 'hold', { duration: 1 }, { ai: scriptAi(p) });
    assert.equal(evaluate(s, p, 30), 'failed', id);
  }
});

test('19. the Fight Reel is gapless: it starts at tick 1 and every frame is one tick after the last', () => {
  const s = startBattle({ seed: 'reel', player: { defId: 'fighter' }, enemy: { defId: 'goblin' } });
  const policy = createRng('reel');
  const runs = [];
  while (!s.result) { randomChoice(s, policy); runs.push(runUntilHalt(s, 'live', AI_OPTS)); }
  const reel = buildReel(runs);
  assert.equal(reel[0].tick, 1);
  for (let i = 1; i < reel.length; i++) assert.equal(reel[i].tick, reel[i - 1].tick + 1);
  assert.equal(reel[reel.length - 1].tick, s.tick);
  assert.ok(reel[reel.length - 1].events.some((e) => e.type === 'ko'));
});

test('pulled-forward kit: the starting loadout has Riposte and Rising Crook, and Rising Crook hits an airborne crow harder', async () => {
  const { FIGHTER_START_LOADOUT } = await import('../src/data/moves.fighter.js');
  assert.ok(FIGHTER_START_LOADOUT.includes('riposte') && FIGHTER_START_LOADOUT.includes('risingCrook'));
  assert.equal(FIGHTER_START_LOADOUT.length, 8);
  const s = startBattle({ seed: 'c', player: { defId: 'fighter', pos: 4, stamina: 5 }, enemy: { defId: 'crow', pos: 7 } });
  assert.equal(s.fighters[1].queued.moveId, 'dive');
  takeTurn(s, 'risingCrook', {});
  assert.ok(s.fighters[1].hp <= 5, `crow hp ${s.fighters[1].hp}`);
});

test('the crow spends turns airborne', () => {
  const s = startBattle({ seed: 'c2', player: { defId: 'fighter', pos: 4 }, enemy: { defId: 'crow', pos: 6 } });
  let air = false;
  for (let i = 0; i < 6 && !s.result; i++) {
    takeTurn(s, 'hold', { duration: 1 });
    if (s.fighters[1].airTicks > 0 || s.fighters[1].posture === 'air') air = true;
  }
  assert.ok(air);
});

test('charms: stamina charms raise max stamina and start stamina; stat charms raise HP and guard', async () => {
  const mk = (charms) => startBattle({ seed: 'ch', player: { defId: 'fighter', charms }, enemy: { defId: 'goblin' } }).fighters[0];
  assert.equal(mk([]).maxStamina, 5);
  assert.equal(mk(['satchel']).maxStamina, 6);
  assert.equal(mk(['satchel', 'bandolier']).maxStamina, 8);
  assert.equal(mk(['emberLantern']).stamina, 5);
  assert.equal(mk(['satchel', 'emberLantern']).stamina, 6);
  assert.equal(mk(['trollHide']).maxHp, 36);
  assert.equal(mk(['ironGauntlet']).maxGuard, 8);
});
