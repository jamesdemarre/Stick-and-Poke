// @ts-check
// The low-res frame buffer: draws screen triangles, quantizes to 15-bit with dither, scales up (spec 10.3).
// Browser only. All math lives in gfx3d.js.
import { affineFromTri, ditherFrame } from './gfx3d.js';
import { getTexture } from './textures.js';

/** @typedef {import('./gfx3d.js').ScreenTri} ScreenTri */

export class LowResScreen {
  /** @param {number} w @param {number} h @param {{clean?: boolean}} [o] clean: no seam strokes, transparent, never dithered */
  constructor(w, h, o = {}) {
    this.clean = !!o.clean;
    this.w = w;
    this.h = h;
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = /** @type {CanvasRenderingContext2D} */ (this.canvas.getContext('2d', { willReadFrequently: true }));
    this.ctx.imageSmoothingEnabled = false;
  }

  /** Clear to transparent (used by the clean character layer). */
  clear() {
    this.ctx.clearRect(0, 0, this.w, this.h);
  }

  /** Soft ground shadow ellipse. @param {number} x @param {number} y @param {number} rx @param {number} ry */
  shadow(x, y, rx, ry) {
    const g = this.ctx;
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, 'rgba(0,0,0,0.38)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  /** Vertical gradient sky. @param {[number, string][]} stops */
  sky(stops) {
    const g = this.ctx.createLinearGradient(0, 0, 0, this.h);
    for (const [t, c] of stops) g.addColorStop(t, c);
    this.ctx.fillStyle = g;
    this.ctx.fillRect(0, 0, this.w, this.h);
  }

  /** Flat filled circle (sun or moon billboard). @param {number} x @param {number} y @param {number} r @param {string} color */
  disc(x, y, r, color) {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(x, y, r, 0, Math.PI * 2);
    this.ctx.fill();
  }

  /** @param {ScreenTri[]} tris already sorted back to front */
  draw(tris) {
    const ctx = this.ctx;
    for (const t of tris) {
      const [p0, p1, p2] = t.p;
      // Triangles with vertices far outside the view (near the camera plane) can't be drawn reliably.
      if (t.p.some((q) => Math.abs(q.x) > 4000 || Math.abs(q.y) > 4000)) continue;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.closePath();
      if (t.tex) {
        const img = getTexture(t.tex.id);
        ctx.save();
        ctx.clip();
        const m = affineFromTri(t.p, t.tex.uv, img.width, img.height);
        ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
        ctx.imageSmoothingEnabled = false;
        // Tile by drawing the repeats the triangle's uv range touches.
        const us = t.tex.uv.map((q) => q[0]), vs = t.tex.uv.map((q) => q[1]);
        for (let i = Math.floor(Math.min(...us)); i < Math.max(Math.floor(Math.min(...us)) + 1, Math.ceil(Math.max(...us))); i++) {
          for (let j = Math.floor(Math.min(...vs)); j < Math.max(Math.floor(Math.min(...vs)) + 1, Math.ceil(Math.max(...vs))); j++) {
            ctx.drawImage(img, i * img.width, j * img.height);
          }
        }
        ctx.restore();
        const k = 1 - t.tex.lum;
        ctx.fillStyle = `rgba(0,0,0,${k.toFixed(2)})`;
        ctx.fill();
        if (t.tex.fogT > 0) {
          ctx.fillStyle = `rgba(${t.tex.fogRgb.map(Math.round).join(',')},${t.tex.fogT.toFixed(2)})`;
          ctx.fill();
        }
      } else {
        const c = `rgb(${Math.round(t.rgb[0])},${Math.round(t.rgb[1])},${Math.round(t.rgb[2])})`;
        ctx.fillStyle = c;
        ctx.strokeStyle = c;
        ctx.lineWidth = this.clean ? 0.7 : 0.6; // hides hairline seams between neighbors
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  /** Quantize to 15 bits with ordered dither (spec 10.3). */
  finish() {
    if (this.clean) return;
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    ditherFrame(img.data, this.w, this.h);
    this.ctx.putImageData(img, 0, 0);
  }

  /** Scale up to the target context with smoothing off. @param {CanvasRenderingContext2D} target @param {number} W @param {number} H */
  present(target, W, H) {
    target.imageSmoothingEnabled = false;
    target.drawImage(this.canvas, 0, 0, W, H);
  }
}
