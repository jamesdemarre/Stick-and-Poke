import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMeta, buyUpgrade, nextCost, unlockMove, moveCost, bankRun, bonuses, setStartLoadout, startingLoadout, tierOf } from '../src/core/meta.js';
import { newSave, serialize, deserialize, migrate, SAVE_VERSION, defaultSettings } from '../src/core/save.js';
import { createStorage, SAVE_KEY } from '../src/platform/storage.js';
import { createRun, enterNode, availableNodes, finishBattle, claim, abandon, rest, rollMoves, battleSetup, leaveNode } from '../src/core/run.js';
import { UPGRADES, SMITH_MOVES, STARTER_UNLOCKS } from '../src/data/hearth.js';
import { FIGHTER_START_LOADOUT } from '../src/data/moves.fighter.js';
import { startBattle, takeTurn } from '../src/core/turn.js';
import { hashState } from '../src/core/hash.js';
import { createRng, nextInt } from '../src/core/rng.js';
import { randomChoice } from './engine-helpers.js';
import { runUntilHalt } from '../src/core/sim.js';
import { AI_OPTS } from '../src/core/turn.js';

const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m }; };

test('16. save round-trip: serialize, deserialize and deep-equal, with a run and a battle in progress', () => {
  const save = newSave();
  save.meta.embers = 77; save.meta.upgrades.yardHp = 2;
  const run = createRun('rt', save.meta);
  enterNode(run, availableNodes(run)[0].id);
  const b = startBattle(battleSetup(run));
  takeTurn(b, 'poke', {});
  run.battle = b;
  save.run = run;
  const text = serialize(save);
  const back = deserialize(text);
  assert.equal(back.ok, true);
  assert.deepEqual(back.save, JSON.parse(text));
  assert.equal(hashState(back.save.run.battle), hashState(b));
});

test('16. a resumed battle plays on exactly as the original would have', () => {
  const mk = () => startBattle({ seed: 'resume', player: { defId: 'fighter' }, enemy: { defId: 'captain' } });
  const a = mk();
  const policy = createRng('p');
  for (let i = 0; i < 6 && !a.result; i++) { randomChoice(a, policy); runUntilHalt(a, 'live', AI_OPTS); }
  const copy = JSON.parse(JSON.stringify(a));          // what a reload gives back
  const pa = createRng('q'), pb = createRng('q');
  for (let i = 0; i < 20 && !a.result && !copy.result; i++) {
    randomChoice(a, pa); runUntilHalt(a, 'live', AI_OPTS);
    randomChoice(copy, pb); runUntilHalt(copy, 'live', AI_OPTS);
    assert.equal(hashState(a), hashState(copy), `turn ${i}`);
  }
});

test('16. migration: the version-0 fixture upgrades to the current version, and unknown or corrupt saves are refused', () => {
  const v0 = readFileSync(new URL('./fixtures/save.v0.json', import.meta.url), 'utf8');
  const r = deserialize(v0);
  assert.equal(r.ok, true);
  assert.equal(r.save.version, SAVE_VERSION);
  assert.equal(r.save.meta.embers, 42);
  assert.ok(r.save.meta.unlockedMoves.includes('stomp') && r.save.meta.unlockedMoves.includes('haymaker'));
  assert.equal(r.save.settings.animSpeed, 2);
  assert.equal(r.save.settings.reduceMotion, 'system');
  assert.equal(r.save.run, null);
  assert.equal(deserialize('{not json').ok, false);
  assert.equal(deserialize('[]').ok, false);
  assert.equal(deserialize(JSON.stringify({ version: 99 })).ok, false);
  assert.equal(deserialize(JSON.stringify({ ...newSave(), meta: { embers: -1 } })).ok, false);
  assert.deepEqual(migrate(migrate(JSON.parse(v0))), migrate(JSON.parse(v0)), 'migration is idempotent');
});

test('storage: write then load, a corrupt save is kept under save-corrupt-0 and a new game starts with a notice', () => {
  const be = memory();
  const st = createStorage(be);
  assert.equal(st.load().notice, null);
  const save = newSave(); save.meta.embers = 5;
  assert.equal(st.write(save), true);
  assert.equal(st.load().save.meta.embers, 5);
  be.setItem(SAVE_KEY, '{broken');
  const r = st.load();
  assert.ok(r.notice);
  assert.equal(r.save.meta.embers, 0);
  assert.equal(be.getItem(`${SAVE_KEY}-corrupt-0`), '{broken');
  st.clear();
  assert.equal(be.getItem(SAVE_KEY), null);
});

test('17. Embers are banked on both victory and defeat (with first-kill bonuses once)', () => {
  const m = createMeta();
  const lose = createRun('lose', m);
  enterNode(lose, availableNodes(lose)[0].id);
  finishBattle(lose, { won: false, hpLeft: 0 });
  assert.equal(bankRun(m, lose), 1);
  assert.equal(m.embers, 1);
  assert.equal(m.stats.deaths, 1);
  assert.equal(bankRun(m, lose), 0, 'banking twice does nothing');

  const win = createRun('win', m);
  enterNode(win, availableNodes(win)[0].id);
  const enemy = win.current.data.enemy;
  finishBattle(win, { won: true, hpLeft: 25 });
  win.over = { won: true, embers: win.stats.embers };
  const before = m.embers;
  const gained = bankRun(m, win);
  assert.equal(gained, 2 + 3, 'fight embers plus the first-kill bonus');
  assert.equal(m.embers, before + gained);
  assert.equal(m.stats.wins, 1);
  assert.equal(m.bestiary[enemy].killed, 1);

  const again = createRun('win', m);
  enterNode(again, availableNodes(again)[0].id);
  finishBattle(again, { won: true, hpLeft: 25 });
  again.over = { won: true, embers: again.stats.embers };
  assert.equal(bankRun(m, again), 2, 'no first-kill bonus the second time');
});

test('abandoning a run banks what was earned like a defeat', () => {
  const m = createMeta();
  const run = createRun('ab', m);
  enterNode(run, availableNodes(run)[0].id);
  abandon(run);
  assert.equal(run.over.won, false);
  assert.equal(bankRun(m, run), 1);
});

test('Hearth: tiers cost what the spec says, escalate, stop at the maximum, and need the Embers', () => {
  const costs = Object.fromEntries(UPGRADES.map((u) => [u.id, u.costs]));
  assert.deepEqual(costs.yardHp, [10, 20, 35, 55, 80]);
  assert.deepEqual(costs.yardStamina, [25, 60]);
  assert.deepEqual(costs.yardGuard, [15, 35, 60]);
  assert.deepEqual(costs.slots, [40, 90]);
  assert.deepEqual(costs.restHeal, [30]);
  assert.deepEqual(costs.extraOption, [50]);
  assert.deepEqual(costs.qmCharm, [45]);
  assert.deepEqual(costs.qmGold, [20]);
  const m = createMeta();
  assert.equal(buyUpgrade(m, 'yardHp'), false);
  m.embers = 1000;
  for (let i = 0; i < 5; i++) assert.equal(buyUpgrade(m, 'yardHp'), true);
  assert.equal(buyUpgrade(m, 'yardHp'), false);
  assert.equal(nextCost(m, 'yardHp'), null);
  assert.equal(m.embers, 1000 - (10 + 20 + 35 + 55 + 80));
});

test('Weaponsmith: unlock costs 8 / 15 / 25 by rarity; unlocked moves can enter rewards and the starting loadout', () => {
  const m = createMeta();
  assert.equal(moveCost('stomp'), 8);
  assert.equal(moveCost('lunge'), 15);
  assert.equal(moveCost('haymaker'), 25);
  assert.equal(moveCost('jab'), null);
  assert.equal(unlockMove(m, 'haymaker'), false, 'no embers');
  m.embers = 25;
  assert.equal(unlockMove(m, 'haymaker'), true);
  assert.equal(m.embers, 0);
  assert.equal(unlockMove(m, 'haymaker'), false, 'already unlocked');
  assert.equal(setStartLoadout(m, ['haymaker', 'jab', 'poke']), true);
  assert.deepEqual(startingLoadout(m), ['haymaker', 'jab', 'poke']);
  assert.equal(setStartLoadout(m, ['stomp']), false, 'still locked');
  assert.equal(setStartLoadout(m, []), false);
  assert.equal(setStartLoadout(m, new Array(9).fill(0).map((_, i) => FIGHTER_START_LOADOUT[i % 8] + (i > 7 ? 'x' : ''))), false);
});

test('rewards only offer moves the save has unlocked', () => {
  const m = createMeta();
  const run = createRun('lock', m);
  const seen = new Set();
  for (let i = 0; i < 100; i++) rollMoves(run, 3, { common: 1, uncommon: 1, rare: 1 }).forEach((id) => seen.add(id));
  assert.deepEqual([...seen].sort(), [...STARTER_UNLOCKS].sort());
  m.embers = 200;
  SMITH_MOVES.forEach((id) => unlockMove(m, id));
  const run2 = createRun('lock2', m);
  const seen2 = new Set();
  for (let i = 0; i < 300; i++) rollMoves(run2, 3, { common: 1, uncommon: 1, rare: 1 }).forEach((id) => seen2.add(id));
  assert.equal(seen2.size, SMITH_MOVES.length);
});

test('Hearth bonuses reach the run and the battle: HP, starting stamina, guard, slots, rest heal, extra reward option, gold, charm', () => {
  const m = createMeta();
  m.upgrades = { yardHp: 2, yardStamina: 1, yardGuard: 3, slots: 2, restHeal: 1, extraOption: 1, qmCharm: 1, qmGold: 1 };
  const b = bonuses(m);
  assert.deepEqual([b.hp, b.stamina, b.guard, b.slots, b.restPct, b.extraOption, b.startGold], [36, 4, 9, 10, 0.4, 1, 25]);
  const run = createRun('bonus', m);
  assert.equal(run.hp, 36);
  assert.equal(run.gold, 25);
  assert.equal(run.current.type, 'treasure');
  assert.equal(run.current.data.charms.length, 2);
  claim(run, 'charm', run.current.data.charms[0]);
  leaveNode(run);
  assert.equal(run.charms.length, 1);
  enterNode(run, availableNodes(run)[0].id);
  const setup = battleSetup(run);
  const s = startBattle(setup);
  const f = s.fighters[0];
  assert.equal(f.maxGuard, 9);
  assert.ok(f.stamina >= 4);
  assert.equal(f.maxHp >= 36, true);
  finishBattle(run, { won: true, hpLeft: 20 });
  assert.equal(run.current.data.moves.length, 3, 'only 3 starter moves are unlocked, so 3 are on offer even with the extra slot');
  run.current = { type: 'rest', id: 'r', stage: 'node', data: { used: false } };
  run.hp = 10;
  rest(run, 'heal');
  const maxNow = run.base.hp + (run.charms.includes('trollHide') ? 6 : 0);
  assert.equal(run.hp, Math.min(maxNow, 10 + Math.ceil(maxNow * 0.4)));
  assert.equal(tierOf(m, 'slots'), 2);
});

test('settings defaults and the delete flow leave a clean new save', () => {
  const s = defaultSettings();
  assert.deepEqual(Object.keys(s).sort(), ['animSpeed', 'hitStop', 'readableText', 'reduceMotion', 'screenShake', 'sound', 'volume']);
  const be = memory();
  const st = createStorage(be);
  st.write(newSave());
  st.clear();
  assert.equal(st.load().save.meta.embers, 0);
  void nextInt;
});
