// @ts-check
// Act 3: The Obsidian Peaks (spec 6.4). New: guard crush, invulnerable forms, fire cells, armor on everything, breath attacks.
import { em, hit } from './enemyHelpers.js';

/** @type {Record<string, any>} */
export const ACT3_ENEMIES = {
  knight: {
    id: 'knight', name: 'Knight of Ash', title: 'Knight', hp: 36, guard: 12, act: 3, tier: 'common',
    flavor: 'The armor remembers the man. The man does not remember himself.',
    lesson: 'It parries strikes and crushes guards. Bait the parry with a Hold, then grab or throw.',
    moves: [
      em({ id: 'ashSlash', name: 'Ash Slash', text: 'A tidy cut.', startup: 3, active: 1, recovery: 3, hit: hit([1, 2], 'mid', 3, 2, 4, 2, 1) }),
      em({ id: 'crushingBlow', name: 'Crushing Blow', text: 'Doubles guard damage.', startup: 5, active: 1, recovery: 4, tags: ['guardCrush'], hit: hit([1, 1], 'overhead', 3, 3, 4, 3, 1) }),
      em({ id: 'ashParry', name: 'Ash Parry', text: 'Parries your strike.', kind: 'parry', startup: 1, active: 2, recovery: 3 }),
      em({ id: 'march', name: 'March', text: 'Steps forward.', kind: 'movement', startup: 1, active: 0, recovery: 1, motion: [1] }),
    ],
    behavior: [
      { if: { foeLastKind: 'strike', cooldownReady: 'ashParry', dist: 1 }, do: 'ashParry' },
      { if: { dist: 1 }, do: [{ move: 'crushingBlow', w: 1 }, { move: 'ashSlash', w: 2 }] },
      { if: { dist: 2 }, do: 'ashSlash' },
      { do: 'march' },
    ],
    look: { skin: '#6a6a70', cloth: '#3a3a44', scale: 1.15 },
    embers: 5, gold: 8,
  },
  gargoyle: {
    id: 'gargoyle', name: 'Gargoyle', title: 'Gargoyle', hp: 30, guard: 8, act: 3, tier: 'common',
    flavor: 'It has been a statue for centuries. It remembers patience.',
    lesson: 'Stone Form cannot be hurt for 3 ticks, then it slams. Hold or back away, then punish.',
    moves: [
      em({ id: 'claw', name: 'Claw', text: 'A swipe.', startup: 3, active: 1, recovery: 3, hit: hit([1, 1], 'mid', 3, 2, 4, 2, 1) }),
      em({ id: 'stoneForm', name: 'Stone Form', text: 'Invulnerable for 3 ticks. A slam follows.', kind: 'utility', startup: 0, active: 0, recovery: 3, invuln: [1, 2, 3] }),
      em({ id: 'rockSlam', name: 'Rock Slam', text: 'A big counter. Knocks down.', startup: 2, active: 1, recovery: 5, tags: ['knockdown'], hit: hit([1, 2], 'mid', 6, 3, 5, 3, 1) }),
      em({ id: 'hop', name: 'Hop', text: 'Hops forward.', kind: 'movement', startup: 1, active: 0, recovery: 1, motion: [1] }),
    ],
    behavior: [
      { if: { lastMoveWas: 'stoneForm' }, do: 'rockSlam' },
      { if: { dist: 1, foeLastKind: 'strike', cooldownReady: 'stoneForm' }, do: 'stoneForm' },
      { if: { distGte: 3 }, do: 'hop' },
      { if: { distLte: 2 }, do: [{ move: 'claw', w: 2 }, { move: 'stoneForm', w: 1 }] },
      { do: 'hop' },
    ],
    look: { skin: '#7a7a84', cloth: '#4a4a54', scale: 1.05 },
    embers: 5, gold: 8,
  },
  imp: {
    id: 'imp', name: 'Fire Imp', title: 'Imp', hp: 20, guard: 4, act: 3, tier: 'common',
    flavor: 'It giggles when things burn. Things burn.',
    lesson: 'Bolts and fire cells are shown ahead of time. Parry the bolt, step off the flames.',
    moves: [
      em({ id: 'fireBolt', name: 'Fire Bolt', text: 'A fast bolt.', startup: 2, active: 1, recovery: 4, tags: ['projectile'], projectile: { speed: 3, life: 4 }, hit: hit([1, 10], 'mid', 2, 1, 3, 2, 0) }),
      em({ id: 'kindle', name: 'Kindle', text: 'Sets the ground under you alight.', kind: 'utility', startup: 2, active: 0, recovery: 3,
        hazard: { kind: 'fire', damage: 2, delay: 5, lasts: 2, cells: { base: 'foe', offsets: [0, 1] } } }),
      em({ id: 'scratch', name: 'Scratch', text: 'Quick claw.', startup: 2, active: 1, recovery: 3, hit: hit([1, 1], 'mid', 2, 1, 3, 2, 0) }),
      em({ id: 'scamper', name: 'Scamper', text: 'Backs off 1 cell.', kind: 'movement', startup: 1, active: 0, recovery: 1, motion: [-1] }),
    ],
    behavior: [
      { if: { dist: 1 }, do: 'scratch' },
      { if: { distLte: 2 }, do: 'scamper' },
      { if: { turnMod: [3, 0] }, do: 'kindle' },
      { do: 'fireBolt' },
    ],
    look: { skin: '#d2603a', cloth: '#7a2a1a', scale: 0.75 },
    embers: 4, gold: 6,
  },
  golem: {
    id: 'golem', name: 'Iron Golem', title: 'Golem', hp: 44, guard: 14, act: 3, tier: 'elite',
    flavor: 'Built to guard a door that no longer exists.',
    lesson: 'Armor absorbs two hits on everything it does. Multi-hit moves and grabs get through.',
    moves: [
      em({ id: 'ironSlam', name: 'Iron Slam', text: 'Armored (2 hits). Cannot be parried.', tags: ['unparryable'], startup: 5, active: 1, recovery: 4, armor: 2, hit: hit([1, 2], 'mid', 6, 3, 5, 3, 2) }),
      em({ id: 'sweep', name: 'Sweeping Arm', text: 'Low, long, armored (2 hits).', startup: 4, active: 1, recovery: 4, armor: 2, hit: hit([1, 3], 'low', 3, 2, 4, 2, 0) }),
      em({ id: 'clank', name: 'Clank Forward', text: 'Armored (2 hits).', kind: 'movement', startup: 1, active: 0, recovery: 2, motion: [1], armor: 2 }),
    ],
    behavior: [
      { if: { distGte: 3 }, do: 'clank' },
      { if: { turnMod: [3, 1] }, do: 'sweep' },
      { do: 'ironSlam' },
    ],
    look: { skin: '#8a8a94', cloth: '#5a5a66', scale: 1.4 },
    embers: 7, gold: 22,
  },
  wyrm: {
    id: 'wyrm', name: 'The Ember Wyrm', title: 'Wyrm', hp: 80, guard: 14, act: 3, tier: 'boss', startPos: 10,
    flavor: 'The mountain is warm because it sleeps here.',
    lesson: 'Breath covers almost the whole floor. The safe cells are shown. Move there, or jump.',
    moves: [
      em({ id: 'fireBreath', name: 'Fire Breath', text: 'Fire fills the floor except two safe cells. Move, or jump over it.', kind: 'utility', startup: 2, active: 0, recovery: 5,
        hazard: { kind: 'fire', damage: 4, delay: 6, lasts: 2, cells: { all: true, safe: { base: 'foe', offsets: [-2, 2] } } } }),
      em({ id: 'tailSweep', name: 'Tail Sweep', text: 'Low, range 1-3. Knocks down.', startup: 4, active: 1, recovery: 4, tags: ['knockdown'], hit: hit([1, 3], 'low', 4, 2, 5, 2, 0) }),
      em({ id: 'wingGust', name: 'Wing Gust', text: 'Pushes you 3 cells toward the wall.', startup: 3, active: 1, recovery: 4, hit: hit([1, 5], 'mid', 1, 1, 3, 2, 3) }),
      em({ id: 'wyrmClaw', name: 'Claw', text: 'A heavy claw. Cannot be parried.', tags: ['unparryable'], startup: 3, active: 1, recovery: 3, hit: hit([1, 2], 'mid', 5, 3, 4, 2, 1) }),
      em({ id: 'crawl', name: 'Crawl', text: 'Drags itself forward.', kind: 'movement', startup: 1, active: 0, recovery: 1, motion: [-1] }),
    ],
    behavior: [
      { if: { turnMod: [4, 0] }, do: 'fireBreath' },
      { if: { distGte: 4 }, do: [{ move: 'wingGust', w: 1 }, { move: 'crawl', w: 2 }] },
      { if: { dist: 1 }, do: [{ move: 'wyrmClaw', w: 2 }, { move: 'tailSweep', w: 1 }] },
      { if: { dist: 2 }, do: [{ move: 'tailSweep', w: 1 }, { move: 'wyrmClaw', w: 1 }] },
      { do: 'crawl' },
    ],
    heatPhase: { atHpPct: 25, banner: 'THE WYRM ROARS', moveOverrides: { fireBreath: { startup: 1 }, wyrmClaw: { startup: 2 } } },   // the third phase at Heat 7 (spec 18.5)
    phases: [{
      atHpPct: 50, banner: 'THE WYRM ROARS',
      moveOverrides: { fireBreath: { hazard: { kind: 'fire', damage: 4, delay: 5, lasts: 2, cells: { all: true, safe: { base: 'foe', offsets: [-1, 3] } } } }, wingGust: { startup: 2 } },
      behavior: [
        { if: { turnMod: [3, 0] }, do: 'fireBreath' },
        { if: { dist: 1 }, do: [{ move: 'wyrmClaw', w: 2 }, { move: 'tailSweep', w: 1 }] },
        { if: { distLte: 3 }, do: [{ move: 'tailSweep', w: 1 }, { move: 'wingGust', w: 1 }] },
        { do: 'crawl' },
      ],
    }],
    look: { skin: '#b0452a', cloth: '#5a1a1a', scale: 1.5 },
    embers: 25, gold: 60,
  },
};
