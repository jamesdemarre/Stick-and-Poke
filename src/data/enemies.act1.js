// @ts-check
// Act 1 enemies (spec 6.3). M1 ships the Goblin Cutpurse; the rest come in M3.

import { FIGHTER_MOVES } from './moves.fighter.js';

/** @typedef {import('../core/types.js').EnemyDef} EnemyDef */

/** @type {Record<string, EnemyDef>} */
export const ENEMIES = {
  dummy: {
    id: 'dummy', name: 'Training Dummy', title: 'Dummy', hp: 99, guard: 10, act: 0, tier: 'common',
    flavor: 'Straw, rope and spite. It never tires.',
    moves: [
      { ...FIGHTER_MOVES.poke, cost: 0 }, { ...FIGHTER_MOVES.shinRake, cost: 0 }, { ...FIGHTER_MOVES.collarGrab, cost: 0 },
    ],
    behavior: [{ cycle: [['hold', { duration: 2 }], ['poke'], ['shinRake'], ['collarGrab', { dir: 'fwd' }]] }],
    look: { skin: '#c9a35a', cloth: '#8a6a3a', scale: 1 },
    embers: 0, gold: 0,
  },
  goblin: {
    id: 'goblin', name: 'Goblin Cutpurse', title: 'Cutpurse', hp: 12, guard: 4, act: 1, tier: 'common',
    flavor: 'It wants your purse, your boots, and probably your teeth.',
    moves: [
      { id: 'shiv', name: 'Shiv', text: 'Quick stab.', kind: 'strike', cost: 0, startup: 1, active: 1, recovery: 2, motion: [], posture: 'stand', tags: [], rarity: 'common',
        hit: { range: [1, 1], height: 'mid', damage: 2, guardDamage: 1, hitstun: 3, blockstun: 2, knockback: 0 } },
      { id: 'ankleSlice', name: 'Ankle Slice', text: 'Low and slow.', kind: 'strike', cost: 0, startup: 2, active: 1, recovery: 3, motion: [], posture: 'stand', tags: [], rarity: 'common',
        hit: { range: [1, 2], height: 'low', damage: 2, guardDamage: 1, hitstun: 4, blockstun: 2, knockback: 0 } },
      { id: 'scurry', name: 'Scurry', text: 'Rushes 2 cells.', kind: 'movement', cost: 0, startup: 2, active: 0, recovery: 1, motion: [1, 1], posture: 'stand', tags: [], rarity: 'common' },
    ],
    behavior: [
      { if: { distGte: 3 }, do: 'scurry' },
      { if: { dist: 2 }, do: 'ankleSlice' },
      { if: { dist: 1, turnMod: [2, 0] }, do: 'shiv' },
      { if: { dist: 1 }, do: 'ankleSlice' },
    ],
    look: { skin: '#5f8a3a', cloth: '#4a2e22', scale: 0.8 },
    embers: 2, gold: 3,
  },
};
