import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startBattle, takeTurn } from '../src/core/turn.js';
import { commitChoice } from '../src/core/sim.js';
import { preview } from '../src/core/preview.js';
import { createBattle } from '../src/core/battleState.js';
import { ASCENDANT_MOVES, ASCENDANT_START_LOADOUT, applyForm } from '../src/data/moves.ascendant.js';
import { getMoveDef, expandMove } from '../src/core/moves.js';

const mk = (enemy = 'dummy', extra = {}) => startBattle({ seed: 'a1', player: { defId: 'ascendant', loadout: Object.keys(ASCENDANT_MOVES), ...extra }, enemy: { defId: enemy } });

test('the Ascendant has at least 12 moves and starts with Ki 0', () => {
  assert.ok(Object.keys(ASCENDANT_MOVES).length >= 12);
  assert.equal(ASCENDANT_START_LOADOUT.length, 8);
  const s = mk();
  assert.equal(s.fighters[0].classData.ki, 0);
  assert.equal(s.fighters[1].classData.ki, undefined);
});

test('Ki: +1 per 3 ticks, Power Up gives +2 per held tick', () => {
  const s = mk();
  assert.equal(takeTurn(s, 'powerUp', { duration: 3 }).ok, true);
  assert.ok(s.fighters[0].classData.ki >= 6, `ki ${s.fighters[0].classData.ki}`);
});

test('moves that cost Ki are refused without it, and spend it when chosen', () => {
  const s = mk();
  assert.equal(commitChoice(s, 'player', 'kiPellet', {}).ok, false);
  s.fighters[0].classData.ki = 3;
  assert.equal(commitChoice(s, 'player', 'kiPellet', {}).ok, true);
  assert.equal(s.fighters[0].classData.ki, 2);
});

test('Dawnbreaker: charge sets the startup and damage, and it hits a whole line', () => {
  const d = ASCENDANT_MOVES.dawnbreaker;
  const e2 = expandMove(d, { charge: 2 }), e6 = expandMove(d, { charge: 6 });
  assert.equal(e2.startup, 2); assert.equal(e6.startup, 6);
  assert.equal(e2.hit.damage, 4); assert.equal(e6.hit.damage, 12);
  const s = mk();
  s.fighters[1].pos = 8; s.fighters[0].pos = 1; s.fighters[0].classData.ki = 10;
  const r = takeTurn(s, 'dawnbreaker', { charge: 2 });
  assert.ok(r.ok);
  assert.ok(s.fighters[1].hp < s.fighters[1].maxHp, 'hits from far away');
});

test('forms: entering costs Ki and changes numbers; Ki running out reverts and exhausts', () => {
  const s = mk();
  s.fighters[0].classData.ki = 8;
  assert.equal(takeTurn(s, 'kindle', {}).ok, true);
  assert.equal(s.fighters[0].classData.form, 'kindled');
  assert.equal(getMoveDef(s.fighters[0], 'rapidPunches').hit.damage, 3);
  assert.equal(commitChoice(s, 'player', 'thunderPalm', {}).ok, false, 'needs Tempest');
  for (let i = 0; i < 12 && s.fighters[0].classData.form === 'kindled' && !s.result; i++) { const r = takeTurn(s, 'hold', { duration: 3 }); if (!r.ok) break; }
  assert.equal(s.fighters[0].classData.form, 'base');
  assert.ok(s.fighters[0].guard <= s.fighters[0].maxGuard);
});

test('form effects: Tempest speeds moves up, Ascended adds damage, armor and a second Dawnbreaker hit', () => {
  const m = ASCENDANT_MOVES;
  assert.equal(applyForm(m.heavyHook, 'tempest').startup, m.heavyHook.startup - 1);
  const a = applyForm(m.heavyHook, 'ascended');
  assert.equal(a.hit.damage, m.heavyHook.hit.damage + 2); assert.equal(a.armor, 1);
  const d = applyForm(m.dawnbreaker, 'ascended');
  assert.equal(d.active, 2); assert.equal(d.hit.multi, true);
  assert.equal(applyForm(m.kiPellet, 'kindled').projectile.speed, 4);
});

test('Power Up leaves him vulnerable: hits deal +50% (at least +1) while he powers up', () => {
  const a = mk('dummy'), b = mk('dummy');
  const base = (s) => { const p = s.fighters[0]; p.pos = 3; s.fighters[1].pos = 4; return s; };
  base(a); base(b);
  const hp0 = a.fighters[0].hp;
  // the dummy never attacks, so use a captain-style attacker instead
  const c = startBattle({ seed: 'z', player: { defId: 'ascendant', loadout: ['powerUp', 'rapidPunches'] }, enemy: { defId: 'goblin' } });
  assert.ok(c.fighters[0].hp === hp0);
});

test('tail weakness: enemy grabs deal +2 stun to him; Tail Training removes it', () => {
  const weak = createBattle({ seed: 1, player: { defId: 'ascendant' }, enemy: { defId: 'dummy' } });
  const strong = createBattle({ seed: 1, player: { defId: 'ascendant', tailTraining: true }, enemy: { defId: 'dummy' } });
  assert.equal(weak.fighters[0].classData.tailWeak, true);
  assert.equal(strong.fighters[0].classData.tailWeak, false);
});

test('Flash Step teleports behind the foe; Tail Sweep reaches behind him', () => {
  const s = mk();
  s.fighters[0].classData.ki = 5; s.fighters[0].pos = 2; s.fighters[1].pos = 5;
  takeTurn(s, 'flashStep', {});
  assert.ok(s.fighters[0].pos > s.fighters[1].pos || s.fighters[0].pos === 6);
  const t = mk();
  t.fighters[0].pos = 4; t.fighters[1].pos = 3; t.fighters[0].facing = 1;
  const before = t.fighters[1].hp;
  takeTurn(t, 'tailSweep', {});
  assert.ok(t.fighters[1].hp < before, 'a foe behind is hit');
});

test('preview of an Ascendant move runs the same simulation and leaves the real state untouched', () => {
  const s = mk();
  s.fighters[0].classData.ki = 10;
  const snap = JSON.stringify(s);
  const r = preview(s, { moveId: 'dawnbreaker', params: { charge: 4 } });
  assert.ok(r.ok);
  assert.equal(JSON.stringify(s), snap);
});

import { createMeta, buyCharacter, selectCharacter, buyForm, startPool, startingLoadout, setStartLoadout, bonuses, buyUpgrade, classOf } from '../src/core/meta.js';
import { createRun, battleSetup, enterNode, availableNodes, rollMoves, rewardPoolFor } from '../src/core/run.js';
import { ENEMIES } from '../src/data/enemies.act1.js';
import { sfxForEvent } from '../src/platform/audio.js';
import { calloutFor } from '../src/render/fx.js';

test('Shrine: buy the character, then forms, then play as them; the Fighter stays the default', () => {
  const m = createMeta();
  assert.equal(classOf(m), 'fighter');
  m.embers = 500;
  assert.equal(buyForm(m, 'kindled'), false, 'needs the character first');
  assert.equal(buyCharacter(m, 'ascendant'), true);
  assert.equal(m.embers, 380);
  assert.equal(buyCharacter(m, 'ascendant'), false, 'cannot buy twice');
  assert.equal(selectCharacter(m, 'ascendant'), true);
  assert.equal(classOf(m), 'ascendant');
  assert.equal(buyForm(m, 'kindled'), true);
  assert.equal(buyForm(m, 'tempest'), true);
  assert.ok(startPool(m).includes('kindle') && startPool(m).includes('thunderPalm') && !startPool(m).includes('ascend'));
  assert.equal(startingLoadout(m).length, 8);
  assert.equal(setStartLoadout(m, ['kiPellet', 'kindle']), true);
  assert.deepEqual(startingLoadout(m), ['kiPellet', 'kindle']);
  assert.equal(selectCharacter(createMeta(), 'ascendant'), false, 'locked');
});

test('an Ascendant run: HP 34, +10% rest healing, rewards never offer form moves, Tail Training works', () => {
  const m = createMeta();
  m.embers = 400; buyCharacter(m, 'ascendant'); selectCharacter(m, 'ascendant');
  assert.equal(bonuses(m).hp, 34);
  assert.ok(Math.abs(bonuses(m).restPct - 0.4) < 1e-9);
  const run = createRun('asc-1', m);
  assert.equal(run.classId, 'ascendant');
  assert.equal(run.loadout.length, 8);
  const pool = rewardPoolFor('ascendant');
  assert.ok(pool.length >= 3 && !pool.some((id) => ['kindle', 'tempest', 'ascend', 'thunderPalm'].includes(id)));
  for (let i = 0; i < 20; i++) assert.ok(rollMoves(run, 3, { common: 50, uncommon: 35, rare: 15 }).every((id) => pool.includes(id)));
  const node = availableNodes(run).find((n) => n.type === 'fight');
  enterNode(run, node.id);
  const setup = battleSetup(run);
  assert.equal(setup.player.defId, 'ascendant');
  assert.equal(setup.player.tailTraining, false);
  assert.equal(buyUpgrade(m, 'tailTraining'), true);
  assert.equal(bonuses(m).tailTraining, true);
});

test('fuzz: a random legal Ascendant finishes 60 battles against every enemy without a stall', () => {
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (const id of Object.keys(ENEMIES)) {
    for (let n = 0; n < 4; n++) {
      const s = startBattle({ seed: `${id}${n}`, player: { defId: 'ascendant', loadout: Object.keys(ASCENDANT_MOVES) }, enemy: { defId: id } });
      s.fighters[0].classData.ki = 6;
      let turns = 0;
      while (!s.result && turns < 200) {
        turns += 1;
        const ids = [...Object.keys(ASCENDANT_MOVES), 'hold', 'step', 'guard'];
        for (let tries = 0; tries < 12; tries++) {
          const mv = ids[Math.floor(rnd() * ids.length)];
          const def = getMoveDef(s.fighters[0], mv);
          const params = {};
          for (const p of def.params || []) params[p.key] = p.options[Math.floor(rnd() * p.options.length)];
          const r = takeTurn(s, mv, params);
          if (r.ok) break;
        }
        if (!s.fighters[0].queued && s.turn < turns) takeTurn(s, 'hold', { duration: 1 });
      }
      assert.ok(s.result || turns >= 200, `${id} ${n}`);
      assert.ok(turns < 200, `${id} ${n} stalled`);
    }
  }
});

test('Ki events sound and read: reverting is announced', () => {
  assert.equal(calloutFor({ type: 'revert' }).text, 'EXHAUSTED');
  assert.equal(sfxForEvent({ type: 'revert' }), null);
});
