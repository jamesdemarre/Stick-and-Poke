// @ts-check
// Puzzle stars and rewards (spec 18.2). Pure: works on the meta object.
//   * 1 star: solved. 2 stars: solved without the hint. 3 stars: solved without the hint in the fewest turns.
//   * The first time a puzzle earns any star: +2 Embers. Finishing a whole chapter unlocks one Weaponsmith move for free.
import { SMITH_MOVES } from '../data/hearth.js';

export const FIRST_STAR_EMBERS = 2;

/** @param {{hintUsed: boolean, turns: number, minTurns: number}} r @returns {1|2|3} */
export function starsFor(r) {
  if (r.hintUsed) return 1;
  return r.turns <= r.minTurns ? 3 : 2;
}

/** @param {any} m @returns {{stars: Record<string, number>, chapters: Record<string, string|null>}} */
export function progressOf(m) {
  if (!m.puzzles) m.puzzles = { stars: {}, chapters: {} };
  return m.puzzles;
}

/**
 * Record a solved puzzle. Keeps the best stars. Returns what was earned this time.
 * @param {any} meta @param {{id: string, chapter: string, solution: any[]}} puzzle
 * @param {{id: number, name: string, puzzles: {id: string}[]}} chapter
 * @param {{hintUsed: boolean, turns: number}} result
 * @returns {{stars: number, best: number, embers: number, unlocked: string|null, chapterDone: boolean}}
 */
export function recordPuzzle(meta, puzzle, chapter, result) {
  const pr = progressOf(meta);
  const stars = starsFor({ hintUsed: result.hintUsed, turns: result.turns, minTurns: puzzle.solution.length });
  const had = pr.stars[puzzle.id] || 0;
  let embers = 0;
  if (!had) { embers = FIRST_STAR_EMBERS; meta.embers += embers; }
  pr.stars[puzzle.id] = Math.max(had, stars);
  let unlocked = null;
  const done = chapter.puzzles.every((p) => (pr.stars[p.id] || 0) > 0);
  if (done && !(String(chapter.id) in pr.chapters)) {
    unlocked = SMITH_MOVES.find((id) => !meta.unlockedMoves.includes(id)) || null;
    pr.chapters[String(chapter.id)] = unlocked;
    if (unlocked) meta.unlockedMoves.push(unlocked);
  }
  return { stars, best: pr.stars[puzzle.id], embers, unlocked, chapterDone: done };
}

/** Skeleton text for a puzzle from a battle setup (the dev "Save as puzzle" export). @param {any} setup */
export function puzzleSkeleton(setup) {
  return `{
  id: 'new1', chapter: 'Chapter', order: 1, title: 'Title',
  text: 'Win in N turns.',
  setup: ${JSON.stringify(setup, null, 2).replace(/\n/g, '\n  ')},
  enemyScript: [['hold', { duration: 3 }]],
  goal: { type: 'ko', turns: 2 },
  hint: 'One gentle hint.',
  solution: [],   // run: node tests/tools/solve.js new1 --print
},`;
}
