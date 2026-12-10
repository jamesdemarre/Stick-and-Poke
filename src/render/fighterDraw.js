// @ts-check
// Fighter models: separate rigid low-poly parts like early PS1 models (spec 10.4). Returns world triangles.
import { solveSkeleton, BONES, STAFF_DEFAULT } from './skeleton.js';
import { prism, ball, box, quad, rotateY, cone } from './meshes.js';
import { hex, add } from './gfx3d.js';

/** @typedef {import('./gfx3d.js').Vec3} Vec3 */
/** @typedef {import('./gfx3d.js').Tri} Tri */
/** @typedef {import('./skeleton.js').Pose} Pose */

/** The Fighter's look (spec 10.4): headband with two trailing tails and a long staff. */
/** A training dummy: straw skin, burlap shirt, painted face on a post of a head. */
export const DUMMY_LOOK = {
  skin: hex('#c9a35a'), cloth: hex('#8a6a3a'), trim: hex('#6a4a2a'), band: hex('#b3202a'), staff: hex('#5a3a1a'), boots: hex('#4a3a2a'),
  hair: hex('#e0c060'), staffLen: 1.6, faceId: 'dummy',
};

/** The Ascendant (spec 9.5): teal and gold gi, wild black hair of cones, a long tail, an aura that grows with Ki. */
export const ASCENDANT_LOOK = {
  skin: hex('#e8b88a'), cloth: hex('#1f9a9a'), trim: hex('#f5c542'), band: hex('#f5c542'), staff: hex('#f5c542'), boots: hex('#e8b88a'),
  hair: hex('#14101a'), staffLen: 0, faceId: 'ascendant', kind: 'ascendant', scale: 1.12,
};
/** Skin, markings and aura tint for each form (hair never changes). */
export const FORM_LOOK = {
  base: { aura: null, skin: null, cloth: null },
  kindled: { aura: [255, 140, 50], skin: null, cloth: hex('#e0782a') },
  tempest: { aura: [190, 200, 255], skin: null, cloth: hex('#4a6ad8') },
  ascended: { aura: [255, 220, 120], skin: hex('#d8d0c0'), cloth: hex('#f0d890') },
};

/** The Contestant (spec 9.6): battered jacket, boxer shorts with a hot-dog print, work boots, a floating camera orb. */
export const CONTESTANT_LOOK = {
  skin: hex('#d9a67a'), cloth: hex('#5a3a2a'), trim: hex('#e8e0d0'), band: hex('#e8e0d0'), staff: hex('#e8e0d0'), boots: hex('#6a5a3a'),
  hair: hex('#3a2a20'), staffLen: 0, faceId: 'contestant', kind: 'contestant',
};

/** The Rogue (spec 9.7): lean, dusk-violet tunic, short dark hair, a long trailing cloak, a gold coin in the front hand. */
export const ROGUE_LOOK = {
  skin: hex('#c89a78'), cloth: hex('#3a2a5a'), trim: hex('#e8c860'), band: hex('#6a4aa0'), staff: hex('#e8c860'), boots: hex('#2a2030'),
  hair: hex('#1c1822'), staffLen: 0, faceId: 'rogue', kind: 'rogue', scale: 0.98,
};

/** The Duelist (spec 9.4): tall and lanky, a blue open blazer over a gold-zigzag hoodie, sandals, a tall pompadour, a huge gold scarab pendant. */
export const DUELIST_LOOK = {
  skin: hex('#d8a878'), cloth: hex('#2a4aa0'), trim: hex('#f5c542'), band: hex('#f5c542'), staff: hex('#f5c542'), boots: hex('#8a6a3a'),
  hair: hex('#d8b878'), staffLen: 0, faceId: 'duelist', kind: 'duelist', scale: 1.14,
};

export const FIGHTER_LOOK = {
  skin: hex('#e0b58a'), cloth: hex('#2f8f8a'), trim: hex('#c2306e'), band: hex('#b3202a'), staff: hex('#8a5a2a'), boots: hex('#3a3a46'),
  hair: hex('#4a3020'), staffLen: 2.0, faceId: 'fighter',
};

/**
 * Photo-face head (style addendum, spec 10.4): a faceted skin-colored ball, hair as a few big flat planes, and a flat
 * face plane carrying the low-res face texture. The head is turned about 55 degrees toward the camera so the face reads
 * from the side-on battle view.
 * @param {Vec3} c head center (world) @param {typeof FIGHTER_LOOK} look @param {1|-1} facing
 * @returns {Tri[]}
 */
export function headTriangles(c, look, facing) {
  const r = 0.17;
  const yaw = facing * -0.95; // positive facing looks +x; turning toward +z (the camera) is a negative rotation about y
  /** @type {Tri[]} */
  const parts = [];
  parts.push(...ball(c, r, look.skin, 6));
  // face plane just in front of the head, facing +x before the yaw is applied
  const fx = c[0] + r * 0.88 * facing, w = r * 0.86, hgt = r * 0.98;
  parts.push(...quad([fx, c[1] - hgt * 0.85, c[2] + w * facing], [fx, c[1] - hgt * 0.85, c[2] - w * facing], [fx, c[1] + hgt * 0.95, c[2] - w * facing], [fx, c[1] + hgt * 0.95, c[2] + w * facing],
    [255, 255, 255], { tex: `face:${look.faceId}`, repeat: 1 }));
  // hair: a top slab, a back plane and two side planes
  parts.push(...box([c[0], c[1] + r * 0.82, c[2]], [r * 2.15, r * 0.5, r * 2.15], look.hair));
  parts.push(...box([c[0] - facing * r * 0.9, c[1] + r * 0.1, c[2]], [r * 0.5, r * 1.6, r * 2.0], look.hair));
  parts.push(...box([c[0], c[1] + r * 0.2, c[2] + r * 0.95], [r * 1.9, r * 1.2, r * 0.3], look.hair));
  parts.push(...box([c[0], c[1] + r * 0.2, c[2] - r * 0.95], [r * 1.9, r * 1.2, r * 0.3], look.hair));
  return rotateY(parts, c, yaw);
}

/** Scale a figure about its feet (enemy size, e.g. a short goblin). */
function scaleTris(/** @type {Tri[]} */ tris, /** @type {any} */ look, /** @type {any} */ o, /** @type {Vec3} */ origin) {
  const k = look.scale || 1;
  if (k === 1) return tris;
  const c = /** @type {Vec3} */ ([o.x, origin[1], o.z || 0]);
  const m = (/** @type {Vec3} */ v) => /** @type {Vec3} */ ([c[0] + (v[0] - c[0]) * k, c[1] + (v[1] - c[1]) * k, c[2] + (v[2] - c[2]) * k]);
  return tris.map((t) => ({ ...t, a: m(t.a), b: m(t.b), c: m(t.c) }));
}

/**
 * @param {typeof FIGHTER_LOOK} look
 * @param {Pose} pose
 * @param {{ x: number, z?: number, y?: number, facing: 1|-1, t?: number, ki?: number|null, form?: string|null, hype?: number|null }} o  x is the world position of the fighter's feet
 * @returns {Tri[]}
 */
export function fighterTriangles(look0, pose, o) {
  const fl = look0.kind === 'ascendant' ? /** @type {any} */ (FORM_LOOK)[o.form || 'base'] : null;
  const look = fl ? { ...look0, skin: fl.skin || look0.skin, cloth: fl.cloth || look0.cloth } : look0;
  const j = solveSkeleton(pose, o.facing);
  // Ground the figure: the lowest foot rests on the floor (plus any jump lift), so crouches and knockdowns sit right.
  const lowest = Math.min(j.footF[1], j.footB[1]);
  const origin = /** @type {Vec3} */ ([o.x, (o.y || 0) - lowest + (pose.lift || 0), o.z || 0]);
  const at = (/** @type {Vec3} */ p) => add(p, origin);
  const t = o.t || 0;
  /** @type {Tri[]} */
  const out = [];
  const R = 0.1; // stocky limbs, Virtua Fighter style
  const bone = (/** @type {Vec3} */ a, /** @type {Vec3} */ b, /** @type {number} */ r, /** @type {Vec3} */ c) => out.push(...prism(at(a), at(b), r, r * 0.85, 5, c));
  // torso, legs, arms
  out.push(...prism(at(j.pelvis), at(j.neck), 0.17, 0.25, 6, look.cloth)); // broad chest, narrower waist
  bone(j.hipB, j.kneeB, R + 0.015, look.cloth); bone(j.kneeB, j.footB, R, look.boots);
  bone(j.shoulder, j.elbowB, R, look.skin); bone(j.elbowB, j.handB, R * 0.9, look.skin);
  bone(j.hipF, j.kneeF, R + 0.015, look.cloth); bone(j.kneeF, j.footF, R, look.boots);
  bone(j.shoulder, j.elbowF, R, look.skin); bone(j.elbowF, j.handF, R * 0.9, look.skin);
  out.push(...headTriangles(at(j.head), look, o.facing));
  out.push(...box(at(j.handF), [0.18, 0.2, 0.16], look.skin), ...box(at(j.handB), [0.18, 0.2, 0.16], look.skin)); // mitten hands
  // headband and two tails that sway
  const f = o.facing;
  const hb = j.head;
  if (look.kind === 'ascendant') {
    const hc = at(j.head), r = 0.17;
    for (const [dx, dz, h, tilt] of [[0, 0, 0.42, 0], [-0.1, 0.1, 0.34, -0.1], [-0.1, -0.1, 0.34, -0.1], [0.08, 0.12, 0.3, 0.1], [-0.2, 0, 0.3, -0.2], [0.08, -0.12, 0.3, 0.1]]) {
      out.push(...cone([hc[0] + dx * f * 1.2 + tilt * f, hc[1] + r * 0.7, hc[2] + dz], h, 0.09, 4, look.hair));
    }
    // the long tail: a short chain of prisms that waves
    let prev = at(j.pelvis);
    for (let i = 1; i <= 5; i++) {
      const w = Math.sin(t * 4 + i * 0.9) * 0.08 * i;
      const nx = /** @type {Vec3} */ ([at(j.pelvis)[0] - f * (0.12 * i + 0.05), at(j.pelvis)[1] - 0.05 + 0.05 * i * (i > 3 ? 1 : 0) + w * 0.4, at(j.pelvis)[2] + w * 0.3]);
      out.push(...prism(prev, nx, 0.045 - i * 0.004, 0.04 - i * 0.004, 4, look.hair));
      prev = nx;
    }
    // gold belt and wristbands
    out.push(...prism(at(j.pelvis), [at(j.pelvis)[0], at(j.pelvis)[1] + 0.12, at(j.pelvis)[2]], 0.19, 0.19, 6, look.trim));
    return scaleTris(out, look, o, origin);
  }
  if (look.kind === 'rogue') {
    // the Duskcloak: a long dark panel hanging from the shoulders and trailing behind, with a violet lining and a hood ridge
    const nk = at(j.neck), hp = at(j.pelvis), sway = Math.sin(t * 2) * 0.05;
    out.push(...prism([nk[0] - f * 0.12, nk[1] + 0.02, nk[2]], [hp[0] - f * (0.4 + sway), hp[1] - 0.45, hp[2]], 0.2, 0.3, 4, hex('#241a3a')));
    out.push(...prism([nk[0] - f * 0.2, nk[1] - 0.05, nk[2]], [hp[0] - f * (0.55 + sway), hp[1] - 0.5, hp[2]], 0.08, 0.14, 4, hex('#6a4aa0')));
    const hc = at(j.head);
    out.push(...cone([hc[0] - f * 0.05, hc[1] + 0.06, hc[2]], 0.22, 0.2, 4, hex('#241a3a')));   // the hood
    const hf = at(j.handF);
    out.push(...prism([hf[0] + f * 0.06, hf[1] + 0.12, hf[2]], [hf[0] + f * 0.06, hf[1] + 0.14, hf[2]], 0.07, 0.07, 6, hex('#e8c860')));   // a coin
    return scaleTris(out, look, o, origin);
  }
  if (look.kind === 'duelist') {
    const hc = at(j.head), ch = at(j.neck);
    out.push(...cone([hc[0] + f * 0.05, hc[1] + 0.12, hc[2]], 0.5, 0.17, 4, look.hair));   // the towering pompadour
    // the giant scarab: a flat gold ball with two wing plates, hanging on the chest
    const sc = /** @type {Vec3} */ ([ch[0] + f * 0.1, ch[1] - 0.28, ch[2] + 0.2]);
    out.push(...ball(sc, 0.15, look.trim, 5), ...box([sc[0], sc[1] + 0.02, sc[2] + 0.1], [0.34, 0.06, 0.05], hex('#d8a020')));
    out.push(...prism(ch, sc, 0.015, 0.015, 3, look.trim));
    // a fan of cards in the front hand
    const hf = at(j.handF);
    for (let k = -1; k <= 1; k++) out.push(...box([hf[0] + f * 0.1, hf[1] + 0.1 + k * 0.03, hf[2] + k * 0.08], [0.02, 0.2, 0.13], hex('#efe3c8')));
    return scaleTris(out, look, o, origin);
  }
  if (look.kind === 'contestant') {
    // loud boxer shorts over the upper legs, a popped jacket collar, and the camera orb bobbing above him
    const hip = at(j.pelvis);
    out.push(...prism([hip[0], hip[1] - 0.02, hip[2]], [hip[0], hip[1] - 0.3, hip[2]], 0.22, 0.2, 6, hex('#e8e0d0')));
    out.push(...prism([hip[0], hip[1] - 0.08, hip[2] + 0.2], [hip[0], hip[1] - 0.28, hip[2] + 0.2], 0.05, 0.05, 4, hex('#c2306e')));   // the hot-dog print
    const nk = at(j.neck);
    out.push(...box([nk[0] - f * 0.04, nk[1] + 0.02, nk[2]], [0.34, 0.16, 0.3], look.cloth));   // popped collar
    const orb = /** @type {Vec3} */ ([at(j.head)[0] - f * 0.15, at(j.head)[1] + 0.5 + Math.sin(t * 2.5) * 0.04, at(j.head)[2] + 0.2]);
    out.push(...ball(orb, 0.1, hex('#3a3a46'), 5));
    out.push(...ball([orb[0] + f * 0.08, orb[1], orb[2] + 0.03], 0.045, hex((o.hype || 0) >= 10 ? '#ffe070' : '#ff4a4a'), 4));
    return scaleTris(out, look, o, origin);
  }
  if (look.faceId !== 'fighter') return scaleTris(out, look, o, origin);
  for (const [i, zz] of [[0, 0.04], [1, -0.04]]) {
    const sway = Math.sin(t * 3 + i * 1.7) * 0.05;
    const base = /** @type {Vec3} */ ([hb[0] - f * 0.15, hb[1] + 0.05, hb[2] + zz]);
    const tip = /** @type {Vec3} */ ([hb[0] - f * (0.55 + i * 0.12), hb[1] + 0.0 + sway - i * 0.08, hb[2] + zz * 3]);
    out.push(...prism(at(base), at(tip), 0.03, 0.015, 3, look.band));
  }
  // staff held by the leading hand, planted tilted forward
  const h = j.handF;
  const th = pose.staff ?? STAFF_DEFAULT;
  const dx = Math.sin(th) * f, dy = Math.cos(th);
  const half = look.staffLen / 2;
  const a = /** @type {Vec3} */ ([h[0] - dx * half * 0.9, h[1] - dy * half * 0.9, h[2]]);
  const b = /** @type {Vec3} */ ([h[0] + dx * half * 1.1, h[1] + dy * half * 1.1, h[2]]);
  out.push(...prism(at(a), at(b), 0.04, 0.04, 4, look.staff));
  return scaleTris(out, look, o, origin);
}
