// @ts-check
// Local Versus (spec 18.8): two players at one computer. Setup and round bookkeeping; the picking flow is in ui/battle.js.
// Online and AI versus are deliberately not built (they would need a server / a second kind of opponent); see DECISIONS.md.

/** @typedef {{defId: string, loadout?: string[], deck?: string[]}} Side */

/** Build the battle setup: both sides human-controlled, the second one on the enemy side. @param {string} seed @param {Side} a @param {Side} b @param {any} stage */
export function versusSetup(seed, a, b, stage) {
  return {
    seed, mode: /** @type {'versus'} */ ('versus'), stage,
    player: { ...a, controller: /** @type {'human'} */ ('human') },
    enemy: { ...b, controller: /** @type {'human'} */ ('human') },
  };
}

/** A best-of-3 match: who has won how many rounds. @returns {{wins: [number, number], round: number, over: boolean, winner: number}} */
export const newMatch = () => ({ wins: [0, 0], round: 1, over: false, winner: -1 });

/** Record a round result (0 or 1, or -1 for a draw that replays). @param {ReturnType<typeof newMatch>} m @param {number} w */
export function recordRound(m, w) {
  if (w >= 0) m.wins[w] += 1;
  m.round += w >= 0 ? 1 : 0;
  if (m.wins[0] >= 2) { m.over = true; m.winner = 0; } else if (m.wins[1] >= 2) { m.over = true; m.winner = 1; }
  return m;
}
