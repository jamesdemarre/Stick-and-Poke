// @ts-check
// The Hearth scene (spec 10.5): a low-poly mountain stronghold in side view. Each building is a small group of meshes;
// its clickable area is the screen rectangle of its projected meshes, computed here and not typed in by hand.
import { makeCamera, projectTriangles, sortBackToFront, hex, DEFAULT_LIGHT, project } from './gfx3d.js';
import { groundGrid, ridge, box, cone, prism, ball, translate } from './meshes.js';
import { createRng, nextFloat } from '../core/rng.js';
import { LOW_RES, LOGICAL_W, LOGICAL_H } from './canvas.js';

/** @typedef {import('./gfx3d.js').Tri} Tri */
/** @typedef {import('./gfx3d.js').Vec3} Vec3 */

const FOG = { rgb: hex('#c2306e'), near: 22, far: 140, max: 0.8 };
const SKY = /** @type {[number, string][]} */ ([[0, '#1b0f2e'], [0.4, '#4a2060'], [0.65, '#a02a70'], [0.85, '#e8703c'], [1, '#f5b542']]);
const EYE = /** @type {Vec3} */ ([0, 3.4, 15]);
const TARGET = /** @type {Vec3} */ ([0, 2.5, 0]);
export const BUILDING_ORDER = ['yard', 'smith', 'table', 'shrine', 'quartermaster', 'chronicle'];
const XS = [-9.2, -5.5, -1.85, 1.85, 5.5, 9.2];

/** @param {string} id @returns {Tri[]} meshes centred on x = 0, standing on y = 0 */
function buildingMesh(id) {
  const wood = hex('#6a4a2a'), stone = hex('#5a4a72'), roof = hex('#b3202a'), gold = hex('#f0c040'), cloth = hex('#2f8f8a');
  switch (id) {
    case 'yard': // fenced yard with a training post
      return [...box([0, 0.15, 0], [3.2, 0.3, 2.6], hex('#7a6040')), ...box([-1.5, 0.7, 0], [0.18, 1.2, 2.6], wood), ...box([1.5, 0.7, 0], [0.18, 1.2, 2.6], wood),
        ...box([0, 0.9, -1.3], [3.2, 0.18, 0.18], wood), ...prism([0, 0.3, 0], [0, 2.2, 0], 0.22, 0.2, 5, wood), ...box([0, 1.7, 0], [1.2, 0.18, 0.18], wood), ...ball([0, 2.4, 0], 0.3, hex('#c9a35a'))];
    case 'smith': // forge hut with a chimney
      return [...box([0, 1.0, 0], [3, 2, 2.4], stone), ...cone([0, 2, 0], 1.4, 2.4, 4, roof), ...box([1.0, 2.6, 0.3], [0.5, 1.6, 0.5], hex('#3a2a4a')), ...box([-1.7, 0.45, 1.5], [1.0, 0.5, 0.6], hex('#2a2a38')), ...ball([0.6, 1.0, 1.25], 0.25, hex('#ff7a2a'))];
    case 'table': // round map table under a banner
      return [...prism([0, 0, 0], [0, 0.95, 0], 1.5, 1.5, 8, wood), ...prism([0, 0.95, 0], [0, 1.05, 0], 1.7, 1.7, 8, hex('#d8c08a')), ...prism([-1.7, 0, -1], [-1.7, 3.2, -1], 0.1, 0.1, 4, wood), ...box([-1.7, 2.6, -1], [1.0, 1.1, 0.06], cloth), ...box([1.2, 0.3, 0.9], [0.6, 0.6, 0.6], wood)];
    case 'shrine': // stone shrine with three masks
      return [...box([0, 0.4, 0], [3, 0.8, 2], stone), ...box([0, 1.6, -0.6], [2.6, 1.6, 0.4], stone), ...cone([0, 2.4, -0.6], 1.2, 1.8, 4, roof),
        ...ball([-0.8, 1.7, -0.3], 0.34, hex('#e8e0c8')), ...ball([0, 1.7, -0.3], 0.34, hex('#e8e0c8')), ...ball([0.8, 1.7, -0.3], 0.34, hex('#e8e0c8')), ...box([0, 0.95, 0.3], [0.5, 0.3, 0.5], gold)];
    case 'quartermaster': // stall with crates and a striped awning
      return [...box([0, 0.55, 0], [3, 1.1, 1.6], wood), ...box([-1.4, 1.5, 0], [0.14, 2.0, 0.14], wood), ...box([1.4, 1.5, 0], [0.14, 2.0, 0.14], wood), ...box([0, 2.5, 0.2], [3.2, 0.14, 2], roof),
        ...box([-1.9, 0.4, 1.2], [0.8, 0.8, 0.8], hex('#8a6a3a')), ...box([1.9, 0.3, 1.3], [0.6, 0.6, 0.6], hex('#8a6a3a')), ...box([0.8, 1.25, 0.3], [0.5, 0.3, 0.4], gold)];
    default: // chronicle: a tall hall with a spire and a book
      return [...box([0, 1.4, 0], [2.6, 2.8, 2.2], stone), ...cone([0, 2.8, 0], 2.6, 2.0, 4, hex('#3a5a8a')), ...box([0, 0.9, 1.15], [0.9, 1.5, 0.1], hex('#2a1a3a')), ...box([1.5, 0.35, 1.4], [0.5, 0.14, 0.7], hex('#a01820'))];
  }
}

/** The whole static scene, plus each building's triangles (for hit boxes). */
export function buildHearth() {
  const rng = createRng('hearth');
  /** @type {Tri[]} */
  const tris = [];
  tris.push(...groundGrid(-60, 60, -60, 8, 14, 18, 'grass', hex('#ffffff'), 6));
  for (const [z, base, col] of /** @type {[number, number, string][]} */ ([[-58, 22, '#3d1f5c'], [-45, 15, '#4e2a70'], [-32, 9, '#5f3585']])) {
    const heights = Array.from({ length: 14 }, (_, i) => (i % 2 ? base : base * 0.35) + nextFloat(rng) * base * 0.5);
    tris.push(...ridge(-90, 90, z, heights, hex(col)));
  }
  // the stronghold wall behind the buildings
  const wall = hex('#4a3a6a');
  tris.push(...box([0, 1.8, -7], [30, 3.6, 1.2], wall));
  for (let i = -7; i <= 7; i++) tris.push(...box([i * 2, 3.9, -7], [1, 0.8, 1.2], wall));
  tris.push(...box([-15, 3, -7], [3, 6, 3], wall), ...cone([-15, 6, -7], 3, 2.2, 5, hex('#b3202a')), ...box([15, 3, -7], [3, 6, 3], wall), ...cone([15, 6, -7], 3, 2.2, 5, hex('#b3202a')));
  for (let i = 0; i < 10; i++) {
    const x = -28 + nextFloat(rng) * 56, z = -12 - nextFloat(rng) * 20, h = 3 + nextFloat(rng) * 2;
    tris.push(...prism([x, 0, z], [x, h * 0.35, z], 0.18, 0.15, 4, hex('#4a2e22')), ...cone([x, h * 0.25, z], h * 0.8, 1.1, 5, hex('#2d5a3a')));
  }
  /** @type {Record<string, Tri[]>} */
  const buildings = {};
  BUILDING_ORDER.forEach((id, i) => { buildings[id] = translate(buildingMesh(id), [XS[i], 0, 0]); tris.push(...buildings[id]); });
  return { tris, buildings };
}

/** Draw the scene once. @param {import('./screen.js').LowResScreen} screen @param {ReturnType<typeof buildHearth>} scene */
export function renderHearth(screen, scene) {
  const cam = makeCamera({ eye: EYE, target: TARGET, fovDeg: 50, w: LOW_RES.w, h: LOW_RES.h });
  screen.sky(SKY);
  screen.ctx.fillStyle = '#3a5a24';
  screen.ctx.fillRect(0, LOW_RES.h * 0.72, LOW_RES.w, LOW_RES.h);
  screen.disc(LOW_RES.w * 0.5, LOW_RES.h * 0.52, 60, '#ffd36a');
  screen.draw(sortBackToFront(projectTriangles(cam, scene.tris, { light: DEFAULT_LIGHT, fog: FOG, dim: 0.95 })));
  screen.finish();
}

/**
 * Clickable rectangles, as fractions of the screen (0..1), from each building's projected triangles.
 * @param {ReturnType<typeof buildHearth>} scene @returns {Record<string, {x: number, y: number, w: number, h: number}>}
 */
export function hitBoxes(scene) {
  const cam = makeCamera({ eye: EYE, target: TARGET, fovDeg: 50, w: LOGICAL_W, h: LOGICAL_H });
  /** @type {Record<string, {x: number, y: number, w: number, h: number}>} */
  const out = {};
  for (const id of BUILDING_ORDER) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const t of scene.buildings[id]) for (const v of [t.a, t.b, t.c]) {
      const p = project(cam, v);
      if (!p) continue;
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    out[id] = { x: x0 / LOGICAL_W, y: y0 / LOGICAL_H, w: (x1 - x0) / LOGICAL_W, h: (y1 - y0) / LOGICAL_H };
  }
  return out;
}
