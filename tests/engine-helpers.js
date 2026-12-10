// Test helpers for the combat engine (not a test file).
import { createBattle } from '../src/core/battleState.js';
import { commitChoice, runUntilHalt, planIntents, stepTick } from '../src/core/sim.js';
import { createRng, nextInt } from '../src/core/rng.js';
import { ENEMIES } from '../src/data/enemies.act1.js';
import { FIGHTER_MOVES } from '../src/data/moves.fighter.js';

/** Register extra enemy defs and moves for tests only. */
ENEMIES.bruiser = {
  id: 'bruiser', name: 'Test Bruiser', title: 'Bruiser', hp: 99, guard: 10, act: 1, tier: 'common', flavor: '', behavior: [], look: {}, embers: 0, gold: 0,
  moves: [
    { id: 'armoredSlow', name: 'Armored Slow', text: '', kind: 'strike', cost: 0, startup: 8, active: 1, recovery: 4, motion: [], posture: 'stand', tags: [], rarity: 'common', armor: 1,
      hit: { range: [3, 3], height: 'mid', damage: 1, guardDamage: 1, hitstun: 3, blockstun: 2, knockback: 0 } },
    { id: 'armoredQuick', name: 'Armored Quick', text: '', kind: 'strike', cost: 0, startup: 1, active: 1, recovery: 7, motion: [], posture: 'stand', tags: [], rarity: 'common', armor: 1,
      hit: { range: [3, 3], height: 'mid', damage: 1, guardDamage: 1, hitstun: 3, blockstun: 2, knockback: 0 } },
    { id: 'unparry', name: 'Unparryable', text: '', kind: 'strike', cost: 0, startup: 2, active: 1, recovery: 3, motion: [], posture: 'stand', tags: ['unparryable'], rarity: 'common',
      hit: { range: [1, 1], height: 'mid', damage: 2, guardDamage: 1, hitstun: 3, blockstun: 2, knockback: 0 } },
    { id: 'stab', name: 'Stab', text: '', kind: 'strike', cost: 0, startup: 2, active: 1, recovery: 3, motion: [], posture: 'stand', tags: [], rarity: 'common',
      hit: { range: [1, 1], height: 'mid', damage: 2, guardDamage: 1, hitstun: 3, blockstun: 2, knockback: 0 } },
  ],
};
FIGHTER_MOVES.longStun = {
  id: 'longStun', name: 'Long Stun', text: '', kind: 'strike', cost: 0, startup: 1, active: 1, recovery: 1, motion: [], posture: 'stand', tags: [], rarity: 'common', classId: 'fighter',
  hit: { range: [1, 1], height: 'mid', damage: 20, guardDamage: 1, hitstun: 30, blockstun: 2, knockback: 0 },
};

export const ALL_MOVES = ['jab', 'poke', 'shinRake', 'skullTap', 'collarGrab', 'vault', 'lunge', 'riposte', 'risingCrook', 'shoulderRam', 'haymaker', 'hookAndHaul', 'backStepPoke', 'stomp', 'whirlingStaff', 'leapingCleave', 'battleCry', 'secondWind', 'pommelBash', 'dash', 'longStun'];

/** A battle with adjacent fighters by default. enemy defaults to a Bruiser that holds. */
export function battle(o = {}) {
  const s = createBattle({
    seed: o.seed ?? 'test',
    mode: o.mode,
    player: { defId: 'fighter', loadout: o.loadout || ALL_MOVES, pos: o.pPos ?? 5, stamina: o.stamina ?? 5, hp: o.pHp, ...(o.player || {}) },
    enemy: { defId: o.enemyDef || 'bruiser', pos: o.ePos ?? 6, loadout: o.eLoadout || ALL_MOVES, hp: o.eHp, ...(o.enemy || {}) },
  });
  return s;
}

/** An AI callback that plays a fixed script of [moveId, params], then Holds. */
export function scripted(list) {
  let i = 0;
  return () => {
    const c = list[i++];
    return c ? { moveId: c[0], params: c[1] || {} } : { moveId: 'hold', params: { duration: 1 } };
  };
}

/** Commit for the player and run live to the next halt. */
export function play(s, moveId, params = {}, ai) {
  const r = commitChoice(s, 'player', moveId, params);
  if (!r.ok) throw new Error(`commit failed: ${r.reason}`);
  return runUntilHalt(s, 'live', { ai });
}

/** Run n ticks manually (no human halting), planning AI intents each tick. */
export function ticks(s, n, ai) {
  const frames = [];
  for (let i = 0; i < n; i++) { planIntents(s, 'live', { ai }); frames.push(stepTick(s)); }
  return frames;
}

/** Random legal player policy driven by its own seeded rng. */
export function randomChoice(s, rng) {
  const p = s.fighters[0];
  const names = ['hold', 'step', 'guard', ...p.loadout];
  for (let tries = 0; tries < 20; tries++) {
    const id = names[nextInt(rng, names.length)];
    const params = {};
    if (id === 'hold') params.duration = 1 + nextInt(rng, 3);
    if (id === 'step' || id === 'collarGrab' || id === 'dash') params[id === 'step' || id === 'dash' ? 'dir' : 'dir'] = nextInt(rng, 2) ? 'fwd' : 'back';
    if (id === 'guard') { params.stance = nextInt(rng, 2) ? 'stand' : 'crouch'; params.duration = 1 + nextInt(rng, 4); }
    if (id === 'vault') params.cells = nextInt(rng, 3);
    const copy = JSON.stringify(s);
    if (commitChoice(s, 'player', id, params).ok) return { moveId: id, params };
    if (JSON.stringify(s) !== copy) throw new Error('a rejected commit changed the state');
  }
  commitChoice(s, 'player', 'hold', { duration: 1 });
  return { moveId: 'hold', params: { duration: 1 } };
}

export { createRng };
