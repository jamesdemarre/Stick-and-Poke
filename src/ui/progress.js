// @ts-check
// Tiny local save: which puzzles are solved. Storage failures (private mode) are ignored.
const KEY = 'stick-and-poke.solved';

/** @returns {string[]} */
export function solvedIds() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}

/** @param {string} id */
export function markSolved(id) {
  try {
    const all = new Set(solvedIds());
    all.add(id);
    localStorage.setItem(KEY, JSON.stringify([...all]));
  } catch { /* ignore */ }
}
