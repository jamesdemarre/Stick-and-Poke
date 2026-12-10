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

const CHARM_KEY = 'stick-and-poke.charms';

/** Charms the player has switched on for practice fights. @returns {string[]} */
export function ownedCharms() {
  try { return JSON.parse(localStorage.getItem(CHARM_KEY) || '[]'); } catch { return []; }
}

/** @param {string} id */
export function toggleCharm(id) {
  try {
    const all = new Set(ownedCharms());
    if (all.has(id)) all.delete(id); else all.add(id);
    localStorage.setItem(CHARM_KEY, JSON.stringify([...all]));
  } catch { /* ignore */ }
}
