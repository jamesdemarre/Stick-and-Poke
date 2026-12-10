// @ts-check
// The guided first fight (docs/CORE_LOOP.md): the First Steps puzzles played in order as the tutorial. The first two show
// only the intent panel, the move bar and Commit; the timeline and the stamina and guard bars appear from lesson 3.

/** The battle-screen params for lesson `i`; the last lesson ends the tutorial. @param {number} i @param {import('../core/puzzle.js').Puzzle[]} list @returns {any} */
export function tutorialChain(i, list) {
  return { puzzle: list[i], tutorial: true, simple: i < 2, step: i + 1, of: list.length, next: list[i + 1] ? tutorialChain(i + 1, list) : undefined };
}
