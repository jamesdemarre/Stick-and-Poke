// @ts-check
// Small textures painted by code at boot (spec 10.3). The pixel painting is pure (Node-testable) and uses the
// seeded RNG with a fixed seed per texture, so it is identical on every load. getTexture() is browser-only.
import { createRng, nextInt, hashString } from '../core/rng.js';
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

export const FACE_SIZE = 48;

/**
 * Placeholder face painted by code: a flat, blocky 48x48 face with readable eyes, brows and a toothy mouth. Used until a
 * photo exists in assets/faces/<id>.png. Deterministic per id.
 * @param {string} id @returns {TexData}
 */
export function paintFace(id) {
  const n = FACE_SIZE;
  const data = new Uint8ClampedArray(n * n * 4);
  const h = hashString(`face:${id}`);
  const skins = ['#e0b58a', '#c68e63', '#f0cfa8', '#9a6a46', '#d9a37a'];
  const skin = hex(skins[h % skins.length]);
  const shade = skin.map((v) => v * 0.86);
  /** @param {number} x @param {number} y @param {number} w @param {number} hh @param {number[]} c */
  const rect = (x, y, w, hh, c) => {
    for (let j = y; j < y + hh; j++) for (let i = x; i < x + w; i++) {
      if (i < 0 || j < 0 || i >= n || j >= n) continue;
      const k = (j * n + i) * 4;
      data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = 255;
    }
  };
  rect(0, 0, n, n, skin);
  rect(0, 0, 6, n, shade); rect(n - 6, 0, 6, n, shade); // cheeks fall off at the sides
  const dark = [40, 24, 24], white = [240, 236, 224];
  const brow = 4 + (h >> 3) % 3;
  rect(9, 14 - brow + 4, 12, 3, dark); rect(27, 14 - brow + 4, 12, 3, dark); // brows
  rect(10, 19, 10, 6, white); rect(28, 19, 10, 6, white); // eye whites
  rect(13, 19, 5, 6, dark); rect(31, 19, 5, 6, dark); // pupils
  rect(22, 24, 4, 8, shade); rect(20, 31, 8, 3, shade); // nose
  rect(14, 37, 20, 6, dark); rect(15, 38, 18, 3, white); rect(15, 40, 18, 1, dark); // mouth with teeth
  return { w: n, h: n, data };
}

/** @type {Map<string, HTMLCanvasElement>} */
const cache = new Map();

/**
 * Browser only. Try to replace a placeholder face with a real photo from assets/faces/<id>.png, shrunk to 48x48 (the
 * browser smooths the shrink; every later enlargement is nearest-neighbor, so the pixels show as hard squares).
 * @param {string} id
 */
export function loadFacePhoto(id) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = FACE_SIZE; c.height = FACE_SIZE;
    const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, 0, 0, FACE_SIZE, FACE_SIZE);
    cache.set(`face:${id}`, c);
  };
  img.src = `./assets/faces/${id}.png`; // a missing file just keeps the placeholder (the 404 is expected)
}

/** Browser only. @param {string} id @returns {HTMLCanvasElement} */
export function getTexture(id) {
  let c = cache.get(id);
  if (!c) {
    const t = id.startsWith('face:') ? paintFace(id.slice(5)) : paintTexture(id);
    c = document.createElement('canvas');
    c.width = t.w; c.height = t.h;
    const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    ctx.putImageData(new ImageData(t.data, t.w, t.h), 0, 0);
    cache.set(id, c);
  }
  return c;
}
