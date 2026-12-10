// @ts-check
// Puzzle chapter 2, "Heights" (spec 18.2). Every solution is verified by tests and the solver tool.

/** @typedef {import('../../core/puzzle.js').Puzzle} Puzzle */

/** @param {string} id @param {number} pos @param {string[]} loadout @param {string} enemy @param {number} epos @param {number} hp */
const setup = (id, pos, loadout, enemy, epos, hp) => /** @type {Puzzle['setup']} */ ({
  seed: `puzzle-${id}`,
  player: { defId: 'fighter', pos, stamina: 3, loadout },
  enemy: { defId: enemy, pos: epos, hp },
});

/** @type {Puzzle[]} */
export const CHAPTER_2 = [
  {
    id: 'hg1', chapter: 'Heights', order: 1, title: "Shin Guard",
    text: "Win in 2 turns without taking damage. The goblin goes low.",
    setup: setup('hg1', 5, ['jab', 'skullTap'], 'goblin', 6, 2),
    enemyScript: [['ankleSlice']],
    goal: { type: "ko", turns: 2, noDamage: true },
    hint: "Low attacks pass over a crouching guard or a step back. Look at the red cells.",
    solution: [{moveId:'guard',params:{'stance':'crouch','duration':3}},{moveId:'skullTap'}],
  },
  {
    id: 'hg2', chapter: 'Heights', order: 2, title: "Mind the Mire",
    text: "Win in 2 turns without damage. The troll stomps low.",
    setup: setup('hg2', 5, ['poke', 'risingCrook'], 'troll', 7, 3),
    enemyScript: [['mireStomp']],
    goal: { type: "ko", turns: 2, noDamage: true },
    hint: "Step back out of the stomp, then poke the recovering troll.",
    solution: [{moveId:'poke'}],
  },
  {
    id: 'hg3', chapter: 'Heights', order: 3, title: "Over the Spear",
    text: "Win in 2 turns. The pikeman thrusts at the middle.",
    setup: setup('hg3', 5, ['leapingCleave', 'poke'], 'pikeman', 7, 4),
    enemyScript: [['pikeThrust'], ['pikeThrust']],
    goal: { type: "ko", turns: 2 },
    hint: "An overhead leap can go above a mid thrust. Preview the ghost.",
    solution: [{moveId:'step',params:{'dir':'fwd'}},{moveId:'leapingCleave'}],
  },
  {
    id: 'hg4', chapter: 'Heights', order: 4, title: "Stomp the Fallen",
    text: "Win in 3 turns. Knock it down, then finish it.",
    setup: setup('hg4', 6, ['shinRake', 'stomp', 'jab'], 'goblin', 7, 7),
    enemyScript: [['hold',{'duration':1}]],
    goal: { type: "ko", turns: 3 },
    hint: "Shin Rake knocks down. A downed foe can be stomped.",
    solution: [{moveId:'shinRake'},{moveId:'stomp'},{moveId:'stomp'}],
  },
];
