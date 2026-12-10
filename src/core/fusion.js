// @ts-check
// Move fusion (spec 18.7). A fused move has the id `fz:<base>:<donor>`, so it can be rebuilt anywhere from its id alone.
import { TRAITS, RECEIVES } from '../data/fusionTraits.js';

/** @param {string} id */
export const isFused = (id) => id.startsWith('fz:');
/** @param {string} id @returns {{base: string, donor: string}|null} */
export function parseFused(id) { const p = id.split(':'); return p[0] === 'fz' && p.length === 3 ? { base: p[1], donor: p[2] } : null; }

/** The trait a donor move gives, if any. @param {string} donorId */
export const traitOf = (donorId) => TRAITS.find((t) => t.donor === donorId) || null;

/** Can `donor` give a trait to `base`? Returns '' if yes, else the reason. @param {any} baseDef @param {string} donorId */
export function whyNot(baseDef, donorId) {
  const t = traitOf(donorId);
  if (!t) return 'That move has no trait to give.';
  if (!RECEIVES(t, baseDef)) return `A ${baseDef ? baseDef.name : 'that move'} cannot take ${t.prefix.toLowerCase()} traits.`;
  if (t.has(baseDef)) return `${baseDef.name} already has that trait.`;
  return '';
}

/** Build the fused move from two plain defs. @param {any} base @param {any} donor @param {number} [level] */
export function fuseDef(base, donor, level = 0) {
  const t = /** @type {import('../data/fusionTraits.js').Trait} */ (traitOf(donor.id));
  const patch = t.apply(base);
  return {
    ...base, ...patch, id: `fz:${base.id}:${donor.id}`, name: `${t.prefix} ${base.name}`, cost: base.cost + 1, startup: base.startup + 1,
    text: `${base.text} Fusion: ${t.text}`, rarity: 'rare', fusedLevel: level,
  };
}

/** Resolve a fused id through a lookup of plain moves. @param {string} id @param {(id: string) => any} lookup */
export function fusedFromId(id, lookup) {
  const p = parseFused(id);
  if (!p) return null;
  const b = lookup(p.base), d = lookup(p.donor);
  return b && d && !whyNot(b, p.donor) ? fuseDef(b, d) : null;
}
