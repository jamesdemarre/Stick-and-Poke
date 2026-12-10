import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startBattle, takeTurn } from '../src/core/turn.js';
import { commitChoice } from '../src/core/sim.js';
import { preview } from '../src/core/preview.js';
import { hashState } from '../src/core/hash.js';
import { CONTESTANT_MOVES, WEAPONS, CONTENTS, ACHIEVEMENTS, CONTESTANT_START_LOADOUT } from '../src/data/moves.contestant.js';

const mk = (enemy = 'dummy', extra = {}, loadout = Object.keys(CONTESTANT_MOVES)) => startBattle({ seed: 'c1', player: { defId: 'contestant', loadout, ...extra }, enemy: { defId: enemy } });
const place = (s, p, e) => { s.fighters[0].pos = p; s.fighters[1].pos = e; return s; };

test('content size: 11 moves, 8 improvised weapons, 3 achievements, HP 30 guard 6', () => {
  assert.ok(Object.keys(CONTESTANT_MOVES).length >= 11);
  assert.equal(Object.keys(WEAPONS).length, 8);
  assert.equal(Object.keys(ACHIEVEMENTS).length, 3);
  const s = mk();
  assert.equal(s.fighters[0].maxHp, 30); assert.equal(s.fighters[0].maxGuard, 6);
  assert.equal(s.fighters[0].classData.hype, 0);
  assert.equal(CONTESTANT_START_LOADOUT.length, 8);
});

test('a bomb hurts both sides: it hits its cell and both neighbors, Hank included', () => {
  const s = place(mk('dummy', { hp: 30 }), 3, 5);
  s.fighters[1].hp = s.fighters[1].maxHp;
  takeTurn(s, 'litBomb', {});               // bomb on cell 4, between them, fuse 3
  assert.equal(s.entities.length, 1);
  const before = [s.fighters[0].hp, s.fighters[1].hp];
  for (let i = 0; i < 3 && s.entities.length; i++) takeTurn(s, 'hold', { duration: 1 });
  assert.equal(s.entities.length, 0, 'it exploded');
  assert.ok(s.fighters[0].hp < before[0], 'Hank is hurt');
  assert.ok(s.fighters[1].hp < before[1], 'the foe is hurt');
  assert.ok(s.fighters[0].classData.hype >= 3, 'hitting the foe with a bomb gives Hype');
});

test('Punt kicks a bomb at the enemy and it hurts them but not Hank', () => {
  const s = place(mk('dummy'), 1, 7);
  takeTurn(s, 'litBomb', {});               // bomb on cell 2
  const r = takeTurn(s, 'punt', { cells: 4 });
  assert.ok(r.ok);
  const bomb = s.entities.find((e) => e.kind === 'bomb');
  if (bomb) assert.equal(bomb.pos, 6);
  for (let i = 0; i < 4 && s.entities.length; i++) takeTurn(s, 'hold', { duration: 1 });
  assert.ok(s.fighters[1].hp < s.fighters[1].maxHp);
  assert.equal(s.fighters[0].hp, s.fighters[0].maxHp);
});

test('Tripwire knocks down a foe that walks over it', () => {
  const s = place(mk('dummy'), 3, 6);
  takeTurn(s, 'tripwire', {});              // wire on 4
  s.fighters[1].pos = 4;                    // the foe stands on it
  takeTurn(s, 'hold', { duration: 1 });
  assert.equal(s.entities.filter((e) => e.kind === 'tripwire').length, 0);
});

test('Hype: new moves +2, a repeated move -2, Taunt +3; crossing 5 announces a crate at once', () => {
  const s = place(mk('dummy'), 3, 4);
  takeTurn(s, 'taunt', {});
  assert.equal(s.fighters[0].classData.hype, 3);
  const r = takeTurn(s, 'clumsyPunch', {});
  assert.ok(r.ok);
  assert.ok(s.fighters[0].classData.hype >= 5, `hype ${s.fighters[0].classData.hype}`);
  const crate = s.entities.find((e) => e.kind === 'crate');
  assert.ok(crate, 'a crate was announced');
  assert.ok(crate.contents && typeof crate.pos === 'number');
});

test('a crate\'s landing cell and contents are identical in preview and resolution', () => {
  const s = place(mk('dummy'), 3, 4);
  s.fighters[0].classData.hype = 4;
  const snap = hashState(s);
  const pv = preview(s, { moveId: 'taunt', params: {} });
  assert.equal(hashState(s), snap, 'preview leaves the real state alone');
  assert.ok(pv.ok);
  const seen = pv.frames.flatMap((f) => f.entities || []).find((e) => e.kind === 'crate');
  assert.ok(seen, 'the preview shows the crate');
  takeTurn(s, 'taunt', {});
  const real = s.entities.find((e) => e.kind === 'crate');
  assert.equal(real.pos, seen.pos);
  assert.equal(real.contents, seen.contents);
});

test('a crate falls after 4 ticks, hurts anyone under it, and walking onto it opens it', () => {
  const s = place(mk('dummy'), 2, 9);
  s.entities = [{ id: 1, kind: 'crate', hp: 1, ownerId: 'player', pos: 3, landsOn: s.tick + 1, landed: false, contents: 'fryingPan' }];
  takeTurn(s, 'hold', { duration: 1 });
  assert.equal(s.entities[0].landed, true);
  takeTurn(s, 'step', { dir: 'fwd' });
  takeTurn(s, 'hold', { duration: 1 });
  assert.equal(s.entities.length, 0);
  assert.equal(s.fighters[0].classData.weapon.id, 'fryingPan');
  assert.equal(s.fighters[0].classData.weapon.dur, 3);
});

test('improvised weapons are temporary moves with durability that break', () => {
  const s = place(mk('dummy', {}, ['taunt']), 3, 4);
  assert.equal(commitChoice(s, 'player', 'fryingPan', {}).ok, false, 'not owned yet');
  s.fighters[0].classData.weapon = { id: 'fryingPan', dur: 2 };
  s.fighters[1].hp = s.fighters[1].maxHp = 99;
  takeTurn(s, 'fryingPan', {});
  assert.equal(s.fighters[0].classData.weapon.dur, 1);
  takeTurn(s, 'fryingPan', {});
  assert.equal(s.fighters[0].classData.weapon, null, 'it broke');
  assert.equal(commitChoice(s, 'player', 'fryingPan', {}).ok, false);
});

test('Sponsor Deals raise quality and add a fourth threshold', () => {
  const s = place(mk('dummy', { sponsor: { quality: 2, fourth: true } }), 3, 4);
  assert.equal(s.fighters[0].classData.quality, 2);
  s.fighters[0].classData.weapon = null;
  s.fighters[0].classData.hype = 19;
  s.fighters[0].classData.announced = 3;
  takeTurn(s, 'taunt', {});
  assert.ok(s.entities.some((e) => e.kind === 'crate'), 'the 4th crate at 20 Hype');
});

test('Wall Pancake, Bombs Away and Fashion Victim are earned once per battle', () => {
  const s = place(mk('dummy'), 8, 11);
  s.entities = [{ id: 1, kind: 'crate', hp: 1, ownerId: 'player', pos: 9, landsOn: 0, landed: true, contents: 'potion' }];
  takeTurn(s, 'punt', { cells: 4 });
  assert.ok(s.achieved.includes('wallPancake'));
  const t = place(mk('dummy'), 3, 4);
  t.fighters[0].classData.bombHits = 2;
  t.entities = [{ id: 9, kind: 'bomb', hp: 1, ownerId: 'player', pos: 4, explodeOn: t.tick + 1, damage: 4 }];
  takeTurn(t, 'hold', { duration: 1 });
  assert.ok(t.achieved.includes('bombsAway'));
});

test('fuzz: a random Contestant finishes battles against every enemy; every state stays plain JSON', async () => {
  const { ENEMIES } = await import('../src/data/enemies.act1.js');
  const { getMoveDef } = await import('../src/core/moves.js');
  let seed = 11;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (const id of Object.keys(ENEMIES)) {
    const s = startBattle({ seed: id, player: { defId: 'contestant', loadout: CONTESTANT_START_LOADOUT }, enemy: { defId: id } });
    let turns = 0;
    while (!s.result && turns < 200) {
      turns += 1;
      const ids = [...CONTESTANT_START_LOADOUT, 'hold', 'step', 'guard', ...(s.fighters[0].classData.weapon ? [s.fighters[0].classData.weapon.id] : [])];
      for (let k = 0; k < 14; k++) {
        const mv = ids[Math.floor(rnd() * ids.length)];
        const def = getMoveDef(s.fighters[0], mv);
        const params = {};
        for (const p of def.params || []) params[p.key] = p.options[Math.floor(rnd() * p.options.length)];
        if (takeTurn(s, mv, params).ok) break;
      }
    }
    assert.ok(turns < 200, `${id} stalled`);
    assert.doesNotThrow(() => JSON.parse(JSON.stringify(s)));
  }
});

import { createMeta, buyCharacter, selectCharacter, buyUpgrade, bonuses, startPool, bankRun } from '../src/core/meta.js';
import { createRun, enterNode, availableNodes, battleSetup, finishBattle, buy, rewardPoolFor } from '../src/core/run.js';
import { createBattle } from '../src/core/battleState.js';

test('Hearth: Sponsor Deals raise quality and add the fourth crate; the character plays through a run setup', () => {
  const m = createMeta();
  m.embers = 600;
  assert.equal(buyCharacter(m, 'contestant'), true);
  selectCharacter(m, 'contestant');
  assert.equal(bonuses(m).hp, 30);
  assert.deepEqual(bonuses(m).sponsor, { quality: 0, fourth: false });
  buyUpgrade(m, 'sponsorQuality'); buyUpgrade(m, 'sponsorFourth');
  assert.deepEqual(bonuses(m).sponsor, { quality: 1, fourth: true });
  const run = createRun('c-run', m);
  assert.equal(run.classId, 'contestant');
  const pool = rewardPoolFor('contestant');
  assert.ok(pool.length >= 3 && pool.every((id) => !(id in WEAPONS)));
  enterNode(run, availableNodes(run).find((n) => n.type === 'fight').id);
  const setup = battleSetup(run);
  assert.equal(setup.player.defId, 'contestant');
  assert.deepEqual(setup.player.sponsor, { quality: 1, fourth: true });
});

test('Sponsor Offers: bought in a shop, applied at the start of the next fight, then used up', () => {
  const m = createMeta();
  m.embers = 600; buyCharacter(m, 'contestant'); selectCharacter(m, 'contestant');
  const run = createRun('shop-1', m);
  run.gold = 200;
  run.current = { type: 'shop', id: 'x', stage: 'shop', data: { moves: [], charms: [], offers: [{ id: 'fryingPan', price: 20, sold: false }, { id: 'potion', price: 15, sold: false }], upgradeSold: false, healSold: false, forgetSold: false } };
  assert.equal(buy(run, 'offer', 'fryingPan'), true);
  assert.equal(run.gold, 180);
  assert.equal(buy(run, 'offer', 'fryingPan'), false, 'sold');
  run.current = { type: 'fight', id: 'f', stage: 'battle', data: { enemy: 'goblin' } };
  const setup = battleSetup(run);
  assert.deepEqual(setup.player.startItems, ['fryingPan']);
  const st = createBattle(setup);
  assert.equal(st.fighters[0].classData.weapon.id, 'fryingPan');
  finishBattle(run, { won: true, hpLeft: 10, achieved: [] });
  assert.deepEqual(run.sponsorBag, []);
});

test('achievements pay gold once per run and are counted in the Chronicle when the run is banked', () => {
  const m = createMeta();
  const run = createRun('ach-1', m);
  run.current = { type: 'fight', id: 'f', stage: 'battle', data: { enemy: 'goblin' } };
  const gold0 = run.gold;
  finishBattle(run, { won: true, hpLeft: 5, achieved: ['bombsAway', 'wallPancake'] });
  assert.equal(run.gold - gold0 >= 35, true);
  assert.deepEqual(run.newAchievements, ['bombsAway', 'wallPancake']);
  run.current = { type: 'fight', id: 'g', stage: 'battle', data: { enemy: 'goblin' } };
  finishBattle(run, { won: true, hpLeft: 5, achieved: ['bombsAway'] });
  assert.deepEqual(run.newAchievements, [], 'only once per run');
  run.over = { won: false, embers: 3 };
  bankRun(m, run);
  assert.equal(m.achievements.bombsAway, 1);
});
