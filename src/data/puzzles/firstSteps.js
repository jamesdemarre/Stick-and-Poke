// @ts-check
// Chapter 1, "First Steps": the tutorial (spec 18.2). Six short, solvable problems that teach reading the intent,
// previewing, spacing, heights, whiff punishing, grabs and parries. Every solution is verified by tests.

/** @typedef {import('../../core/puzzle.js').Puzzle} Puzzle */

/** @param {string} id @param {Partial<Puzzle['setup']['player']>} player @param {Partial<Puzzle['setup']['enemy']>} enemy */
const setup = (id, player, enemy) => /** @type {Puzzle['setup']} */ ({
  seed: `puzzle-${id}`,
  player: { defId: 'fighter', pos: 5, stamina: 3, ...player },
  enemy: { defId: 'goblin', ...enemy },
});

/** @type {Puzzle[]} */
export const FIRST_STEPS = [
  {
    id: 'fs1', chapter: 'First Steps', order: 1, title: 'Your First Poke',
    text: 'Win in 1 turn. Read the goblin’s intent, preview your Poke, then commit.',
    setup: setup('fs1', { loadout: ['poke'] }, { defId: 'goblin', pos: 7, hp: 3 }),
    enemyScript: [['hold', { duration: 3 }]],
    goal: { type: 'ko', turns: 1 },
    hint: 'The goblin stands 2 cells away and the Poke reaches 2 cells. Hover Poke and look at the ghost.',
    solution: [{ moveId: 'poke' }],
    coach: [
      { target: 'puzzle', text: 'Stick and Poke in one line: see what they will do, pick your move, watch it play out. Nothing in a fight is random.' },
      { target: 'intent', text: 'This panel tells you what the enemy will do next. Here: nothing dangerous.' },
      { target: 'movebar', text: 'Hover a move to preview it. Poke reaches 2 cells.' },
      { target: 'tl-wrap', text: 'The timeline and the ghosts show exactly what will happen, tick by tick.' },
      { target: 'commit', text: 'Happy with the result? Commit. There is no undo in real fights.' },
    ],
  },
  {
    id: 'fs2', chapter: 'First Steps', order: 2, title: 'Out of Reach',
    text: 'Take no damage this turn. The red cells show where the dummy’s Poke will land.',
    setup: setup('fs2', { loadout: [] }, { defId: 'dummy', pos: 7 }),
    enemyScript: [['poke']],
    goal: { type: 'noDamage', turns: 1 },
    hint: 'Move out of the red cells, or Guard through tick 3, when the Poke is active.',
    solution: [{ moveId: 'step', params: { dir: 'back' } }],
  },
  {
    id: 'fs3', chapter: 'First Steps', order: 3, title: 'Mind the Height',
    text: 'Take no damage. The ▼ marks a LOW attack: a standing guard will not stop it.',
    setup: setup('fs3', { loadout: [] }, { defId: 'dummy', pos: 7 }),
    enemyScript: [['shinRake']],
    goal: { type: 'noDamage', turns: 1 },
    hint: 'Crouch-guard (Stance: crouch) until tick 4, when the low is active, or step out of range.',
    solution: [{ moveId: 'guard', params: { stance: 'crouch', duration: 4 } }],
  },
  {
    id: 'fs4', chapter: 'First Steps', order: 4, title: 'Punish the Whiff',
    text: 'Win in 3 turns without being hit. The pike cannot hit anything standing right next to it.',
    setup: setup('fs4', { loadout: ['poke', 'jab'] }, { defId: 'pikeman', pos: 7, hp: 4 }),
    enemyScript: [['pikeThrust']],
    goal: { type: 'ko', turns: 3, noDamage: true },
    hint: 'Step in so the Pike Thrust misses, then hit it while it recovers.',
    solution: [{ moveId: 'step', params: { dir: 'fwd' } }, { moveId: 'poke' }, { moveId: 'poke' }],
  },
  {
    id: 'fs5', chapter: 'First Steps', order: 5, title: 'Grabs Beat Guards',
    text: 'Win in 1 turn. The skeleton is guarding: strikes will be blocked, but a grab cannot be.',
    setup: setup('fs5', { pos: 6, loadout: ['poke', 'jab', 'collarGrab'] }, { defId: 'pikeman', pos: 7, hp: 3 }),
    enemyScript: [['guard', { stance: 'stand', duration: 4 }]],
    goal: { type: 'ko', turns: 1 },
    hint: 'Collar Grab ignores blocking.',
    solution: [{ moveId: 'collarGrab', params: { dir: 'fwd' } }],
  },
  {
    id: 'fs6', chapter: 'First Steps', order: 6, title: 'Parry the Stab',
    text: 'Win in 2 turns without being hit. A Riposte parry turns the goblin’s own attack against it.',
    setup: setup('fs6', { loadout: ['riposte', 'poke'] }, { defId: 'goblin', pos: 6, hp: 3 }),
    enemyScript: [['shiv']],
    goal: { type: 'ko', turns: 2, noDamage: true },
    hint: 'Riposte is active on ticks 2 and 3. The Shiv is active on tick 2.',
    solution: [{ moveId: 'riposte' }, { moveId: 'poke' }],
  },
];
