import { test } from 'node:test';
import assert from 'node:assert/strict';
import { studyMoves, buildRival, pickLine, rivalOf, rivalHp } from '../src/core/rival.js';
import { RIVAL_LINES } from '../src/data/rival.js';
import { generateMap, createRun, enterNode, availableNodes, battleSetup, finishBattle } from '../src/core/run.js';
import { createMeta, bankRun } from '../src/core/meta.js';
import { startBattle, takeTurn } from '../src/core/turn.js';
import { createRng } from '../src/core/rng.js';
import { playerMove } from '../src/core/moves.js';

test('at least 40 conditional lines', () => assert.ok(RIVAL_LINES.length >= 40));

test('he studies the three most-used shared moves; class moves are replaced', () => {
  assert.deepEqual(studyMoves({ poke: 5, vault: 3, jab: 2, shinRake: 1 }, 'fighter').moves, ['poke', 'vault', 'jab']);
  const d = studyMoves({ 'card:x': 9 }, 'duelist');
  assert.equal(d.moves.length, 3); assert.equal(d.confused, true);
});

test('his kit: signature moves plus copies, scaling with level', () => {
  const a = buildRival(1, ['poke', 'jab', 'shinRake']), b = buildRival(5, ['poke', 'jab', 'shinRake']);
  for (const id of ['gloriousThrust', 'capeFlourish', 'championsRiposte', 'poke', 'jab', 'shinRake']) assert.ok(a.moves.some((m) => m.id === id), id);
  assert.ok(rivalHp(5) > rivalHp(1)); assert.equal(b.hp, rivalHp(5));
  assert.ok(b.moves.find((m) => m.id === 'poke').hit.damage > a.moves.find((m) => m.id === 'poke').hit.damage);
  assert.ok(b.behavior.length > a.behavior.length);
});

test('lines pick the most specific match', () => {
  const rng = createRng('l');
  assert.match(pickLine({ when: 'before', killedBy: 'goblin', cls: 'fighter', level: 1, wins: 1, last: 'lost', heat: 0, act: 1 }, rng), /goblin|stick/i);
  assert.ok(pickLine({ when: 'after', outcome: 'won', level: 1, wins: 0, last: null, heat: 0, act: 1, cls: 'fighter' }, rng).length > 5);
});

test('every act has one Rival node on an elite spot', () => {
  for (const act of [1, 2, 3]) assert.equal(generateMap('rv', act).floors.flat().filter((n) => n.rival).length, 1);
});

test('the rival fight is playable and a win levels him up, pays 8 Embers, and settles at level 5 in Act 3', () => {
  const run = createRun('rv1', createMeta());
  const node = run.map.floors.flat().find((n) => n.rival);
  const parent = run.map.floors.flat().find((n) => n.next.includes(node.id));
  run.nodeId = parent.id; run.current = null; run.actCleared = 0;
  const cur = enterNode(run, node.id);
  assert.equal(cur.data.enemy, 'rival');
  const s = startBattle(battleSetup(run));
  assert.equal(s.fighters[1].defId, 'rival');
  for (let i = 0; i < 6 && !s.result; i++) takeTurn(s, 'poke', {});
  const before = run.stats.embers;
  finishBattle(run, { won: true, hpLeft: 10 });
  assert.equal(run.stats.embers - before, 5 + 8);
  assert.equal(run.rival.level, 2);
  const m = createMeta();
  run.moveUse = { poke: 4, jab: 2 }; run.over = { won: false, embers: 0 }; run.stats.fights = 1;
  bankRun(m, run);
  assert.equal(rivalOf(m).level, 2); assert.deepEqual(rivalOf(m).studied.slice(0, 2), ['poke', 'jab']);
  const r5 = createRun('rv2', Object.assign(createMeta(), { rival: { level: 5, wins: 4, settled: false, studied: ['poke'], confused: false, killedBy: null, last: 'won', lastClass: null, lastHeat: 0 } }));
  r5.act = 3; r5.current = { type: 'elite', id: 'x', stage: 'battle', data: { enemy: 'rival', rival: true } };
  finishBattle(r5, { won: true, hpLeft: 5 });
  assert.equal(r5.settledRival, true);
  r5.over = { won: true, embers: 0 }; const m5 = createMeta(); bankRun(m5, r5);
  assert.equal(rivalOf(m5).settled, true);
  const next = createRun('rv3', m5);
  assert.ok(next.loadout.includes('valesGambit'));
  assert.ok(playerMove('valesGambit'));
});
