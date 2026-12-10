// @ts-check
// Low-poly scenes (spec 10.5). M0b: the title scene. Stage and Hearth scenes come later.
import { makeCamera, projectTriangles, sortBackToFront, hex, DEFAULT_LIGHT } from './gfx3d.js';
import { groundGrid, ridge, box, cone, prism, translate } from './meshes.js';
import { createRng, nextFloat } from '../core/rng.js';
import { FIGHTER_LOOK, fighterTriangles } from './fighterDraw.js';
import { idlePose } from './poses.js';
import { LOW_RES } from './canvas.js';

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
 * Render one frame of the title scene into a LowResScreen.
 * @param {import('./screen.js').LowResScreen} screen @param {Tri[]} scenery @param {number} t seconds @param {boolean} reduceMotion
 */
export function renderTitle(screen, scenery, t, reduceMotion) {
  const drift = reduceMotion ? 0 : Math.sin(t * 0.25);
  const cam = makeCamera({ eye: [-0.5 + drift * 1.6, 1.9 + drift * 0.15, 7.5], target: [4 + drift * 0.8, 3.4, -30], fovDeg: 48, w: LOW_RES.w, h: LOW_RES.h });
  screen.sky(SKY);
  // Base color under the ground mesh, so the edge of the view never shows sky through the near ground.
  screen.ctx.fillStyle = '#3a5a24';
  screen.ctx.fillRect(0, LOW_RES.h * 0.72, LOW_RES.w, LOW_RES.h);
  // sun billboard low on the horizon, partly hidden by the ridges
  screen.disc(LOW_RES.w * 0.62, LOW_RES.h * 0.5, 62, '#ffd36a');
  screen.disc(LOW_RES.w * 0.62, LOW_RES.h * 0.5, 50, '#fff0a8');
  const fighter = fighterTriangles(FIGHTER_LOOK, idlePose(reduceMotion ? 0 : t), { x: -2.6, y: 0.9, facing: 1, t: reduceMotion ? 0 : t });
  const env = { light: DEFAULT_LIGHT, fog: FOG, dim: 1 };
  const world = projectTriangles(cam, scenery, { ...env, dim: 0.9 });
  const hero = projectTriangles(cam, fighter, { light: DEFAULT_LIGHT, fog: { ...FOG, max: 0.3 }, dim: 1.15 });
  screen.draw(sortBackToFront([...world, ...hero]));
  screen.finish();
}
