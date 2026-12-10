// @ts-check
// Pure 3D math for the PS1-style software renderer (spec 10.3): vectors, camera, projection, vertex snapping,
// painter's sort, flat lighting, fog, affine texture matrices, 15-bit color with 4x4 ordered dither.
// No DOM access: Node tests import this file directly.

/** @typedef {[number, number, number]} Vec3 */
/** @typedef {{ a: Vec3, b: Vec3, c: Vec3, color: Vec3, tex?: { id: string, uv: [number,number][] }, doubleSided?: boolean }} Tri */
/** @typedef {{ p: {x:number,y:number}[], depth: number, rgb: Vec3, tex?: { id: string, uv: [number,number][], lum: number, fogT: number, fogRgb: Vec3 } }} ScreenTri */
/** @typedef {{ eye: Vec3, f: Vec3, r: Vec3, u: Vec3, focal: number, w: number, h: number }} Camera */

export const sub = (/** @type {Vec3} */ a, /** @type {Vec3} */ b) => /** @type {Vec3} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
export const add = (/** @type {Vec3} */ a, /** @type {Vec3} */ b) => /** @type {Vec3} */ ([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
export const scale = (/** @type {Vec3} */ a, /** @type {number} */ s) => /** @type {Vec3} */ ([a[0] * s, a[1] * s, a[2] * s]);
export const dot = (/** @type {Vec3} */ a, /** @type {Vec3} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (/** @type {Vec3} */ a, /** @type {Vec3} */ b) => /** @type {Vec3} */ ([
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
export const len = (/** @type {Vec3} */ a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (/** @type {Vec3} */ a) => { const l = len(a) || 1; return scale(a, 1 / l); };
export const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
export const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));

/** '#rrggbb' to [r,g,b]. @param {string} hex @returns {Vec3} */
export function hex(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Camera looking from `eye` toward `target`. World: x right, y up, camera on the +z side looking toward -z.
 * @param {{eye: Vec3, target: Vec3, fovDeg: number, w: number, h: number}} o @returns {Camera}
 */
export function makeCamera({ eye, target, fovDeg, w, h }) {
  const f = norm(sub(target, eye));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const focal = (h / 2) / Math.tan((fovDeg * Math.PI) / 360);
  return { eye, f, r, u, focal, w, h };
}

/** The fixed side camera for battles (spec 10.3): about 8 degrees down, about 40 degree field of view. */
export function battleCamera(w = 480, h = 270) {
  const target = /** @type {Vec3} */ ([6, -0.6, 0]);
  const dist = 10.6;
  const pitch = (8 * Math.PI) / 180;
  const eye = /** @type {Vec3} */ ([6, -0.6 + Math.sin(pitch) * dist, Math.cos(pitch) * dist]);
  return makeCamera({ eye, target, fovDeg: 40, w, h });
}

/** Project a world point to low-res pixels (unsnapped). Null when behind the camera. @param {Camera} cam @param {Vec3} p */
export function project(cam, p) {
  const d = sub(p, cam.eye);
  const z = dot(d, cam.f);
  if (z <= 0.05) return null;
  return { x: cam.w / 2 + (dot(d, cam.r) / z) * cam.focal, y: cam.h / 2 - (dot(d, cam.u) / z) * cam.focal, z };
}

/** Vertex snapping: whole low-res pixels (spec 10.3). @param {number} v */
export const snap = (v) => Math.round(v);

/**
 * Screen quad of one ground cell, in LOGICAL (960x540) coordinates, so the crisp overlay lines up with the world.
 * Cell i spans world x in [i, i+1] and z in [-depth, +depth] around the fighting line.
 * @param {Camera} cam @param {number} cell @param {number} [depth] @param {number} [logicalW]
 */
export function projectCell(cam, cell, depth = 0.6, logicalW = 960) {
  const k = logicalW / cam.w;
  /** @type {Vec3[]} */
  const corners = [[cell, 0, -depth], [cell + 1, 0, -depth], [cell + 1, 0, depth], [cell, 0, depth]];
  const quad = corners.map((c) => {
    const p = /** @type {{x:number,y:number}} */ (project(cam, c));
    return { x: p.x * k, y: p.y * k };
  });
  const mid = /** @type {{x:number,y:number}} */ (project(cam, [cell + 0.5, 0, 0]));
  return { quad, center: { x: mid.x * k, y: mid.y * k } };
}

/** Painter's algorithm: far triangles first. Stable. @template {{depth:number}} T @param {T[]} tris */
export function sortBackToFront(tris) {
  return tris.map((t, i) => ({ t, i })).sort((p, q) => q.t.depth - p.t.depth || p.i - q.i).map((p) => p.t);
}

/**
 * @typedef {{ dir: Vec3, key: Vec3, ambient: Vec3, rimDir: Vec3, rim: Vec3 }} Light
 * @typedef {{ rgb: Vec3, near: number, far: number, max: number }} Fog
 */

/** Spec 10.3 lighting: one key light (ember), one ambient (dusk), one rim from behind the camera. @type {Light} */
export const DEFAULT_LIGHT = {
  dir: norm([-0.5, 0.8, 0.6]),
  key: [1.0, 0.62, 0.35],
  ambient: [0.34, 0.24, 0.46],
  rimDir: norm([0.3, 0.2, 1]),
  rim: [0.16, 0.2, 0.28],
};

/** Soft, even studio lighting for characters (style addendum, spec 10.4): high ambient, gentle key, no rim. @type {Light} */
export const CLEAN_LIGHT = {
  dir: norm([-0.3, 0.7, 0.8]),
  key: [0.34, 0.32, 0.3],
  ambient: [0.66, 0.64, 0.66],
  rimDir: [0, 0, 1],
  rim: [0, 0, 0],
};

/** Mix a color toward the fog color. @param {Vec3} rgb @param {number} depth @param {Fog|undefined} fog */
export function fogMix(rgb, depth, fog) {
  if (!fog) return rgb;
  const t = fogAmount(depth, fog);
  return [lerp(rgb[0], fog.rgb[0], t), lerp(rgb[1], fog.rgb[1], t), lerp(rgb[2], fog.rgb[2], t)];
}
/** @param {number} depth @param {Fog} fog */
export const fogAmount = (depth, fog) => clamp((depth - fog.near) / (fog.far - fog.near), 0, 1) * fog.max;

/**
 * World triangles to screen triangles: cull, flat-shade, fog, project, snap.
 * @param {Camera} cam @param {Tri[]} tris @param {{light?: Light, fog?: Fog, dim?: number, snap?: boolean}} [env]
 * @returns {ScreenTri[]}
 */
export function projectTriangles(cam, tris, env = {}) {
  const light = env.light || DEFAULT_LIGHT;
  const out = [];
  for (const t of tris) {
    let n = norm(cross(sub(t.b, t.a), sub(t.c, t.a)));
    const cen = scale(add(add(t.a, t.b), t.c), 1 / 3);
    const toEye = sub(cam.eye, cen);
    const facing = dot(n, toEye);
    if (facing <= 0) {
      if (!t.doubleSided) continue;
      n = scale(n, -1);
    }
    const pa = project(cam, t.a), pb = project(cam, t.b), pc = project(cam, t.c);
    if (!pa || !pb || !pc) continue;
    const p = [pa, pb, pc].map((q) => (env.snap === false ? { x: q.x, y: q.y } : { x: snap(q.x), y: snap(q.y) }));
    const area = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[2].x - p[0].x) * (p[1].y - p[0].y);
    if (Math.abs(area) < 1e-6) continue;
    const depth = (pa.z + pb.z + pc.z) / 3;
    const ndl = Math.max(0, dot(n, light.dir));
    const ndr = Math.max(0, dot(n, light.rimDir));
    const lit = [0, 1, 2].map((i) => light.ambient[i] + light.key[i] * ndl + light.rim[i] * ndr);
    const dim = env.dim === undefined ? 1 : env.dim;
    const shaded = /** @type {Vec3} */ ([0, 1, 2].map((i) => clamp(t.color[i] * lit[i] * dim, 0, 255)));
    if (t.tex) {
      const lum = clamp((lit[0] + lit[1] + lit[2]) / 3 * dim, 0, 1);
      const fogT = env.fog ? fogAmount(depth, env.fog) : 0;
      out.push({ p, depth, rgb: shaded, tex: { id: t.tex.id, uv: t.tex.uv, lum, fogT, fogRgb: env.fog ? env.fog.rgb : [0, 0, 0] } });
    } else {
      out.push({ p, depth, rgb: fogMix(shaded, depth, env.fog) });
    }
  }
  return out;
}

/**
 * Affine matrix [a,b,c,d,e,f] for ctx.setTransform mapping texture pixels onto a screen triangle.
 * Affine (not perspective-correct) on purpose: this is the PS1 texture warp.
 * @param {{x:number,y:number}[]} p @param {[number,number][]} uv @param {number} tw @param {number} th
 */
export function affineFromTri(p, uv, tw, th) {
  const t = uv.map(([u, v]) => ({ x: u * tw, y: v * th }));
  const det = (t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[2].x - t[0].x) * (t[1].y - t[0].y);
  const dx1 = p[1].x - p[0].x, dx2 = p[2].x - p[0].x, dy1 = p[1].y - p[0].y, dy2 = p[2].y - p[0].y;
  const a = (dx1 * (t[2].y - t[0].y) - dx2 * (t[1].y - t[0].y)) / det;
  const c = (dx2 * (t[1].x - t[0].x) - dx1 * (t[2].x - t[0].x)) / det;
  const b = (dy1 * (t[2].y - t[0].y) - dy2 * (t[1].y - t[0].y)) / det;
  const d = (dy2 * (t[1].x - t[0].x) - dy1 * (t[2].x - t[0].x)) / det;
  const e = p[0].x - a * t[0].x - c * t[0].y;
  const f = p[0].y - b * t[0].x - d * t[0].y;
  return [a, b, c, d, e, f];
}

/** 4x4 Bayer matrix, values 0..15. */
export const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/**
 * Quantize one pixel to 5 bits per channel with the 4x4 ordered dither. Deterministic.
 * @param {number} r @param {number} g @param {number} b @param {number} x @param {number} y @returns {Vec3}
 */
export function quantize15(r, g, b, x, y) {
  const d = (BAYER4[y & 3][x & 3] / 16 - 0.5) * 8; // one 5-bit step is 8 levels wide
  const q = (/** @type {number} */ v) => {
    const k = clamp(Math.round(v + d), 0, 255) >> 3;
    return (k << 3) | (k >> 2);
  };
  return [q(r), q(g), q(b)];
}

/** Quantize a whole RGBA frame in place. @param {Uint8ClampedArray} data @param {number} w @param {number} h */
export function ditherFrame(data, w, h) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const q = quantize15(data[i], data[i + 1], data[i + 2], x, y);
      data[i] = q[0]; data[i + 1] = q[1]; data[i + 2] = q[2];
    }
  }
}
