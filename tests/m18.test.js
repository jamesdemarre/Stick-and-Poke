import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, stagesOfAct, bossStageOfAct } from '../src/data/stages.js';
import { makeStage, tickPits, edgeHit, cliffDir } from '../src/core/stages.js';
import { startBattle, takeTurn } from '../src/core/turn.js';
import { commitChoice, runUntilHalt } from '../src/core/sim.js';
import { generateMap, createRun, battleSetup, enterNode, availableNodes } from '../src/core/run.js';
import { createMeta } from '../src/core/meta.js';
import { chooseIntent } from '../src/core/ai.js';
import { hashState } from '../src/core/hash.js';

const fight = (stageId, extra = {}, enemy = 'dummy', seed = 's18') =>
  startBattle({ seed, stage: makeStage(stageId), player: { defId: 'fighter', loadout: ['haymaker', 'poke', 'shoulderRam', 'collarGrab'], ...extra }, enemy: { defId: enemy } });

test('the launch stages exist with the spec edges', () => {
  assert.deepEqual(STAGES.ravineLedge.edges, { left: 'wall', right: 'cliff' });
  assert.equal(STAGES.oldMill.edges.left, 'breakable');
  assert.equal(STAGES.rottenBridge.width, 8); assert.deepEqual(STAGES.rottenBridge.edges, { left: 'cliff', right: 'cliff' });
  assert.equal(STAGES.sunkenGraveyard.pits.length, 2);
  assert.equal(STAGES.volcanoRim.pits.length, 1);
  assert.deepEqual(STAGES.castleGate.edges, { left: 'breakable', right: 'breakable' });
  assert.deepEqual(stagesOfAct(1).sort(), ['forestClearing', 'oldMill', 'ravineLedge']);
  for (const a of [1, 2, 3]) assert.ok(STAGES[bossStageOfAct(a)].boss);
});

test('a cliff edge: knockback past the last cell is an instant ring-out', () => {
  const s = fight('ravineLedge');
  s.fighters[0].pos = 9; s.fighters[1].pos = 10;
  takeTurn(s, 'haymaker', {});
  assert.equal(s.fighters[1].hp, 0);
  assert.ok(s.result && s.result.winner === 'player');
});

test('a ring-out works against the player too', () => {
  const s = startBattle({ seed: 'r', stage: makeStage('ravineLedge'), player: { defId: 'fighter', pos: 10 }, enemy: { defId: 'dummy', pos: 9 } });
  const f = s.fighters[0];
  const ev = [];
  assert.equal(edgeHit(s, f, 1, false, ev, 1), 'ringout');
  assert.equal(f.hp, 0); assert.equal(ev[0].type, 'ringOut');
});

test('bosses are heavy: they only go over below 25% HP; the Grappling Hook saves you once', () => {
  const s = fight('ravineLedge', {}, 'warden');
  const b = s.fighters[1];
  assert.equal(edgeHit(s, b, 1, true, [], 1), 'wall');
  assert.ok(b.hp > 0);
  b.hp = Math.floor(b.maxHp * 0.2);
  assert.equal(edgeHit(s, b, 1, true, [], 1), 'ringout');
  const h = fight('ravineLedge', { charms: ['grapplingHook'] });
  const p = h.fighters[0]; p.hp = 12;
  const ev = [];
  assert.equal(edgeHit(h, p, 1, false, ev, 1), null);
  assert.equal(p.hp, 1); assert.equal(ev[0].type, 'hook');
  assert.equal(edgeHit(h, p, 1, false, [], 1), 'ringout', 'only once per fight');
});

test('a breakable wall has 3 HP: each splat cracks it, and it becomes a cliff when it breaks', () => {
  const s = fight('oldMill');
  const d = s.fighters[1];
  const ev = [];
  for (let i = 0; i < 2; i++) assert.equal(edgeHit(s, d, -1, false, ev, 1), 'broke');
  assert.equal(s.stage.edges.left, 'breakable'); assert.equal(s.stage.wallHp.left, 1);
  edgeHit(s, d, -1, false, ev, 1);
  assert.equal(s.stage.edges.left, 'cliff');
  assert.ok(ev.some((e) => e.type === 'wallBreak'));
  assert.equal(edgeHit(s, d, -1, false, [], 1), 'ringout');
});

test('pits: a fighter on one falls for 3 damage, is knocked down and put on the nearest safe cell', () => {
  const s = fight('sunkenGraveyard');
  const f = s.fighters[0];
  f.pos = 4; const hp = f.hp;
  const ev = [];
  tickPits(s, ev);
  assert.equal(f.hp, hp - 3);
  assert.equal(f.stun.kind, 'knockdown');
  assert.ok(![4, 7].includes(f.pos));
  assert.ok(ev.some((e) => e.type === 'pitFall'));
  f.pos = 7; f.airTicks = 2; const hp2 = f.hp; tickPits(s, []);
  assert.equal(f.hp, hp2, 'airborne fighters pass over a pit');
});

test('enemies stay away from a cliff edge unless reckless', () => {
  const s = startBattle({ seed: 'a', stage: makeStage('rottenBridge'), player: { defId: 'fighter', pos: 3 }, enemy: { defId: 'goblin', pos: 7 } });
  assert.equal(cliffDir(s, s.fighters[1]), 1);
  const intent = chooseIntent(s, s.fighters[1]);
  assert.equal(intent.moveId, 'step');
});

test('the map gives each fight node a stage from its act; bosses have their own', () => {
  const m = generateMap('stg', 1);
  const fights = m.floors.flat().filter((n) => n.type === 'fight' || n.type === 'elite');
  assert.ok(fights.length && fights.every((n) => stagesOfAct(1).includes(n.stage)));
  assert.equal(m.floors.flat().find((n) => n.type === 'boss').stage, bossStageOfAct(1));
  const run = createRun('stg', createMeta());
  const n = availableNodes(run).find((x) => x.type === 'fight');
  enterNode(run, n.id);
  const setup = battleSetup(run);
  assert.equal(setup.stage.stageId, n.stage);
  assert.equal(setup.stage.width, STAGES[n.stage].width);
});

test('determinism holds with cliffs, pits and cracks, and a fuzz run never throws', () => {
  const go = () => { const s = fight('sunkenGraveyard', {}, 'goblin', 'dd'); for (const [m, p] of [['haymaker', {}], ['poke', {}], ['shoulderRam', {}], ['poke', {}]]) { if (s.result) break; takeTurn(s, m, p); } return s; };
  assert.equal(hashState(go()), hashState(go()));
  for (const id of Object.keys(STAGES)) {
    const s = fight(id, {}, 'troll', `fz-${id}`);
    let n = 0;
    while (!s.result && n++ < 60) { const ids = ['poke', 'haymaker', 'shoulderRam', 'collarGrab', 'hold', 'step']; const m = ids[(n * 3) % ids.length]; const r = takeTurn(s, m, m === 'hold' ? { duration: 2 } : m === 'step' ? { dir: n % 2 ? 'fwd' : 'back' } : {}); if (!r.ok) takeTurn(s, 'hold', { duration: 1 }); }
    JSON.parse(JSON.stringify(s));
  }
  void commitChoice; void runUntilHalt;
});
