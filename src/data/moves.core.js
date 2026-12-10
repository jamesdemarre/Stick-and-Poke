// @ts-check
// Core moves every fighter has (spec 4.3). They don't use loadout slots.

/** @typedef {import('../core/types.js').MoveDef} MoveDef */

/** @type {Record<string, MoveDef>} */
export const CORE_MOVES = {
  hold: {
    id: 'hold', name: 'Hold', text: 'Stand still for 1 to 3 ticks.', kind: 'utility', cost: 0,
    startup: 0, active: 0, recovery: 1, hit: null, motion: [], posture: 'stand', tags: [], rarity: 'common', classId: 'core',
    paramKind: 'hold', params: [{ key: 'duration', options: [1, 2, 3] }],
  },
  step: {
    id: 'step', name: 'Step', text: 'Move 1 cell forward or back.', kind: 'movement', cost: 0,
    startup: 1, active: 0, recovery: 1, hit: null, motion: [1], posture: 'stand', tags: [], rarity: 'common', classId: 'core',
    paramKind: 'step', params: [{ key: 'dir', options: ['fwd', 'back'] }],
  },
  guard: {
    id: 'guard', name: 'Guard', text: 'Block matching heights for 1 to 4 ticks.', kind: 'guard', cost: 0,
    startup: 0, active: 1, recovery: 0, hit: null, motion: [], posture: 'stand', tags: [], rarity: 'common', classId: 'core',
    paramKind: 'guard', params: [{ key: 'stance', options: ['stand', 'crouch'] }, { key: 'duration', options: [1, 2, 3, 4] }],
  },
};
