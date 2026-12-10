import { test } from 'node:test';
import assert from 'node:assert/strict';
import { whyNot, fuseDef, traitOf, fusedFromId } from '../src/core/fusion.js';
import { TRAITS } from '../src/data/fusionTraits.js';
import { playerMove, getMoveDef } from '../src/core/moves.js';
import { createRun, fuse, fuseBases, fuseDonors, forgeFuse, buyService, generateMap, battleSetup } from '../src/core/run.js';
import { createMeta, bankRun } from '../src/core/meta.js';
import { startBattle, takeTurn } from '../src/core/turn.js';

const fresh = () => { const r = createRun('fz', createMeta()); r.collection = ['poke', 'shinRake', 'shoulderRam', 'vault', 'jab', 'collarGrab']; r.loadout = [...r.collection]; r.upgrades = { poke: 2, shinRake: 1 }; return r; };

test('traits: each donor lists one, grabs take no armor, and a trait already present is refused', () => {
  assert.ok(TRAITS.length >= 6);
  assert.equal(whyNot(playerMove('poke'), 'shoulderRam'), '');
  assert.match(whyNot(playerMove('collarGrab'), 'shoulderRam'), /cannot/);
  assert.match(whyNot(playerMove('shinRake'), 'shinRake'), /already/);
  assert.match(whyNot(playerMove('poke'), 'jab'), /no trait/);
});

test('fused move: donor prefix + base name, cost +1, startup +1, trait applied', () => {
  const f = fuseDef(playerMove('poke'), playerMove('shoulderRam'));
  assert.equal(f.name, 'Armored Poke'); assert.equal(f.id, 'fz:poke:shoulderRam');
  assert.equal(f.cost, playerMove('poke').cost + 1); assert.equal(f.startup, playerMove('poke').startup + 1);
  assert.equal(f.armor, 1);
  assert.equal(playerMove('fz:poke:shoulderRam').name, 'Armored Poke');
  assert.equal(playerMove('fz:jab:jab'), null);
  void traitOf; void fusedFromId;
});

test('fusing consumes both, keeps the higher upgrade level and the carried slot', () => {
  const r = fresh();
  const id = fuse(r, 'poke', 'shinRake');
  assert.equal(id, 'fz:poke:shinRake');
  assert.ok(!r.collection.includes('poke') && !r.collection.includes('shinRake') && r.collection.includes(id));
  assert.ok(r.loadout.includes(id));
  assert.equal(r.upgrades[id], 2);
  assert.equal(fuse(r, 'jab', 'jab'), null);
  assert.ok(fuseBases(r).length && fuseDonors(r, 'jab').length);
});

test('a fused move works in a fight, with its upgrade level', () => {
  const r = fresh(); const id = fuse(r, 'poke', 'shoulderRam');
  r.current = { type: 'fight', id: 'x', stage: 'battle', data: { enemy: 'goblin' } };
  const s = startBattle(battleSetup(r));
  const def = getMoveDef(s.fighters[0], id);
  assert.equal(def.armor, 1); assert.ok(def.hit.damage >= playerMove('poke').hit.damage);
  const out = takeTurn(s, id, {});
  assert.ok(out.ok);
});

test('the forge altar fuses once for free; the shop service costs 80', () => {
  const r = fresh(); r.current = { type: 'forge', id: 'f', stage: 'node', data: { used: false } };
  assert.ok(forgeFuse(r, 'poke', 'shinRake')); assert.equal(forgeFuse(r, 'jab', 'shoulderRam'), null);
  const s = fresh(); s.gold = 100; s.current = { type: 'shop', id: 's', stage: 'node', data: { moves: [], charms: [], offers: [] } };
  assert.equal(buyService(s, 'fuse', 'poke|shoulderRam'), true); assert.equal(s.gold, 20);
  assert.equal(buyService(s, 'fuse', 'vault|shinRake'), false);
});

test('forge nodes appear on some maps and the Codex records fusions', () => {
  let n = 0; for (let i = 0; i < 60; i++) n += generateMap(`fg${i}`, 1).floors.flat().filter((x) => x.type === 'forge').length;
  assert.ok(n > 0);
  const m = createMeta(); m.upgrades.fusionCodex = 1;
  const r = fresh(); fuse(r, 'poke', 'shinRake'); r.over = { won: false, embers: 0 }; r.stats.fights = 1; bankRun(m, r);
  assert.deepEqual(m.fusions, ['fz:poke:shinRake']);
});
