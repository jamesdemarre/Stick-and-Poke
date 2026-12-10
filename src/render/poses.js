// @ts-check
// Pose keyframes (spec 10.4): a generic set plus windup / strike keyframes for each move. Poses are stiff and
// toy-like; the expressions live on the face texture. Pure: no DOM.
import { lerpPose, ease } from './skeleton.js';
import { getMoveDef, expandMove, phaseOf } from '../core/moves.js';

/** @typedef {import('./skeleton.js').Pose} Pose */

/** @type {Pose} */
export const STAND = { y: 0, lean: 0.05, head: 0, armF: [0.5, 1.1], armB: [-0.35, 0.2], legF: [0.18, 0.04], legB: [-0.22, -0.1] };
/** @param {Partial<Pose>} o @returns {Pose} */
const P = (o) => ({ ...STAND, ...o });

export const GENERIC = {
  idle: STAND,
  guardStand: P({ lean: 0.04, armF: [1.2, 1.55], armB: [1.0, 1.5], staff: 1.55 }),
  guardCrouch: P({ lean: 0.2, armF: [1.2, 1.55], armB: [1.0, 1.5], legF: [1.0, 0.15], legB: [-0.8, -0.5], staff: 1.55 }),
  hitstun: P({ lean: -0.3, head: -0.3, armF: [-0.5, 0.3], armB: [-0.7, 0.1], staff: -0.9 }),
  blockstun: P({ lean: -0.08, armF: [1.2, 1.55], armB: [1.0, 1.5], legF: [0.4, 0.0], legB: [-0.45, -0.2], staff: 1.55 }),
  knockdown: P({ lean: -1.5, head: 0, armF: [-0.8, -0.8], armB: [-1.0, -1.0], legF: [1.4, 1.4], legB: [1.3, 1.3], staff: -1.6 }),
  air: P({ lean: 0.1, armF: [1.0, 1.4], armB: [0.8, 1.2], legF: [0.9, -0.3], legB: [0.4, -0.7] }),
};

/** @type {Record<string, {windup: Pose, strike: Pose}>} */
export const MOVE_POSES = {
  jab: { windup: P({ armF: [0.3, 0.6] }), strike: P({ lean: 0.12, armF: [1.55, 1.55], legF: [0.35, 0.05] }) },
  poke: {
    windup: P({ armF: [0.3, 0.9], armB: [0.2, 0.9], staff: -0.5 }),
    strike: P({ lean: 0.22, armF: [1.4, 1.5], armB: [1.2, 1.4], legF: [0.5, 0.1], staff: 1.5 }),
  },
  shinRake: {
    windup: P({ lean: 0.2, legF: [0.9, 0.1], legB: [-0.8, -0.5], staff: -0.2 }),
    strike: P({ lean: 0.3, armF: [1.2, 1.8], legF: [0.9, 0.1], legB: [-0.8, -0.5], staff: 2.3 }),
  },
  skullTap: {
    windup: P({ lean: -0.1, armF: [2.7, 2.9], staff: -0.3 }),
    strike: P({ lean: 0.3, armF: [1.9, 1.6], legF: [0.4, 0.05], staff: 1.9 }),
  },
  collarGrab: {
    windup: P({ armF: [1.2, 1.5], armB: [1.2, 1.5], staff: -1.2 }),
    strike: P({ lean: 0.25, armF: [1.7, 1.7], armB: [1.7, 1.7], legF: [0.4, 0.05], staff: -1.2 }),
  },
};

Object.assign(MOVE_POSES, {
  vault: { windup: P({ lean: 0.2, legF: [0.8, 0.9], legB: [-0.5, -0.4] }), strike: GENERIC_AIR() },
  lunge: {
    windup: P({ lean: 0.1, armF: [0.3, 0.6], legF: [0.3, 0.1], legB: [-0.5, -0.2], staff: -0.6 }),
    strike: P({ lean: 0.4, armF: [1.5, 1.5], armB: [1.3, 1.4], legF: [1.0, 0.2], legB: [-0.9, -0.4], staff: 1.5 }),
  },
  riposte: { windup: P({ armF: [0.9, 1.4], armB: [0.7, 1.2], staff: 0.4 }), strike: P({ lean: 0.0, armF: [1.3, 1.6], armB: [1.1, 1.5], staff: 0.9 }) },
  risingCrook: {
    windup: P({ lean: 0.1, armF: [0.2, 0.2], staff: -1.4 }),
    strike: P({ lean: -0.05, armF: [2.6, 2.4], armB: [2.4, 2.2], legF: [0.3, 0.1], staff: 0.1 }),
  },
  shoulderRam: { windup: P({ lean: 0.35, armF: [0.2, 0.2], armB: [0.2, 0.2] }), strike: P({ lean: 0.6, armF: [0.8, 0.8], armB: [0.8, 0.8], legF: [0.7, 0.2], legB: [-0.8, -0.3] }) },
  haymaker: {
    windup: P({ lean: -0.35, armF: [-1.1, -0.6], staff: -2.2 }),
    strike: P({ lean: 0.5, armF: [1.7, 1.4], armB: [1.4, 1.2], legF: [0.8, 0.1], legB: [-0.8, -0.4], staff: 1.9 }),
  },
  hookAndHaul: {
    windup: P({ armF: [1.3, 1.5], staff: 0.9 }),
    strike: P({ lean: -0.15, armF: [1.0, 1.1], armB: [0.8, 0.9], legF: [0.2, 0.0], legB: [-0.5, -0.3], staff: 1.2 }),
  },
  backStepPoke: { windup: P({ lean: -0.1, armF: [0.3, 0.9], staff: -0.5 }), strike: P({ lean: 0.1, armF: [1.4, 1.5], armB: [1.1, 1.3], legF: [0.2, 0.0], legB: [-0.6, -0.3], staff: 1.5 }) },
  stomp: {
    windup: P({ lean: -0.1, legF: [1.3, 1.1], staff: -0.3 }),
    strike: P({ lean: 0.1, legF: [0.4, 0.0], legB: [-0.2, -0.1], staff: -0.2 }),
  },
  whirlingStaff: { windup: P({ armF: [1.2, 1.5], armB: [1.2, 1.5], staff: 0.4 }), strike: P({ lean: 0.1, armF: [1.5, 1.5], armB: [1.4, 1.4], staff: 3.0 }) },
  leapingCleave: { windup: P({ lean: 0.2, armF: [2.4, 2.6], staff: -0.3 }), strike: P({ lean: 0.5, armF: [1.8, 1.4], armB: [1.6, 1.4], legF: [0.9, -0.3], legB: [0.4, -0.7], staff: 2.0 }) },
  battleCry: { windup: P({ lean: -0.15, head: -0.3, armF: [2.6, 2.6], armB: [2.6, 2.6], staff: 0.4 }), strike: P({ lean: -0.2, head: -0.4, armF: [2.8, 2.6], armB: [2.8, 2.6], staff: 0.4 }) },
  secondWind: { windup: P({ lean: 0.3, armF: [0.3, 0.5], armB: [0.3, 0.5], legF: [0.3, 0.1] }), strike: P({ lean: 0.4, armF: [0.2, 0.4], armB: [0.2, 0.4] }) },
  pommelBash: { windup: P({ armF: [0.5, 1.0], staff: -1.2 }), strike: P({ lean: 0.3, armF: [1.6, 1.5], armB: [1.4, 1.4], staff: -1.0 }) },
  dash: { windup: P({ lean: 0.3, legF: [0.6, 0.1], legB: [-0.6, -0.3] }), strike: P({ lean: 0.4, legF: [0.8, 0.2], legB: [-0.8, -0.3] }) },
});
// The Ascendant's moves borrow and extend the Fighter's keyframes.
Object.assign(MOVE_POSES, {
  rapidPunches: MOVE_POSES.jab, heavyHook: MOVE_POSES.haymaker, risingKick: MOVE_POSES.risingCrook, tailSweep: MOVE_POSES.shinRake,
  dropKick: MOVE_POSES.skullTap, palmThrow: MOVE_POSES.collarGrab, thunderPalm: MOVE_POSES.pommelBash,
  kiPellet: { windup: P({ armF: [0.9, 1.2], armB: [0.3, 0.6] }), strike: P({ lean: 0.1, armF: [1.6, 1.6], armB: [1.5, 1.5], staff: 0 }) },
  spiritBolt: { windup: P({ armF: [0.9, 1.2], armB: [0.3, 0.6] }), strike: P({ lean: 0.15, armF: [1.6, 1.6], armB: [1.5, 1.5] }) },
  dawnbreaker: { windup: P({ lean: -0.1, armF: [0.9, 1.4], armB: [0.9, 1.4] }), strike: P({ lean: 0.2, armF: [1.65, 1.65], armB: [1.6, 1.6], legF: [0.5, 0.1] }) },
  powerUp: MOVE_POSES.battleCry, kindle: MOVE_POSES.battleCry, tempest: MOVE_POSES.battleCry, ascend: MOVE_POSES.battleCry,
  flashStep: MOVE_POSES.dash,
});
/** The arms-and-legs-tucked jump pose. */
function GENERIC_AIR() { return GENERIC.air; }

/** Which keyframes a move without its own set borrows. @param {string} kind */
const FALLBACK = { strike: 'poke', grab: 'collarGrab' };

/**
 * The pose for one fighter entry of a frame snapshot.
 * @param {{defId: string, moveId: string|null, params: any, phase: string, phaseTick: number, posture: string, stunKind: string|null}} f
 * @param {number} [t] seconds, for a stiff-but-alive idle
 * @returns {Pose}
 */
export function poseFor(f, t = 0) {
  if (f.stunKind === 'knockdown' || f.posture === 'down') return GENERIC.knockdown;
  if (f.stunKind === 'hit' || f.stunKind === 'parried' || f.stunKind === 'whiff' || f.stunKind === 'guardbreak') return GENERIC.hitstun;
  if (f.stunKind === 'block') return GENERIC.blockstun;
  if (!f.moveId) return f.posture === 'crouch' ? GENERIC.guardCrouch : STAND;
  const def = getMoveDef(/** @type {any} */ ({ defId: f.defId, upgrades: {}, loadout: [] }), f.moveId);
  if (!def) return STAND;
  const ex = expandMove(def, f.params || {});
  if (ex.kind === 'guard') return ex.posture === 'crouch' ? GENERIC.guardCrouch : GENERIC.guardStand;
  if (ex.kind === 'parry' && !MOVE_POSES[ex.id]) return GENERIC.guardStand;
  if (ex.airTicks) {
    const arc = Math.sin((Math.PI * Math.min(f.phaseTick, ex.airTicks)) / (ex.airTicks + 1)) * 1.1;
    return { ...GENERIC.air, lift: arc };
  }
  const set = MOVE_POSES[ex.id] || MOVE_POSES[/** @type {any} */ (FALLBACK)[ex.kind]];
  if (!set) return ex.kind === 'movement' ? P({ lean: 0.18, legF: [0.5, 0.1], legB: [-0.5, -0.2] }) : STAND;
  const phase = phaseOf(ex, f.phaseTick);
  if (phase === 'startup') return lerpPose(STAND, set.windup, ease(Math.min(1, f.phaseTick / Math.max(1, ex.startup))));
  if (phase === 'active') return set.strike;
  const n = f.phaseTick - ex.startup - ex.active;
  return lerpPose(set.strike, STAND, ease(Math.min(1, n / Math.max(1, ex.recovery))));
}

/** Idle breathing is skipped on purpose (stiff, toy-like poses). */
export const idlePose = () => STAND;
