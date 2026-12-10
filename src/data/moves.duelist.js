// @ts-check
// The Duelist's own (non-card) moves: a feeble slap, Command for guardians, and the Scarab's search (spec 9.4).
/** @type {Record<string, any>} */
export const DUELIST_MOVES = {
  deckSlap: { id: 'deckSlap', name: 'Deck Slap', text: 'A feeble slap with the deck. 1 damage.', kind: 'strike', cost: 1, startup: 1, active: 1, recovery: 2,
    hit: { range: [1, 1], height: 'mid', damage: 1, guardDamage: 1, hitstun: 3, blockstun: 2, knockback: 0 }, motion: [], posture: 'stand', tags: [], rarity: 'common', classId: 'duelist' },
  command: { id: 'command', name: 'Command', text: 'Costs 1 Ankh. A guardian acts right now: a Striker strikes, a Bulwark steps forward, a Totem pulses.', kind: 'utility', cost: 0, ankhCost: 1, startup: 0, active: 0, recovery: 1,
    command: true, paramKind: 'cells2', params: [{ key: 'guardian', options: [0, 1, 2] }], motion: [], posture: 'stand', hit: null, tags: [], rarity: 'common', classId: 'duelist' },
  scarab: { id: 'scarab', name: 'The Scarab Stirs', text: 'Once a fight, with an empty hand: search your deck for any one card.', kind: 'utility', cost: 0, startup: 3, active: 0, recovery: 2,
    scarab: true, params: [{ key: 'card', options: [] }], motion: [], posture: 'stand', hit: null, tags: [], rarity: 'common', classId: 'duelist' },
};
export const DUELIST_LOADOUT = ['deckSlap', 'command', 'scarab'];
export const DUELIST_BASE = { maxHp: 22, maxGuard: 4 };
