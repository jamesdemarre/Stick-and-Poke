// @ts-check
// Puzzle chapter 6, "Combos" (spec 18.2). Every solution is verified by tests and the solver tool.

/** @typedef {import('../../core/puzzle.js').Puzzle} Puzzle */

/** @param {string} id @param {number} pos @param {string[]} loadout @param {string} enemy @param {number} epos @param {number} hp */
const setup = (id, pos, loadout, enemy, epos, hp) => /** @type {Puzzle['setup']} */ ({
  seed: `puzzle-${id}`,
  player: { defId: 'fighter', pos, stamina: 3, loadout },
  enemy: { defId: enemy, pos: epos, hp },
});

/** @type {Puzzle[]} */
export const CHAPTER_6 = [
  {
    id: 'cb1', chapter: 'Combos', order: 1, title: "Jab, Jab, Poke",
    text: "Win in 3 turns.",
    setup: setup('cb1', 6, ['jab', 'poke', 'lunge'], 'goblin', 7, 7),
    enemyScript: [['hold', {'duration': 3}]],
    goal: { type: "ko", turns: 3 },
    hint: "Chain quick moves while the foe is stunned.",
    solution: [{moveId:'lunge'},{moveId:'lunge'}],
  },
  {
    id: 'cb2', chapter: 'Combos', order: 2, title: "Knockdown Combo",
    text: "Win in 3 turns.",
    setup: setup('cb2', 6, ['shinRake', 'stomp', 'jab'], 'pikeman', 7, 8),
    enemyScript: [['hold', {'duration': 3}]],
    goal: { type: "ko", turns: 3 },
    hint: "Knock down then stomp.",
    solution: [{moveId:'stomp'},{moveId:'stomp'},{moveId:'shinRake'}],
  },
  {
    id: 'cb3', chapter: 'Combos', order: 3, title: "Rush Down",
    text: "Win in 3 turns without damage.",
    setup: setup('cb3', 5, ['lunge', 'poke', 'jab', 'riposte'], 'captain', 7, 8),
    enemyScript: [['saberCut'], ['hold', {'duration': 3}]],
    goal: { type: "ko", turns: 3, noDamage: true },
    hint: "Parry first, then punish.",
    solution: [{moveId:'guard',params:{'stance':'stand','duration':3}},{moveId:'lunge'},{moveId:'lunge'}],
  },
  {
    id: 'cb4', chapter: 'Combos', order: 4, title: "Whirl",
    text: "Win in 2 turns.",
    setup: setup('cb4', 6, ['whirlingStaff', 'haymaker', 'lunge'], 'troll', 7, 7),
    enemyScript: [['hold', {'duration': 3}]],
    goal: { type: "ko", turns: 2 },
    hint: "Haymaker is huge damage.",
    solution: [{moveId:'haymaker'}],
  },
];
