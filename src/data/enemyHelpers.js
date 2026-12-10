// @ts-check
// Shorthand for writing enemy move data (shared by the act files).

/** Fill in the defaults of an enemy move. @param {Object} m */
export const em = (m) => ({ kind: 'strike', cost: 0, startup: 1, active: 1, recovery: 1, motion: [], posture: 'stand', tags: [], rarity: 'common', text: '', ...m });

/** @param {number[]} range @param {string} height @param {number} damage @param {number} guardDamage @param {number} hitstun @param {number} blockstun @param {number} knockback @param {Object} [x] */
export const hit = (range, height, damage, guardDamage, hitstun, blockstun, knockback, x = {}) => ({ range, height, damage, guardDamage, hitstun, blockstun, knockback, ...x });
