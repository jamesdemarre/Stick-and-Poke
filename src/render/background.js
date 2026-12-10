// @ts-check
// Low-poly scenes (spec 10.5). M0b: the title scene. Stage and Hearth scenes come later.
import { makeCamera, projectTriangles, sortBackToFront, hex, DEFAULT_LIGHT, CLEAN_LIGHT, project } from './gfx3d.js';
import { groundGrid, ridge, box, cone, prism, translate } from './meshes.js';

/** Tilt a mesh a little around the z axis (for the leaning tower). @param {Tri[]} tris */
const rotateTilt = (tris) => tris.map((t) => ({ ...t, a: tilt(t.a), b: tilt(t.b), c: tilt(t.c) }));
/** @param {Vec3} p @returns {Vec3} */
const tilt = (p) => [p[0] + p[1] * 0.12, p[1], p[2]];
import { createRng, nextFloat } from '../core/rng.js';
import { FIGHTER_LOOK, fighterTriangles } from './fighterDraw.js';
import { STAND } from './poses.js';
import { LOW_RES, LOGICAL_W, LOGICAL_H } from './canvas.js';
import { battleCamera } from './gfx3d.js';

/** @typedef {import('./gfx3d.js').Tri} Tri */
/** @typedef {import('./gfx3d.js').Vec3} Vec3 */

const FOG = { rgb: hex('#c2306e'), near: 14, far: 130, max: 0.88 };
const SKY = /** @type {[number, string][]} */ ([[0, '#1b0f2e'], [0.38, '#5a2470'], [0.62, '#c2306e'], [0.8, '#f0803c'], [1, '#f5c542']]);

/** Per-act look of the battle stage (spec 10.5): sky, fog, ground tint, ridge colors, dressing and the sun or moon. */
const THEMES = {
  act1: { sky: SKY, fog: '#c2306e', ground: '#ffffff', base: '#3a5a24', ridges: ['#3d1f5c', '#4e2a70', '#5f3585'], disc: ['#ffd36a', '#fff0a8'], dressing: 'pines' },
  act2: { sky: /** @type {[number, string][]} */ ([[0, '#14102a'], [0.4, '#2c2a5a'], [0.65, '#4a4a7a'], [0.85, '#6a8a7a'], [1, '#8ab08a']]), fog: '#5a7a7a', ground: '#8aa88a', base: '#2a3a30', ridges: ['#2a2848', '#34385a', '#46486a'], disc: ['#9ae890', '#d8ffd0'], dressing: 'swamp' },
  act3: { sky: /** @type {[number, string][]} */ ([[0, '#2a0a10'], [0.4, '#6a1418'], [0.65, '#b03020'], [0.85, '#e86a2a'], [1, '#f5a040']]), fog: '#b03a20', ground: '#7a6a6a', base: '#3a2a2a', ridges: ['#3a1418', '#4a1c1c', '#5a2824'], disc: ['#ff8a3a', '#ffd070'], dressing: 'volcano' },
};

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
export function buildBattleStage(width = 12, stageId = 'act1') {
  const theme = /** @type {any} */ (THEMES)[stageId] || THEMES.act1;
  const rng = createRng(`stage-${stageId}`);
  const ground = groundGrid(-30, width + 30, -60, 14, 14, 16, 'grass', hex(theme.ground), 8);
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
  for (const [z, base, col] of /** @type {[number, number, string][]} */ ([[-58, 14, theme.ridges[0]], [-40, 9, theme.ridges[1]], [-26, 5, theme.ridges[2]]])) {
    const heights = Array.from({ length: 12 }, (_, i) => (i % 2 ? base : base * 0.35) + nextFloat(rng) * base * 0.5);
    rest.push(...ridge(-40, width + 40, z, heights, hex(col)));
  }
  for (let i = 0; i < 16; i++) {
    const x = -22 + nextFloat(rng) * (width + 44), z = -3 - nextFloat(rng) * 22;
    if (x > -2 && x < width + 2 && z > -6) continue;
    const h = 2.5 + nextFloat(rng) * 2.5;
    if (theme.dressing === 'swamp') {
      // dead trees: a bare trunk with two crooked branches
      rest.push(...prism([x, 0, z], [x, h * 0.9, z], 0.2, 0.1, 4, hex('#3a3040')), ...prism([x, h * 0.55, z], [x + 0.9, h * 0.95, z], 0.1, 0.05, 3, hex('#3a3040')), ...prism([x, h * 0.7, z], [x - 0.8, h * 1.05, z], 0.1, 0.05, 3, hex('#3a3040')));
    } else if (theme.dressing === 'volcano') {
      // charred rock spires
      rest.push(...cone([x, 0, z], h * 0.9, 0.9, 4, hex('#2a2026')), ...box([x + 0.8, 0.25, z + 0.4], [0.6, 0.5, 0.6], hex('#3a2a2a')));
    } else {
      rest.push(...prism([x, 0, z], [x, h * 0.35, z], 0.18, 0.15, 4, hex('#4a2e22')));
      rest.push(...cone([x, h * 0.25, z], h * 0.8, 1.1, 5, hex('#2d5a3a')), ...cone([x, h * 0.6, z], h * 0.6, 0.8, 5, hex('#3a6e44')));
    }
  }
  if (theme.dressing === 'swamp') {
    // a leaning ruined tower in the fog
    rest.push(...translate(rotateTilt(box([0, 4, 0], [2.4, 8, 2.4], hex('#3a4a4a'))), [width * 0.8, 0, -16]), ...box([width * 0.8 + 1.4, 7.2, -16], [1.0, 1.0, 1.0], hex('#3a4a4a')));
  } else if (theme.dressing === 'volcano') {
    // the volcano cone with a glowing crater, and a dark castle of boxes and cones
    rest.push(...cone([width * 0.25, 0, -34], 20, 14, 8, hex('#2a1a1e')), ...cone([width * 0.25, 18.5, -34], 2.5, 3.2, 8, hex('#ff6a1a')));
    rest.push(...box([width * 0.82, 4, -26], [7, 8, 3], hex('#2a2230')), ...cone([width * 0.82 - 2.6, 8, -26], 4, 1.8, 5, hex('#5a1a1a')), ...cone([width * 0.82 + 2.6, 8, -26], 4, 1.8, 5, hex('#5a1a1a')));
  }
  rest.push(...box([-1.6, 0.4, -2.4], [1.6, 0.8, 1.2], hex('#6a5a7a')), ...box([width + 1.4, 0.3, -2.0], [1.4, 0.6, 1.4], hex('#6a5a7a')));
  return { ground, tiles, lines, rest };
}

/** Render the battle stage once into its low-res buffer. @param {import('./screen.js').LowResScreen} screen @param {ReturnType<typeof buildBattleStage>} st */
export function renderBattleWorld(screen, st, stageId = 'act1') {
  const theme = /** @type {any} */ (THEMES)[stageId] || THEMES.act1;
  const cam = battleCamera(LOW_RES.w, LOW_RES.h);
  const fog = { rgb: hex(theme.fog), near: 16, far: 90, max: 0.8 };
  const env = { light: DEFAULT_LIGHT, fog, dim: 0.78 };
  screen.sky(theme.sky);
  screen.ctx.fillStyle = theme.base;
  screen.ctx.fillRect(0, LOW_RES.h * 0.6, LOW_RES.w, LOW_RES.h);
  screen.disc(LOW_RES.w * 0.78, LOW_RES.h * 0.36, 40, theme.disc[0]);
  screen.disc(LOW_RES.w * 0.78, LOW_RES.h * 0.36, 32, theme.disc[1]);
  screen.draw(sortBackToFront(projectTriangles(cam, st.rest, env)));
  screen.draw(sortBackToFront(projectTriangles(cam, st.ground, env)));
  screen.draw(projectTriangles(cam, st.tiles, { ...env, fog: undefined, dim: 0.9 }));
  screen.draw(projectTriangles(cam, st.lines, { light: DEFAULT_LIGHT, dim: 0.9 }));
  screen.finish();
}
