// @ts-check
// Heat modifiers (spec 18.5): a level (0 to 10) becomes the numbers the run and the battle read. Pure.
import { HEAT_MAX } from '../data/heat.js';

/** The modifiers for a chosen set of Heat levels (a normal run uses 1 to N; the Daily uses a single one). @param {number[]} levels */
export function heatModsFor(levels) {
  const on = (/** @type {number} */ n) => levels.includes(n);
  return {
    level: levels.length ? Math.max(...levels) : 0,
    embersMult: 1 + 0.1 * (levels.length ? Math.max(...levels) : 0),
    enemyHpMult: on(1) ? 1.15 : 1,
    restPenalty: on(2) ? 0.1 : 0,
    eliteWeight: on(3) ? 20 : 12,
    eliteArmor: on(3),
    shopMult: on(4) ? 1.25 : 1,
    strikeBonus: on(5) ? 1 : 0,
    startHpPct: on(6) ? 0.8 : 1,
    thirdPhase: on(7),
    rewardChoices: on(8) ? 2 : 3,
    staminaPenalty: on(9) ? 1 : 0,
    act3Elites: on(10),
  };
}

/** Heat level N means levels 1 to N, all on. @param {number} level */
export function heatMods(level) {
  const h = Math.max(0, Math.min(HEAT_MAX, Math.floor(level || 0)));
  return heatModsFor(Array.from({ length: h }, (_, i) => i + 1));
}

/** The modifiers a run is playing under. @param {{heat?: number, heatLevels?: number[]}} run */
export const runMods = (run) => (run.heatLevels ? heatModsFor(run.heatLevels) : heatMods(run.heat || 0));

/** The price after Heat. @param {number} level @param {number} base */
export const shopPrice = (level, base) => Math.round(base * heatMods(level).shopMult);
/** The price in this run. @param {{heat?: number, heatLevels?: number[]}} run @param {number} base */
export const runPrice = (run, base) => Math.round(base * runMods(run).shopMult);

/** The move id of an enemy's biggest strike (for the elite armor modifier). @param {any} def */
export function biggestMove(def) {
  let best = null, dmg = -1;
  for (const m of def.moves || []) if (m.hit && m.hit.damage > dmg) { best = m.id; dmg = m.hit.damage; }
  return best;
}
