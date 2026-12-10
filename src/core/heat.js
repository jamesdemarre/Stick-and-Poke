// @ts-check
// Heat modifiers (spec 18.5): a level (0 to 10) becomes the numbers the run and the battle read. Pure.
import { HEAT_MAX } from '../data/heat.js';

/** @param {number} level */
export function heatMods(level) {
  const h = Math.max(0, Math.min(HEAT_MAX, Math.floor(level || 0)));
  return {
    level: h,
    embersMult: 1 + 0.1 * h,
    enemyHpMult: h >= 1 ? 1.15 : 1,
    restPenalty: h >= 2 ? 0.1 : 0,
    eliteWeight: h >= 3 ? 20 : 12,
    eliteArmor: h >= 3,
    shopMult: h >= 4 ? 1.25 : 1,
    strikeBonus: h >= 5 ? 1 : 0,
    startHpPct: h >= 6 ? 0.8 : 1,
    thirdPhase: h >= 7,
    rewardChoices: h >= 8 ? 2 : 3,
    staminaPenalty: h >= 9 ? 1 : 0,
    act3Elites: h >= 10,
  };
}

/** The price after Heat. @param {number} level @param {number} base */
export const shopPrice = (level, base) => Math.round(base * heatMods(level).shopMult);

/** The move id of an enemy's biggest strike (for the elite armor modifier). @param {any} def */
export function biggestMove(def) {
  let best = null, dmg = -1;
  for (const m of def.moves || []) if (m.hit && m.hit.damage > dmg) { best = m.id; dmg = m.hit.damage; }
  return best;
}
