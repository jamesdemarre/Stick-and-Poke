// @ts-check
// Charms: passive relics that change the rules for a run (spec 7.6). Stat charms change a fighter's starting numbers;
// hook charms are pure functions the engine calls at named points (never a `classId` check).

/**
 * @typedef {Object} Charm
 * @property {string} id
 * @property {string} name
 * @property {string} text
 * @property {'common'|'uncommon'|'rare'} rarity
 * @property {number} price
 * @property {{maxHp?: number, maxGuard?: number, maxStamina?: number, startStamina?: 'full'|number}} [stats]
 * @property {string[]} [hooks]   names of the hook points it uses (for tests and tooltips)
 */

/** @type {Record<string, Charm>} */
export const CHARMS = {
  weightedDie: { id: 'weightedDie', name: 'Weighted Die', text: 'The Rogue: your dice never roll a 1.', rarity: 'uncommon', price: 100, cls: 'rogue', hooks: ['dice'] },
  loadedPair: { id: 'loadedPair', name: 'Loaded Pair', text: 'The Rogue: each fight starts with your dice showing 6 and 5.', rarity: 'rare', price: 140, cls: 'rogue', hooks: ['dice'] },
  grifterRing: { id: 'grifterRing', name: 'Grifter Ring', text: 'The Rogue: rerolling a die costs no stamina.', rarity: 'uncommon', price: 110, cls: 'rogue', hooks: ['dice'] },
  satchel: { id: 'satchel', name: 'Deep Satchel', text: '+1 max stamina.', rarity: 'common', price: 90, stats: { maxStamina: 1 } },
  bandolier: { id: 'bandolier', name: 'Bandolier of Breaths', text: '+2 max stamina.', rarity: 'rare', price: 150, stats: { maxStamina: 2 } },
  emberLantern: { id: 'emberLantern', name: 'Ember Lantern', text: 'Start each fight with full stamina.', rarity: 'uncommon', price: 110, stats: { startStamina: 'full' } },
  trollHide: { id: 'trollHide', name: 'Troll-Hide Vest', text: '+6 max HP.', rarity: 'common', price: 100, stats: { maxHp: 6 } },
  ironGauntlet: { id: 'ironGauntlet', name: 'Iron Gauntlet', text: '+2 max guard.', rarity: 'common', price: 90, stats: { maxGuard: 2 } },
  whetstone: { id: 'whetstone', name: 'Whetstone Fragment', text: 'Your first clean hit each fight deals +3.', rarity: 'uncommon', price: 110, hooks: ['damage'] },
  wolfTooth: { id: 'wolfTooth', name: 'Wolf-Tooth Necklace', text: '+1 damage on hits while you are at or below 50% HP.', rarity: 'uncommon', price: 110, hooks: ['damage'] },
  gravediggerSpade: { id: 'gravediggerSpade', name: "Gravedigger's Spade", text: 'Your hits on a downed foe deal +2.', rarity: 'uncommon', price: 100, hooks: ['damage'] },
  crackedHourglass: { id: 'crackedHourglass', name: 'Cracked Hourglass', text: 'Your blockstun is 1 tick shorter.', rarity: 'uncommon', price: 120, hooks: ['block'] },
  dragonBuckler: { id: 'dragonBuckler', name: 'Dragon-Scale Buckler', text: 'The first guard break each fight is prevented.', rarity: 'rare', price: 140, hooks: ['guardBreak'] },
  stonePatient: { id: 'stonePatient', name: 'Stone of the Patient', text: 'Stamina regenerates twice as fast while you Hold.', rarity: 'rare', price: 140, hooks: ['tick'] },
  emberHeart: { id: 'emberHeart', name: 'Ember Heart', text: '+4 max HP and +1 max guard.', rarity: 'uncommon', price: 130, stats: { maxHp: 4, maxGuard: 1 } },
  ashenCloak: { id: 'ashenCloak', name: 'Ashen Cloak', text: 'Hazard cells deal 1 less damage to you.', rarity: 'uncommon', price: 110, hooks: ['hazard'] },
  bloodstone: { id: 'bloodstone', name: 'Bloodstone', text: 'Heal 1 HP each time you knock a foe down.', rarity: 'uncommon', price: 120, hooks: ['knockdown'] },
  grapplingHook: { id: 'grapplingHook', name: 'Grappling Hook', text: 'Once per fight, a ring-out leaves you on the last cell at 1 HP instead.', rarity: 'rare', price: 130, hooks: ['ringOut'] },
  ironBoots: { id: 'ironBoots', name: 'Iron-Shod Boots', text: 'Wall splats do not deal you extra damage.', rarity: 'common', price: 80, hooks: ['wallSplat'] },
  tallowCandle: { id: 'tallowCandle', name: 'Tallow Candle', text: 'Guard recovers twice as fast.', rarity: 'rare', price: 140, hooks: ['tick'] },
  gildedPurse: { id: 'gildedPurse', name: 'Gilded Purse', text: '+25% gold from fights.', rarity: 'common', price: 90, hooks: ['gold'] },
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

/**
 * Extra damage a hit deals because of the attacker's charms. Mutates the fighter's per-fight `classData` (once-per-fight flags).
 * @param {{charms?: string[], classData: Record<string, any>, hp: number, maxHp: number}} attacker @param {{posture: string}} defender
 */
export function bonusDamage(attacker, defender) {
  const have = attacker.charms || [];
  let extra = 0;
  if (have.includes('whetstone') && !attacker.classData.whetUsed) { attacker.classData.whetUsed = true; extra += 3; }
  if (have.includes('wolfTooth') && attacker.hp * 2 <= attacker.maxHp) extra += 1;
  if (have.includes('gravediggerSpade') && defender.posture === 'down') extra += 2;
  return extra;
}

/** @param {{charms?: string[]}} f @param {string} id */
export const hasCharm = (f, id) => (f.charms || []).includes(id);

/** Gold a fight pays out after charms. @param {number} base @param {string[]} charms */
export const goldWithCharms = (base, charms) => Math.round(base * (charms.includes('gildedPurse') ? 1.25 : 1));
