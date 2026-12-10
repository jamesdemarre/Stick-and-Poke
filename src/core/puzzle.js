// @ts-check
// Puzzle runner (spec 18.2): a fixed setup, a scripted enemy, a goal check and undo. Used by the tutorial (M3) and by
// Puzzle Mode (M15). A puzzle is plain data; the runner builds a normal battle from its setup.
import { startBattle, takeTurn } from './turn.js';
import { cloneState } from './battleState.js';
import { getMoveDef, defaultParams } from './moves.js';

/**
 * @typedef {Object} Puzzle
 * @property {string} id
 * @property {string} chapter
 * @property {number} order
 * @property {string} title
 * @property {string} text
 * @property {Parameters<typeof startBattle>[0]} setup
 * @property {[string, Object?][]} enemyScript   one intent per enemy decision; Hold after the end
 * @property {{type: 'ko'|'survive'|'noDamage', turns: number, noDamage?: boolean}} goal
 * @property {string} hint
 * @property {{moveId: string, params?: Object}[]} solution
 * @property {{target: string, text: string}[]} [coach]   tutorial coach marks (which UI part to highlight)
 */

/** The enemy AI for a puzzle: reads the script, then Holds. @param {Puzzle} puzzle */
export function scriptAi(puzzle) {
  return (/** @type {import('./types.js').BattleState} */ _s, /** @type {import('./types.js').FighterState} */ f) => {
    const i = /** @type {number} */ (f.classData.scriptIndex || 0);
    f.classData.scriptIndex = i + 1;
    const e = puzzle.enemyScript[i];
    return e ? { moveId: e[0], params: e[1] || {} } : { moveId: 'hold', params: { duration: 1 } };
  };
}

/** Start a puzzle: the battle, with the enemy's first intent queued. @param {Puzzle} puzzle */
export function startPuzzle(puzzle) {
  return startBattle(puzzle.setup, { ai: scriptAi(puzzle) });
}

/**
 * The player's HP once the enemy's current action has finished, assuming the player only Holds from now on. This lets
 * "take no damage" goals judge an attack that has not landed yet. Works on a copy.
 * @param {import('./types.js').BattleState} s @param {Puzzle} puzzle
 */
export function settledHp(s, puzzle) {
  const c = cloneState(s);
  const ai = scriptAi(puzzle);
  for (let i = 0; i < 12 && !c.result; i++) {
    const e = c.fighters[1];
    const busy = e.stun !== null || (e.action !== null && e.action.moveId !== 'hold') || (e.queued !== null && e.queued.moveId !== 'hold');
    if (!busy) break;
    if (!takeTurn(c, 'hold', { duration: 1 }, { ai }).ok) break;
  }
  return c.fighters[0].hp;
}

/** 'won' | 'failed' | 'ongoing' after the turns played so far. @param {import('./types.js').BattleState} s @param {Puzzle} puzzle @param {number} startHp */
export function evaluate(s, puzzle, startHp) {
  const g = puzzle.goal;
  const [p, e] = s.fighters;
  const hurt = Math.min(p.hp, g.noDamage || g.type === 'noDamage' ? settledHp(s, puzzle) : p.hp) < startHp;
  if (g.type === 'ko') {
    if (e.hp <= 0 && p.hp > 0 && !(g.noDamage && hurt)) return 'won';
    if (p.hp <= 0 || (g.noDamage && hurt) || s.turn >= g.turns) return 'failed';
    return 'ongoing';
  }
  if (p.hp <= 0 || (g.type === 'noDamage' && hurt)) return 'failed';
  if (s.turn >= g.turns) return 'won';
  return 'ongoing';
}

/** Every move choice (with each param combination) the player may legally make now. @param {import('./types.js').BattleState} s */
export function legalChoices(s) {
  const f = s.fighters[0];
  /** @type {{moveId: string, params: Object}[]} */
  const out = [];
  for (const id of ['hold', 'step', 'guard', ...f.loadout]) {
    const def = getMoveDef(f, id);
    if (!def) continue;
    if (def.cost > f.stamina) continue;
    if (def.tags.includes('noRepeat') && f.lastMoveId === id) continue;
    let combos = [{}];
    for (const prm of def.params || []) combos = combos.flatMap((c) => prm.options.map((o) => ({ ...c, [prm.key]: o })));
    for (const c of combos) out.push({ moveId: id, params: { ...defaultParams(def), ...c } });
  }
  return out;
}

/**
 * Brute-force every choice sequence up to the goal's turn limit. Returns the winning sequences.
 * @param {Puzzle} puzzle @param {number} [cap] stop after this many solutions
 */
export function solve(puzzle, cap = 500) {
  const start = startPuzzle(puzzle);
  const startHp = start.fighters[0].hp;
  const ai = scriptAi(puzzle);
  /** @type {{moveId: string, params: Object}[][]} */
  const found = [];
  /** @param {import('./types.js').BattleState} s @param {{moveId: string, params: Object}[]} path */
  const walk = (s, path) => {
    if (found.length >= cap) return;
    for (const c of legalChoices(s)) {
      const next = cloneState(s);
      if (!takeTurn(next, c.moveId, c.params, { ai }).ok) continue;
      const r = evaluate(next, puzzle, startHp);
      if (r === 'won') found.push([...path, c]);
      else if (r === 'ongoing') walk(next, [...path, c]);
    }
  };
  walk(start, []);
  return found;
}
