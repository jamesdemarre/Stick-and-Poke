// @ts-check
// Puzzle chapter 3, "Grabs and Parries" (spec 18.2). Every solution is verified by tests and the solver tool.

/** @typedef {import('../../core/puzzle.js').Puzzle} Puzzle */

/** @param {string} id @param {number} pos @param {string[]} loadout @param {string} enemy @param {number} epos @param {number} hp */
const setup = (id, pos, loadout, enemy, epos, hp) => /** @type {Puzzle['setup']} */ ({
  seed: `puzzle-${id}`,
  player: { defId: 'fighter', pos, stamina: 3, loadout },
  enemy: { defId: enemy, pos: epos, hp },
});

/** @type {Puzzle[]} */
export const CHAPTER_3 = [
  {
    id: 'gp1', chapter: 'Grabs and Parries', order: 1, title: "Riposte Window",
    text: "Win in 2 turns without damage. Parry the goblin.",
    setup: setup('gp1', 6, ['riposte', 'poke'], 'goblin', 7, 3),
    enemyScript: [['shiv']],
    goal: { type: "ko", turns: 2, noDamage: true },
    hint: "Riposte catches the shiv in its active tick.",
    solution: [{moveId:'step',params:{'dir':'back'}},{moveId:'poke'}],
  },
  {
    id: 'gp2', chapter: 'Grabs and Parries', order: 2, title: "Grab the Guard",
    text: "Win in 3 turns. Grabs beat Guard.",
    setup: setup('gp2', 6, ['collarGrab', 'jab', 'poke'], 'captain', 7, 5),
    enemyScript: [['counterStance'], ['saberCut']],
    goal: { type: "ko", turns: 3 },
    hint: "The captain braces for a counter. A grab ignores that.",
    solution: [{moveId:'collarGrab',params:{'dir':'back'}},{moveId:'poke'}],
  },
  {
    id: 'gp3', chapter: 'Grabs and Parries', order: 3, title: "Unparryable",
    text: "Take no damage this turn. A lunging cut cannot be parried.",
    setup: setup('gp3', 5, ['riposte','poke','lunge'], 'captain', 7, 6),
    enemyScript: [['lungingCut']],
    goal: { type: "noDamage", turns: 1 },
    hint: "Parry will not work. Move out of range.",
    solution: [{moveId:'poke'}],
  },
  {
    id: 'gp4', chapter: 'Grabs and Parries', order: 4, title: "Whiff Punish",
    text: "Win in 2 turns without damage.",
    setup: setup('gp4', 6, ['poke', 'lunge', 'riposte'], 'captain', 8, 4),
    enemyScript: [['lungingCut'], ['hold', {'duration': 3}]],
    goal: { type: "ko", turns: 2, noDamage: true },
    hint: "Let the cut whiff at range, then lunge.",
    solution: [{moveId:'lunge'}],
  },
];
