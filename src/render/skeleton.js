// @ts-check
// The jointed stick-figure skeleton (spec 10.4). A pose is absolute segment angles in the side plane; the solver
// turns it into 3D joint positions. Pure: no DOM.
import { lerp } from './gfx3d.js';

/** @typedef {import('./gfx3d.js').Vec3} Vec3 */
/**
 * Angles in radians. Legs and arms: 0 hangs straight down, positive swings forward. Torso: 0 is upright, positive leans forward.
 * @typedef {Object} Pose
 * @property {number} y        pelvis height offset (crouch/bob)
 * @property {number} lean     torso lean
 * @property {number} head     head tilt (added to the torso angle)
 * @property {[number, number]} armF  [upper, fore] angles of the leading arm
 * @property {[number, number]} armB
 * @property {[number, number]} legF  [thigh, shin]
 * @property {[number, number]} legB
 * @property {number} [staff]   weapon angle from straight up, positive forward (default -0.18)
 * @property {number} [lift]    height above the ground (jumps)
 */

export const STAFF_DEFAULT = -0.18;

export const BONES = { thigh: 0.45, shin: 0.45, torso: 0.55, neck: 0.1, upperArm: 0.3, foreArm: 0.3, headR: 0.15 };

/** @param {number} a */
const dir = (a) => /** @type {[number, number]} */ ([Math.sin(a), -Math.cos(a)]);

/** Linear blend of two poses (ease it before calling). @param {Pose} a @param {Pose} b @param {number} t @returns {Pose} */
export function lerpPose(a, b, t) {
  const l2 = (/** @type {[number,number]} */ p, /** @type {[number,number]} */ q) => /** @type {[number,number]} */ ([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
  return {
    y: lerp(a.y, b.y, t), lean: lerp(a.lean, b.lean, t), head: lerp(a.head, b.head, t),
    armF: l2(a.armF, b.armF), armB: l2(a.armB, b.armB), legF: l2(a.legF, b.legF), legB: l2(a.legB, b.legB),
    staff: lerp(a.staff ?? STAFF_DEFAULT, b.staff ?? STAFF_DEFAULT, t), lift: lerp(a.lift || 0, b.lift || 0, t),
  };
}

/** Ease-in-out for pose interpolation. @param {number} t */
export const ease = (t) => t * t * (3 - 2 * t);

/**
 * Solve joint positions in the figure's local space: x forward (already mirrored by facing), y up, z depth. Feet at y=0 when pose.y=0.
 * @param {Pose} pose @param {1|-1} facing
 */
export function solveSkeleton(pose, facing) {
  const B = BONES;
  const hipY = B.thigh + B.shin + pose.y;
  /** @type {Vec3} */ const pelvis = [0, hipY, 0];
  const tl = [Math.sin(pose.lean), Math.cos(pose.lean)];
  /** @type {Vec3} */ const neck = [tl[0] * B.torso, hipY + tl[1] * B.torso, 0];
  const ha = pose.lean + pose.head;
  /** @type {Vec3} */ const head = [neck[0] + Math.sin(ha) * (B.neck + B.headR), neck[1] + Math.cos(ha) * (B.neck + B.headR), 0];
  /** @param {Vec3} from @param {number} angle @param {number} length @param {number} z @returns {Vec3} */
  const seg = (from, angle, length, z) => { const d = dir(angle); return [from[0] + d[0] * length, from[1] + d[1] * length, z]; };
  /** @type {Vec3} */ const shoulder = [neck[0], neck[1] - 0.05, 0];
  const zF = 0.14, zB = -0.14;
  const elbowF = seg(shoulder, pose.armF[0], B.upperArm, zF), handF = seg(elbowF, pose.armF[1], B.foreArm, zF);
  const elbowB = seg(shoulder, pose.armB[0], B.upperArm, zB), handB = seg(elbowB, pose.armB[1], B.foreArm, zB);
  /** @type {Vec3} */ const hipF = [0, hipY, zF * 0.6], hipB = [0, hipY, zB * 0.6];
  const kneeF = seg(hipF, pose.legF[0], B.thigh, zF * 0.6), footF = seg(kneeF, pose.legF[1], B.shin, zF * 0.6);
  const kneeB = seg(hipB, pose.legB[0], B.thigh, zB * 0.6), footB = seg(kneeB, pose.legB[1], B.shin, zB * 0.6);
  const joints = { pelvis, neck, head, shoulder, elbowF, handF, elbowB, handB, hipF, kneeF, footF, hipB, kneeB, footB };
  if (facing < 0) for (const k of Object.keys(joints)) { const j = /** @type {Vec3} */ (/** @type {any} */ (joints)[k]); j[0] = -j[0]; }
  return joints;
}
