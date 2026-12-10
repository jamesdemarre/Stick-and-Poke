// @ts-check
// The Ascendant's move pool and forms (spec 9.5). Energy (Ki) is a class resource kept in fighter.classData.ki.
// Original character: nothing here names or copies any source.

/** @typedef {import('../core/types.js').MoveDef} MoveDef */

/** @param {Partial<MoveDef> & {id:string,name:string}} m @returns {MoveDef} */
const mv = (m) => /** @type {MoveDef} */ ({
  text: '', kind: 'strike', cost: 1, startup: 1, active: 1, recovery: 1, hit: null, motion: [], posture: 'stand',
  tags: [], rarity: 'common', classId: 'ascendant', ...m,
});
/** @param {[number,number]} range @param {'mid'|'low'|'overhead'|'grab'} height @param {number} damage @param {number} guardDamage @param {number} hitstun @param {number} blockstun @param {number} knockback @param {object} [extra] */
const hit = (range, height, damage, guardDamage, hitstun, blockstun, knockback, extra = {}) =>
  ({ range, height, damage, guardDamage, hitstun, blockstun, knockback, ...extra });

export const KI_MAX = 10;
/** Base HP and guard where a class differs from the default (spec 9.5: HP 34, guard 6). */
export const CLASS_BASE = { ascendant: { maxHp: 34, maxGuard: 6 }, contestant: { maxHp: 30, maxGuard: 6 }, duelist: { maxHp: 22, maxGuard: 4 }, rogue: { maxHp: 26, maxGuard: 5 } };

/** @type {Record<string, MoveDef>} */
export const ASCENDANT_MOVES = {
  rapidPunches: mv({ id: 'rapidPunches', name: 'Rapid Punches', text: 'A quick flurry. Combo starter.', startup: 1, active: 1, recovery: 2, hit: hit([1, 1], 'mid', 2, 1, 3, 2, 0),
    upgrades: [{ hit: { damage: 3 } }, { recovery: 1 }] }),
  heavyHook: mv({ id: 'heavyHook', name: 'Heavy Hook', text: 'Slow, strong, and pushes them back.', cost: 2, startup: 3, active: 1, recovery: 4, hit: hit([1, 1], 'mid', 5, 3, 5, 2, 2),
    upgrades: [{ hit: { damage: 6 } }, { startup: 2 }] }),
  risingKick: mv({ id: 'risingKick', name: 'Rising Kick', text: 'Anti-air. Invulnerable to jumpers early.', cost: 2, startup: 2, active: 2, recovery: 4, tags: ['antiAir'], invulnAir: [1, 2],
    hit: hit([1, 1], 'mid', 3, 2, 5, 2, 0), rarity: 'uncommon' }),
  tailSweep: mv({ id: 'tailSweep', name: 'Tail Sweep', text: 'Low. Also hits the cell behind him. Knocks down.', startup: 3, active: 1, recovery: 4, posture: 'crouch', tags: ['knockdown'],
    hit: hit([1, 2], 'low', 2, 2, 6, 2, 0, { behind: true }) }),
  kiPellet: mv({ id: 'kiPellet', name: 'Ki Pellet', text: 'Costs 1 Ki. A spammable energy shot.', cost: 0, kiCost: 1, startup: 2, active: 1, recovery: 3, tags: ['projectile'], projectile: { speed: 3, life: 4 },
    hit: hit([1, 10], 'mid', 2, 1, 3, 2, 0), upgrades: [{ hit: { damage: 3 } }] }),
  dawnbreaker: mv({ id: 'dawnbreaker', name: 'Dawnbreaker Wave', text: 'Costs 4 Ki. Charge 2 to 6 ticks, then hit every cell in a line. Damage is 2 per charge tick.', cost: 1, kiCost: 4,
    startup: 2, active: 1, recovery: 5, paramKind: 'charge', params: [{ key: 'charge', options: [2, 3, 4, 5, 6] }], perCharge: 2,
    hit: hit([1, 9], 'mid', 4, 3, 6, 3, 1), rarity: 'rare', tags: ['line'] }),
  flashStep: mv({ id: 'flashStep', name: 'Flash Step', text: 'Costs 2 Ki. Appear behind the foe. Invulnerable for 1 tick.', kind: 'movement', cost: 0, kiCost: 2, startup: 2, active: 0, recovery: 2, invuln: [1], teleport: 'behindFoe', rarity: 'uncommon' }),
  powerUp: mv({ id: 'powerUp', name: 'Power Up', text: 'Yell for 1 to 3 ticks: +2 Ki per tick, but hits on you deal 50% more.', kind: 'utility', cost: 0, startup: 0, active: 0, recovery: 1,
    paramKind: 'hold', params: [{ key: 'duration', options: [1, 2, 3] }], kiPerTick: 2, tags: ['vulnerable'] }),
  dropKick: mv({ id: 'dropKick', name: 'Drop Kick', text: 'Overhead. Beats crouching guard.', cost: 1, startup: 4, active: 1, recovery: 3, hit: hit([1, 1], 'overhead', 4, 3, 4, 2, 1) }),
  palmThrow: mv({ id: 'palmThrow', name: 'Palm Throw', text: 'Unblockable grab. Throws them across the cell.', startup: 2, active: 1, recovery: 4, tags: ['knockdown'], hit: hit([1, 1], 'grab', 3, 0, 0, 0, 2), rarity: 'uncommon' }),
  spiritBolt: mv({ id: 'spiritBolt', name: 'Spirit Bolt', text: 'Costs 2 Ki. A fast, heavier energy shot.', cost: 0, kiCost: 2, startup: 2, active: 1, recovery: 4, tags: ['projectile'], projectile: { speed: 4, life: 4 },
    hit: hit([1, 10], 'mid', 4, 2, 4, 2, 0), rarity: 'uncommon' }),
  // The three forms: each is a move that costs Ki to enter and then drains Ki.
  kindle: mv({ id: 'kindle', name: 'Kindle', text: 'Form (4 Ki, drains 1 per 3 ticks): +1 damage, faster pellets.', kind: 'utility', cost: 0, kiCost: 4, startup: 3, active: 0, recovery: 1, invuln: [1, 2, 3], form: 'kindled', rarity: 'uncommon' }),
  tempest: mv({ id: 'tempest', name: 'Tempest', text: 'Form (6 Ki, drains 1 per 2 ticks): moves start 1 tick sooner. Unlocks Thunder Palm.', kind: 'utility', cost: 0, kiCost: 6, startup: 3, active: 0, recovery: 1, invuln: [1, 2, 3], form: 'tempest', rarity: 'rare' }),
  ascend: mv({ id: 'ascend', name: 'Ascend', text: 'Form (8 Ki, drains 1 per tick): +2 damage, armor on strikes, double Dawnbreaker.', kind: 'utility', cost: 0, kiCost: 8, startup: 3, active: 0, recovery: 1, invuln: [1, 2, 3], form: 'ascended', rarity: 'rare' }),
  thunderPalm: mv({ id: 'thunderPalm', name: 'Thunder Palm', text: 'Tempest only. A guard-crushing strike.', cost: 2, startup: 3, active: 1, recovery: 4, requiresForm: 'tempest', tags: ['guardCrush'],
    hit: hit([1, 1], 'mid', 4, 4, 5, 3, 2), rarity: 'rare' }),
};

export const ASCENDANT_START_LOADOUT = ['rapidPunches', 'heavyHook', 'risingKick', 'tailSweep', 'kiPellet', 'flashStep', 'powerUp', 'dawnbreaker'];

/** Form table: Ki drain (1 Ki every `every` ticks) and what each changes. Unlock costs are Embers at the Shrine of Masks. */
export const FORMS = /** @type {Record<string, {name: string, moveId: string, cost: number, every: number}>} */ ({
  kindled: { name: 'Kindled', moveId: 'kindle', cost: 40, every: 3 },
  tempest: { name: 'Tempest', moveId: 'tempest', cost: 90, every: 2 },
  ascended: { name: 'Ascended', moveId: 'ascend', cost: 160, every: 1 },
});

/** Moves that are never rewards (they come from forms). */
export const FORM_ONLY = ['kindle', 'tempest', 'ascend', 'thunderPalm'];
/** The extra move each form unlocks inside the form (Thunder Palm rides with Tempest). */
export const FORM_MOVES = { thunderPalm: 'tempest' };

/**
 * A move as changed by the user's current form. Pure; used for every preview and resolution.
 * @param {MoveDef} def @param {string|undefined} form @returns {MoveDef}
 */
export function applyForm(def, form) {
  if (!form || form === 'base' || def.kind === 'guard') return def;
  const out = { ...def, hit: def.hit ? { ...def.hit } : null };
  if (form === 'kindled') {
    if (out.hit) out.hit.damage += 1;
    if (def.id === 'kiPellet') /** @type {any} */ (out).projectile = { speed: 4, life: 4 };
  } else if (form === 'tempest') {
    if (out.startup > 1 && def.kind !== 'utility') out.startup -= 1;
  } else if (form === 'ascended') {
    if (out.hit) out.hit.damage += 2;
    if (out.hit && out.kind === 'strike' && !out.armor) out.armor = 1;
    if (def.id === 'dawnbreaker' && out.hit) { out.active = 2; out.hit.multi = true; }
  }
  return out;
}
