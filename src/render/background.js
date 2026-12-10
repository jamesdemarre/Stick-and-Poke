// @ts-check
// Low-poly scenes (spec 10.5). M0b: the title scene. Stage and Hearth scenes come later.
import { makeCamera, projectTriangles, sortBackToFront, hex, DEFAULT_LIGHT, CLEAN_LIGHT, project } from './gfx3d.js';
import { groundGrid, ridge, box, cone, prism, translate } from './meshes.js';
import { createRng, nextFloat } from '../core/rng.js';
import { FIGHTER_LOOK, fighterTriangles } from './fighterDraw.js';
import { STAND } from './poses.js';
import { LOW_RES, LOGICAL_W, LOGICAL_H } from './canvas.js';
import { battleCamera } from './gfx3d.js';

/** @typedef {import('./gfx3d.js').Tri} Tri */
/** @typedef {import('./gfx3d.js').Vec3} Vec3 */

const FOG = { rgb: hex('#c2306e'), near: 14, far: 130, max: 0.88 };
const SKY = /** @type {[number, string][]} */ ([[0, '#1b0f2e'], [0.38, '#5a2470'], [0.62, '#c2306e'], [0.8, '#f0803c'], [1, '#f5c542']]);

/** Build the static title scenery once. @returns {Tri[]} */
export function buildTitleScenery() {
  const rng = createRng('title-scene');
  /** @type {Tri[]} */
  const tris = [];
  tris.push(...groundGrid(-60, 60, -110, 4, 16, 22, 'grass', hex('#ffffff'), 6));
  // distant ridges in Dusk Purple shades
  for (const [z, base, col] of /** @type {[number, number, string][]} */ ([[-105, 16, '#3d1f5c'], [-85, 11, '#4e2a70'], [-65, 7, '#5f3585']])) {
    const heights = Array.from({ length: 14 }, (_, i) => (i % 2 ? base : base * 0.35) + nextFloat(rng) * base * 0.5);
    tris.push(...ridge(-120, 120, z, heights, hex(col)));
  }
  // castle on the right, built from boxes and cones
  const stone = hex('#4a3a6a');
  /** @type {Tri[]} */
  const castle = [
    ...box([0, 4, 0], [12, 8, 5], stone),
    ...box([-7, 6, 0], [3, 12, 3], stone), ...cone([-7, 12, 0], 4, 2.4, 5, hex('#b3202a')),
    ...box([7, 7, 0], [3, 14, 3], stone), ...cone([7, 14, 0], 4.5, 2.4, 5, hex('#b3202a')),
    ...box([0, 10, 0], [4, 5, 4], stone), ...cone([0, 12.5, 0], 5, 3, 5, hex('#b3202a')),
  ];
  tris.push(...translate(castle, [16, 0, -55]));
  // a few pines
  for (let i = 0; i < 14; i++) {
    const x = -50 + nextFloat(rng) * 100, z = -10 - nextFloat(rng) * 70;
    if (Math.abs(x + 2) < 6 && z > -20) continue;
    const h = 3 + nextFloat(rng) * 2.5;
    tris.push(...prism([x, 0, z], [x, h * 0.35, z], 0.18, 0.15, 4, hex('#4a2e22')));
    tris.push(...cone([x, h * 0.25, z], h * 0.8, 1.1, 5, hex('#2d5a3a')));
    tris.push(...cone([x, h * 0.6, z], h * 0.6, 0.8, 5, hex('#3a6e44')));
  }
  // rock outcrop the fighter stands on
  const rock = hex('#6a5a7a');
  tris.push(...box([-2.2, 0.3, 0], [3.2, 0.6, 2.6], rock), ...box([-2.6, 0.75, 0.1], [2.0, 0.3, 1.8], hex('#7a6a8a')));
  tris.push(...box([-4.4, 0.45, -0.6], [1.4, 0.9, 1.4], rock), ...box([-0.6, 0.25, 0.5], [1.2, 0.5, 1.2], rock));
  return tris;
}

/**
 * Render one frame of the title scene. The world goes into the low-res PS1 buffer; the character goes into a separate
 * clean full-resolution layer (smooth edges, soft studio light, no snapping, no dither: style addendum, spec 10.4).
 * @param {import('./screen.js').LowResScreen} screen @param {import('./screen.js').LowResScreen} heroLayer @param {Tri[]} scenery @param {number} t seconds @param {boolean} reduceMotion
 */
export function renderTitle(screen, heroLayer, scenery, t, reduceMotion) {
  const drift = reduceMotion ? 0 : Math.sin(t * 0.25);
  const eye = /** @type {Vec3} */ ([-0.5 + drift * 1.6, 1.9 + drift * 0.15, 7.5]);
  const target = /** @type {Vec3} */ ([4 + drift * 0.8, 3.4, -30]);
  const cam = makeCamera({ eye, target, fovDeg: 48, w: LOW_RES.w, h: LOW_RES.h });
  screen.sky(SKY);
  // Base color under the ground mesh, so the edge of the view never shows sky through the near ground.
  screen.ctx.fillStyle = '#3a5a24';
  screen.ctx.fillRect(0, LOW_RES.h * 0.72, LOW_RES.w, LOW_RES.h);
  // sun billboard low on the horizon, partly hidden by the ridges
  screen.disc(LOW_RES.w * 0.62, LOW_RES.h * 0.5, 62, '#ffd36a');
  screen.disc(LOW_RES.w * 0.62, LOW_RES.h * 0.5, 50, '#fff0a8');
  screen.draw(sortBackToFront(projectTriangles(cam, scenery, { light: DEFAULT_LIGHT, fog: FOG, dim: 0.9 })));
  screen.finish();

  // The character: same camera at full resolution.
  const hiCam = makeCamera({ eye, target, fovDeg: 48, w: LOGICAL_W, h: LOGICAL_H });
  const feet = /** @type {Vec3} */ ([-2.6, 0.9, 0]);
  const fighter = fighterTriangles(FIGHTER_LOOK, STAND, { x: feet[0], y: feet[1], facing: 1, t: reduceMotion ? 0 : t });
  heroLayer.clear();
  const f = project(hiCam, feet);
  if (f) heroLayer.shadow(f.x, f.y, 70, 70 * 0.28);
  heroLayer.draw(sortBackToFront(projectTriangles(hiCam, fighter, { light: CLEAN_LIGHT, snap: false })));
}

/**
 * The Act 1 battle stage (spec 10.5): sky, ridges, pines, a grass field and a 12-cell dirt strip with gold separators.
 * Returned in draw order groups so the coplanar ground layers never z-fight under the painter's sort.
 * @param {number} [width] arena cells
 */
export function buildBattleStage(width = 12) {
  const rng = createRng('stage-act1');
  const ground = groundGrid(-30, width + 30, -60, 14, 14, 16, 'grass', hex('#ffffff'), 8);
  /** @type {Tri[]} */
  const tiles = [];
  for (let c = 0; c < width; c++) {
    const col = c % 2 ? hex('#6b4a34') : hex('#5e4030');
    tiles.push(...groundGrid(c, c + 1, -0.62, 0.62, 1, 2, 'earth', col, 1).map((t) => ({ ...t, a: [t.a[0], 0.02, t.a[2]], b: [t.b[0], 0.02, t.b[2]], c: [t.c[0], 0.02, t.c[2]] })));
  }
  const gold = hex('#f5c542');
  /** @type {Tri[]} */
  const lines = [];
  for (let c = 0; c <= width; c++) {
    lines.push(...[
      { a: [c - 0.025, 0.04, -0.62], b: [c - 0.025, 0.04, 0.62], c: [c + 0.025, 0.04, 0.62], color: gold },
      { a: [c - 0.025, 0.04, -0.62], b: [c + 0.025, 0.04, 0.62], c: [c + 0.025, 0.04, -0.62], color: gold },
    ]);
  }
  /** @type {Tri[]} */
  const rest = [];
  for (const [z, base, col] of /** @type {[number, number, string][]} */ ([[-58, 14, '#3d1f5c'], [-40, 9, '#4e2a70'], [-26, 5, '#5f3585']])) {
    const heights = Array.from({ length: 12 }, (_, i) => (i % 2 ? base : base * 0.35) + nextFloat(rng) * base * 0.5);
    rest.push(...ridge(-40, width + 40, z, heights, hex(col)));
  }
  for (let i = 0; i < 16; i++) {
    const x = -22 + nextFloat(rng) * (width + 44), z = -3 - nextFloat(rng) * 22;
    if (x > -2 && x < width + 2 && z > -6) continue;
    const h = 2.5 + nextFloat(rng) * 2.5;
    rest.push(...prism([x, 0, z], [x, h * 0.35, z], 0.18, 0.15, 4, hex('#4a2e22')));
    rest.push(...cone([x, h * 0.25, z], h * 0.8, 1.1, 5, hex('#2d5a3a')), ...cone([x, h * 0.6, z], h * 0.6, 0.8, 5, hex('#3a6e44')));
  }
  rest.push(...box([-1.6, 0.4, -2.4], [1.6, 0.8, 1.2], hex('#6a5a7a')), ...box([width + 1.4, 0.3, -2.0], [1.4, 0.6, 1.4], hex('#6a5a7a')));
  return { ground, tiles, lines, rest };
}

/** Render the battle stage once into its low-res buffer. @param {import('./screen.js').LowResScreen} screen @param {ReturnType<typeof buildBattleStage>} st */
export function renderBattleWorld(screen, st) {
  const cam = battleCamera(LOW_RES.w, LOW_RES.h);
  const fog = { rgb: hex('#c2306e'), near: 16, far: 90, max: 0.8 };
  const env = { light: DEFAULT_LIGHT, fog, dim: 0.78 };
  screen.sky(SKY);
  screen.ctx.fillStyle = '#3a5a24';
  screen.ctx.fillRect(0, LOW_RES.h * 0.6, LOW_RES.w, LOW_RES.h);
  screen.disc(LOW_RES.w * 0.78, LOW_RES.h * 0.36, 40, '#ffd36a');
  screen.disc(LOW_RES.w * 0.78, LOW_RES.h * 0.36, 32, '#fff0a8');
  screen.draw(sortBackToFront(projectTriangles(cam, st.rest, env)));
  screen.draw(sortBackToFront(projectTriangles(cam, st.ground, env)));
  screen.draw(projectTriangles(cam, st.tiles, { ...env, fog: undefined, dim: 0.9 }));
  screen.draw(projectTriangles(cam, st.lines, { light: DEFAULT_LIGHT, dim: 0.9 }));
  screen.finish();
}
