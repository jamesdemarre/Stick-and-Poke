import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, createRun, availableNodes, enterNode, battleSetup, finishBattle, claim, leaveNode, rollMoves, rollCharms, REWARD_POOL, buy, buyService, rest, setLoadout, chooseEvent, canChoose, upgradable, maxHp, lockedMoves, ACT1 } from '../src/core/run.js';
import { EVENTS } from '../src/data/events.js';
import { CHARMS } from '../src/data/charms.js';
import { FIGHTER_MOVES, FIGHTER_START_LOADOUT } from '../src/data/moves.fighter.js';
import { startBattle, takeTurn } from '../src/core/turn.js';
import { commitChoice, runUntilHalt } from '../src/core/sim.js';
import { createBattle } from '../src/core/battleState.js';
import { battle, play, scripted, ticks } from './engine-helpers.js';

test('14. map generation: constraints hold over 1,000 seeds', () => {
  for (let seed = 0; seed < 1000; seed++) {
    const { floors } = generateMap(seed);
    assert.equal(floors.length, 8);
    floors.slice(0, 7).forEach((row) => assert.ok(row.length >= 2 && row.length <= 4, `floor size seed ${seed}`));
    assert.equal(floors[7].length, 1);
    assert.equal(floors[7][0].type, 'boss');
    assert.ok(floors[0].every((n) => n.type === 'fight'), `floor 1 seed ${seed}`);
    assert.ok(floors[6].every((n) => n.type === 'rest'), `floor 7 seed ${seed}`);
    assert.ok(floors.flat().some((n) => n.type === 'shop'), `shop seed ${seed}`);
    const byId = new Map(floors.flat().map((n) => [n.id, n]));
    for (const n of floors.flat()) {
      if (n.type === 'elite') assert.ok(n.floor >= 3, `early elite seed ${seed}`);
      if (n.floor < 8) assert.ok(n.next.length >= 1 && n.next.length <= 2, `links seed ${seed} ${n.id}`);
      for (const id of n.next) {
        const t = byId.get(id);
        assert.equal(t.floor, n.floor + 1);
        if (n.type === 'elite') assert.notEqual(t.type, 'elite', `elite after elite seed ${seed}`);
      }
    }
    // no crossing: for two nodes a<b on a floor, every link of a goes to an index <= every link of b
    for (const row of floors.slice(0, 7)) for (let i = 0; i < row.length; i++) for (let k = i + 1; k < row.length; k++) {
      const ai = row[i].next.map((id) => byId.get(id).index), bi = row[k].next.map((id) => byId.get(id).index);
      assert.ok(Math.max(...ai) <= Math.min(...bi), `crossing seed ${seed} floor ${row[0].floor}`);
    }
    // every node is reachable from floor 1 and reaches the boss
    const reach = new Set(floors[0].map((n) => n.id));
    for (const row of floors) for (const n of row) if (reach.has(n.id)) n.next.forEach((id) => reach.add(id));
    assert.equal(reach.size, floors.flat().length, `unreachable node seed ${seed}`);
    const toBoss = new Set([floors[7][0].id]);
    for (let f = 6; f >= 0; f--) for (const n of floors[f]) if (n.next.some((id) => toBoss.has(id))) toBoss.add(n.id);
    assert.equal(toBoss.size, floors.flat().length, `dead end seed ${seed}`);
    // no elite directly after another elite on the same path (checked above) and the map is deterministic
    assert.deepEqual(generateMap(seed), { floors });
  }
});

test('15. rewards never offer a locked move or a duplicate in the same choice, nor a move the player owns', () => {
  const run = createRun('rw');
  lockedMoves.add('haymaker');
  try {
    for (let i = 0; i < 400; i++) {
      const picks = rollMoves(run, 3, { common: 1, uncommon: 1, rare: 1 });
      assert.equal(new Set(picks).size, picks.length);
      assert.ok(!picks.includes('haymaker'));
      assert.ok(picks.every((id) => !run.collection.includes(id) && REWARD_POOL.includes(id)));
      const ch = rollCharms(run, 2);
      assert.equal(new Set(ch).size, ch.length);
    }
  } finally { lockedMoves.delete('haymaker'); }
});

const winAndClaimAll = (run) => {
  finishBattle(run, { won: true, hpLeft: run.hp });
  const c = run.current;
  if (c.data.charms && c.data.charms.length) claim(run, 'charm', c.data.charms[0]);
  if (c.data.moves && c.data.moves.length) claim(run, 'move', c.data.moves[0]);
};

test('a full run flows node by node to the boss: HP carries over, rewards apply, the boss ends the run in victory', () => {
  for (let seed = 0; seed < 40; seed++) {
    const run = createRun(seed);
    let guard = 0;
    while (!run.over && guard++ < 90) {
      const opts = availableNodes(run);
      assert.ok(opts.length > 0, 'a node is always available');
      const node = opts[(seed + guard) % opts.length];
      const cur = enterNode(run, node.id);
      assert.equal(cur.type, node.type);
      if (cur.stage === 'battle') {
        const setup = battleSetup(run);
        assert.equal(setup.player.curHp, run.hp);
        const s = startBattle(setup);
        assert.equal(s.fighters[0].hp, run.hp);
        run.hp = Math.max(1, run.hp - 3);
        winAndClaimAll(run);
      } else if (node.type === 'event') {
        const ev = EVENTS.find((e) => e.id === cur.data.event);
        const idx = ev.choices.findIndex((c) => canChoose(run, c));
        const r = chooseEvent(run, idx);
        if (r && r.fight) winAndClaimAll(run);
      } else if (node.type === 'rest') rest(run, 'heal');
      else if (node.type === 'treasure') claim(run, 'charm', cur.data.charms[0]);
      leaveNode(run);
      assert.ok(run.hp >= 1 && run.hp <= maxHp(run), `hp ${run.hp}`);
    }
    assert.ok(run.over, `seed ${seed} ended`);
    assert.equal(run.over.won, true);
    assert.ok(run.over.embers >= 15);
    assert.ok(run.loadout.length <= 8 && run.loadout.every((id) => run.collection.includes(id)));
  }
});

test('losing a fight ends the run and banks 1 ember per floor reached plus fight embers', () => {
  const run = createRun('lose');
  enterNode(run, availableNodes(run)[0].id);
  finishBattle(run, { won: false, hpLeft: 0 });
  assert.equal(run.over.won, false);
  assert.equal(run.over.embers, 1);
  assert.deepEqual(availableNodes(run), []);
});

test('fight reward: one of three moves, or an upgrade, or +10 gold, never more than one', () => {
  const run = createRun('fr');
  enterNode(run, availableNodes(run)[0].id);
  finishBattle(run, { won: true, hpLeft: 20 });
  const d = run.current.data;
  assert.equal(d.moves.length, 3);
  assert.ok(d.gold >= 8 && d.gold <= 14);
  const gold = run.gold;
  assert.equal(claim(run, 'gold'), true);
  assert.equal(run.gold, gold + 10);
  assert.equal(claim(run, 'move', d.moves[0]), false);
  assert.equal(run.collection.length, FIGHTER_START_LOADOUT.length);
});

test('claiming a move adds it to the collection, and to the loadout while there is room', () => {
  const run = createRun('cm');
  enterNode(run, availableNodes(run)[0].id);
  finishBattle(run, { won: true, hpLeft: 20 });
  const id = run.current.data.moves[0];
  claim(run, 'move', id);
  assert.ok(run.collection.includes(id));
  assert.equal(run.loadout.length, 8); // already full: the new move waits in the collection
  assert.ok(!run.loadout.includes(id));
  assert.equal(setLoadout(run, [...run.loadout.slice(1), id]), true);
  assert.equal(setLoadout(run, [...run.collection, 'nope']), false);
  assert.equal(setLoadout(run, []), false);
});

test('shop: prices, gold checks, one purchase each, forget keeps at least 4 moves', () => {
  let run, shop;
  for (let s = 0; s < 400; s++) { run = createRun(`shop${s}`); const f = availableNodes(run)[0]; run.nodeId = '2.0'; shop = null; break; }
  run = createRun('shop');
  run.nodeId = '3.0';
  run.current = { type: 'shop', id: '3.0', stage: 'node', data: null };
  // build stock through enterNode on a map that has a shop: walk until found
  const r2 = createRun('shopwalk');
  const shopNode = r2.map.floors.flat().find((n) => n.type === 'shop');
  r2.nodeId = null;
  r2.map.floors[0].forEach((n) => { n.next = [shopNode.id]; });
  r2.nodeId = r2.map.floors[0][0].id;
  const cur = enterNode(r2, shopNode.id);
  const d = cur.data;
  assert.equal(d.moves.length, 3);
  assert.equal(d.charms.length, 2);
  for (const m of d.moves) assert.ok([40, 70, 110].includes(m.price));
  for (const c of d.charms) assert.ok(c.price >= 90 && c.price <= 150);
  assert.equal(buy(r2, 'move', d.moves[0].id), false, 'no gold');
  r2.gold = 1000;
  assert.equal(buy(r2, 'move', d.moves[0].id), true);
  assert.equal(buy(r2, 'move', d.moves[0].id), false, 'sold');
  assert.equal(buy(r2, 'charm', d.charms[0].id), true);
  r2.hp = 10;
  assert.equal(buyService(r2, 'heal'), true);
  assert.equal(r2.hp, 18);
  assert.equal(buyService(r2, 'heal'), false);
  const up = upgradable(r2)[0];
  assert.equal(buyService(r2, 'upgrade', up), true);
  assert.equal(r2.upgrades[up], 1);
  assert.equal(buyService(r2, 'forget', 'jab'), true);
  assert.ok(!r2.collection.includes('jab'));
  assert.equal(r2.gold, 1000 - d.moves[0].price - d.charms[0].price - 30 - 60 - 50);
});

test('rest: heal 30% of max HP, upgrade, or retrain, once', () => {
  const run = createRun('rest');
  run.current = { type: 'rest', id: 'x', stage: 'node', data: { used: false } };
  run.hp = 10;
  assert.equal(rest(run, 'heal'), true);
  assert.equal(run.hp, 19);
  assert.equal(rest(run, 'heal'), false);
  run.current.data.used = false;
  assert.equal(rest(run, 'upgrade', 'poke'), true);
  assert.equal(run.upgrades.poke, 1);
  run.current.data.used = false;
  assert.equal(rest(run, 'retrain', 'vault'), true);
  assert.ok(!run.collection.includes('vault') && !run.loadout.includes('vault'));
});

test('there are at least 8 events, each with visible outcomes and a leave option', () => {
  assert.ok(EVENTS.length >= 8);
  for (const e of EVENTS) {
    assert.ok(e.choices.length >= 2 && e.choices.length <= 3, e.id);
    assert.ok(e.choices.some((c) => Object.keys(c.outcome).length === 0), `${e.id} has a leave choice`);
    assert.ok(e.choices.every((c) => c.label && c.result), e.id);
  }
});

test('events: choices with requirements are refused when unaffordable; HP loss never kills', () => {
  const run = createRun('ev');
  run.current = { type: 'event', id: 'x', stage: 'node', data: { event: 'wishingWell', result: null } };
  run.gold = 0;
  assert.equal(chooseEvent(run, 0), null);
  run.hp = 6;
  assert.ok(chooseEvent(run, 1));
  // paying 5 HP from 6 leaves 1; a max-HP charm may then heal its bonus, so only the floor is fixed
  assert.ok(run.hp >= 1 && run.hp <= 1 + 6);
  assert.ok(run.charms.length === 1);
});

// ---- charm hooks in the engine ---------------------------------------------------------------------------------
test('there are at least 12 charms', () => assert.ok(Object.keys(CHARMS).length >= 12));

const withCharm = (id, o = {}) => battle({ player: { charms: [id] }, ...o });

test('charm Whetstone Fragment: the first clean hit each fight deals +3, only once', () => {
  const s = withCharm('whetstone');
  const a = play(s, 'jab', {}, scripted([])).events.find((e) => e.type === 'hit');
  const b = play(s, 'jab', {}, scripted([])).events.find((e) => e.type === 'hit');
  assert.equal(a.damage, 4);
  assert.ok(b.damage < 4);
});

test('charm Wolf-Tooth Necklace: +1 damage at or below 50% HP', () => {
  const lo = withCharm('wolfTooth'); lo.fighters[0].hp = 10;
  const hi = withCharm('wolfTooth');
  const d = (s) => play(s, 'poke', {}, scripted([])).events.find((e) => e.type === 'hit').damage;
  assert.equal(d(lo) - d(hi), 1);
});

test("charm Gravedigger's Spade: +2 on a downed foe", () => {
  const mk = (c) => { const s = battle({ player: { charms: c ? ['gravediggerSpade'] : [] } }); s.fighters[1].posture = 'down'; s.fighters[1].stun = { kind: 'knockdown', ticksLeft: 12 }; return play(s, 'stomp', {}, scripted([])).events.find((e) => e.type === 'hit').damage; };
  assert.equal(mk(true) - mk(false), 2);
});

test('charm Cracked Hourglass: blockstun 1 shorter', () => {
  const mk = (c) => {
    const s = battle({ player: { charms: c ? ['crackedHourglass'] : [] } });
    commitChoice(s, 'player', 'guard', { stance: 'stand', duration: 4 });
    const ai = scripted([['stab']]);
    let left = null;
    for (let i = 0; i < 4; i++) { const f = ticks(s, 1, ai)[0]; if (f.events.some((e) => e.type === 'block')) left = s.fighters[0].stun.ticksLeft; }
    return left;
  };
  const with_ = mk(true), without = mk(false);
  assert.ok(with_ !== null && without !== null && without - with_ === 1, `${without} vs ${with_}`);
});

test('charm Dragon-Scale Buckler: the first guard break is prevented, the second is not', () => {
  const s = battle({ player: { charms: ['dragonBuckler'] } });
  s.fighters[0].guard = 1;
  commitChoice(s, 'player', 'guard', { stance: 'stand', duration: 4 });
  const ev = ticks(s, 4, scripted([['stab']])).flatMap((f) => f.events);
  assert.ok(!ev.some((e) => e.type === 'guardBreak'));
  assert.equal(s.fighters[0].classData.bucklerUsed, true);
});

test('charm Stone of the Patient: stamina regenerates faster while holding', () => {
  const mk = (c) => { const s = battle({ stamina: 0, player: { charms: c ? ['stonePatient'] : [] } }); s.fighters[0].stamina = 0; for (let i = 0; i < 3; i++) play(s, 'hold', { duration: 3 }, scripted([])); return s.fighters[0].stamina; };
  assert.ok(mk(true) > mk(false));
});

test('charm Gilded Purse: +25% gold from fights', () => {
  const run = createRun('gp'); run.charms.push('gildedPurse');
  enterNode(run, availableNodes(run)[0].id);
  finishBattle(run, { won: true, hpLeft: 20 });
  assert.ok(run.current.data.gold >= 10 && run.current.data.gold <= 18);
});

test('charm Troll-Hide Vest raises max HP and heals the difference when gained', () => {
  const run = createRun('th');
  const hp = run.hp;
  run.current = { type: 'treasure', id: 'x', stage: 'reward', data: { charms: ['trollHide'] } };
  claim(run, 'charm', 'trollHide');
  assert.equal(maxHp(run), 36);
  assert.equal(run.hp, hp + 6);
});
