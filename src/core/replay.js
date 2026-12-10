// @ts-check
// Replays and share codes (spec 18.3). A replay is the setup plus the player's choices; because the engine is
// deterministic that reproduces the fight exactly. Pure: no DOM, no compression (that lives in platform/codec.js).
import { canonicalJson, hashState } from './hash.js';
import { startBattle, takeTurn } from './turn.js';

/**
 * Increase this whenever a change alters simulation results (move numbers, AI, rules). Old replays then show a warning
 * but still play. History: 1 = the first replay-capable engine (M14).
 */
export const ENGINE_VERSION = 1;
export const REPLAY_VERSION = 1;

/** @typedef {{v: number, engineVersion: number, kind: 'battle'|'puzzle'|'daily'|'versus', setup: any, choiceLog: {moveId: string, params: any}[], finalHash: string}} Replay */

/**
 * Record a replay from a battle state that knows its own setup. Returns null when the state has no setup (an old save).
 * @param {import('./types.js').BattleState & {setup?: any}} state @param {Replay['kind']} [kind] @returns {Replay|null}
 */
export function makeReplay(state, kind = 'battle') {
  if (!state.setup) return null;
  return {
    v: REPLAY_VERSION, engineVersion: ENGINE_VERSION, kind, setup: JSON.parse(JSON.stringify(state.setup)),
    choiceLog: state.choiceLog.filter((c) => c.fighterId === 'player').map((c) => ({ moveId: c.moveId, params: c.params })),
    finalHash: hashState(state),
  };
}

/** Canonical JSON text of a replay (sorted keys, so equal replays give equal text). @param {Replay} r */
export const replayToText = (r) => canonicalJson(r);

/** Parse and check the shape of replay text. @param {string} text @returns {{ok: true, replay: Replay} | {ok: false, error: string}} */
export function parseReplay(text) {
  let d;
  try { d = JSON.parse(text); } catch { return { ok: false, error: 'not valid JSON' }; }
  if (!d || typeof d !== 'object' || d.v !== REPLAY_VERSION || !d.setup || !Array.isArray(d.choiceLog) || typeof d.finalHash !== 'string') return { ok: false, error: 'not a replay' };
  if (!d.setup.player || !d.setup.enemy || d.setup.seed === undefined) return { ok: false, error: 'replay has no setup' };
  return { ok: true, replay: d };
}

/**
 * Play a replay from the start. Returns every turn's frames so a viewer can step through, plus the checks.
 * @param {Replay} replay
 * @returns {{state: import('./types.js').BattleState, turns: {before: import('./types.js').BattleState, choice: {moveId: string, params: any}, run: any}[], versionMatch: boolean, hashMatch: boolean, ok: boolean}}
 */
export function playReplay(replay) {
  const state = startBattle(JSON.parse(JSON.stringify(replay.setup)));
  /** @type {any[]} */
  const turns = [];
  for (const choice of replay.choiceLog) {
    if (state.result) break;
    const before = JSON.parse(JSON.stringify(state));
    const r = takeTurn(state, choice.moveId, choice.params || {});
    if (!r.ok) break;
    turns.push({ before, choice, run: r.run });
  }
  const versionMatch = replay.engineVersion === ENGINE_VERSION;
  const hashMatch = hashState(state) === replay.finalHash;
  return { state, turns, versionMatch, hashMatch, ok: versionMatch && hashMatch };
}

/** Keep the newest 20 automatic replays plus every starred one. @param {{replay: any, kept: boolean, label: string}[]} list @param {{replay: any, kept: boolean, label: string}} entry */
export function pushReplay(list, entry) {
  list.unshift(entry);
  let auto = 0;
  return list.filter((e) => e.kept || ++auto <= 20);
}
