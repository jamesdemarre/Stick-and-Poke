// @ts-check
// Pure helpers for hit resolution (spec 3.3, 4.2). No state mutation.
import { TUNING } from '../data/tuning.js';

/** Can an attack of this height connect with a defender in this posture? (spec 4.2) @param {string} height @param {string} posture @param {boolean} [otg] */
export function heightConnects(height, posture, otg = false) {
  if (posture === 'down') return otg && height !== 'grab';
  if (posture === 'air') return height === 'mid' || height === 'overhead';
  return true; // standing or crouching: every height can hit (blocking is a separate question)
}

/** Does a guard stance block an attack of this height? (spec 4.2) @param {'stand'|'crouch'} stance @param {string} height */
export function stanceBlocks(stance, height) {
  if (height === 'grab') return false;
  if (height === 'low') return stance === 'crouch';
  if (height === 'overhead') return stance === 'stand';
  return true; // mid
}

/** Damage of hit number n in a combo (spec 3.3). @param {number} base @param {number} n 1-based */
export function comboDamage(base, n) {
  const pct = Math.max(TUNING.comboMinPct, 100 - TUNING.comboStepPct * (n - 1));
  return Math.max(1, Math.floor((base * pct) / 100));
}

/** Hitstun of hit number n in a combo (spec 3.3). @param {number} base @param {number} n 1-based */
export function comboHitstun(base, n) {
  return Math.max(1, base - Math.floor((n - 1) / TUNING.comboHitstunEvery));
}

/** Facing toward the other fighter, keeping the old one when they share a cell. @param {number} from @param {number} to @param {1|-1} old @returns {1|-1} */
export function facingToward(from, to, old) {
  if (to > from) return 1;
  if (to < from) return -1;
  return old;
}
