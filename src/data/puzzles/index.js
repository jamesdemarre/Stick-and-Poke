// @ts-check
// All puzzle chapters in order (spec 18.2).
import { FIRST_STEPS } from './firstSteps.js';
import { CHAPTER_2 } from './heights.js';
import { CHAPTER_3 } from './grabs.js';
import { CHAPTER_4 } from './armor.js';
import { CHAPTER_5 } from './walls.js';
import { CHAPTER_6 } from './combos.js';
import { CHAPTER_7 } from './boss.js';

/** @typedef {import('../../core/puzzle.js').Puzzle} Puzzle */

/** @type {{id: number, name: string, puzzles: Puzzle[]}[]} */
export const CHAPTERS = [
  { id: 1, name: 'First Steps', puzzles: FIRST_STEPS },
  { id: 2, name: 'Heights', puzzles: CHAPTER_2 },
  { id: 3, name: 'Grabs and Parries', puzzles: CHAPTER_3 },
  { id: 4, name: 'Armor', puzzles: CHAPTER_4 },
  { id: 5, name: 'Walls and Ring-outs', puzzles: CHAPTER_5 },
  { id: 6, name: 'Combos', puzzles: CHAPTER_6 },
  { id: 7, name: 'Boss Moments', puzzles: CHAPTER_7 },
];

/** @type {Puzzle[]} */
export const ALL_PUZZLES = CHAPTERS.flatMap((c) => c.puzzles);
