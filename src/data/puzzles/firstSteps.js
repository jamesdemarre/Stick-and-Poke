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
      { target: 'commit', text: 'Happy with the preview? Press Commit. Both fighters then act at the same time. (Real fights have no undo; lessons do.)' },
    ],
  },
  {
    id: 'fs2', chapter: 'First Steps', order: 2, title: 'Out of Reach',
    text: 'Lesson 2, distance: attacks only reach so far. Take no damage this turn.',
    setup: setup('fs2', { loadout: [] }, { defId: 'dummy', pos: 7 }),
    enemyScript: [['poke']],
    goal: { type: 'noDamage', turns: 1 },
    hint: 'Move out of the red cells, or Guard through tick 3, when the Poke is active.',
    solution: [{ moveId: 'step', params: { dir: 'back' } }],
    coach: [
      { target: 'intent', text: 'The dummy will Poke. The red cells on the floor are where it lands. Stand outside them and it hits nothing.' },
      { target: 'movebar', text: 'Step moves you one cell. Hover Step, pick Back, and watch the ghost leave the red cells.' },
    ],
  },
  {
    id: 'fs3', chapter: 'First Steps', order: 3, title: 'Mind the Height',
    text: 'Lesson 3, height: attacks are high, middle or LOW (marked ▼). Guard the right height. Take no damage.',
    setup: setup('fs3', { loadout: [] }, { defId: 'dummy', pos: 7 }),
    enemyScript: [['shinRake']],
    goal: { type: 'noDamage', turns: 1 },
    hint: 'Crouch-guard (Stance: crouch) until tick 4, when the low is active, or step out of range.',
    solution: [{ moveId: 'guard', params: { stance: 'crouch', duration: 4 } }],
    coach: [
      { target: 'tl-wrap', text: 'New: the timeline. Each box is one tick. It shows when each attack starts, lands and ends, so you can time a guard.' },
      { target: 'p-sta', text: 'Also new: stamina. Most moves cost 1. It comes back when you wait, so you cannot attack forever.' },
      { target: 'movebar', text: 'Guard has an option: Stance. Use crouch for low attacks. Press Q/E or A/D to change an option.' },
    ],
  },
  {
    id: 'fs4', chapter: 'First Steps', order: 4, title: 'Punish the Whiff',
    text: 'Lesson 4, whiffs: an attack that hits nothing leaves the attacker open. Win in 3 turns without being hit.',
    setup: setup('fs4', { loadout: ['poke', 'jab'] }, { defId: 'pikeman', pos: 7, hp: 4 }),
    enemyScript: [['pikeThrust']],
    goal: { type: 'ko', turns: 3, noDamage: true },
    hint: 'Step in so the Pike Thrust misses, then hit it while it recovers.',
    solution: [{ moveId: 'step', params: { dir: 'fwd' } }, { moveId: 'poke' }, { moveId: 'poke' }],
    coach: [
      { target: 'intent', text: 'The pike reaches 2 or 3 cells, but not the cell right next to it. Step in close and the thrust whiffs.' },
      { target: 'tl-wrap', text: 'After a whiff the attacker is stuck in recovery. Hit it then: the timeline shows exactly when it is free again.' },
    ],
  },
  {
    id: 'fs5', chapter: 'First Steps', order: 5, title: 'Grabs Beat Guards',
    text: 'Lesson 5, grabs: a guarding enemy blocks strikes, but a grab cannot be blocked. Win in 1 turn.',
    setup: setup('fs5', { pos: 6, loadout: ['poke', 'jab', 'collarGrab'] }, { defId: 'pikeman', pos: 7, hp: 3 }),
    enemyScript: [['guard', { stance: 'stand', duration: 4 }]],
    goal: { type: 'ko', turns: 1 },
    hint: 'Collar Grab ignores blocking.',
    solution: [{ moveId: 'collarGrab', params: { dir: 'fwd' } }],
    coach: [
      { target: 'intent', text: 'It is guarding. Try previewing Poke: the ghost shows it blocked. Then preview Collar Grab.' },
    ],
  },
  {
    id: 'fs6', chapter: 'First Steps', order: 6, title: 'Parry the Stab',
    text: 'Lesson 6, parries: time a Riposte to catch their attack and turn it around. Win in 2 turns without being hit.',
    setup: setup('fs6', { loadout: ['riposte', 'poke'] }, { defId: 'goblin', pos: 6, hp: 3 }),
    enemyScript: [['shiv']],
    goal: { type: 'ko', turns: 2, noDamage: true },
    hint: 'Riposte is active on ticks 2 and 3. The Shiv is active on tick 2.',
    solution: [{ moveId: 'riposte' }, { moveId: 'poke' }],
    coach: [
      { target: 'tl-wrap', text: 'A parry only works during its short active ticks. Line them up with the tick where the enemy attack lands.' },
      { target: 'commit', text: 'You now know the loop: read, preview, commit. A run strings fights together. Good luck.' },
    ],
  },
];
