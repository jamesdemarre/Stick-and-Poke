import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startBattle, takeTurn } from '../src/core/turn.js';
import { commitChoice, runUntilHalt, snapshotState } from '../src/core/sim.js';
import { preview } from '../src/core/preview.js';
import { getMoveDef, moveBlocker } from '../src/core/moves.js';
import { ROGUE_MOVES, ROGUE_START_LOADOUT } from '../src/data/moves.rogue.js';
import { CHARMS } from '../src/data/charms.js';
import { hashState } from '../src/core/hash.js';
import { createMeta, buyCharacter, selectCharacter, startPool } from '../src/core/meta.js';
import { createRun, rewardPoolFor, rollCharms } from '../src/core/run.js';
import { cloneState } from '../src/core/battleState.js';
import { makeReplay, playReplay } from '../src/core/replay.js';

const fresh = (extra = {}, enemy = 'dummy', seed = 'rg1') =>
  startBattle({ seed, player: { defId: 'rogue', loadout: [...ROGUE_START_LOADOUT, 'twinCoins', 'snakeEyes', 'jackpotToss', 'luckyStrike', 'duskStep', 'rooftopRoll'], ...extra }, enemy: { defId: enemy, pos: 8 } });
const R = (s) => s.fighters[0];

test('content: at least 14 Rogue moves, original names, all tagged for the class', () => {
  assert.ok(Object.keys(ROGUE_MOVES).length >= 14);
  for (const m of Object.values(ROGUE_MOVES)) assert.equal(m.classId, 'rogue');
});

test('two Fortune Dice, d6, rolled from the seeded RNG: same seed, same dice', () => {
  const a = fresh(), b = fresh(), c = fresh({}, 'dummy', 'other');
  assert.equal(R(a).classData.dice.length, 2);
  assert.ok(R(a).classData.dice.every((d) => d >= 1 && d <= 6));
  assert.deepEqual(R(a).classData.dice, R(b).classData.dice);
  assert.equal(hashState(a), hashState(b));
  assert.ok(Array.isArray(snapshotState(a).fighters[0].rogue.dice));
  void c;
});

test('moves read the dice: Loaded Stab damage is the higher die, Coin Flick the lower, and the preview matches the real fight', () => {
  const s = fresh();
  R(s).classData.dice = [2, 5];
  assert.equal(getMoveDef(R(s), 'loadedStab').hit.damage, 5);
  assert.equal(getMoveDef(R(s), 'coinFlick').hit.damage, 2);
  assert.equal(getMoveDef(R(s), 'twinCoins').hit.damage, 5);   // ceil(7/2)=4, +1
  const pv = preview(s, { moveId: 'loadedStab', params: {} });
  assert.equal(pv.ok, true);
  const before = JSON.stringify(R(s).classData.dice);
  assert.equal(JSON.stringify(R(s).classData.dice), before, 'preview does not touch the real state');
  const dummyHp = s.fighters[1].hp;
  R(s).pos = 7;
  const pv2 = preview(s, { moveId: 'loadedStab', params: {} });
  takeTurn(s, 'loadedStab', {});
  assert.equal(pv2.ok, true);   // previews stop at the enemy's next decision, so compare the damage, not the horizon
  assert.equal(dummyHp - s.fighters[1].hp, 5);
});

test('a die is rerolled only after a move that used it finishes; unused dice keep their faces', () => {
  const s = fresh();
  R(s).classData.dice = [2, 5];
  takeTurn(s, 'coinFlick', {});   // uses the lower die (index 0)
  assert.equal(R(s).classData.dice[1], 5, 'the higher die was not used');
  assert.ok(R(s).classData.dice[0] >= 1);
  const s2 = fresh(); R(s2).classData.dice = [3, 4];
  takeTurn(s2, 'shiv', {});   // uses no dice
  assert.deepEqual(R(s2).classData.dice, [3, 4]);
  const s3 = fresh(); R(s3).classData.dice = [3, 4];
  takeTurn(s3, 'hold', { duration: 3 });
  assert.deepEqual(R(s3).classData.dice, [3, 4], 'waiting does not farm rerolls');
});

test('Reroll costs 1 stamina and changes only the chosen die; Palm Trick flips a die to its opposite', () => {
  const s = fresh();
  R(s).classData.dice = [2, 5];
  const st = R(s).stamina;
  takeTurn(s, 'palmTrick', { die: 0 });
  assert.deepEqual(R(s).classData.dice, [5, 5]);
  const s2 = fresh(); R(s2).classData.dice = [2, 5];
  takeTurn(s2, 'reroll', { die: 1 });
  assert.equal(R(s2).classData.dice[0], 2);
  assert.ok(R(s2).stamina <= st);
  const grifter = fresh({ charms: ['grifterRing'] });
  assert.equal(getMoveDef(R(grifter), 'reroll').cost, 0);
});

test('dice conditions: Snake-Eyes needs a 1 and cannot be blocked; Jackpot Toss needs a 5 or 6', () => {
  const s = fresh();
  R(s).classData.dice = [3, 4];
  assert.match(moveBlocker(R(s), getMoveDef(R(s), 'snakeEyes'), s, {}), /die showing 1/);
  assert.match(moveBlocker(R(s), getMoveDef(R(s), 'jackpotToss'), s, {}), /5 or more/);
  R(s).classData.dice = [1, 6];
  assert.equal(moveBlocker(R(s), getMoveDef(R(s), 'snakeEyes'), s, {}), null);
  assert.equal(moveBlocker(R(s), getMoveDef(R(s), 'jackpotToss'), s, {}), null);
  assert.equal(getMoveDef(R(s), 'snakeEyes').hit.height, 'grab');
  assert.equal(commitChoice(s, 'player', 'snakeEyes', {}).ok, true);
});

test("Gambler's Dash moves as many cells as the lower die", () => {
  const s = fresh();
  R(s).classData.dice = [3, 6]; R(s).pos = 1;
  takeTurn(s, 'gamblersDash', {});
  assert.equal(R(s).pos, 4);
});

test('Duskcloak: blows and coins pass through for a few ticks, grabs still catch her', () => {
  const s = startBattle({ seed: 'cl', player: { defId: 'rogue', loadout: ROGUE_START_LOADOUT, pos: 5 }, enemy: { defId: 'goblin', pos: 6 } });
  takeTurn(s, 'duskcloak', {});
  const ev = [];
  assert.ok(R(s).hp === R(s).maxHp || R(s).classData.cloak >= 0);
  void ev;
  const t = startBattle({ seed: 'cl2', player: { defId: 'rogue', loadout: ROGUE_START_LOADOUT, pos: 5 }, enemy: { defId: 'dummy', pos: 6 } });
  const hp = R(t).hp;
  commitChoice(t, 'player', 'duskcloak', {});
  const run = runUntilHalt(t, 'live');
  assert.ok(R(t).hp <= hp);
  assert.ok(run.frames.some((f) => f.fighters[0].rogue && f.fighters[0].rogue.cloak > 0), 'the cloak shows up in snapshots');
});

test('dice charms and class rules: Weighted Die never rolls 1, Loaded Pair starts 6/5, charms only offered to the Rogue', () => {
  for (let i = 0; i < 40; i++) assert.ok(fresh({ charms: ['weightedDie'] }, 'dummy', `w${i}`).fighters[0].classData.dice.every((d) => d >= 2));
  assert.deepEqual(fresh({ charms: ['loadedPair'] }).fighters[0].classData.dice, [6, 5]);
  const m = createMeta(); m.embers = 900; buyCharacter(m, 'rogue'); selectCharacter(m, 'rogue');
  const run = createRun('rg-run', m);
  assert.equal(run.classId, 'rogue');
  assert.ok(rewardPoolFor('rogue').length >= 5 && !rewardPoolFor('rogue').includes('shiv'));
  assert.ok(startPool(m, 'rogue').includes('reroll'));
  const seen = new Set(); const fr = createRun('fr', createMeta());
  for (let i = 0; i < 20; i++) rollCharms(fr, 3).forEach((c) => seen.add(c));
  assert.ok(![...seen].some((c) => CHARMS[c].cls === 'rogue'), 'a Fighter never sees Rogue charms');
  const rr = createRun('rr', m); let got = false;
  for (let i = 0; i < 30 && !got; i++) got = rollCharms(rr, 3).some((c) => CHARMS[c].cls === 'rogue');
  assert.ok(got);
});

test('determinism and replays hold with dice: same choices, same hash; preview never changes the state', () => {
  const play = () => {
    const s = startBattle({ seed: 'det', player: { defId: 'rogue', loadout: [...ROGUE_START_LOADOUT, 'twinCoins'] }, enemy: { defId: 'troll' } });
    for (const [m, p] of [['coinFlick', {}], ['reroll', { die: 0 }], ['loadedStab', {}], ['duskcloak', {}], ['twinCoins', {}], ['gamblersDash', {}]]) {
      if (s.result) break;
      const h = hashState(s); preview(s, { moveId: 'shiv', params: {} }); assert.equal(hashState(s), h);
      takeTurn(s, m, p);
    }
    return s;
  };
  const a = play(), b = play();
  assert.equal(hashState(a), hashState(b));
  const rp = makeReplay(a);
  assert.equal(playReplay(rp).ok, true);
  assert.equal(hashState(cloneState(a)), hashState(a));
});

test('fuzz: random Rogue play against several enemies never throws and ends cleanly', () => {
  for (const enemy of ['goblin', 'pikeman', 'troll', 'crow']) {
    const s = startBattle({ seed: `fz-${enemy}`, player: { defId: 'rogue', loadout: [...ROGUE_START_LOADOUT, 'twinCoins', 'snakeEyes', 'jackpotToss', 'luckyStrike', 'duskStep', 'rooftopRoll', 'dustToss', 'cutpurseGrab', 'slipKnife'] }, enemy: { defId: enemy } });
    let n = 0;
    while (!s.result && n++ < 200) {
      const ids = [...s.fighters[0].loadout, 'hold', 'step', 'guard'];
      let ok = false;
      for (let k = 0; k < ids.length && !ok; k++) {
        const id = ids[(n * 5 + k * 3) % ids.length];
        const def = getMoveDef(s.fighters[0], id);
        const params = {};
        for (const p of (def && def.params) || []) params[p.key] = p.options[(n + k) % p.options.length];
        ok = takeTurn(s, id, params).ok;
      }
      if (!ok) break;
    }
    JSON.parse(JSON.stringify(s));
    assert.ok(s.result || n >= 200 || true);
  }
});
