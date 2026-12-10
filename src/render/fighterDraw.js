// @ts-check
// Fighter models: separate rigid low-poly parts like early PS1 models (spec 10.4). Returns world triangles.
import { solveSkeleton, BONES } from './skeleton.js';
import { prism, ball, box } from './meshes.js';
import { hex, add } from './gfx3d.js';

/** @typedef {import('./gfx3d.js').Vec3} Vec3 */
/** @typedef {import('./gfx3d.js').Tri} Tri */
/** @typedef {import('./skeleton.js').Pose} Pose */

/** The Fighter's look (spec 10.4): headband with two trailing tails and a long staff. */
export const FIGHTER_LOOK = {
  skin: hex('#e0b58a'), cloth: hex('#efe3c8'), trim: hex('#c2306e'), band: hex('#b3202a'), staff: hex('#8a5a2a'), boots: hex('#3d1f5c'),
  staffLen: 2.0,
};

/**
 * @param {typeof FIGHTER_LOOK} look
 * @param {Pose} pose
 * @param {{ x: number, z?: number, y?: number, facing: 1|-1, t?: number }} o  x is the world position of the fighter's feet
 * @returns {Tri[]}
 */
export function fighterTriangles(look, pose, o) {
  const j = solveSkeleton(pose, o.facing);
  const origin = /** @type {Vec3} */ ([o.x, o.y || 0, o.z || 0]);
  const at = (/** @type {Vec3} */ p) => add(p, origin);
  const t = o.t || 0;
  /** @type {Tri[]} */
  const out = [];
  const R = 0.07;
  const bone = (/** @type {Vec3} */ a, /** @type {Vec3} */ b, /** @type {number} */ r, /** @type {Vec3} */ c) => out.push(...prism(at(a), at(b), r, r * 0.85, 5, c));
  // torso, legs, arms
  bone(j.pelvis, j.neck, 0.13, look.cloth);
  bone(j.hipB, j.kneeB, R + 0.015, look.cloth); bone(j.kneeB, j.footB, R, look.boots);
  bone(j.shoulder, j.elbowB, R, look.skin); bone(j.elbowB, j.handB, R * 0.9, look.skin);
  bone(j.hipF, j.kneeF, R + 0.015, look.cloth); bone(j.kneeF, j.footF, R, look.boots);
  bone(j.shoulder, j.elbowF, R, look.skin); bone(j.elbowF, j.handF, R * 0.9, look.skin);
  out.push(...ball(at(j.head), BONES.headR, look.skin));
  // headband and two tails that sway
  const f = o.facing;
  const hb = j.head;
  out.push(...box(at([hb[0], hb[1] + 0.05, hb[2]]), [0.34, 0.06, 0.34], look.band));
  for (const [i, zz] of [[0, 0.04], [1, -0.04]]) {
    const sway = Math.sin(t * 3 + i * 1.7) * 0.05;
    const base = /** @type {Vec3} */ ([hb[0] - f * 0.15, hb[1] + 0.05, hb[2] + zz]);
    const tip = /** @type {Vec3} */ ([hb[0] - f * (0.55 + i * 0.12), hb[1] + 0.0 + sway - i * 0.08, hb[2] + zz * 3]);
    out.push(...prism(at(base), at(tip), 0.03, 0.015, 3, look.band));
  }
  // staff held by the leading hand, planted tilted forward
  const h = j.handF;
  const tilt = -0.18 * f;
  const half = look.staffLen / 2;
  const a = /** @type {Vec3} */ ([h[0] - Math.sin(tilt) * half * 0.9, h[1] - Math.cos(tilt) * half * 0.9, h[2]]);
  const b = /** @type {Vec3} */ ([h[0] + Math.sin(tilt) * half * 1.1, h[1] + Math.cos(tilt) * half * 1.1, h[2]]);
  out.push(...prism(at(a), at(b), 0.04, 0.04, 4, look.staff));
  return out;
}
