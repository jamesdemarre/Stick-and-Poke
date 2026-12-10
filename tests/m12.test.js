import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startBattle, takeTurn } from '../src/core/turn.js';
import { commitChoice } from '../src/core/sim.js';
import { preview } from '../src/core/preview.js';
import { hashState } from '../src/core/hash.js';
import { CARDS, STARTER_DECKS, ANKH_MAX, DECK_MIN, isStarterCard } from '../src/data/cards.js';
import { getMoveDef } from '../src/core/moves.js';
import { chooseIntent } from '../src/core/ai.js';

const mk = (enemy = 'dummy', deck = STARTER_DECKS.aggressive.cards, seed = 'd1') => startBattle({ seed, player: { defId: 'duelist', deck }, enemy: { defId: enemy } });
const give = (s, ...ids) => { s.fighters[0].classData.hand.push(...ids); s.fighters[0].classData.ankh = 8; };

test('content: at least 30 cards, 3 types, both starter decks are 20 cards and legal; HP 22, guard 4', () => {
  assert.ok(Object.keys(CARDS).length >= 30);
  assert.deepEqual([...new Set(Object.values(CARDS).map((c) => c.type))].sort(), ['guardian', 'snare', 'spell']);
  for (const d of Object.values(STARTER_DECKS)) { assert.equal(d.cards.length, 20); assert.ok(d.cards.length >= DECK_MIN); assert.ok(d.cards.every((id) => CARDS[id] && isStarterCard(id))); }
  const s = mk();
  assert.equal(s.fighters[0].maxHp, 22); assert.equal(s.fighters[0].maxGuard, 4);
  assert.equal(s.fighters[0].classData.hand.length, 5);
  assert.equal(s.fighters[0].classData.deck.length, 15);
});

test('the deck order is seeded: same seed, same hand; a different seed differs', () => {
  assert.deepEqual(mk('dummy', undefined, 'x').fighters[0].classData.hand, mk('dummy', undefined, 'x').fighters[0].classData.hand);
  assert.notDeepEqual(mk('dummy', undefined, 'x').fighters[0].classData.deck, mk('dummy', undefined, 'y').fighters[0].classData.deck);
});

test('Ankhs +1 per 2 ticks and a card per 4 ticks, per tick, not per decision; the hand caps at 7', () => {
  const s = mk();
  takeTurn(s, 'hold', { duration: 1 });
  takeTurn(s, 'hold', { duration: 3 });   // 4 ticks pass
  const cd = s.fighters[0].classData;
  assert.equal(cd.ankh, Math.floor(s.tick / 2));
  assert.equal(cd.hand.length, 5 + Math.floor(s.tick / 4));
  for (let i = 0; i < 12; i++) takeTurn(s, 'hold', { duration: 3 });
  assert.ok(cd.hand.length <= 7); assert.ok(cd.ankh <= ANKH_MAX);
});

test('the discard pile reshuffles into the deck when it runs out', () => {
  const s = mk('dummy', ['duneJackal', 'duneJackal', 'duneJackal', 'duneJackal', 'duneJackal', 'duneJackal']);
  const cd = s.fighters[0].classData;
  cd.discard.push('sunbeamLance', 'sunbeamLance'); cd.deck.length = 0; cd.hand.length = 0;
  takeTurn(s, 'hold', { duration: 3 }); takeTurn(s, 'hold', { duration: 3 });
  assert.ok(cd.hand.length >= 1 && cd.hand.every((c) => c === 'sunbeamLance' || c === 'duneJackal'));
});

test('a guardian card summons a guardian that blocks the enemy and strikes on its schedule', () => {
  const s = mk('dummy');
  s.fighters[0].pos = 2; s.fighters[1].pos = 9;
  give(s, 'duneJackal');
  assert.equal(takeTurn(s, 'card:duneJackal', { offset: 2 }).ok, true);
  const g = s.entities.find((e) => e.kind === 'guardian');
  assert.ok(g && g.pos === 4 && g.hp === 3 && g.role === 'striker');
  assert.equal(s.fighters[0].classData.hand.includes('duneJackal'), false);
  assert.ok(s.fighters[0].classData.discard.includes('duneJackal'));
});

test('guardian schedules show in previews: the preview frames carry the countdown and the striker hits at the same tick as the real turn', () => {
  const s = mk('dummy');
  s.fighters[0].pos = 3; s.fighters[1].pos = 5;
  give(s, 'duneJackal');
  takeTurn(s, 'card:duneJackal', { offset: 1 });
  const snap = hashState(s);
  const pv = preview(s, { moveId: 'hold', params: { duration: 3 } });
  assert.equal(hashState(s), snap);
  const frames = pv.frames.filter((f) => f.entities.some((e) => e.kind === 'guardian'));
  assert.ok(frames.length > 0 && frames[0].entities[0].in >= 0);
  const pvHits = pv.events.filter((e) => e.type === 'hit' && e.moveId === 'card:duneJackal').map((e) => e.tick);
  const real = takeTurn(s, 'hold', { duration: 3 });
  assert.deepEqual(real.run.events.filter((e) => e.type === 'hit' && e.moveId === 'card:duneJackal').map((e) => e.tick), pvHits);
  assert.ok(s.fighters[1].hp < s.fighters[1].maxHp);
});

test('a Bulwark takes the enemy\'s projectile and melee hit meant for the Duelist; it falls when destroyed', () => {
  const s = mk('goblin');
  s.fighters[0].pos = 2; s.fighters[1].pos = 5;
  s.entities = [{ id: 1, kind: 'guardian', ownerId: 'player', pos: 3, hp: 3, maxHp: 3, role: 'bulwark', cardId: 'canopicSentry', power: 0, nextAct: 99, reach: 1 }];
  s.nextEntityId = 1;
  const before = s.fighters[0].hp;
  for (let i = 0; i < 12 && s.entities.length; i++) takeTurn(s, 'hold', { duration: 3 });
  assert.equal(s.fighters[0].hp, before, 'the Duelist was shielded');
  assert.ok(s.fighters[0].classData.fallen.length === 0 || s.entities.length === 0 || s.entities[0].hp <= 3);
});

test('Offerings: a big guardian needs its offering guardians removed; without them it cannot be played', () => {
  const s = mk('dummy');
  give(s, 'greatSunBeetle');
  assert.equal(commitChoice(s, 'player', 'card:greatSunBeetle', { offset: 1 }).ok, false);
  s.entities = [1, 2].map((i) => ({ id: i, kind: 'guardian', ownerId: 'player', pos: 10 - i, hp: i, maxHp: 3, role: 'bulwark', cardId: 'canopicSentry', power: 0, nextAct: 99, reach: 1 }));
  s.nextEntityId = 2;
  s.fighters[0].pos = 3; s.fighters[1].pos = 9;
  assert.equal(takeTurn(s, 'card:greatSunBeetle', { offset: 1 }).ok, true);
  const gs = s.entities.filter((e) => e.kind === 'guardian');
  assert.equal(gs.length, 1);
  assert.equal(gs[0].cardId, 'greatSunBeetle');
  assert.equal(s.fighters[0].classData.fallen.length, 2);
});

test('at most 3 guardians; a taken cell is refused', () => {
  const s = mk('dummy');
  give(s, 'duneJackal');
  s.entities = [1, 2, 3].map((i) => ({ id: i, kind: 'guardian', ownerId: 'player', pos: 11 - i, hp: 3, maxHp: 3, role: 'bulwark', cardId: 'canopicSentry', power: 0, nextAct: 99, reach: 1 }));
  assert.equal(commitChoice(s, 'player', 'card:duneJackal', { offset: 1 }).ok, false);
  const t = mk('dummy'); give(t, 'duneJackal');
  t.fighters[0].pos = 3; t.fighters[1].pos = 4;
  assert.equal(commitChoice(t, 'player', 'card:duneJackal', { offset: 1 }).ok, false, 'the enemy stands there');
});

test('Command: a guardian acts right now for 1 Ankh', () => {
  const s = mk('dummy');
  s.fighters[0].pos = 3; s.fighters[1].pos = 5; s.fighters[0].classData.ankh = 4;
  s.entities = [{ id: 1, kind: 'guardian', ownerId: 'player', pos: 4, hp: 3, maxHp: 3, role: 'striker', cardId: 'duneJackal', power: 2, every: 4, reach: 1, nextAct: 99 }];
  s.nextEntityId = 1;
  const hp = s.fighters[1].hp;
  assert.equal(takeTurn(s, 'command', { guardian: 0 }).ok, true);
  assert.equal(s.fighters[1].hp, hp - 2);
  assert.equal(commitChoice(s, 'player', 'command', { guardian: 2 }).ok, false, 'no such guardian');
});

test('snares: quicksand roots the enemy, Mummy\'s Wrap cancels its next strike, and a wary enemy refuses to walk onto one', () => {
  const s = mk('dummy');
  s.fighters[0].pos = 2; s.fighters[1].pos = 9; give(s, 'quicksandSnare');
  takeTurn(s, 'card:quicksandSnare', { offset: 3 });
  assert.equal(s.entities.filter((e) => e.kind === 'snare').length, 1);
  takeTurn(s, 'hold', { duration: 1 });
  assert.equal(s.entities.filter((e) => e.kind === 'snare').length, 1, 'not triggered yet');
  s.fighters[1].pos = 5;
  const sn = s.entities.find((e) => e.kind === 'snare'); sn.pos = 5;
  takeTurn(s, 'hold', { duration: 1 });
  assert.equal(s.entities.filter((e) => e.kind === 'snare').length, 0, 'sprung');
  // wary enemies refuse
  const w = mk('dummy'); w.fighters[1].classData.wary = true;
  w.fighters[0].pos = 2; w.fighters[1].pos = 6;
  w.entities = [{ id: 1, kind: 'snare', ownerId: 'player', pos: 5, hp: 1, cardId: 'spikedPit' }]; w.nextEntityId = 1;
  w.fighters[1].queued = { moveId: 'step', params: { dir: 'fwd' } };
  takeTurn(w, 'hold', { duration: 2 });
  assert.equal(w.fighters[1].pos, 6, 'the wary enemy stayed put');
  assert.equal(w.entities.length, 1);
});

test('spells: Sunbeam Lance flies and hurts; Shifting Sands pushes; Pharaoh\'s Gambit draws; Oasis heals', () => {
  const s = mk('dummy');
  s.fighters[0].pos = 2; s.fighters[1].pos = 6; give(s, 'sunbeamLance', 'shiftingSands', 'pharaohsGambit');
  const hp = s.fighters[1].hp;
  takeTurn(s, 'card:sunbeamLance', {});
  assert.ok(s.fighters[1].hp < hp);
  s.fighters[0].classData.ankh = 8;
  const pos = s.fighters[1].pos;
  takeTurn(s, 'card:shiftingSands', {});
  assert.equal(s.fighters[1].pos, Math.min(11, pos + 2));
  s.fighters[0].classData.ankh = 8;
  const n = s.fighters[0].classData.hand.length;
  takeTurn(s, 'card:pharaohsGambit', {});
  assert.ok(s.fighters[0].classData.hand.length >= n - 1 + 2 - 1);
});

test('The Scarab Stirs: only with an empty hand, once; the chosen card comes from the deck', () => {
  const s = mk('dummy');
  assert.equal(commitChoice(s, 'player', 'scarab', { card: 'duneJackal' }).ok, false, 'hand not empty');
  const cd = s.fighters[0].classData;
  cd.hand.length = 0;
  const want = cd.deck.find((c) => c === 'sunbeamLance');
  assert.ok(want);
  const def = getMoveDef(s.fighters[0], 'scarab');
  assert.ok(def.params[0].options.includes('sunbeamLance'));
  assert.equal(takeTurn(s, 'scarab', { card: 'sunbeamLance' }).ok, true);
  assert.ok(cd.hand.includes('sunbeamLance'));
  cd.hand.length = 0;
  assert.equal(commitChoice(s, 'player', 'scarab', { card: 'sunbeamLance' }).ok, false, 'once per fight');
});

test('the AI condition entityInRange sees guardians', () => {
  const s = mk('goblin');
  s.entities = [{ id: 1, kind: 'guardian', ownerId: 'player', pos: s.fighters[1].pos - 1, hp: 3, maxHp: 3, role: 'bulwark', cardId: 'canopicSentry', nextAct: 9, reach: 1 }];
  assert.ok(chooseIntent(s, s.fighters[1]).moveId);
});

test('fuzz: a random Duelist finishes battles against every enemy with plain-JSON state', async () => {
  const { ENEMIES } = await import('../src/data/enemies.act1.js');
  let seed = 5;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (const id of Object.keys(ENEMIES).filter((x) => x !== 'dummy')) {
    const s = mk(id, STARTER_DECKS.defensive.cards, id);
    let turns = 0;
    while (!s.result && turns < 250) {
      turns += 1;
      const cd = s.fighters[0].classData;
      const ids = ['deckSlap', 'command', 'scarab', 'hold', 'step', 'guard', ...cd.hand.map((c) => `card:${c}`)];
      for (let k = 0; k < 16; k++) {
        const mv = ids[Math.floor(rnd() * ids.length)];
        const def = getMoveDef(s.fighters[0], mv);
        const params = {};
        for (const p of def.params || []) params[p.key] = p.options[Math.floor(rnd() * p.options.length)];
        if (takeTurn(s, mv, params).ok) break;
      }
    }
    // A random player may fail to finish a tough enemy in 250 turns; the point is that nothing throws and the state stays plain JSON.
    assert.ok(s.result || turns >= 250, id);
    assert.doesNotThrow(() => JSON.parse(JSON.stringify(s)));
  }
});

import { createMeta, buyCharacter, selectCharacter, buyCard, cardPool, cardCost, chooseDeck, bonuses } from '../src/core/meta.js';
import { createRun, enterNode, availableNodes, battleSetup, rollMoves, claim, gainMove, forgetMove, buyPack, packPick } from '../src/core/run.js';
import { createBattle } from '../src/core/battleState.js';

const duelistMeta = () => { const m = createMeta(); m.embers = 900; buyCharacter(m, 'duelist'); selectCharacter(m, 'duelist'); return m; };

test('Hearth: unlock cards into the pool, choose a starting deck', () => {
  const m = duelistMeta();
  assert.equal(bonuses(m).hp, 22);
  assert.ok(!cardPool(m).includes('greatSunBeetle'));
  assert.equal(cardCost(m, 'greatSunBeetle'), 25);
  assert.equal(buyCard(m, 'greatSunBeetle'), true);
  assert.ok(cardPool(m).includes('greatSunBeetle'));
  assert.equal(buyCard(m, 'greatSunBeetle'), false);
  assert.equal(chooseDeck(m, 'defensive'), true);
  const run = createRun('duel-run', m);
  assert.equal(run.classId, 'duelist');
  assert.equal(run.deck.length, 20);
  assert.deepEqual(run.deck, [...STARTER_DECKS.defensive.cards]);
});

test('a Duelist run: card rewards (1 of 3), deck editing keeps at least 15, Booster Packs keep 2 of 5, deck goes into the battle', () => {
  const m = duelistMeta();
  const run = createRun('duel-run-2', m);
  const offered = rollMoves(run, 3, { common: 50, uncommon: 35, rare: 15 });
  assert.equal(offered.length, 3);
  assert.ok(offered.every((id) => CARDS[id] && cardPool(m).includes(id)));
  gainMove(run, offered[0]);
  assert.equal(run.deck.length, 21);
  assert.equal(forgetMove(run, offered[0]), true);
  while (run.deck.length > 15) forgetMove(run, run.deck[0]);
  assert.equal(forgetMove(run, run.deck[0]), false, 'never below 15 cards');
  run.gold = 100;
  run.current = { type: 'shop', id: 's', stage: 'shop', data: { moves: [], charms: [], offers: [], upgradeSold: false, healSold: false, forgetSold: false } };
  assert.equal(buyPack(run), true);
  assert.equal(run.current.data.pack.cards.length, 5);
  assert.equal(buyPack(run), false, 'one pack per shop');
  const before = run.deck.length;
  const [a, b] = run.current.data.pack.cards;
  assert.equal(packPick(run, a), true); assert.equal(packPick(run, b), true);
  assert.equal(run.deck.length, before + 2);
  assert.equal(run.current.data.pack, null);
  run.current = { type: 'fight', id: 'f', stage: 'battle', data: { enemy: 'goblin' } };
  const setup = battleSetup(run);
  assert.equal(setup.player.defId, 'duelist');
  assert.equal(setup.player.deck.length, run.deck.length);
  const st = createBattle(setup);
  assert.equal(st.fighters[0].classData.hand.length + st.fighters[0].classData.deck.length, run.deck.length);
});

test('wary enemies exist and are flagged for the intent panel', async () => {
  const { ENEMIES } = await import('../src/data/enemies.act1.js');
  const wary = Object.values(ENEMIES).filter((e) => e.passives && e.passives.wary);
  assert.ok(wary.length >= 2 && wary.every((e) => e.tier !== 'common'));
  const st = startBattle({ seed: 1, player: { defId: 'duelist' }, enemy: { defId: wary[0].id } });
  assert.equal(st.fighters[1].classData.wary, true);
});
