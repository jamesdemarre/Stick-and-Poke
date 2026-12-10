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

const KIT_KEY = 'stick-and-poke.kit';

/** The practice loadout (move ids, up to 8) and the upgrade level given to each. @returns {{loadout: string[], level: number}} */
export function practiceKit() {
  try { const k = JSON.parse(localStorage.getItem(KIT_KEY) || '{}'); return { loadout: k.loadout || [], level: k.level || 0 }; } catch { return { loadout: [], level: 0 }; }
}

/** @param {{loadout: string[], level: number}} k */
export function savePracticeKit(k) {
  try { localStorage.setItem(KIT_KEY, JSON.stringify(k)); } catch { /* ignore */ }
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
