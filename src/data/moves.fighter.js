// @ts-check
// The Fighter's move pool (spec 4.9). Format: startup/active/recovery, cost, range, height, damage, guard damage,
// hitstun, blockstun, knockback. Projectile moves wait for M4.

/** @typedef {import('../core/types.js').MoveDef} MoveDef */

/** @param {Partial<MoveDef> & {id:string,name:string}} m @returns {MoveDef} */
const mv = (m) => /** @type {MoveDef} */ ({
  text: '', kind: 'strike', cost: 1, startup: 1, active: 1, recovery: 1, hit: null, motion: [], posture: 'stand',
  tags: [], rarity: 'common', classId: 'fighter', ...m,
});

/** @param {[number,number]} range @param {'mid'|'low'|'overhead'|'grab'} height @param {number} damage @param {number} guardDamage @param {number} hitstun @param {number} blockstun @param {number} knockback @param {object} [extra] */
const hit = (range, height, damage, guardDamage, hitstun, blockstun, knockback, extra = {}) =>
  ({ range, height, damage, guardDamage, hitstun, blockstun, knockback, ...extra });

/** @type {Record<string, MoveDef>} */
export const FIGHTER_MOVES = {
  jab: mv({ id: 'jab', name: 'Jab', text: 'Fast. Combo starter.', startup: 1, active: 1, recovery: 2, hit: hit([1, 1], 'mid', 1, 1, 3, 2, 0),
    upgrades: [{ hit: { damage: 2 } }, { startup: 1, recovery: 1 }] }),
  poke: mv({ id: 'poke', name: 'Poke', text: 'The signature stick poke.', startup: 2, active: 1, recovery: 3, hit: hit([1, 2], 'mid', 3, 2, 4, 2, 1),
    upgrades: [{ hit: { damage: 4 } }, { hit: { range: [1, 3] } }] }),
  shinRake: mv({ id: 'shinRake', name: 'Shin Rake', text: 'Low. Knocks down.', startup: 3, active: 1, recovery: 4, posture: 'crouch', tags: ['knockdown'],
    hit: hit([1, 2], 'low', 2, 2, 6, 2, 0) }),
  skullTap: mv({ id: 'skullTap', name: 'Skull Tap', text: 'Overhead. Beats crouching guard.', startup: 4, active: 1, recovery: 3,
    hit: hit([1, 1], 'overhead', 4, 3, 4, 2, 1) }),
  collarGrab: mv({ id: 'collarGrab', name: 'Collar Grab', text: 'Unblockable. Throw forward or swap sides.', startup: 2, active: 1, recovery: 4,
    tags: ['knockdown', 'swapSides'], paramKind: 'throw', params: [{ key: 'dir', options: ['fwd', 'back'] }],
    hit: hit([1, 1], 'grab', 3, 0, 0, 0, 2) }),
  vault: mv({ id: 'vault', name: 'Vault', text: 'Jump over your foe.', kind: 'movement', startup: 0, active: 0, recovery: 5, airTicks: 4, posture: 'air', tags: ['crossup'],
    paramKind: 'vault', params: [{ key: 'cells', options: [0, 1, 2] }] }),

  lunge: mv({ id: 'lunge', name: 'Lunge', text: 'Closes 2 cells.', cost: 2, startup: 3, active: 1, recovery: 4, motion: [1, 1], rarity: 'uncommon',
    hit: hit([1, 1], 'mid', 4, 3, 4, 1, 1) }),
  riposte: mv({ id: 'riposte', name: 'Riposte', text: 'Parries strikes. Not twice in a row.', kind: 'parry', cost: 2, startup: 1, active: 2, recovery: 3,
    tags: ['noRepeat'], rarity: 'uncommon' }),
  risingCrook: mv({ id: 'risingCrook', name: 'Rising Crook', text: 'Anti-air.', cost: 2, startup: 2, active: 2, recovery: 5, tags: ['antiAir'], invulnAir: [1, 2], rarity: 'uncommon',
    hit: hit([1, 1], 'mid', 3, 2, 5, 2, 0) }),
  shoulderRam: mv({ id: 'shoulderRam', name: 'Shoulder Ram', text: 'Absorbs 1 hit.', cost: 2, startup: 4, active: 1, recovery: 3, armor: 1, motion: [0, 1], rarity: 'uncommon',
    hit: hit([1, 1], 'mid', 3, 4, 4, 3, 2) }),
  haymaker: mv({ id: 'haymaker', name: 'Haymaker', text: 'Huge risk, huge reward.', cost: 2, startup: 5, active: 1, recovery: 5, tags: ['wallBounce'], rarity: 'rare',
    hit: hit([1, 1], 'mid', 7, 5, 6, 3, 2) }),
  hookAndHaul: mv({ id: 'hookAndHaul', name: 'Hook and Haul', text: 'Drags the target adjacent.', startup: 3, active: 1, recovery: 3, rarity: 'uncommon',
    hit: hit([2, 3], 'mid', 1, 1, 4, 2, 0, { pull: 2 }) }),
  backStepPoke: mv({ id: 'backStepPoke', name: 'Back-Step Poke', text: 'Steps back, then pokes.', startup: 2, active: 1, recovery: 3, motion: [-1],
    hit: hit([1, 2], 'mid', 2, 1, 3, 2, 1) }),
  stomp: mv({ id: 'stomp', name: 'Stomp', text: 'Low. Hits a downed foe.', startup: 4, active: 1, recovery: 4, tags: ['otg'],
    hit: hit([1, 1], 'low', 3, 2, 4, 2, 0) }),
  whirlingStaff: mv({ id: 'whirlingStaff', name: 'Whirling Staff', text: 'Up to 3 hits.', cost: 2, startup: 3, active: 3, recovery: 4, rarity: 'uncommon',
    hit: hit([1, 1], 'mid', 1, 1, 2, 1, 0, { multi: true }) }),
  leapingCleave: mv({ id: 'leapingCleave', name: 'Leaping Cleave', text: 'Jumping overhead.', cost: 2, startup: 2, active: 1, recovery: 3, airTicks: 3, motion: [1, 1], posture: 'air', rarity: 'uncommon',
    hit: hit([1, 1], 'overhead', 4, 3, 5, 2, 1) }),
  battleCry: mv({ id: 'battleCry', name: 'Battle Cry', text: 'Your next strike deals +2.', kind: 'utility', cost: 1, startup: 0, active: 0, recovery: 3, empower: 2, tags: ['empower'] }),
  secondWind: mv({ id: 'secondWind', name: 'Second Wind', text: 'Restore 3 stamina.', kind: 'utility', cost: 0, startup: 0, active: 0, recovery: 3, restoreStamina: 3, tags: ['restoreStamina'] }),
  pommelBash: mv({ id: 'pommelBash', name: 'Pommel Bash', text: 'Double guard damage.', startup: 2, active: 1, recovery: 3, tags: ['guardCrush'],
    hit: hit([1, 1], 'mid', 2, 3, 3, 3, 0) }),
  dash: mv({ id: 'dash', name: 'Dash', text: 'Move 2 cells forward or back.', kind: 'movement', startup: 2, active: 0, recovery: 1, motion: [1, 1],
    paramKind: 'dir', params: [{ key: 'dir', options: ['fwd', 'back'] }] }),
};

/** The starting loadout (spec 4.9, widened to 8 slots on 2026-12-09 so the parry and the anti-air are there from the first fight). */
export const FIGHTER_START_LOADOUT = ['jab', 'poke', 'shinRake', 'skullTap', 'riposte', 'risingCrook', 'collarGrab', 'vault'];

/**
 * Two upgrade levels for every pool move (spec 4.9: small diffs, shown as + and ++). Moves that already list their own
 * upgrades above keep them.
 * @type {Record<string, object[]>}
 */
const UPGRADES = {
  shinRake: [{ hit: { damage: 3 } }, { startup: 2, recovery: 3 }],
  skullTap: [{ hit: { damage: 5 } }, { startup: 3 }],
  collarGrab: [{ hit: { damage: 4 } }, { recovery: 3 }],
  vault: [{ recovery: 4 }, { recovery: 3 }],
  lunge: [{ hit: { damage: 5 } }, { cost: 1 }],
  riposte: [{ recovery: 2 }, { cost: 1 }],
  risingCrook: [{ hit: { damage: 4 } }, { cost: 1 }],
  shoulderRam: [{ armor: 2 }, { hit: { damage: 4 } }],
  haymaker: [{ hit: { damage: 8 } }, { startup: 4 }],
  hookAndHaul: [{ hit: { damage: 2 } }, { hit: { range: [2, 4] } }],
  backStepPoke: [{ hit: { damage: 3 } }, { startup: 1 }],
  stomp: [{ hit: { damage: 4 } }, { recovery: 3 }],
  whirlingStaff: [{ hit: { damage: 2 } }, { cost: 1 }],
  leapingCleave: [{ hit: { damage: 5 } }, { cost: 1 }],
  battleCry: [{ empower: 3 }, { cost: 0 }],
  secondWind: [{ restoreStamina: 4 }, { recovery: 2 }],
  pommelBash: [{ hit: { guardDamage: 4 } }, { startup: 1 }],
  dash: [{ recovery: 0 }, { startup: 1 }],
};
for (const [id, ups] of Object.entries(UPGRADES)) if (FIGHTER_MOVES[id] && !FIGHTER_MOVES[id].upgrades) FIGHTER_MOVES[id].upgrades = /** @type {any} */ (ups);
