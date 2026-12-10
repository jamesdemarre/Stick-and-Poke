// @ts-check
// Puzzle chapter 7, "Boss Moments" (spec 18.2). Every solution is verified by tests and the solver tool.

/** @typedef {import('../../core/puzzle.js').Puzzle} Puzzle */

/** @param {string} id @param {number} pos @param {string[]} loadout @param {string} enemy @param {number} epos @param {number} hp */
const setup = (id, pos, loadout, enemy, epos, hp) => /** @type {Puzzle['setup']} */ ({
  seed: `puzzle-${id}`,
  player: { defId: 'fighter', pos, stamina: 3, loadout },
  enemy: { defId: enemy, pos: epos, hp },
});

/** @type {Puzzle[]} */
export const CHAPTER_7 = [
  {
    id: 'bs1', chapter: 'Boss Moments', order: 1, title: "The Warden Charges",
    text: "Win in 4 turns without damage.",
    setup: setup('bs1', 5, ['poke', 'jab', 'lunge'], 'warden', 9, 12),
    enemyScript: [['mazeCharge'], ['hold', {'duration': 3}]],
    goal: { type: "ko", turns: 4 },
    hint: "The charge whiffs and the warden is stuck. Dodge it.",
    solution: [{moveId:'poke'},{moveId:'lunge'},{moveId:'lunge'},{moveId:'lunge'}],
  },
  {
    id: 'bs2', chapter: 'Boss Moments', order: 2, title: "Knight Parry",
    text: "Win in 3 turns.",
    setup: setup('bs2', 6, ['poke', 'riposte', 'pommelBash', 'lunge'], 'knight', 7, 10),
    enemyScript: [['ashParry'], ['crushingBlow']],
    goal: { type: "ko", turns: 3 },
    hint: "Do not attack into the parry.",
    solution: [{moveId:'lunge'},{moveId:'lunge'},{moveId:'poke'}],
  },
  {
    id: 'bs3', chapter: 'Boss Moments', order: 3, title: "Stone Guard",
    text: "Win in 3 turns.",
    setup: setup('bs3', 6, ['haymaker', 'poke', 'pommelBash'], 'gargoyle', 7, 9),
    enemyScript: [['stoneForm'], ['rockSlam']],
    goal: { type: "ko", turns: 3 },
    hint: "Stone form is the time to wait.",
    solution: [{moveId:'hold',params:{'duration':1}},{moveId:'pommelBash'},{moveId:'haymaker'}],
  },
  {
    id: 'bs4', chapter: 'Boss Moments', order: 4, title: "Dragon\u2019s Breath",
    text: "Win in 3 turns.",
    setup: setup('bs4', 4, ['haymaker', 'lunge', 'poke', 'jab'], 'wyrm', 6, 20),
    enemyScript: [['fireBreath'], ['hold', {'duration': 3}]],
    goal: { type: "ko", turns: 3 },
    hint: "Keep out of the breath, then hit hard.",
    solution: [{moveId:'lunge'},{moveId:'lunge'},{moveId:'lunge'}],
  },
];
