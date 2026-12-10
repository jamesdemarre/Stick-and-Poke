// @ts-check
// Act 1 enemies (spec 6.3). M1 ships the Goblin Cutpurse; the rest come in M3.

import { FIGHTER_MOVES } from './moves.fighter.js';
import { ACT2_ENEMIES } from './enemies.act2.js';
import { ACT3_ENEMIES } from './enemies.act3.js';

/** @typedef {import('../core/types.js').EnemyDef} EnemyDef */


/** Fill in the defaults of an enemy move. @param {Object} m */
const em = (m) => ({ kind: 'strike', cost: 0, startup: 1, active: 1, recovery: 1, motion: [], posture: 'stand', tags: [], rarity: 'common', text: '', ...m });
/** @param {number[]} range @param {string} height @param {number} damage @param {number} guardDamage @param {number} hitstun @param {number} blockstun @param {number} knockback @param {Object} [x] */
const hit = (range, height, damage, guardDamage, hitstun, blockstun, knockback, x = {}) => ({ range, height, damage, guardDamage, hitstun, blockstun, knockback, ...x });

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
    id: 'troll', name: 'Bog Troll', title: 'Troll', hp: 20, guard: 8, act: 1, tier: 'common', passives: { regenIfNotHit: 1 },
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
  hexAcolyte: {
    id: 'hexAcolyte', name: 'Hex Acolyte', title: 'Acolyte', hp: 18, guard: 4, act: 2, tier: 'common',
    flavor: 'It prefers to hurt you from across the room.',
    lesson: 'It throws slow bolts from range. Close the distance, parry the bolt, or step aside.',
    moves: [
      em({ id: 'hexBolt', name: 'Hex Bolt', text: 'A slow bolt. Block it, parry it, or step aside.', startup: 3, active: 1, recovery: 4, tags: ['projectile'], projectile: { speed: 2, life: 5 },
        hit: hit([1, 10], 'mid', 3, 1, 3, 2, 0) }),
      em({ id: 'retreat', name: 'Retreat', text: 'Backs off 1 cell.', kind: 'movement', startup: 1, active: 0, recovery: 1, motion: [-1] }),
      em({ id: 'jinx', name: 'Jinx', text: 'A short stab.', startup: 2, active: 1, recovery: 3, hit: hit([1, 1], 'mid', 2, 1, 3, 2, 1) }),
    ],
    behavior: [
      { if: { dist: 1 }, do: 'jinx' },
      { if: { distLte: 2 }, do: 'retreat' },
      { do: 'hexBolt' },
    ],
    look: { skin: '#9a8aa8', cloth: '#3a2a5a', scale: 1 },
    embers: 3, gold: 5,
  },
  captain: {
    id: 'captain', name: 'Brigand Captain', title: 'Captain', hp: 21, guard: 8, act: 1, tier: 'elite',
    flavor: 'Wears a cape stolen from a dead prince. Fights like he earned it.',
    moves: [
      em({ id: 'saberCut', name: 'Saber Cut', startup: 2, active: 1, recovery: 3, hit: hit([1, 2], 'mid', 3, 2, 4, 2, 1) }),
      em({ id: 'lungingCut', name: 'Lunging Cut', text: 'Cannot be parried.', startup: 4, active: 1, recovery: 3, tags: ['unparryable'], hit: hit([1, 3], 'mid', 4, 2, 4, 2, 1) }),
      em({ id: 'lowSweep', name: 'Low Sweep', startup: 3, active: 1, recovery: 4, tags: ['knockdown'], hit: hit([1, 2], 'low', 2, 2, 5, 2, 0) }),
      em({ id: 'hiltThrow', name: 'Hilt Throw', text: 'Grab. Unblockable.', startup: 2, active: 1, recovery: 4, hit: hit([1, 1], 'grab', 4, 0, 0, 0, 1) }),
      em({ id: 'counterStance', name: 'Counter Stance', text: 'Parries your strike.', kind: 'parry', startup: 1, active: 2, recovery: 3 }),
      em({ id: 'feintStep', name: 'Feint Step', kind: 'movement', startup: 1, active: 0, recovery: 1, motion: [-1] }),
    ],
    behavior: [
      { if: { foeLastKind: 'strike', cooldownReady: 'counterStance' }, do: 'counterStance' },
      { if: { dist: 1, foePosture: 'stand' }, do: [{ move: 'hiltThrow', w: 2 }, { move: 'saberCut', w: 1 }] },
      { if: { dist: 1 }, do: 'lowSweep' },
      { if: { dist: 2 }, do: 'saberCut' },
      { if: { dist: 3 }, do: 'lungingCut' },
      { do: 'step', params: { dir: 'fwd' } },
    ],
    look: { skin: '#c89a6a', cloth: '#7a1e2e', scale: 1.1 },
    embers: 5, gold: 18,
  },
  warden: {
    id: 'warden', name: 'The Horned Warden', title: 'Warden', hp: 36, guard: 10, act: 1, tier: 'boss', startPos: 9,
    flavor: 'Keeper of the stone maze. Its axe is older than the maze.',
    moves: [
      em({ id: 'mazeCharge', name: 'Maze Charge', text: 'Rams forward, hitting each tick. Stuns itself if it whiffs.', startup: 3, active: 4, recovery: 2, motion: [0, 0, 0, 1, 1, 1, 1], tags: ['selfStunOnWhiff'], selfStunOnWhiff: 4,
        hit: hit([1, 1], 'mid', 5, 2, 4, 2, 3, { multi: true }) }),
      em({ id: 'axeFall', name: 'Axe Fall', text: 'Overhead. Cannot be parried.', startup: 5, active: 2, recovery: 4, tags: ['unparryable'], hit: hit([1, 2], 'overhead', 7, 3, 5, 3, 1) }),
      em({ id: 'gore', name: 'Gore', text: 'Grab. Knocks down.', startup: 2, active: 1, recovery: 4, tags: ['knockdown'], hit: hit([1, 1], 'grab', 5, 0, 0, 0, 1) }),
      em({ id: 'snort', name: 'Snort', text: 'Its next strike deals +2.', kind: 'utility', startup: 0, active: 0, recovery: 2, empower: 2, tags: ['empower'] }),
    ],
    behavior: [
      { if: { distGte: 4 }, do: 'mazeCharge' },
      { if: { dist: 1 }, do: [{ move: 'gore', w: 1 }, { move: 'axeFall', w: 1 }] },
      { if: { turnMod: [4, 3] }, do: 'snort' },
      { if: { dist: 3 }, do: 'step', params: { dir: 'fwd' } },
      { do: 'axeFall' },
    ],
    heatPhase: { atHpPct: 25, banner: 'THE WARDEN FRENZIES', moveOverrides: { mazeCharge: { startup: 2 }, axeFall: { startup: 3 } } },   // the third phase at Heat 7 (spec 18.5)
    phases: [{
      atHpPct: 50, banner: 'THE WARDEN BELLOWS',
      moveOverrides: { axeFall: { startup: 4 } },
      behavior: [
        { if: { foeInCorner: true }, do: 'mazeCharge' },
        { if: { distGte: 4 }, do: 'mazeCharge' },
        { if: { dist: 1 }, do: [{ move: 'gore', w: 1 }, { move: 'axeFall', w: 1 }] },
        { if: { turnMod: [4, 3] }, do: 'snort' },
        { if: { dist: 3 }, do: 'step', params: { dir: 'fwd' } },
        { do: 'axeFall' },
      ],
    }],
    look: { skin: '#8a6a5a', cloth: '#3a2a2a', scale: 1.25 },
    embers: 15, gold: 40,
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

// Every enemy of every act lives in this one registry.
Object.assign(ENEMIES, ACT2_ENEMIES, ACT3_ENEMIES);
