// @ts-check
// Act 1 enemies (spec 6.3). M1 ships the Goblin Cutpurse; the rest come in M3.

/** @typedef {import('../core/types.js').EnemyDef} EnemyDef */

/** @type {Record<string, EnemyDef>} */
export const ENEMIES = {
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
