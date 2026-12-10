// @ts-check
// The Rival (spec 18.4): builds Ser Vale's kit from the previous run, levels him up, and picks his lines. Pure.
import { FIGHTER_MOVES } from '../data/moves.fighter.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { VALE_MOVES, RIVAL_LOOK, RIVAL_NAME, RIVAL_LINES, RIVAL_MAX_LEVEL, RIVAL_EMBERS, CONFUSED_TEXT } from '../data/rival.js';
import { nextInt } from './rng.js';

export { RIVAL_EMBERS, RIVAL_MAX_LEVEL, CONFUSED_TEXT, RIVAL_NAME };

/** @typedef {{level: number, wins: number, settled: boolean, studied: string[], confused: boolean, killedBy: string|null, last: 'won'|'lost'|null, lastClass: string|null, lastHeat: number}} RivalMeta */

/** The rival record in a save. @param {any} meta @returns {RivalMeta} */
export const rivalOf = (meta) => (meta.rival ||= { level: 1, wins: 0, settled: false, studied: [], confused: false, killedBy: null, last: null, lastClass: null, lastHeat: 0 });

const DEFAULT_STUDY = ['jab', 'poke', 'shinRake'];

/** The three moves used most in a run (from a count table); only shared-pool moves count. @param {Record<string, number>} counts @param {string} classId */
export function studyMoves(counts, classId) {
  const ranked = Object.entries(counts || {}).filter(([id]) => /** @type {any} */ (FIGHTER_MOVES)[id]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([id]) => id);
  const confused = classId === 'duelist' || Object.keys(counts || {}).some((id) => !(/** @type {any} */ (FIGHTER_MOVES)[id]) && id !== 'hold' && id !== 'step' && id !== 'guard');
  const out = ranked.slice(0, 3);
  for (const id of DEFAULT_STUDY) if (out.length < 3 && !out.includes(id)) out.push(id);
  return { moves: out.slice(0, 3), confused: confused && ranked.length < 3 };
}

/** Rival HP by level. @param {number} level */
export const rivalHp = (level) => 20 + 6 * Math.max(1, Math.min(RIVAL_MAX_LEVEL, level));

/**
 * The enemy definition for the rival at a level, copying the studied moves.
 * @param {number} level @param {string[]} studied
 */
export function buildRival(level, studied) {
  const lv = Math.max(1, Math.min(RIVAL_MAX_LEVEL, level));
  const bump = Math.floor((lv - 1) / 2);
  const copies = studied.filter((id) => /** @type {any} */ (FIGHTER_MOVES)[id]).slice(0, 3).map((id) => {
    const m = /** @type {any} */ (FIGHTER_MOVES)[id];
    return { ...m, cost: 0, hit: m.hit ? { ...m.hit, damage: m.hit.damage + bump } : m.hit, upgrades: undefined };
  });
  const moves = [...Object.values(VALE_MOVES), ...copies];
  const reaches = (/** @type {any} */ m, /** @type {number} */ d) => m.hit && m.hit.range[0] <= d && m.hit.range[1] >= d;
  /** @type {any[]} */
  const behavior = [];
  if (lv >= 2) behavior.push({ if: { dist: 1, turnMod: [3, 1] }, do: 'capeFlourish' });
  if (lv >= 4) behavior.push({ if: { dist: 2, turnMod: [4, 0] }, do: 'gloriousThrust' });
  behavior.push({ if: { distGte: 5 }, do: 'step', params: { dir: 'fwd' } });
  for (const d of [1, 2, 3, 4]) {
    const opts = moves.filter((m) => reaches(m, d)).map((m) => ({ move: m.id, w: m.id === 'gloriousThrust' ? 2 : 1 }));
    if (d === 1) opts.push({ move: 'capeFlourish', w: 1 });
    if (opts.length) behavior.push({ if: { dist: d }, do: opts });
    else behavior.push({ if: { dist: d }, do: 'step', params: { dir: 'fwd' } });
  }
  behavior.push({ do: 'step', params: { dir: 'fwd' } });
  return {
    id: 'rival', name: RIVAL_NAME, title: 'Vale', hp: rivalHp(lv), guard: 10, act: 0, tier: 'elite', startPos: 9,
    flavor: 'Silver breastplate, crimson cape, and a rapier with a jewel in the pommel.',
    moves, behavior, look: RIVAL_LOOK, embers: 0, gold: 0, reckless: false,
  };
}

/** Make `def` the live definition of the rival (the engine looks enemies up by id). @param {any} def */
export function registerRival(def) { if (def) /** @type {any} */ (ENEMIES).rival = def; }

/**
 * Pick one line he says. ctx: {when, cls, level, wins, last, killedBy, heat, outcome, usedFeared, act}. The most specific match wins; ties by the seeded rng.
 * @param {any} ctx @param {any} rng
 */
export function pickLine(ctx, rng) {
  const ok = (/** @type {any} */ c) => Object.entries(c).every(([k, v]) => {
    switch (k) {
      case 'cls': return ctx.cls === v;
      case 'level': return ctx.level === v;
      case 'minWins': return ctx.wins >= /** @type {number} */ (v);
      case 'maxWins': return ctx.wins <= /** @type {number} */ (v);
      case 'last': return ctx.last === v;
      case 'killedBy': return ctx.killedBy === v;
      case 'heatGte': return ctx.heat >= /** @type {number} */ (v);
      case 'outcome': return ctx.outcome === v;
      case 'usedFeared': return !!ctx.usedFeared === v;
      case 'act': return ctx.act === v;
      case 'first': return (ctx.wins === 0 && !ctx.last) === v;
      default: return false;
    }
  });
  const m = RIVAL_LINES.filter((l) => l.when === ctx.when && ok(l.if));
  const best = Math.max(...m.map((l) => Object.keys(l.if).length));
  const top = m.filter((l) => Object.keys(l.if).length === best);
  return top[nextInt(rng, top.length)].text;
}
