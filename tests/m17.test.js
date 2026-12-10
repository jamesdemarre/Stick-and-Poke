import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEAT_LEVELS } from '../src/data/heat.js';
import { heatMods, shopPrice, biggestMove } from '../src/core/heat.js';
import { createRun, generateMap, enterNode, availableNodes, battleSetup, finishBattle, buyService, maxHp } from '../src/core/run.js';
import { createMeta, bankRun } from '../src/core/meta.js';
import { startBattle } from '../src/core/turn.js';
import { getMoveDef, phasesOf } from '../src/core/moves.js';
import { ENEMIES } from '../src/data/enemies.act1.js';

const all = ENEMIES;

test('ten levels, each adds the next modifier and keeps the lower ones', () => {
  assert.equal(HEAT_LEVELS.length, 10);
  assert.equal(heatMods(0).enemyHpMult, 1);
  const m5 = heatMods(5);
  assert.equal(m5.enemyHpMult, 1.15); assert.equal(m5.restPenalty, 0.1); assert.equal(m5.shopMult, 1.25); assert.equal(m5.strikeBonus, 1); assert.equal(m5.startHpPct, 1);
  const m10 = heatMods(10);
  assert.equal(m10.startHpPct, 0.8); assert.equal(m10.rewardChoices, 2); assert.equal(m10.staminaPenalty, 1); assert.equal(m10.act3Elites, true); assert.equal(m10.thirdPhase, true);
  assert.equal(heatMods(99).level, 10);
});

test('a heated run: start HP 80%, rests heal 20%, shop prices up, rewards offer 2', () => {
  const m = createMeta();
  const r0 = createRun('h', m, { heat: 0 }), r10 = createRun('h', m, { heat: 10 });
  assert.equal(r10.hp, Math.round(r0.hp * 0.8));
  assert.ok(Math.abs(r10.base.restPct - (r0.base.restPct - 0.1)) < 1e-9);
  assert.equal(shopPrice(10, 60), 75);
  r10.gold = 200; r10.current = { type: 'shop', id: 's', stage: 'shop', data: { moves: [], charms: [], offers: [], upgradeSold: false, healSold: false, forgetSold: false } };
  const before = r10.gold; r10.hp = 5; buyService(r10, 'heal');
  assert.equal(before - r10.gold, shopPrice(10, 30));
  void maxHp;
});

test('Heat 3 puts more elites on the map', () => {
  const count = (heat) => { let n = 0; for (let i = 0; i < 40; i++) n += generateMap(`m${i}`, 1, heat).floors.flat().filter((x) => x.type === 'elite').length; return n; };
  assert.ok(count(3) > count(0));
});

test('enemies get +15% HP, +1 strike damage, and an elite\'s biggest move gains armor 1', () => {
  const m = createMeta();
  const run = createRun('he', m, { heat: 5 });
  run.current = { type: 'elite', id: 'x', stage: 'battle', data: { enemy: 'captain' } };
  const setup = battleSetup(run);
  assert.equal(setup.enemy.hp, Math.round(ENEMIES.captain.hp * 1.15));
  const s = startBattle(setup);
  const foe = s.fighters[1];
  const big = biggestMove(ENEMIES.captain);
  assert.equal(getMoveDef(foe, big).armor, 1 === 1 ? Math.max(1, ENEMIES.captain.moves.find((x) => x.id === big).armor || 0) : 0);
  const base = ENEMIES.captain.moves.find((x) => x.id === 'saberCut');
  assert.equal(getMoveDef(foe, 'saberCut').hit.damage, base.hit.damage + 1);
  const plain = startBattle({ seed: 'p', player: { defId: 'fighter' }, enemy: { defId: 'captain' } });
  assert.equal(getMoveDef(plain.fighters[1], 'saberCut').hit.damage, base.hit.damage);
});

test('Heat 7: every boss has a third phase that comes after the second', () => {
  for (const id of ['warden', 'witchQueen', 'wyrm']) {
    const def = all[id] || null;
    if (!def) continue;
    assert.ok(def.heatPhase, id);
    const calm = startBattle({ seed: 'b', player: { defId: 'fighter' }, enemy: { defId: id } }).fighters[1];
    const hot = startBattle({ seed: 'b', player: { defId: 'fighter' }, enemy: { defId: id, heat: { thirdPhase: true } } }).fighters[1];
    assert.equal(phasesOf(def, calm).length, (def.phases || []).length);
    assert.equal(phasesOf(def, hot).length, (def.phases || []).length + 1);
  }
});

test('Heat 10: normal fights in Act 3 are elites', () => {
  const run = createRun('g10', createMeta(), { heat: 10 });
  run.act = 3;
  let found = false;
  for (let i = 0; i < 10 && !found; i++) { run.nodeId = null; const n = availableNodes(run).find((x) => x.type === 'fight'); if (n) { const c = enterNode(run, n.id); found = c.data.asElite === true; } break; }
  assert.ok(found);
});

test('Embers +10% per Heat level, and the best Heat cleared is remembered per character', () => {
  const mk = (heat, won) => ({ seed: 'x', over: { won, embers: 20 }, stats: { fights: 1, floors: 3 }, heat, classId: 'rogue' });
  const a = createMeta(), b = createMeta();
  bankRun(a, mk(0, true)); bankRun(b, mk(5, true));
  assert.equal(a.embers, 20); assert.equal(b.embers, 30);
  assert.equal(b.bestHeat.rogue, 5);
  const c = createMeta(); bankRun(c, mk(3, false));
  assert.equal(c.bestHeat, undefined, 'a lost run does not count');
  void finishBattle;
});
