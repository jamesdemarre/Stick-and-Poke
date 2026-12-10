// @ts-check
// The ghost preview (spec 5.3): the same sim, run on a cloned state. There is no separate estimate path.
import { cloneState } from './battleState.js';
import { commitChoice, runUntilHalt } from './sim.js';

/**
 * @param {import('./types.js').BattleState} state
 * @param {{ fighterId?: 'player'|'enemy', moveId: string, params?: Object }} choice
 */
export function preview(state, choice) {
  const clone = cloneState(state);
  const id = choice.fighterId || 'player';
  const snap = (/** @type {any} */ f) => ({ hp: f.hp, stamina: f.stamina, guard: f.guard, ki: f.classData.ki ?? null, form: f.classData.form ?? null, hype: f.classData.hype ?? null, ankh: f.classData.ankh ?? null, dieA: f.classData.dice ? f.classData.dice[0] : null, dieB: f.classData.dice ? f.classData.dice[1] : null });
  const before = clone.fighters.map(snap);
  const r = commitChoice(clone, id, choice.moveId, choice.params || {});
  if (!r.ok) return { ok: false, reason: r.reason };
  const run = runUntilHalt(clone, 'preview');
  const after = clone.fighters.map(snap);
  return { ok: true, ...run, before, after };
}
