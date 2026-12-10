import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, cloneState } from '../src/core/battleState.js';
import { commitChoice, runUntilHalt, stepTick, collectHits, isActionable } from '../src/core/sim.js';
import { preview } from '../src/core/preview.js';
import { hashState } from '../src/core/hash.js';
import { createRng, nextInt } from '../src/core/rng.js';
import { heightConnects, stanceBlocks, comboDamage, comboHitstun } from '../src/core/rules.js';
import { getMoveDef, expandMove } from '../src/core/moves.js';
import { battle, scripted, play, ticks, randomChoice } from './engine-helpers.js';

const holdAi = scripted([]);

test('1. determinism: same state and choices give identical frames across 100 seeds', () => {
  let totalFrames = 0;
  for (let seed = 0; seed < 100; seed++) {
    const runOnce = () => {
      const s = battle({ seed, ePos: 8, enemyDef: 'goblin', eLoadout: [] });
      const policy = createRng(`policy-${seed}`);
      const ai = (st, f) => { const opts = ['shiv', 'ankleSlice', 'scurry', 'hold', 'guard']; return { moveId: opts[nextInt(st.rng, opts.length)], params: {} }; };
      const all = [];
      for (let turn = 0; turn < 12 && !s.result; turn++) {
        randomChoice(s, policy);
        const r = runUntilHalt(s, 'live', { ai });
        all.push(r.frames);
        if (r.haltReason === 'cap') assert.fail('hit the tick cap');
      }
      return { all, hash: hashState(s) };
    };
    const a = runOnce(), b = runOnce();
    totalFrames += a.all.flat().length;
    assert.deepEqual(a.all, b.all);
    assert.equal(a.hash, b.hash);
  }
  assert.ok(totalFrames > 2000, `only ${totalFrames} frames simulated`);
});

test('2. preview equals reality for random states and choices', () => {
  let compared = 0, horizons = 0;
  for (let seed = 0; seed < 60; seed++) {
    const s = battle({ seed, enemyDef: 'goblin', eLoadout: [], ePos: 6 + (seed % 3) });
    const ai = (st) => { const opts = ['shiv', 'ankleSlice', 'scurry', 'hold']; return { moveId: opts[nextInt(st.rng, opts.length)], params: {} }; };
    const policy = createRng(`p2-${seed}`);
    // Plan the enemy's first intent, as the turn controller does before the player decides.
    runUntilHalt(s, 'live', { ai }); // no player choice yet: the player is actionable, so this halts at once after planning
    for (let turn = 0; turn < 8 && !s.result; turn++) {
      const probe = cloneState(s);
      const pick = randomChoice(probe, policy);
      const pv = preview(s, pick);
      if (!pv.ok) continue;
      const live = cloneState(s);
      commitChoice(live, 'player', pick.moveId, pick.params);
      const run = runUntilHalt(live, 'live', { ai });
      assert.ok(pv.frames.length <= run.frames.length);
      assert.deepEqual(pv.frames, run.frames.slice(0, pv.frames.length), `seed ${seed} turn ${turn}`);
      compared += pv.frames.length;
      if (pv.haltReason === 'horizon') horizons++;
      // continue the real battle
      commitChoice(s, 'player', pick.moveId, pick.params);
      runUntilHalt(s, 'live', { ai });
    }
  }
  assert.ok(compared > 500, `only ${compared} frames compared`);
  assert.ok(horizons > 20, `only ${horizons} horizon previews`);
});

test('3. frame data: Jab is active on tick 2, actionable on tick 5, +1 on hit, 0 on block', () => {
  const hit = battle();
  const r = play(hit, 'jab', {}, scripted([['hold', { duration: 3 }]]));
  assert.equal(r.haltReason, 'playerDecision');
  const jabHit = r.events.find((e) => e.type === 'hit');
  assert.equal(jabHit.tick, 2);
  assert.equal(r.haltTick, 4); // actionable from tick 5
  assert.equal(r.advantage, 1);

  const blocked = battle();
  const rb = play(blocked, 'jab', {}, scripted([['guard', { stance: 'stand', duration: 4 }]]));
  assert.equal(rb.events.find((e) => e.type === 'block').tick, 2);
  assert.equal(rb.haltTick, 4);
  assert.equal(rb.advantage, 0);
});

test('4. height table: every height x posture', () => {
  const expect = {
    mid: { stand: true, crouch: true, air: true, down: false },
    low: { stand: true, crouch: true, air: false, down: false },
    overhead: { stand: true, crouch: true, air: true, down: false },
    grab: { stand: true, crouch: true, air: false, down: false },
  };
  for (const [h, row] of Object.entries(expect)) for (const [p, ok] of Object.entries(row)) assert.equal(heightConnects(h, p), ok, `${h} vs ${p}`);
  assert.equal(heightConnects('low', 'down', true), true); // otg
  assert.equal(heightConnects('grab', 'down', true), false);
  // blocking
  assert.equal(stanceBlocks('stand', 'mid'), true);
  assert.equal(stanceBlocks('stand', 'low'), false);
  assert.equal(stanceBlocks('stand', 'overhead'), true);
  assert.equal(stanceBlocks('crouch', 'low'), true);
  assert.equal(stanceBlocks('crouch', 'overhead'), false);
  assert.equal(stanceBlocks('crouch', 'grab'), false);
  assert.equal(stanceBlocks('stand', 'grab'), false);
  // through the sim: a low whiffs on an airborne fighter, a mid hits it
  const s = battle();
  const [p, e] = s.fighters;
  e.airTicks = 2; e.posture = 'air';
  p.action = { moveId: 'shinRake', params: {}, tick: 4, hasHit: false, hitsLanded: 0, armorLeft: 0 };
  assert.equal(collectHits(s).length, 0);
  p.action = { moveId: 'poke', params: {}, tick: 3, hasHit: false, hitsLanded: 0, armorLeft: 0 };
  assert.equal(collectHits(s).length, 1);
});

test('5. strike beats grab on the same tick; grab vs grab techs to distance 2', () => {
  const s = battle({ enemyDef: 'fighter' });
  s.fighters[1].controller = 'ai';
  const before = s.fighters[1].hp;
  const r = play(s, 'collarGrab', { dir: 'fwd' }, scripted([['poke']]));
  const hits = r.events.filter((e) => e.type === 'hit');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].attacker, 'enemy');
  assert.equal(s.fighters[1].hp, before, 'the grab was cancelled');

  const t = battle({ enemyDef: 'fighter' });
  const rt = play(t, 'collarGrab', { dir: 'fwd' }, scripted([['collarGrab', { dir: 'fwd' }]]));
  assert.ok(rt.events.some((e) => e.type === 'tech'));
  assert.equal(Math.abs(t.fighters[0].pos - t.fighters[1].pos), 2);
  assert.equal(t.fighters[0].hp, t.fighters[0].maxHp);
  assert.equal(t.fighters[1].hp, t.fighters[1].maxHp);
});

test('6. parry nullifies a strike (stun 4), not a grab or unparryable move; Riposte cannot repeat', () => {
  const s = battle({ enemyDef: 'fighter' });
  const r = play(s, 'riposte', {}, scripted([['poke']]));
  assert.ok(r.events.some((e) => e.type === 'parry'));
  assert.equal(s.fighters[0].hp, s.fighters[0].maxHp);
  assert.equal(s.fighters[1].hp, s.fighters[1].maxHp);

  const stun = battle({ enemyDef: 'fighter' });
  commitChoice(stun, 'player', 'riposte', {});
  const ai = scripted([['poke']]);
  const frames = ticks(stun, 3, ai);
  const parried = stun.fighters[1];
  assert.equal(parried.stun.kind, 'parried');
  assert.equal(parried.stun.ticksLeft, 4);
  assert.ok(frames.length === 3);

  const g = battle({ enemyDef: 'fighter' });
  play(g, 'riposte', {}, scripted([['collarGrab', { dir: 'fwd' }]]));
  assert.ok(g.fighters[0].hp < g.fighters[0].maxHp, 'grab goes through a parry');

  const u = battle();
  const ru = play(u, 'riposte', {}, scripted([['unparry']]));
  assert.ok(!ru.events.some((e) => e.type === 'parry'));
  assert.ok(u.fighters[0].hp < u.fighters[0].maxHp, 'unparryable hits through');

  const rep = battle();
  play(rep, 'riposte', {}, holdAi);
  rep.fighters[0].stamina = 5;
  const again = commitChoice(rep, 'player', 'riposte', {});
  assert.equal(again.ok, false);
  assert.match(again.reason, /twice/);
});

test('7. armor absorbs exactly `armor` hits during startup/active, not recovery', () => {
  const s = battle();
  s.fighters[0].stamina = 5;
  const r = play(s, 'whirlingStaff', {}, scripted([['armoredSlow']]));
  const types = r.events.filter((e) => e.type === 'armor' || e.type === 'hit').map((e) => e.type);
  assert.deepEqual(types.slice(0, 2), ['armor', 'hit']);
  assert.equal(r.events.filter((e) => e.type === 'armor').length, 1);

  // in recovery the armor does nothing
  const rec = battle();
  commitChoice(rec, 'player', 'hold', { duration: 3 });
  const ai = scripted([['armoredQuick']]);
  ticks(rec, 3, ai);
  assert.equal(rec.fighters[1].action.moveId, 'armoredQuick');
  assert.equal(rec.fighters[1].action.armorLeft, 1);
  commitChoice(rec, 'player', 'jab', {});
  const frames = ticks(rec, 2, ai);
  const ev = frames.flatMap((f) => f.events);
  assert.ok(ev.some((e) => e.type === 'hit' && e.defender === 'enemy'));
  assert.ok(!ev.some((e) => e.type === 'armor'));
});

test('8. knockback into a wall causes a wall splat, once per combo', () => {
  const s = battle({ pPos: 10, ePos: 11 });
  const a = play(s, 'poke', {}, holdAi);
  assert.equal(a.events.filter((e) => e.type === 'wallSplat').length, 1);
  assert.equal(s.fighters[1].wallSplatUsed, true);
  // a second hit inside the same combo does not splat again
  const b = play(s, 'poke', {}, holdAi);
  assert.ok(b.events.some((e) => e.type === 'hit'));
  assert.equal(b.events.filter((e) => e.type === 'wallSplat').length, 0);
  assert.equal(s.fighters[1].comboHitsTaken, 2);
});

test('9. combo scaling and hitstun decay match the formulas for hits 1-8', () => {
  const dmg = [20, 17, 14, 11, 8, 8, 8, 8];
  const stun = [30, 30, 30, 29, 29, 29, 28, 28];
  for (let n = 1; n <= 8; n++) {
    assert.equal(comboDamage(20, n), dmg[n - 1], `damage hit ${n}`);
    assert.equal(comboHitstun(30, n), stun[n - 1], `hitstun hit ${n}`);
  }
  assert.equal(comboDamage(1, 8), 1); // never below 1
  assert.equal(comboHitstun(3, 8), 1);
  // through the sim: a long-hitstun move chained 8 times
  const s = battle({ eHp: 999 });
  const seen = [];
  for (let i = 0; i < 8; i++) {
    const r = play(s, 'longStun', {}, holdAi);
    seen.push(...r.events.filter((e) => e.type === 'hit').map((e) => e.damage));
  }
  assert.deepEqual(seen, dmg);
});

test('10. movement: same-cell steps stop both; a jump crosses; landing pushes out', () => {
  const s = battle({ pPos: 5, ePos: 7 });
  commitChoice(s, 'player', 'step', { dir: 'fwd' });
  ticks(s, 1, scripted([['step', { dir: 'fwd' }]]));
  assert.deepEqual([s.fighters[0].pos, s.fighters[1].pos], [5, 7]);

  const j = battle({ pPos: 5, ePos: 7 });
  play(j, 'vault', { cells: 2 }, holdAi);
  assert.deepEqual([j.fighters[0].pos, j.fighters[1].pos], [8, 7], 'landed on the foe, pushed one cell on');
  assert.equal(j.fighters[0].facing, -1, 'crossed over: now faces left');

  const adj = battle({ pPos: 5, ePos: 6 });
  play(adj, 'vault', { cells: 1 }, holdAi);
  assert.deepEqual([adj.fighters[0].pos, adj.fighters[1].pos], [7, 6]);

  const wall = battle({ pPos: 10, ePos: 11 });
  play(wall, 'vault', { cells: 1 }, holdAi);
  assert.deepEqual([wall.fighters[0].pos, wall.fighters[1].pos], [11, 10]);
});

test('11. guard break at guard <= 0, then the guard resets', () => {
  const s = battle({ enemy: { hp: 99 } });
  s.fighters[1].guard = 1;
  commitChoice(s, 'player', 'pommelBash', {});
  const ai = scripted([['guard', { stance: 'stand', duration: 4 }]]);
  const frames = ticks(s, 3, ai);
  assert.ok(frames.flatMap((f) => f.events).some((e) => e.type === 'guardBreak'));
  assert.equal(s.fighters[1].stun.kind, 'guardbreak');
  assert.equal(s.fighters[1].guard, 0);
  ticks(s, 4, holdAi);
  assert.equal(s.fighters[1].stun.kind, 'guardbreak', 'still stunned on tick 7');
  ticks(s, 1, holdAi);
  assert.equal(s.fighters[1].stun, null);
  assert.equal(s.fighters[1].guard, s.fighters[1].maxGuard);
});

test('12. simultaneous KO: the player wins in single player; a draw in versus', () => {
  for (const [mode, winner] of [['single', 'player'], ['versus', 'draw']]) {
    const s = battle({ enemyDef: 'goblin', mode, pHp: 1, eHp: 1 });
    s.fighters[1].hp = 1;
    const r = play(s, 'jab', {}, scripted([['shiv']]));
    assert.equal(r.haltReason, 'ko');
    assert.equal(s.result.winner, winner);
  }
});

test('18. holding 1 tick six times equals holding for 6 ticks (resources per tick, never per decision)', () => {
  const sixOnes = battle({ stamina: 0 });
  for (let i = 0; i < 6; i++) play(sixOnes, 'hold', { duration: 1 }, holdAi);
  const twoThrees = battle({ stamina: 0 });
  for (let i = 0; i < 2; i++) play(twoThrees, 'hold', { duration: 3 }, holdAi);
  for (const k of ['stamina', 'guard', 'staminaTicks', 'guardTicks']) {
    assert.equal(sixOnes.fighters[0][k], twoThrees.fighters[0][k], k);
  }
  assert.equal(sixOnes.tick, 6);
  assert.equal(twoThrees.tick, 6);
  assert.equal(sixOnes.fighters[0].stamina, 2);
});

test('state is plain JSON and a rejected commit leaves it untouched', () => {
  const s = battle();
  const copy = JSON.stringify(s);
  assert.equal(JSON.stringify(JSON.parse(copy)), copy);
  assert.equal(commitChoice(s, 'player', 'haymaker', {}).ok, true);
  const s2 = battle({ stamina: 0 });
  const c2 = JSON.stringify(s2);
  assert.equal(commitChoice(s2, 'player', 'jab', {}).ok, false);
  assert.equal(JSON.stringify(s2), c2);
  assert.equal(s.choiceLog.length, 1);
  assert.ok(hashState(s) !== hashState(s2));
});
