// @ts-check
// Pose keyframes. M0b ships the idle pose (a gentle breathing bob) and a title "heroic stance"; move poses come in M2.
import { lerpPose, ease } from './skeleton.js';

/** @typedef {import('./skeleton.js').Pose} Pose */

/** @type {Pose} */
export const STAND = { y: 0, lean: 0.05, head: 0, armF: [0.5, 1.1], armB: [-0.35, 0.2], legF: [0.18, 0.04], legB: [-0.22, -0.1] };
/** @type {Pose} */
export const STAND_LOW = { ...STAND, y: -0.05, lean: 0.08, armF: [0.55, 1.15], legF: [0.28, 0.06], legB: [-0.3, -0.12] };

/** Idle pose with a breathing bob. @param {number} t seconds @returns {Pose} */
export function idlePose(t) {
  const k = ease((Math.sin(t * 2.2) + 1) / 2);
  return lerpPose(STAND, STAND_LOW, k);
}
