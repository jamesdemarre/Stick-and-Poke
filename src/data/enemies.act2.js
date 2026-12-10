// @ts-check
// Act 2: The Drowned Fens (spec 6.4). New: airborne enemies, hazard cells, teleports. Every enemy teaches one `lesson`.
import { em, hit } from './enemyHelpers.js';

/** @type {Record<string, any>} */
export const ACT2_ENEMIES = {
  harpy: {
    id: 'harpy', name: 'Fen Harpy', title: 'Harpy', hp: 20, guard: 4, act: 2, tier: 'common',
    flavor: 'Wet feathers, dry laughter.',
    lesson: 'It lives in the air. Hit it as it dives with an anti-air move, or block high.',
    moves: [
      em({ id: 'hover', name: 'Hover', text: 'Stays out of reach.', kind: 'movement', startup: 0, active: 0, recovery: 3, airTicks: 3, posture: 'air' }),
      em({ id: 'swoop', name: 'Swoop', text: 'Airborne overhead dive.', startup: 2, active: 1, recovery: 3, airTicks: 3, motion: [1, 1], posture: 'air', hit: hit([1, 2], 'overhead', 3, 2, 4, 2, 1) }),
      em({ id: 'rake', name: 'Rake', text: 'Quick claw.', startup: 2, active: 1, recovery: 3, hit: hit([1, 1], 'mid', 2, 1, 3, 2, 0) }),
    ],
    behavior: [
      { if: { distGte: 4 }, do: 'step', params: { dir: 'fwd' } },
      { if: { dist: 3 }, do: 'swoop' },
      { if: { dist: 2, cooldownReady: 'hover' }, do: 'hover' },
      { if: { dist: 2 }, do: 'swoop' },
      { if: { turnMod: [2, 0] }, do: 'rake' },
      { do: 'swoop' },
    ],
    look: { skin: '#7a9a6a', cloth: '#3a5a4a', scale: 0.95 },
    embers: 3, gold: 5,
  },
  bogMummy: {
    id: 'bogMummy', name: 'Bog Mummy', title: 'Mummy', hp: 30, guard: 8, act: 2, tier: 'common',
    flavor: 'Wrapped in peat. Patient. Very, very close.',
    lesson: 'Its grab reaches two cells. Step back out of range, then punish its long recovery.',
    moves: [
      em({ id: 'shamble', name: 'Shamble', text: 'Plods forward.', kind: 'movement', startup: 1, active: 0, recovery: 2, motion: [1] }),
      em({ id: 'grasp', name: 'Grasp', text: 'Grab with reach 1-2. Unblockable.', startup: 4, active: 1, recovery: 5, tags: ['knockdown'], hit: hit([1, 2], 'grab', 5, 0, 0, 0, 1) }),
      em({ id: 'wrapSlap', name: 'Wrap Slap', text: 'A slow, heavy slap.', startup: 4, active: 1, recovery: 4, hit: hit([1, 1], 'mid', 4, 2, 4, 2, 1) }),
    ],
    behavior: [
      { if: { distGte: 3 }, do: 'shamble' },
      { if: { distLte: 2, cooldownReady: 'grasp' }, do: 'grasp' },
      { if: { dist: 1 }, do: 'wrapSlap' },
      { do: 'shamble' },
    ],
    look: { skin: '#8a8a5a', cloth: '#6a6a48', scale: 1.15 },
    embers: 4, gold: 6,
  },
  wisp: {
    id: 'wisp', name: 'Lantern Wisp', title: 'Wisp', passives: { wary: true }, hp: 30, guard: 6, act: 2, tier: 'elite',
    flavor: 'It leads travelers astray, then waits behind them.',
    lesson: 'Its destination is shown before it blinks. Face it, block, and punish the landing.',
    moves: [
      em({ id: 'blink', name: 'Blink', text: 'Vanishes and strikes from behind you. The landing cell is shown.', startup: 2, active: 1, recovery: 4, teleport: 'behindFoe', tags: ['teleport', 'unparryable'], hit: hit([1, 1], 'mid', 4, 2, 4, 2, 1) }),
      em({ id: 'scorch', name: 'Scorch', text: 'A burst of cold fire.', startup: 3, active: 1, recovery: 3, hit: hit([1, 2], 'mid', 3, 2, 4, 2, 1) }),
      em({ id: 'sparkBolt', name: 'Spark Bolt', text: 'A fast bolt.', startup: 2, active: 1, recovery: 4, tags: ['projectile'], projectile: { speed: 3, life: 4 }, hit: hit([1, 10], 'mid', 2, 1, 3, 2, 0) }),
      em({ id: 'drift', name: 'Drift', text: 'Floats forward.', kind: 'movement', startup: 1, active: 0, recovery: 1, motion: [1] }),
    ],
    behavior: [
      { if: { distGte: 4 }, do: 'sparkBolt' },
      { if: { distGte: 3 }, do: 'drift' },
      { if: { dist: 1, cooldownReady: 'blink' }, do: 'blink' },
      { if: { distLte: 2 }, do: [{ move: 'scorch', w: 2 }, { move: 'blink', w: 1 }] },
      { do: 'drift' },
    ],
    look: { skin: '#a8f0d8', cloth: '#4a9a8a', scale: 0.85 },
    embers: 6, gold: 20,
  },
  witchQueen: {
    id: 'witchQueen', name: 'The Witch-Queen of the Fens', title: 'Witch-Queen', passives: { wary: true }, hp: 50, guard: 10, act: 2, tier: 'boss', startPos: 9,
    flavor: 'The fen is her crown. Everything that sinks, she keeps.',
    lesson: 'Poison pools are shown before they erupt. Step out of the cells, or jump over them.',
    moves: [
      em({ id: 'poisonPools', name: 'Poison Pools', text: 'Pools open under you and beside you. Move away before they erupt.', startup: 2, active: 0, recovery: 4, kind: 'utility',
        hazard: { kind: 'poison', damage: 2, delay: 6, lasts: 3, cells: { base: 'foe', offsets: [-1, 0, 1] } } }),
      em({ id: 'queenBolt', name: 'Bog Bolt', text: 'A heavy bolt of fen-water.', startup: 3, active: 1, recovery: 4, tags: ['projectile'], projectile: { speed: 3, life: 5 }, hit: hit([1, 10], 'mid', 3, 2, 4, 2, 0) }),
      em({ id: 'warpStrike', name: 'Warp Strike', text: 'Teleports behind you and strikes. The landing cell is shown.', startup: 3, active: 1, recovery: 4, teleport: 'behindFoe', tags: ['teleport', 'unparryable'], hit: hit([1, 1], 'mid', 5, 2, 4, 2, 2) }),
      em({ id: 'queensRake', name: "Queen's Rake", text: 'A raking claw.', startup: 3, active: 1, recovery: 3, hit: hit([1, 2], 'mid', 3, 2, 4, 2, 1) }),
      em({ id: 'glide', name: 'Glide', text: 'Slides away 2 cells.', kind: 'movement', startup: 1, active: 0, recovery: 1, motion: [-1, -1] }),
    ],
    behavior: [
      { if: { turnMod: [4, 0] }, do: 'poisonPools' },
      { if: { dist: 1, cooldownReady: 'warpStrike' }, do: 'warpStrike' },
      { if: { distGte: 4 }, do: [{ move: 'queenBolt', w: 2 }, { move: 'poisonPools', w: 1 }] },
      { if: { dist: 1 }, do: 'queensRake' },
      { if: { dist: 2 }, do: [{ move: 'queensRake', w: 1 }, { move: 'glide', w: 1 }] },
      { do: 'queenBolt' },
    ],
    heatPhase: { atHpPct: 25, banner: 'THE WITCH-QUEEN SHRIEKS', moveOverrides: { queenBolt: { startup: 2 }, warpStrike: { startup: 2 } } },   // the third phase at Heat 7 (spec 18.5)
    phases: [{
      atHpPct: 50, banner: 'THE FEN RISES',
      moveOverrides: { poisonPools: { hazard: { kind: 'poison', damage: 2, delay: 5, lasts: 4, cells: { base: 'foe', offsets: [-2, -1, 0, 1, 2] } } }, warpStrike: { startup: 2 } },
      behavior: [
        { if: { turnMod: [3, 0] }, do: 'poisonPools' },
        { if: { dist: 1, cooldownReady: 'warpStrike' }, do: 'warpStrike' },
        { if: { distGte: 3 }, do: [{ move: 'queenBolt', w: 2 }, { move: 'warpStrike', w: 1 }] },
        { if: { dist: 1 }, do: 'queensRake' },
        { do: 'warpStrike' },
      ],
    }],
    look: { skin: '#9ab08a', cloth: '#3a2a5a', scale: 1.1 },
    embers: 15, gold: 40,
  },
};
