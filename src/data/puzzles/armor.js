// @ts-check
// Puzzle chapter 4, "Armor" (spec 18.2). Every solution is verified by tests and the solver tool.

/** @typedef {import('../../core/puzzle.js').Puzzle} Puzzle */

/** @param {string} id @param {number} pos @param {string[]} loadout @param {string} enemy @param {number} epos @param {number} hp */
const setup = (id, pos, loadout, enemy, epos, hp) => /** @type {Puzzle['setup']} */ ({
  seed: `puzzle-${id}`,
  player: { defId: 'fighter', pos, stamina: 3, loadout },
  enemy: { defId: enemy, pos: epos, hp },
});

/** @type {Puzzle[]} */
export const CHAPTER_4 = [
  {
    id: 'ar1', chapter: 'Armor', order: 1, title: "Through the Club",
    text: "Win in 3 turns. The troll swing is armored.",
    setup: setup('ar1', 5, ['shoulderRam', 'poke', 'jab'], 'troll', 7, 5),
    enemyScript: [['clubSwing']],
    goal: { type: "ko", turns: 3 },
    hint: "Armor absorbs one hit. Hit twice or wait it out.",
    solution: [{moveId:'hold',params:{'duration':1}},{moveId:'shoulderRam'},{moveId:'shoulderRam'}],
  },
  {
    id: 'ar2', chapter: 'Armor', order: 2, title: "Crush the Guard",
    text: "Win in 3 turns. The golem is armored.",
    setup: setup('ar2', 6, ['pommelBash','haymaker','poke'], 'golem', 7, 10),
    enemyScript: [['clank'], ['clank']],
    goal: { type: "ko", turns: 3 },
    hint: "Armor means light hits do nothing. Take time and use heavier hits.",
    solution: [{moveId:'poke'},{moveId:'haymaker'}],
  },
  {
    id: 'ar3', chapter: 'Armor', order: 3, title: "Sweep Dodge",
    text: "Win in 4 turns without damage.",
    setup: setup('ar3', 5, ['poke', 'lunge', 'haymaker'], 'golem', 8, 14),
    enemyScript: [['sweep']],
    goal: { type: "ko", turns: 4 },
    hint: "The sweep is slow. Stay out of 1-3.",
    solution: [{moveId:'lunge'},{moveId:'haymaker'},{moveId:'lunge'}],
  },
  {
    id: 'ar4', chapter: 'Armor', order: 4, title: "Slam and Walk",
    text: "Win in 3 turns.",
    setup: setup('ar4', 5, ['haymaker', 'poke', 'shoulderRam'], 'golem', 7, 6),
    enemyScript: [['ironSlam']],
    goal: { type: "ko", turns: 3 },
    hint: "Step back from the slam, then strike while it recovers.",
    solution: [{moveId:'hold',params:{'duration':1}},{moveId:'shoulderRam'},{moveId:'haymaker'}],
  },
];
