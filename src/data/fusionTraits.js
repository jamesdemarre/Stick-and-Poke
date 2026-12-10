// @ts-check
// Fusion traits (spec 18.7). A donor move gives one trait to a base move. Pure data: `apply` returns a patch of the move.

/** @typedef {{id: string, donor: string, prefix: string, text: string, has: (m: any) => boolean, apply: (m: any) => any}} Trait */

/** @type {Trait[]} */
export const TRAITS = [
  { id: 'airborne', donor: 'vault', prefix: 'Vaulting', text: 'Advances 1 cell before it strikes.', has: (m) => (m.motion || [])[0] > 0, apply: (m) => ({ motion: [1, ...(m.motion || [])] }) },
  { id: 'advance2', donor: 'lunge', prefix: 'Lunging', text: 'Advances 2 cells as it starts.', has: (m) => (m.motion || []).filter((x) => x > 0).length >= 2, apply: (m) => ({ motion: [1, 1, ...(m.motion || [])] }) },
  { id: 'armor1', donor: 'shoulderRam', prefix: 'Armored', text: 'Armor 1 (shrugs off one hit).', has: (m) => (m.armor || 0) >= 1, apply: (m) => ({ armor: 1 }) },
  { id: 'knockdown', donor: 'shinRake', prefix: 'Tripping', text: 'Knocks the foe down.', has: (m) => (m.tags || []).includes('knockdown'), apply: (m) => ({ tags: [...(m.tags || []), 'knockdown'] }) },
  { id: 'pull2', donor: 'hookAndHaul', prefix: 'Hooking', text: 'Pulls the foe 2 cells toward you.', has: (m) => !!(m.hit && m.hit.pull), apply: (m) => ({ hit: { ...m.hit, pull: 2 } }) },
  { id: 'crush', donor: 'pommelBash', prefix: 'Crushing', text: 'Guard crush: +3 guard damage.', has: (m) => !!(m.hit && m.hit.guardDamage >= 5), apply: (m) => ({ hit: { ...m.hit, guardDamage: m.hit.guardDamage + 3 } }) },
  { id: 'heavy', donor: 'haymaker', prefix: 'Heavy', text: '+2 damage and +1 knockback.', has: (m) => !!(m.hit && m.hit.damage >= 9), apply: (m) => ({ hit: { ...m.hit, damage: m.hit.damage + 2, knockback: m.hit.knockback + 1 } }) },
  { id: 'rising', donor: 'risingCrook', prefix: 'Rising', text: 'Beats jumping foes and cannot be hit by them mid-air.', has: (m) => (m.tags || []).includes('antiAir'), apply: (m) => ({ tags: [...(m.tags || []), 'antiAir'], invulnAir: [1, 2] }) },
];

/** Which move kinds may receive a trait (no armor on grabs, for example). */
export const RECEIVES = (/** @type {Trait} */ t, /** @type {any} */ base) => {
  if (!base || base.kind !== 'strike' || !base.hit) return false;
  if (base.hit.height === 'grab' && ['armor1', 'crush'].includes(t.id)) return false;
  return true;
};
