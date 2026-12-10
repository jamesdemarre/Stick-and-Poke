// @ts-check
// Battle turn controller helpers (spec 5.1). The state machine is implicit in runUntilHalt; this module gives the
// UI and tests one place to start a battle, take a turn and read the result.
import { createBattle } from './battleState.js';
import { commitChoice, runUntilHalt, planIntents } from './sim.js';
import { chooseIntent } from './ai.js';

/** @typedef {import('./types.js').BattleState} BattleState */

/** Options that make the sim ask the behavior scripts. */
export const AI_OPTS = { ai: chooseIntent };

/**
 * BATTLE_START and ENEMY_PLAN: build the battle and let the enemy pick its first intent.
 * @param {Parameters<typeof createBattle>[0]} setup @param {{ai?: Function}} [opts]
 */
export function startBattle(setup, opts = AI_OPTS) {
  const s = createBattle(setup);
  planIntents(s, 'live', /** @type {any} */ (opts));
  return s;
}

/**
 * PLAYER_PLAN to RESOLVE to CHECK_END: commit the player's choice and run to the next decision or the end.
 * @param {BattleState} s @param {string} moveId @param {Object} params @param {{ai?: Function}} [opts]
 */
export function takeTurn(s, moveId, params, opts = AI_OPTS) {
  const r = commitChoice(s, 'player', moveId, params);
  if (!r.ok) return { ok: false, reason: r.reason };
  return { ok: true, run: runUntilHalt(s, 'live', /** @type {any} */ (opts)) };
}

/** BATTLE_END result: {won, hpLeft, turns, damageDealt, perfect}. @param {BattleState} s */
export function battleResult(s) {
  if (!s.result) return null;
  const won = s.result.winner === 'player';
  return { won, draw: s.result.winner === 'draw', hpLeft: Math.max(0, s.fighters[0].hp), turns: s.turn, damageDealt: s.stats.damageDealt, perfect: won && s.stats.damageTaken === 0 };
}
