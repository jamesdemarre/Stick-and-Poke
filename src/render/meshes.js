// @ts-check
// Low-poly primitives as world-space triangle lists (spec 10.3). Pure: no DOM.
import { add, sub, scale, cross, dot, norm, len, hex } from './gfx3d.js';

/** @typedef {import('./gfx3d.js').Vec3} Vec3 */
/** @typedef {import('./gfx3d.js').Tri} Tri */

/** Flip triangles whose normal points toward the centroid so every closed solid faces outward. @param {Tri[]} tris @param {Vec3} center */
function orientOutward(tris, center) {
  for (const t of tris) {
    const n = cross(sub(t.b, t.a), sub(t.c, t.a));
    const mid = scale(add(add(t.a, t.b), t.c), 1 / 3);
    if (dot(n, sub(mid, center)) < 0) { const x = t.b; t.b = t.c; t.c = x; }
  }
  return tris;
}

/** @param {Vec3} a @param {Vec3} b @param {Vec3} c @param {Vec3} color @returns {Tri} */
const tri = (a, b, c, color) => ({ a, b, c, color });

/** Axis-aligned box. @param {Vec3} c center @param {Vec3} s size @param {Vec3} color */
export function box(c, s, color) {
  const [hx, hy, hz] = [s[0] / 2, s[1] / 2, s[2] / 2];
  /** @type {Vec3[]} */
  const v = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([c[0] + x * hx, c[1] + y * hy, c[2] + z * hz]);
  const faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  /** @type {Tri[]} */
  const out = [];
  for (const [a, b, cc, d] of faces) { out.push(tri(v[a], v[b], v[cc], color), tri(v[a], v[cc], v[d], color)); }
  return orientOutward(out, c);
}

/** Prism (tapered cylinder) between two points: the "bone" shape. @param {Vec3} a @param {Vec3} b @param {number} r0 @param {number} r1 @param {number} sides @param {Vec3} color */
export function prism(a, b, r0, r1, sides, color) {
  const axis = norm(sub(b, a));
  const ref = Math.abs(axis[1]) > 0.9 ? /** @type {Vec3} */ ([1, 0, 0]) : /** @type {Vec3} */ ([0, 1, 0]);
  const u = norm(cross(axis, ref));
  const w = cross(axis, u);
  /** @type {Vec3[]} */ const ra = [];
  /** @type {Vec3[]} */ const rb = [];
  for (let i = 0; i < sides; i++) {
    const th = (i / sides) * Math.PI * 2;
    const o = add(scale(u, Math.cos(th)), scale(w, Math.sin(th)));
    ra.push(add(a, scale(o, r0)));
    rb.push(add(b, scale(o, r1)));
  }
  /** @type {Tri[]} */
  const out = [];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    out.push(tri(ra[i], ra[j], rb[j], color), tri(ra[i], rb[j], rb[i], color));
    out.push(tri(a, ra[j], ra[i], color), tri(b, rb[i], rb[j], color));
  }
  return orientOutward(out, scale(add(a, b), 0.5));
}

/** Cone standing on y. @param {Vec3} base @param {number} h @param {number} r @param {number} sides @param {Vec3} color */
export function cone(base, h, r, sides, color) {
  const apex = /** @type {Vec3} */ ([base[0], base[1] + h, base[2]]);
  /** @type {Tri[]} */
  const out = [];
  for (let i = 0; i < sides; i++) {
    const t0 = (i / sides) * Math.PI * 2, t1 = ((i + 1) / sides) * Math.PI * 2;
    const p0 = /** @type {Vec3} */ ([base[0] + Math.cos(t0) * r, base[1], base[2] + Math.sin(t0) * r]);
    const p1 = /** @type {Vec3} */ ([base[0] + Math.cos(t1) * r, base[1], base[2] + Math.sin(t1) * r]);
    out.push(tri(p0, p1, apex, color), tri(base, p1, p0, color));
  }
  return orientOutward(out, [base[0], base[1] + h / 3, base[2]]);
}

/** Low-poly ball (about 24 faces at the defaults). @param {Vec3} c @param {number} r @param {Vec3} color @param {number} [segs] */
export function ball(c, r, color, segs = 6) {
  const lat = [Math.PI / 3, (2 * Math.PI) / 3]; // two rings between the poles
  const top = /** @type {Vec3} */ ([c[0], c[1] + r, c[2]]);
  const bot = /** @type {Vec3} */ ([c[0], c[1] - r, c[2]]);
  const ring = lat.map((ph) => Array.from({ length: segs }, (_, i) => {
    const th = (i / segs) * Math.PI * 2;
    return /** @type {Vec3} */ ([c[0] + r * Math.sin(ph) * Math.cos(th), c[1] + r * Math.cos(ph), c[2] + r * Math.sin(ph) * Math.sin(th)]);
  }));
  /** @type {Tri[]} */
  const out = [];
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    out.push(tri(top, ring[0][j], ring[0][i], color), tri(bot, ring[1][i], ring[1][j], color));
    out.push(tri(ring[0][i], ring[0][j], ring[1][j], color), tri(ring[0][i], ring[1][j], ring[1][i], color));
  }
  return orientOutward(out, c);
}

/** One quad as two triangles (corners in order). @param {Vec3} p0 @param {Vec3} p1 @param {Vec3} p2 @param {Vec3} p3 @param {Vec3} color @param {{tex?: string, repeat?: number, doubleSided?: boolean}} [o] */
export function quad(p0, p1, p2, p3, color, o = {}) {
  const k = o.repeat || 1;
  const uv = (/** @type {number[]} */ ...i) => i.map((n) => /** @type {[number,number]} */ ([[0, 0], [k, 0], [k, k], [0, k]][n]));
  const mk = (/** @type {Vec3} */ a, /** @type {Vec3} */ b, /** @type {Vec3} */ c, /** @type {number[]} */ idx) => {
    /** @type {Tri} */
    const t = { a, b, c, color };
    if (o.tex) t.tex = { id: o.tex, uv: uv(...idx) };
    if (o.doubleSided) t.doubleSided = true;
    return t;
  };
  return [mk(p0, p1, p2, [0, 1, 2]), mk(p0, p2, p3, [0, 2, 3])];
}

/**
 * Textured ground plane at y=0 on [x0,x1] x [z0,z1], subdivided so the affine warp stays charming (spec 10.3).
 * Winding faces up. @param {number} x0 @param {number} x1 @param {number} z0 @param {number} z1 @param {number} nx @param {number} nz @param {string} tex @param {Vec3} color @param {number} repeat
 */
export function groundGrid(x0, x1, z0, z1, nx, nz, tex, color, repeat) {
  /** @type {Tri[]} */
  const out = [];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const xa = x0 + ((x1 - x0) * i) / nx, xb = x0 + ((x1 - x0) * (i + 1)) / nx;
      const za = z0 + ((z1 - z0) * j) / nz, zb = z0 + ((z1 - z0) * (j + 1)) / nz;
      const ua = (i / nx) * repeat, ub = ((i + 1) / nx) * repeat, va = (j / nz) * repeat, vb = ((j + 1) / nz) * repeat;
      /** @type {Vec3} */ const p00 = [xa, 0, za], p10 = [xb, 0, za], p11 = [xb, 0, zb], p01 = [xa, 0, zb];
      out.push({ a: p00, b: p01, c: p11, color, tex: { id: tex, uv: [[ua, va], [ua, vb], [ub, vb]] } });
      out.push({ a: p00, b: p11, c: p10, color, tex: { id: tex, uv: [[ua, va], [ub, vb], [ub, va]] } });
    }
  }
  return out;
}

/** A jagged ridge: a strip of triangles from x0 to x1, with heights from `heights`. @param {number} x0 @param {number} x1 @param {number} z @param {number[]} heights @param {Vec3} color */
export function ridge(x0, x1, z, heights, color) {
  const n = heights.length;
  /** @type {Tri[]} */
  const out = [];
  for (let i = 0; i < n - 1; i++) {
    const xa = x0 + ((x1 - x0) * i) / (n - 1), xb = x0 + ((x1 - x0) * (i + 1)) / (n - 1);
    /** @type {Vec3} */ const a = [xa, 0, z], b = [xb, 0, z], c = [xb, heights[i + 1], z], d = [xa, heights[i], z];
    out.push({ a, b, c, color }, { a, b: c, c: d, color });
  }
  return out;
}

/** Translate triangles. @param {Tri[]} tris @param {Vec3} d */
export function translate(tris, d) {
  return tris.map((t) => ({ ...t, a: add(t.a, d), b: add(t.b, d), c: add(t.c, d) }));
}

/** Rotate triangles about the vertical axis through `c`. @param {Tri[]} tris @param {Vec3} c @param {number} a radians */
export function rotateY(tris, c, a) {
  const co = Math.cos(a), si = Math.sin(a);
  const r = (/** @type {Vec3} */ p) => /** @type {Vec3} */ ([c[0] + (p[0] - c[0]) * co + (p[2] - c[2]) * si, p[1], c[2] - (p[0] - c[0]) * si + (p[2] - c[2]) * co]);
  return tris.map((t) => ({ ...t, a: r(t.a), b: r(t.b), c: r(t.c) }));
}

export { hex, len };
