// @ts-check
// The Rogue's moves (spec 9.7, M13). Two Fortune Dice (d6) sit face up; moves read them, and a die is rerolled only after a
// move that used it finishes. She throws Fortune Coins and slips into a Duskcloak to let blows pass through her.
// An original character: nothing here names or copies any source.

/** @typedef {import('../core/types.js').MoveDef} MoveDef */

/** @param {Partial<MoveDef> & {id:string,name:string}} m @returns {MoveDef} */
const mv = (m) => /** @type {MoveDef} */ ({
  text: '', kind: 'strike', cost: 1, startup: 1, active: 1, recovery: 1, hit: null, motion: [], posture: 'stand',
  tags: [], rarity: 'common', classId: 'rogue', ...m,
});
/** @param {[number,number]} range @param {'mid'|'low'|'overhead'|'grab'} height @param {number} damage @param {number} guardDamage @param {number} hitstun @param {number} blockstun @param {number} knockback @param {object} [extra] */
const hit = (range, height, damage, guardDamage, hitstun, blockstun, knockback, extra = {}) =>
  ({ range, height, damage, guardDamage, hitstun, blockstun, knockback, ...extra });

export const ROGUE_BASE = { maxHp: 26, maxGuard: 5 };
export const DICE_FACES = 6;
/** Ticks the Duskcloak lets blows pass through her. */
export const CLOAK_TICKS = 4;

/**
 * `dice: {use, as, add?, div?}`: `use` picks which die/dice a move reads ('high', 'low', 'sum', or 'pick' with a die param);
 * `as` says what the value does ('damage' or 'cells'). `requiresDie: {eq?, min?}` makes a move usable only with such a face.
 * @type {Record<string, MoveDef>}
 */
export const ROGUE_MOVES = {
  shiv: mv({ id: 'shiv', name: 'Quick Shiv', text: 'Fast and small. Does not use the dice.', startup: 1, active: 1, recovery: 2, hit: hit([1, 1], 'mid', 2, 1, 3, 2, 0), upgrades: [{ hit: { damage: 3 } }] }),
  loadedStab: mv({ id: 'loadedStab', name: 'Loaded Stab', text: 'Damage equals the higher die.', startup: 2, active: 1, recovery: 3, dice: { use: 'high', as: 'damage' }, hit: hit([1, 1], 'mid', 4, 2, 4, 2, 0), upgrades: [{ dice: { use: 'high', as: 'damage', add: 1 } }] }),
  coinFlick: mv({ id: 'coinFlick', name: 'Coin Flick', text: 'Flick a Fortune Coin down the lane. Damage equals the lower die.', startup: 2, active: 1, recovery: 3, tags: ['projectile'], projectile: { speed: 4, life: 5 }, dice: { use: 'low', as: 'damage' }, hit: hit([1, 8], 'mid', 2, 1, 4, 2, 0), upgrades: [{ dice: { use: 'low', as: 'damage', add: 1 } }] }),
  twinCoins: mv({ id: 'twinCoins', name: 'Twin Coins', text: 'Two coins at once. Damage is half the dice total, rounded up.', cost: 2, startup: 2, active: 1, recovery: 4, tags: ['projectile'], projectile: { speed: 4, life: 5 }, dice: { use: 'sum', as: 'damage', div: 2, add: 1 }, hit: hit([1, 8], 'mid', 4, 2, 4, 2, 0), rarity: 'uncommon' }),
  snakeEyes: mv({ id: 'snakeEyes', name: 'Snake-Eyes Feint', text: 'Only usable if a die shows 1. Cannot be blocked.', startup: 2, active: 1, recovery: 3, requiresDie: { eq: 1 }, dice: { use: 'low', as: 'damage', add: 3 }, hit: hit([1, 1], 'grab', 4, 0, 5, 0, 1), rarity: 'uncommon' }),
  gamblersDash: mv({ id: 'gamblersDash', name: "Gambler's Dash", text: 'Move forward as many cells as the lower die.', kind: 'movement', cost: 1, startup: 0, active: 0, recovery: 1, dice: { use: 'low', as: 'cells' }, tags: ['movement'] }),
  rooftopRoll: mv({ id: 'rooftopRoll', name: 'Rooftop Roll', text: 'Roll back 2 cells.', kind: 'movement', cost: 1, startup: 0, active: 0, recovery: 2, motion: [-1, -1], tags: ['movement'] }),
  luckyStrike: mv({ id: 'luckyStrike', name: 'Lucky Strike', text: 'Damage is the higher die plus 1. Knocks them back.', cost: 2, startup: 3, active: 1, recovery: 4, dice: { use: 'high', as: 'damage', add: 1 }, hit: hit([1, 1], 'mid', 5, 3, 5, 2, 2), rarity: 'uncommon' }),
  duskcloak: mv({ id: 'duskcloak', name: 'Duskcloak', text: `Pull the cloak tight: for ${CLOAK_TICKS} ticks, blows and coins pass through you (grabs still catch).`, kind: 'utility', cost: 2, startup: 0, active: 0, recovery: 2, cloak: CLOAK_TICKS }),
  duskStep: mv({ id: 'duskStep', name: 'Dusk Step', text: 'Slip 2 cells forward, cloaked for 3 ticks.', kind: 'movement', cost: 1, startup: 0, active: 0, recovery: 2, motion: [1, 1], cloak: 3, tags: ['movement'], rarity: 'uncommon' }),
  dustToss: mv({ id: 'dustToss', name: 'Dust Toss', text: 'A fistful of grit. Barely hurts, stuns long.', startup: 2, active: 1, recovery: 4, tags: ['projectile'], projectile: { speed: 2, life: 3 }, hit: hit([1, 3], 'mid', 1, 1, 7, 2, 0) }),
  jackpotToss: mv({ id: 'jackpotToss', name: 'Jackpot Toss', text: 'Only usable if a die shows 5 or 6. A fast coin worth the dice total.', cost: 2, startup: 3, active: 1, recovery: 5, tags: ['projectile'], projectile: { speed: 5, life: 5 }, requiresDie: { min: 5 }, dice: { use: 'sum', as: 'damage' }, hit: hit([1, 8], 'mid', 7, 3, 6, 2, 1), rarity: 'rare' }),
  cutpurseGrab: mv({ id: 'cutpurseGrab', name: 'Cutpurse Grab', text: 'Beats Guard. Takes a coin and a tumble.', startup: 2, active: 1, recovery: 4, tags: ['knockdown'], hit: hit([1, 1], 'grab', 3, 0, 0, 0, 1), rarity: 'uncommon' }),
  palmTrick: mv({ id: 'palmTrick', name: 'Palm Trick', text: 'Flip a die to its opposite face (1 and 6 swap, 2 and 5, 3 and 4).', kind: 'utility', cost: 1, startup: 0, active: 0, recovery: 1, flipDie: true, params: [{ key: 'die', options: [0, 1] }] }),
  reroll: mv({ id: 'reroll', name: 'Reroll', text: 'Spend 1 stamina to reroll one die. The result is shown once it lands.', kind: 'utility', cost: 1, startup: 0, active: 0, recovery: 1, reroll: true, params: [{ key: 'die', options: [0, 1] }] }),
  slipKnife: mv({ id: 'slipKnife', name: 'Slip Knife', text: 'Low and quick. Knocks down.', startup: 2, active: 1, recovery: 3, posture: 'crouch', tags: ['knockdown'], hit: hit([1, 1], 'low', 2, 1, 6, 2, 0), rarity: 'uncommon' }),
};

/** What she starts a run with (the dice moves, a coin, the cloak, and both dice tools). */
export const ROGUE_START_LOADOUT = ['shiv', 'loadedStab', 'coinFlick', 'gamblersDash', 'duskcloak', 'reroll', 'palmTrick'];
/** Not offered as rewards (the start kit already has them). */
export const ROGUE_NO_REWARD = ['shiv', 'loadedStab', 'coinFlick', 'gamblersDash', 'duskcloak', 'reroll', 'palmTrick'];
