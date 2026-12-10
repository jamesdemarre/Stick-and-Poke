// @ts-check
// Small textures painted by code at boot (spec 10.3). The pixel painting is pure (Node-testable) and uses the
// seeded RNG with a fixed seed per texture, so it is identical on every load. getTexture() is browser-only.
import { createRng, nextInt } from '../core/rng.js';
import { hex } from './gfx3d.js';

/** @typedef {{ w: number, h: number, data: Uint8ClampedArray }} TexData */

export const TEXTURE_IDS = ['grass', 'earth', 'stone', 'wood', 'cloth', 'metal'];

/** @type {Record<string, { size: number, base: string, shades: string[] }>} */
const SPEC = {
  grass: { size: 32, base: '#4a6e2c', shades: ['#5f8a3a', '#3a5a24', '#6f9a44'] },
  earth: { size: 32, base: '#5a3a2a', shades: ['#6a4632', '#4a2e22', '#7a5238'] },
  stone: { size: 32, base: '#5c5470', shades: ['#6c6482', '#4a4260', '#7a7290'] },
  wood: { size: 16, base: '#6b4423', shades: ['#7a5230', '#5a3818', '#86603a'] },
  cloth: { size: 16, base: '#8a2a4a', shades: ['#9a3a5a', '#7a2040', '#a84a68'] },
  metal: { size: 16, base: '#8a8ea0', shades: ['#a0a4b8', '#70748a', '#b8bccc'] },
};

/** Paint a texture into raw RGBA pixels. @param {string} id @returns {TexData} */
export function paintTexture(id) {
  const s = SPEC[id];
  if (!s) throw new Error(`Unknown texture: ${id}`);
  const rng = createRng(`texture:${id}`);
  const base = hex(s.base);
  const shades = s.shades.map(hex);
  const w = s.size, h = s.size;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let c = base;
      const r = nextInt(rng, 8);
      if (r < 3) c = shades[r];
      if (id === 'stone' && (y % 11 === 0 || (x + (Math.floor(y / 11) % 2) * 8) % 16 === 0)) c = shades[1];
      if (id === 'wood' && x % 5 === 0) c = shades[1];
      if (id === 'cloth' && (x + y) % 4 === 0) c = shades[0];
      if (id === 'metal' && y % 8 === 0) c = shades[2];
      const i = (y * w + x) * 4;
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
    }
  }
  return { w, h, data };
}

/** @type {Map<string, HTMLCanvasElement>} */
const cache = new Map();

/** Browser only. @param {string} id @returns {HTMLCanvasElement} */
export function getTexture(id) {
  let c = cache.get(id);
  if (!c) {
    const t = paintTexture(id);
    c = document.createElement('canvas');
    c.width = t.w; c.height = t.h;
    const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    ctx.putImageData(new ImageData(t.data, t.w, t.h), 0, 0);
    cache.set(id, c);
  }
  return c;
}
