// @ts-check
// Title screen (spec 10.5): the low-poly scene on the arena canvas, the gold logo above, a PS1-style window below.
import { LowResScreen } from '../render/screen.js';
import { buildTitleScenery, renderTitle } from '../render/background.js';
import { LOW_RES, LOGICAL_W, LOGICAL_H } from '../render/canvas.js';
import { loadFacePhoto } from '../render/textures.js';
import { FACE_PHOTOS } from '../data/faces.js';

/** @type {import('./router.js').ScreenFactory} */
export function createTitle(router) {
  const el = document.createElement('div');
  el.className = 'title';
  el.innerHTML = `
    <h1 class="logo">STICK AND POKE</h1>
    <div class="window"><button class="btn" type="button" id="begin">Begin</button></div>`;

  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('arena'));
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const screen = new LowResScreen(LOW_RES.w, LOW_RES.h);
  const heroLayer = new LowResScreen(LOGICAL_W, LOGICAL_H, { clean: true });
  for (const id of FACE_PHOTOS) loadFacePhoto(id);
  const scenery = buildTitleScenery();
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0;
  let start = 0;
  let last = 0;
  /** @param {number} now */
  const frame = (now) => {
    if (!start) start = now;
    // Render at most about 30 times a second: the scene is slow and the software renderer is the heavy part.
    if (now - last >= 33) {
      last = now;
      renderTitle(screen, heroLayer, scenery, (now - start) / 1000, motionQuery.matches);
      screen.present(ctx, LOGICAL_W, LOGICAL_H);
      ctx.drawImage(heroLayer.canvas, 0, 0); // smooth layer on top of the chunky world
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  /** @type {HTMLElement} */ (el.querySelector('#begin')).addEventListener('click', () => router.show('battle'));
  return { el, destroy: () => cancelAnimationFrame(raf) };
}
