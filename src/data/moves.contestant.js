// @ts-check
// The Contestant's moves, improvised weapons, sponsor-crate contents and achievements (spec 9.6).
// An original everyman character; nothing here names or copies any source.

/** @typedef {import('../core/types.js').MoveDef} MoveDef */

/** @param {Partial<MoveDef> & {id:string,name:string}} m @returns {MoveDef} */
const mv = (m) => /** @type {MoveDef} */ ({
  text: '', kind: 'strike', cost: 1, startup: 1, active: 1, recovery: 1, hit: null, motion: [], posture: 'stand',
  tags: [], rarity: 'common', classId: 'contestant', ...m,
});
/** @param {[number,number]} range @param {'mid'|'low'|'overhead'|'grab'} height @param {number} damage @param {number} guardDamage @param {number} hitstun @param {number} blockstun @param {number} knockback @param {object} [extra] */
const hit = (range, height, damage, guardDamage, hitstun, blockstun, knockback, extra = {}) =>
  ({ range, height, damage, guardDamage, hitstun, blockstun, knockback, ...extra });

export const HYPE_MAX = 20;
export const CRATE_THRESHOLDS = [5, 10, 15];
export const CRATE_FALL_TICKS = 4;
export const BOMB_FUSE = 3;

/** @type {Record<string, MoveDef>} */
export const CONTESTANT_MOVES = {
  clumsyPunch: mv({ id: 'clumsyPunch', name: 'Clumsy Punch', text: 'A wild swing. Fast.', startup: 1, active: 1, recovery: 3, hit: hit([1, 1], 'mid', 2, 1, 3, 2, 0), upgrades: [{ hit: { damage: 3 } }] }),
  steelToePunt: mv({ id: 'steelToePunt', name: 'Steel-Toe Punt', text: 'A big kick that sends them flying.', cost: 2, startup: 3, active: 1, recovery: 4, hit: hit([1, 1], 'mid', 5, 3, 5, 2, 2), upgrades: [{ hit: { damage: 6 } }] }),
  dropkick: mv({ id: 'dropkick', name: 'Dropkick', text: 'Leaps in with both boots. Hits from 1 to 2 cells.', cost: 2, startup: 3, active: 1, recovery: 5, motion: [0, 1], tags: ['knockdown'], hit: hit([1, 2], 'mid', 4, 3, 6, 2, 1), rarity: 'uncommon' }),
  curbStomp: mv({ id: 'curbStomp', name: 'Curb Stomp', text: 'Hits a downed foe.', cost: 1, startup: 3, active: 1, recovery: 3, tags: ['otg'], hit: hit([1, 1], 'low', 4, 2, 4, 2, 0), rarity: 'uncommon' }),
  litBomb: mv({ id: 'litBomb', name: 'Lit Bomb', text: 'Place a bomb next to you. After 3 ticks it hits its cell and both neighbors: anyone, including you.', cost: 1, startup: 1, active: 0, recovery: 2,
    place: { kind: 'bomb', offset: 1 }, rarity: 'uncommon' }),
  punt: mv({ id: 'punt', name: 'Punt', text: 'Kick an adjacent bomb or crate 2 to 4 cells forward.', cost: 1, startup: 2, active: 1, recovery: 3,
    punt: true, paramKind: 'cells2', params: [{ key: 'cells', options: [2, 3, 4] }], rarity: 'uncommon' }),
  tripwire: mv({ id: 'tripwire', name: 'Tripwire', text: 'Hide a wire on the next cell. A foe that walks over it is tripped.', cost: 1, startup: 1, active: 0, recovery: 2,
    place: { kind: 'tripwire', offset: 1 } }),
  taunt: mv({ id: 'taunt', name: 'Taunt', text: '+3 Hype, but you are wide open for 3 ticks.', kind: 'utility', cost: 0, startup: 0, active: 0, recovery: 3, gain: { hype: 3 } }),
  lowBlow: mv({ id: 'lowBlow', name: 'Low Blow', text: 'Dirty and low. Knocks down.', startup: 2, active: 1, recovery: 4, posture: 'crouch', tags: ['knockdown'], hit: hit([1, 1], 'low', 2, 2, 6, 2, 0) }),
  bearHug: mv({ id: 'bearHug', name: 'Bear Hug', text: 'Unblockable grab and a hard slam.', startup: 2, active: 1, recovery: 4, tags: ['knockdown'], hit: hit([1, 1], 'grab', 4, 0, 0, 0, 1), rarity: 'uncommon' }),
  chairShove: mv({ id: 'chairShove', name: 'Chair Shove', text: 'A heavy shove. Good for pushing them into a wall.', cost: 2, startup: 3, active: 1, recovery: 4, tags: ['wallBounce'], hit: hit([1, 1], 'mid', 2, 3, 4, 2, 3), rarity: 'rare' }),
};

/** Improvised weapons from sponsor crates: each becomes a temporary move with durability (uses before it breaks). */
export const WEAPONS = {
  fryingPan: mv({ id: 'fryingPan', name: 'Frying Pan', text: 'A greasy clang. Stuns long.', cost: 0, startup: 2, active: 1, recovery: 3, weapon: true, hit: hit([1, 1], 'mid', 4, 2, 6, 3, 0) }),
  toiletSeat: mv({ id: 'toiletSeat', name: 'Toilet Seat', text: 'Overhead. Ring around the head.', cost: 0, startup: 3, active: 1, recovery: 3, weapon: true, hit: hit([1, 1], 'overhead', 5, 3, 5, 2, 1) }),
  stopSign: mv({ id: 'stopSign', name: 'Stop Sign', text: 'Long reach, slow.', cost: 0, startup: 4, active: 1, recovery: 3, weapon: true, hit: hit([1, 2], 'mid', 6, 3, 5, 3, 2) }),
  rubberChicken: mv({ id: 'rubberChicken', name: 'Rubber Chicken', text: 'Absurd, fast, and it squeaks.', cost: 0, startup: 1, active: 1, recovery: 2, weapon: true, hit: hit([1, 1], 'mid', 3, 1, 4, 1, 0) }),
  trashLid: mv({ id: 'trashLid', name: 'Trash Can Lid', text: 'Bash with the lid. Absorbs a hit while swinging.', cost: 0, startup: 3, active: 1, recovery: 3, weapon: true, armor: 1, hit: hit([1, 1], 'mid', 3, 4, 4, 3, 1) }),
  plunger: mv({ id: 'plunger', name: 'Plunger', text: 'Sticks on and pulls the foe in.', cost: 0, startup: 3, active: 1, recovery: 3, weapon: true, hit: hit([2, 3], 'mid', 2, 1, 4, 2, 0, { pull: 2 }) }),
  trafficCone: mv({ id: 'trafficCone', name: 'Traffic Cone', text: 'Low. Trips them.', cost: 0, startup: 2, active: 1, recovery: 3, weapon: true, posture: 'crouch', tags: ['knockdown'], hit: hit([1, 2], 'low', 3, 2, 6, 2, 0) }),
  gardenRake: mv({ id: 'gardenRake', name: 'Garden Rake', text: 'Hits everything within 2 cells.', cost: 0, startup: 3, active: 1, recovery: 4, weapon: true, hit: hit([1, 2], 'mid', 4, 2, 4, 2, 0, { behind: true }) }),
};

/** What a sponsor crate may hold. `weight` is the chance weight; `dur` is a weapon's durability at quality 0. */
export const CONTENTS = [
  ...Object.keys(WEAPONS).map((id) => ({ id, kind: 'weapon', name: /** @type {any} */ (WEAPONS)[id].name, weight: 3, dur: 3 })),
  { id: 'potion', kind: 'potion', name: 'Health Potion (Expired)', weight: 3, heal: 3 },
  { id: 'firecrackers', kind: 'firecrackers', name: 'Bag of Firecrackers', weight: 3, damage: 2 },
  { id: 'button', kind: 'button', name: 'Ominous Button', weight: 2, damage: 3 },
];
/** @param {string} id */
export const contentById = (id) => /** @type {any} */ (CONTENTS.find((c) => c.id === id));

/** Silly in-fight achievements: each fires once per run (rewards in gold). */
export const ACHIEVEMENTS = {
  wallPancake: { name: 'Wall Pancake', text: 'Hit a foe against the wall with a punted crate.', gold: 15 },
  bombsAway: { name: 'Bombs Away', text: 'Hit the foe with 3 bombs in one fight.', gold: 20 },
  fashionVictim: { name: 'Fashion Victim', text: 'Win a fight at 1 HP.', gold: 25 },
};

export const CONTESTANT_START_LOADOUT = ['taunt', 'clumsyPunch', 'steelToePunt', 'dropkick', 'curbStomp', 'litBomb', 'punt', 'tripwire'];
/** Moves rewards never offer. */
export const CONTESTANT_NO_REWARD = [...Object.keys(WEAPONS)];
