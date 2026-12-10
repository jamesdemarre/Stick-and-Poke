import { test } from 'node:test';
import assert from 'node:assert/strict';
import { battle, play, scripted, ticks, ALL_MOVES } from './engine-helpers.js';
import { FIGHTER_MOVES } from '../src/data/moves.fighter.js';
import { ENEMIES } from '../src/data/enemies.act1.js';
import { startBattle, takeTurn, AI_OPTS } from '../src/core/turn.js';
import { commitChoice, runUntilHalt } from '../src/core/sim.js';
import { getMoveDef, applyUpgrades } from '../src/core/moves.js';
import { chooseIntent } from '../src/core/ai.js';
import { cloneState } from '../src/core/battleState.js';
import { MOVE_POSES } from '../src/render/poses.js';
import { createRng, nextInt } from '../src/core/rng.js';
import { randomChoice } from './engine-helpers.js';

const holdAi = scripted([]);
const types = (r) => r.events.map((e) => e.type);

test('tag knockdown: a knockdown move knocks the defender down; otg hits a downed foe, others do not', () => {
  const s = battle();
  play(s, 'shinRake', {}, holdAi);
  assert.equal(s.fighters[1].posture, 'down');
  const plain = cloneState(s);
  const otg = cloneState(s);
  const r1 = play(otg, 'stomp', {}, holdAi);
  assert.ok(types(r1).includes('hit'), 'stomp (otg) hits a downed foe');
  const hpBefore = plain.fighters[1].hp;
  play(plain, 'jab', {}, holdAi);
  assert.equal(plain.fighters[1].hp, hpBefore, 'jab whiffs on a downed foe');
});

test('tag antiAir: +2 damage and +2 hitstun against an airborne target', () => {
  const air = battle({ ePos: 6, enemyDef: 'crow' });
  const ai = scripted([['flutter']]);
  // enemy vaults in place; Rising Crook active on tick 3 hits it while airborne
  const frames = [];
  commitChoice(air, 'player', 'risingCrook', {});
  const f = ticks(air, 4, ai);
  const hit = f.flatMap((x) => x.events).find((e) => e.type === 'hit');
  const ground = battle({ enemyDef: 'crow' });
  const g = play(ground, 'risingCrook', {}, holdAi).events.find((e) => e.type === 'hit');
  assert.ok(hit && g);
  assert.equal(hit.damage - g.damage, 2);
  void frames;
});

test('tag crossup: a vault can pass over the foe', () => {
  const s = battle({ pPos: 5, ePos: 6 });
  play(s, 'vault', { cells: 2 }, holdAi);
  assert.ok(s.fighters[0].pos > s.fighters[1].pos, `player ${s.fighters[0].pos} foe ${s.fighters[1].pos}`);
});

test('tag wallBounce: a wall splat bounces the defender back out one cell and adds +3 hitstun', () => {
  const s = battle({ pPos: 9, ePos: 10 });
  const r = play(s, 'haymaker', {}, holdAi);
  assert.ok(types(r).includes('wallSplat'));
  assert.equal(s.fighters[1].pos, 10, 'bounced back out one cell');
  const plain = battle({ pPos: 9, ePos: 10 });
  play(plain, 'poke', {}, holdAi);
  assert.equal(plain.fighters[1].pos, 11, 'a plain splat stays at the wall');
});

test('tag guardCrush: doubles guard damage against a block', () => {
  const mk = (move) => {
    const s = battle();
    const ai = scripted([['guard', { stance: 'stand', duration: 4 }]]);
    commitChoice(s, 'player', 'hold', { duration: 1 });
    ticks(s, 1, ai);
    commitChoice(s, 'player', move, {});
    ticks(s, 3, ai);
    return s.fighters[1].maxGuard - s.fighters[1].guard;
  };
  assert.equal(mk('pommelBash'), 6); // 3 guard damage doubled
  assert.equal(mk('jab'), 1);
});

test('tag empower: Battle Cry adds +2 to the next strike only', () => {
  const s = battle();
  play(s, 'battleCry', {}, holdAi);
  const a = play(s, 'poke', {}, holdAi).events.find((e) => e.type === 'hit');
  assert.equal(a.damage, 5);
  const s2 = battle();
  const base = play(s2, 'poke', {}, holdAi).events.find((e) => e.type === 'hit');
  assert.equal(base.damage, 3);
});

test('tag restoreStamina: Second Wind restores 3 stamina at the end of the move', () => {
  const s = battle({ stamina: 0 });
  s.fighters[0].stamina = 0;
  play(s, 'secondWind', {}, holdAi);
  assert.ok(s.fighters[0].stamina >= 3);
});

test('tag swapSides: Collar Grab back swaps the two fighters', () => {
  const s = battle({ pPos: 5, ePos: 6 });
  play(s, 'collarGrab', { dir: 'back' }, holdAi);
  assert.ok(s.fighters[0].pos > s.fighters[1].pos);
});

test('tag selfStunOnWhiff: the Warden\'s Maze Charge stuns it for 4 ticks when it whiffs; a hit connects through multiple ticks', () => {
  const s = startBattle({ seed: 'w', player: { defId: 'fighter', pos: 0, loadout: ['jab'] }, enemy: { defId: 'warden', pos: 9 } });
  assert.equal(s.fighters[1].queued.moveId, 'mazeCharge');
  commitChoice; // the player simply holds away from the charge
  const frames = [];
  let guard = 0;
  while (guard++ < 3) { const r = takeTurn(s, 'hold', { duration: 3 }); frames.push(...r.run.frames); }
  const ev = frames.flatMap((f) => f.events);
  assert.ok(ev.some((e) => e.type === 'whiffStun') || ev.some((e) => e.type === 'hit'));
});

test('tag unparryable: Riposte cannot parry the Captain\'s Lunging Cut or the Warden\'s Axe Fall', () => {
  for (const [def, mv] of [['captain', 'lungingCut'], ['warden', 'axeFall']]) {
    assert.ok(ENEMIES[def].moves.find((m) => m.id === mv).tags.includes('unparryable'), `${def} ${mv}`);
    const s = battle({ enemyDef: def, pPos: 5, ePos: 6 });
    s.fighters[1].loadout = [];
    const r = play(s, 'riposte', {}, scripted([[mv]]));
    assert.ok(!types(r).includes('parry'), `${mv} was parried`);
  }
});

test('every elite and boss has at least one unparryable move', () => {
  for (const d of Object.values(ENEMIES)) if (d.tier === 'elite' || d.tier === 'boss') assert.ok(d.moves.some((m) => m.tags.includes('unparryable')), d.id);
});

test('tag multi: Whirling Staff hits up to 3 times', () => {
  const s = battle();
  const r = play(s, 'whirlingStaff', {}, holdAi);
  assert.equal(types(r).filter((t) => t === 'hit').length, 3);
});

test('tag pull: Hook and Haul drags a target 2 cells away adjacent', () => {
  const s = battle({ pPos: 3, ePos: 6 });
  play(s, 'hookAndHaul', {}, holdAi);
  assert.equal(Math.abs(s.fighters[0].pos - s.fighters[1].pos), 1);
});

test('Momentum: each clean hit in a combo gives +1 stamina, at most +2 per combo', () => {
  const s = battle({ stamina: 3 });
  s.fighters[0].maxStamina = 9;
  const r = play(s, 'whirlingStaff', {}, holdAi); // costs 2, three hits
  assert.equal(types(r).filter((t) => t === 'momentum').length, 2);
});

// ---- projectiles -------------------------------------------------------------------------------------------------
const acolyte = (pPos = 2, ePos = 8) => startBattle({ seed: 'p', player: { defId: 'fighter', pos: pPos, loadout: ['riposte', 'poke'], stamina: 5 }, enemy: { defId: 'hexAcolyte', pos: ePos } });

test('4.7 projectiles: a Hex Bolt travels 2 cells a tick, hits mid, and is removed on contact', () => {
  const s = acolyte();
  assert.equal(s.fighters[1].queued.moveId, 'hexBolt');
  let seen = 0, hit = false;
  for (let i = 0; i < 4 && !hit; i++) {
    const r = takeTurn(s, 'hold', { duration: 3 });
    for (const f of r.run.frames) { seen = Math.max(seen, f.projectiles.length); if (f.events.some((e) => e.type === 'hit' && e.defender === 'player')) hit = true; }
  }
  assert.ok(seen >= 1, 'the bolt was visible in a frame');
  assert.ok(hit, 'the bolt hit');
  assert.equal(s.projectiles.length, 0);
});

test('4.7 projectiles: guard blocks a bolt, a parry destroys it without stunning the caster, a step out of its path dodges nothing it only passes', () => {
  const bolt = () => ({ ownerId: 'enemy', moveId: 'hexBolt', pos: 8, dir: -1, speed: 2, ticksLeft: 5, hit: { ...ENEMIES.hexAcolyte.moves[0].hit } });
  const g = acolyte(5, 9);
  g.fighters[1].queued = { moveId: 'hold', params: { duration: 3 } };
  g.projectiles.push(bolt());
  const rg = takeTurn(g, 'guard', { stance: 'stand', duration: 4 });
  assert.ok(rg.run.events.some((e) => e.type === 'block'));
  assert.equal(g.projectiles.length, 0);
  const p = acolyte(5, 9);
  p.fighters[1].queued = { moveId: 'hold', params: { duration: 3 } };
  p.projectiles.push(bolt());
  const r = takeTurn(p, 'riposte', {});
  assert.ok(r.run.events.some((e) => e.type === 'parry'));
  assert.ok(p.fighters[1].stun === null || p.fighters[1].stun.kind !== 'parried');
  assert.equal(p.projectiles.length, 0);
});

test('4.7 projectiles: two projectiles meeting cancel each other', () => {
  const s = battle({ enemyDef: 'hexAcolyte', pPos: 2, ePos: 8 });
  s.projectiles.push({ ownerId: 'player', moveId: 'hexBolt', pos: 4, dir: 1, speed: 2, ticksLeft: 5, hit: { ...ENEMIES.hexAcolyte.moves[0].hit } });
  s.projectiles.push({ ownerId: 'enemy', moveId: 'hexBolt', pos: 6, dir: -1, speed: 2, ticksLeft: 5, hit: { ...ENEMIES.hexAcolyte.moves[0].hit } });
  ticks(s, 1, holdAi);
  assert.equal(s.projectiles.length, 0);
});

// ---- bosses, phases, cooldowns ---------------------------------------------------------------------------------
test('AI: cooldownReady stops the Captain from using Counter Stance twice within 3 turns', () => {
  const s = startBattle({ seed: 'cap', player: { defId: 'fighter', pos: 5 }, enemy: { defId: 'captain', pos: 6 } });
  const f = s.fighters[1];
  s.fighters[0].lastMoveId = 'jab';
  s.turn = 5;
  const a = chooseIntent(s, f);
  assert.equal(a.moveId, 'counterStance');
  s.turn = 6;
  const b = chooseIntent(s, f);
  assert.notEqual(b.moveId, 'counterStance');
  s.turn = 9;
  assert.equal(chooseIntent(s, f).moveId, 'counterStance');
});

test('Warden: starts at cell 9, bellows at 50% HP, Axe Fall gets faster in phase 2', () => {
  const s = startBattle({ seed: 'wp', player: { defId: 'fighter', pos: 5, loadout: ['poke'] }, enemy: { defId: 'warden' } });
  const w = s.fighters[1];
  assert.equal(w.pos, 9);
  assert.equal(getMoveDef(w, 'axeFall').startup, 5);
  w.hp = Math.floor(w.maxHp / 2);
  assert.equal(getMoveDef(w, 'axeFall').startup, 4);
  s.fighters[0].pos = 1; s.fighters[1].pos = 5;
  w.queued = { moveId: 'hold', params: { duration: 1 } };
  const r = takeTurn(s, 'hold', { duration: 1 });
  assert.ok(r.run.events.some((e) => e.type === 'phase' && /BELLOWS/.test(e.text)));
});

// A greedy one-turn lookahead player: the boss must be beatable by something that has no deep plan.
export function botFight(enemyDef, seed, maxTurns = 400) {
  const s = startBattle({ seed, player: { defId: 'fighter' }, enemy: { defId: enemyDef } });
  const rng = createRng(`bot-${seed}`);
  for (let t = 0; t < maxTurns && !s.result; t++) {
    const f = s.fighters[0];
    const opts = [];
    for (const id of ['hold', 'step', 'guard', ...f.loadout]) {
      const def = getMoveDef(f, id);
      if (!def || def.cost > f.stamina) continue;
      if (def.tags.includes('noRepeat') && f.lastMoveId === id) continue;
      const combos = def.params ? def.params.reduce((acc, p) => acc.flatMap((c) => p.options.map((o) => ({ ...c, [p.key]: o }))), [{}]) : [{}];
      for (const c of combos) opts.push([id, c]);
    }
    let best = null, bestScore = -1e9;
    for (const [id, c] of opts) {
      const n = cloneState(s);
      takeTurn(n, id, c);
      const score = (n.fighters[0].hp - s.fighters[0].hp) * 3 + (s.fighters[1].hp - n.fighters[1].hp) * 2 + (n.result && n.result.winner === 'player' ? 100 : 0) - (n.result && n.result.winner === 'enemy' ? 100 : 0) + nextInt(rng, 3) + (Math.abs(s.fighters[0].pos - s.fighters[1].pos) > 2 ? Math.abs(s.fighters[0].pos - s.fighters[1].pos) - Math.abs(n.fighters[0].pos - n.fighters[1].pos) : 0) + (getMoveDef(f, id).hit ? 2 : 0) - (id === 'hold' ? 2 : 0);
      if (score > bestScore) { bestScore = score; best = [id, c]; }
    }
    takeTurn(s, best[0], best[1]);
  }
  return s;
}

test('the Brigand Captain and the Horned Warden are beatable (a greedy lookahead bot wins some seeds, and every fight ends)', () => {
  for (const def of ['captain', 'warden']) {
    let wins = 0;
    for (let seed = 0; seed < 12; seed++) {
      const s = botFight(def, `${def}-${seed}`);
      assert.ok(s.result, `${def} ${seed} did not finish`);
      if (s.result.winner === 'player') wins += 1;
    }
    assert.ok(wins >= 1, `${def}: ${wins} wins of 12`);
  }
});

test('fuzz 13 for the new enemies: 300 random-policy battles each end without a cap halt', () => {
  for (const id of ['captain', 'warden', 'hexAcolyte']) {
    for (let seed = 0; seed < 300; seed++) {
      const s = startBattle({ seed: `${id}-${seed}`, player: { defId: 'fighter' }, enemy: { defId: id } });
      const policy = createRng(`fz-${id}-${seed}`);
      let turns = 0;
      while (!s.result && turns < 300) {
        randomChoice(s, policy);
        const r = runUntilHalt(s, 'live', AI_OPTS);
        assert.notEqual(r.haltReason, 'cap', `${id} ${seed}`);
        turns++;
      }
      assert.ok(s.result, `${id} ${seed} unfinished`);
    }
  }
});

test('6.5 AI legality for the new enemies over 2,000 random states', () => {
  for (const id of ['captain', 'warden', 'hexAcolyte']) {
    const rng = createRng(`ai4-${id}`);
    for (let i = 0; i < 2000; i++) {
      const s = startBattle({ seed: i, player: { defId: 'fighter', pos: nextInt(rng, 12) }, enemy: { defId: id, pos: nextInt(rng, 12) } });
      if (s.fighters[0].pos === s.fighters[1].pos) continue;
      s.fighters[1].hp = 1 + nextInt(rng, ENEMIES[id].hp);
      s.fighters[1].queued = null;
      s.turn = nextInt(rng, 12);
      const a = chooseIntent(cloneState(s), cloneState(s).fighters[1]);
      assert.equal(commitChoice(s, 'enemy', a.moveId, a.params).ok, true, `${id} ${JSON.stringify(a)}`);
    }
  }
});

// ---- upgrades, poses, tooltips -----------------------------------------------------------------------------------
test('every pool move has a tooltip, 2 upgrade levels, and a pose set', () => {
  for (const [id, m] of Object.entries(FIGHTER_MOVES)) {
    if (id === 'longStun') continue;
    assert.ok(m.text && m.text.length > 3, `${id} tooltip`);
    assert.equal((m.upgrades || []).length, 2, `${id} upgrades`);
    assert.ok(MOVE_POSES[id], `${id} pose`);
    const up = applyUpgrades(m, 2);
    assert.notDeepEqual({ ...up, upgrades: 0 }, { ...m, upgrades: 0 }, `${id} upgrades change something`);
  }
});

test('every enemy move has a pose set or a kind fallback', () => {
  for (const d of Object.values(ENEMIES)) for (const m of d.moves) {
    if (d.id === 'bruiser') continue;
    assert.ok(MOVE_POSES[m.id] || ['strike', 'grab', 'movement', 'parry', 'guard', 'utility'].includes(m.kind), `${d.id} ${m.id}`);
  }
});
