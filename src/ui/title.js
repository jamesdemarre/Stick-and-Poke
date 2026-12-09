// @ts-check
/**
 * Title screen: the painted title image (or a code-drawn sunset if it is missing),
 * the "STICK AND POKE" logo as styled text in the empty upper third, and a Begin button.
 * See docs/GAME_SPEC.md, Section 10.5, 10.6 and M0.
 */

import { getImage } from '../render/assets.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT, PALETTE } from '../render/canvas.js';

/**
 * Draws the code fallback: a gradient sunset with a pale sun and two mountain ridges.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 */
export function drawSunsetFallback(ctx, w, h) {
  const horizon = h * 0.72;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, PALETTE.nightViolet);
  sky.addColorStop(0.35, PALETTE.duskPurple);
  sky.addColorStop(0.7, PALETTE.sunsetMagenta);
  sky.addColorStop(1, PALETTE.emberOrange);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Sun, sitting on the horizon.
  const sunX = w * 0.62;
  const sunR = h * 0.14;
  const glow = ctx.createRadialGradient(sunX, horizon, sunR * 0.5, sunX, horizon, sunR * 3);
  glow.addColorStop(0, 'rgba(245, 197, 66, 0.55)');
  glow.addColorStop(1, 'rgba(245, 197, 66, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, horizon);
  ctx.fillStyle = '#f9dc8a';
  ctx.beginPath();
  ctx.arc(sunX, horizon, sunR, Math.PI, 0);
  ctx.fill();

  // Two mountain ridges (fixed shapes, no randomness needed here).
  /** @param {string} color @param {number[]} peaks @param {number} base */
  const ridge = (color, peaks, base) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, base);
    peaks.forEach((p, i) => ctx.lineTo(((i + 1) / (peaks.length + 1)) * w, base - p * h));
    ctx.lineTo(w, base);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };
  ridge(PALETTE.duskPurple, [0.12, 0.2, 0.08, 0.17, 0.1, 0.22, 0.09], horizon + h * 0.02);
  ridge(PALETTE.nightViolet, [0.06, 0.1, 0.04, 0.12, 0.05, 0.08], h * 0.88);
}

/** @type {import('./router.js').Screen} */
export function titleScreen(root) {
  const screen = document.createElement('section');
  screen.className = 'screen title-screen';

  const backdrop = document.createElement('canvas');
  backdrop.className = 'title-backdrop';
  backdrop.width = LOGICAL_WIDTH * 2;
  backdrop.height = LOGICAL_HEIGHT * 2;
  const ctx = backdrop.getContext('2d');
  const img = getImage('title');
  if (ctx) {
    if (img) {
      ctx.drawImage(img, 0, 0, backdrop.width, backdrop.height);
      backdrop.dataset.source = 'image';
    } else {
      drawSunsetFallback(ctx, backdrop.width, backdrop.height);
      backdrop.dataset.source = 'fallback';
    }
  }
  backdrop.setAttribute('aria-hidden', 'true');

  const logo = document.createElement('h1');
  logo.className = 'logo';
  logo.textContent = 'STICK AND POKE';

  const begin = document.createElement('button');
  begin.type = 'button';
  begin.className = 'plaque';
  begin.textContent = 'Begin';
  // Does nothing yet: the main menu arrives in a later milestone.
  begin.addEventListener('click', () => {});

  const actions = document.createElement('div');
  actions.className = 'title-actions';
  actions.append(begin);

  screen.append(backdrop, logo, actions);
  root.append(screen);
  begin.focus({ preventScroll: true });
}
