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
  pikeman: {
    id: 'pikeman', name: 'Skeleton Pikeman', title: 'Pikeman', hp: 16, guard: 6, act: 1, tier: 'common',
    flavor: 'Two hundred years dead and still drilling.',
    moves: [
      { id: 'pikeThrust', name: 'Pike Thrust', text: 'Long reach.', kind: 'strike', cost: 0, startup: 3, active: 1, recovery: 3, motion: [], posture: 'stand', tags: [], rarity: 'common',
        hit: { range: [2, 3], height: 'mid', damage: 3, guardDamage: 2, hitstun: 4, blockstun: 2, knockback: 1 } },
      { id: 'shove', name: 'Shove', text: 'Pushes you off.', kind: 'strike', cost: 0, startup: 2, active: 1, recovery: 3, motion: [], posture: 'stand', tags: [], rarity: 'common',
        hit: { range: [1, 1], height: 'mid', damage: 1, guardDamage: 1, hitstun: 3, blockstun: 2, knockback: 2 } },
      { id: 'shuffleBack', name: 'Shuffle Back', text: 'Backs off 1 cell.', kind: 'movement', cost: 0, startup: 1, active: 0, recovery: 1, motion: [-1], posture: 'stand', tags: [], rarity: 'common' },
    ],
    behavior: [
      { if: { dist: 1 }, do: 'shove' },
      { if: { distGte: 4 }, do: 'step', params: { dir: 'fwd' } },
      { if: { foeLastMoveWas: 'poke' }, do: 'guard', params: { stance: 'stand', duration: 2 } },
      { do: 'pikeThrust' },
    ],
    look: { skin: '#d8d0b8', cloth: '#6a6a7a', scale: 1 },
    embers: 3, gold: 4,
  },
  troll: {
    id: 'troll', name: 'Bog Troll', title: 'Troll', hp: 24, guard: 8, act: 1, tier: 'common', passives: { regenIfNotHit: 2 },
    flavor: 'It smells you before it sees you. It does not see well.',
    moves: [
      { id: 'clubSwing', name: 'Club Swing', text: 'Armored. Huge.', kind: 'strike', cost: 0, startup: 5, active: 1, recovery: 4, motion: [], posture: 'stand', tags: [], rarity: 'common', armor: 1,
        hit: { range: [1, 2], height: 'mid', damage: 6, guardDamage: 3, hitstun: 5, blockstun: 3, knockback: 2 } },
      { id: 'mireStomp', name: 'Mire Stomp', text: 'Low.', kind: 'strike', cost: 0, startup: 4, active: 1, recovery: 4, motion: [], posture: 'stand', tags: [], rarity: 'common',
        hit: { range: [1, 2], height: 'low', damage: 3, guardDamage: 2, hitstun: 4, blockstun: 2, knockback: 0 } },
      { id: 'lumber', name: 'Lumber', text: 'Plods forward.', kind: 'movement', cost: 0, startup: 1, active: 0, recovery: 1, motion: [1], posture: 'stand', tags: [], rarity: 'common' },
    ],
    behavior: [
      { if: { distGte: 3 }, do: 'lumber' },
      { if: { turnMod: [3, 2] }, do: 'mireStomp' },
      { do: 'clubSwing' },
    ],
    look: { skin: '#7a8a5a', cloth: '#4a3a2a', scale: 1.3 },
    embers: 5, gold: 7,
  },
  crow: {
    id: 'crow', name: 'Carrion Crow', title: 'Crow', hp: 10, guard: 4, act: 1, tier: 'common',
    flavor: 'It circles. It waits. It dives.',
    moves: [
      { id: 'flutter', name: 'Flutter', text: 'Hovers out of reach.', kind: 'movement', cost: 0, startup: 0, active: 0, recovery: 3, airTicks: 3, motion: [], posture: 'air', tags: [], rarity: 'common' },
      { id: 'dive', name: 'Talon Dive', text: 'Airborne overhead.', kind: 'strike', cost: 0, startup: 2, active: 1, recovery: 3, airTicks: 3, motion: [1, 1], posture: 'air', tags: [], rarity: 'common',
        hit: { range: [1, 1], height: 'overhead', damage: 3, guardDamage: 2, hitstun: 4, blockstun: 2, knockback: 1 } },
      { id: 'peck', name: 'Peck', text: 'Quick jab.', kind: 'strike', cost: 0, startup: 2, active: 1, recovery: 3, motion: [], posture: 'stand', tags: [], rarity: 'common',
        hit: { range: [1, 1], height: 'mid', damage: 2, guardDamage: 1, hitstun: 3, blockstun: 2, knockback: 0 } },
    ],
    behavior: [
      { if: { distGte: 4 }, do: 'step', params: { dir: 'fwd' } },
      { if: { dist: 3 }, do: 'dive' },
      { if: { dist: 2 }, do: 'flutter' },
      { if: { turnMod: [2, 0] }, do: 'peck' },
      { do: 'dive' },
    ],
    look: { skin: '#2a2a34', cloth: '#33333f', scale: 0.8 },
    embers: 2, gold: 3,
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
    look: { skin: '#5f8a3a', cloth: '#4a2e22', scale: 0.72 },
    embers: 2, gold: 3,
  },
};
