// @ts-check
// Charms: passive relics that change the rules for a run (spec 7.6). This first set only changes starting stats; the
// event-hook charms (Whetstone Fragment, Raven Feather and so on) arrive with the run system.

/**
 * @typedef {Object} Charm
 * @property {string} id
 * @property {string} name
 * @property {string} text
 * @property {'common'|'uncommon'|'rare'} rarity
 * @property {{maxHp?: number, maxGuard?: number, maxStamina?: number, startStamina?: 'full'|number}} stats
 */

/** @type {Record<string, Charm>} */
export const CHARMS = {
  satchel: { id: 'satchel', name: 'Deep Satchel', text: '+1 max stamina.', rarity: 'common', stats: { maxStamina: 1 } },
  bandolier: { id: 'bandolier', name: 'Bandolier of Breaths', text: '+2 max stamina.', rarity: 'rare', stats: { maxStamina: 2 } },
  emberLantern: { id: 'emberLantern', name: 'Ember Lantern', text: 'Start each fight with full stamina.', rarity: 'uncommon', stats: { startStamina: 'full' } },
  trollHide: { id: 'trollHide', name: 'Troll-Hide Vest', text: '+6 max HP.', rarity: 'common', stats: { maxHp: 6 } },
  ironGauntlet: { id: 'ironGauntlet', name: 'Iron Gauntlet', text: '+2 max guard.', rarity: 'common', stats: { maxGuard: 2 } },
};

/**
 * Apply the starting-stat charms to a fighter's base numbers.
 * @param {{maxHp: number, maxGuard: number, maxStamina: number, stamina: number}} base @param {string[]} [ids]
 */
export function applyCharmStats(base, ids = []) {
  const out = { ...base };
  let full = false;
  for (const id of ids) {
    const st = CHARMS[id] && CHARMS[id].stats;
    if (!st) continue;
    out.maxHp += st.maxHp || 0; out.maxGuard += st.maxGuard || 0; out.maxStamina += st.maxStamina || 0;
    if (st.startStamina === 'full') full = true;
  }
  if (full) out.stamina = out.maxStamina;
  return out;
}
