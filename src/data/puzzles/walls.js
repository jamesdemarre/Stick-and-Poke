// @ts-check
// Puzzle chapter 5, "Walls and Ring-outs" (spec 18.2). Every solution is verified by tests and the solver tool.

/** @typedef {import('../../core/puzzle.js').Puzzle} Puzzle */

/** @param {string} id @param {number} pos @param {string[]} loadout @param {string} enemy @param {number} epos @param {number} hp */
const setup = (id, pos, loadout, enemy, epos, hp) => /** @type {Puzzle['setup']} */ ({
  seed: `puzzle-${id}`,
  player: { defId: 'fighter', pos, stamina: 3, loadout },
  enemy: { defId: enemy, pos: epos, hp },
});

/** @type {Puzzle[]} */
export const CHAPTER_5 = [
  {
    id: 'wl1', chapter: 'Walls and Ring-outs', order: 1, title: "Into the Wall",
    text: "Win in 2 turns. The wall hurts.",
    setup: setup('wl1', 9, ['haymaker', 'poke', 'jab'], 'goblin', 10, 6),
    enemyScript: [['hold', {'duration': 3}]],
    goal: { type: "ko", turns: 2 },
    hint: "Haymaker knocks into the wall for extra damage.",
    solution: [{moveId:'haymaker'}],
  },
  {
    id: 'wl2', chapter: 'Walls and Ring-outs', order: 2, title: "Swap Sides",
    text: "Win in 2 turns. Grab swaps sides.",
    setup: setup('wl2', 10, ['collarGrab', 'haymaker', 'poke'], 'goblin', 9, 9),
    enemyScript: [['hold', {'duration': 3}]],
    goal: { type: "ko", turns: 2 },
    hint: "A grab swaps sides. Then use the wall.",
    solution: [{moveId:'collarGrab',params:{'dir':'back'}},{moveId:'haymaker'}],
  },
  {
    id: 'wl3', chapter: 'Walls and Ring-outs', order: 3, title: "Cornered",
    text: "Win in 2 turns without damage.",
    setup: setup('wl3', 6, ['shoulderRam', 'jab', 'haymaker'], 'pikeman', 9, 3),
    enemyScript: [['pikeThrust']],
    goal: { type: 'ko', turns: 2 },
    hint: "Ram the pikeman into the wall.",
    solution: [{moveId:'step',params:{'dir':'fwd'}},{moveId:'shoulderRam'}],
  },
  {
    id: 'wl4', chapter: 'Walls and Ring-outs', order: 4, title: "Last Square",
    text: "Win in 3 turns.",
    setup: setup('wl4', 10, ['haymaker', 'collarGrab', 'poke', 'jab'], 'troll', 11, 14),
    enemyScript: [['hold', {'duration': 3}]],
    goal: { type: "ko", turns: 3 },
    hint: "You are near the wall too. Use the grab.",
    solution: [{moveId:'haymaker'},{moveId:'haymaker'},{moveId:'haymaker'}],
  },
];
