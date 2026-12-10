import { test } from 'node:test';
import assert from 'node:assert/strict';
import { battleCamera, projectCell, snap, sortBackToFront, projectTriangles, quantize15, ditherFrame, affineFromTri, hex } from '../src/render/gfx3d.js';
import { box } from '../src/render/meshes.js';
import { paintTexture, paintFace, FACE_SIZE, TEXTURE_IDS } from '../src/render/textures.js';
import { solveSkeleton } from '../src/render/skeleton.js';
import { STAND } from '../src/render/poses.js';
import { FIGHTER_LOOK, fighterTriangles } from '../src/render/fighterDraw.js';
import { PALETTE } from '../src/render/canvas.js';

test('19. projectCell is monotonic and inside the arena for the battle camera', () => {
  const cam = battleCamera();
  let prev = -Infinity;
  for (let c = 0; c < 12; c++) {
    const { center, quad } = projectCell(cam, c);
    assert.ok(center.x > prev, `cell ${c} not right of cell ${c - 1}`);
    prev = center.x;
    for (const p of quad) assert.ok(p.x >= 0 && p.x <= 960 && p.y >= 0 && p.y <= 540, `cell ${c} outside the arena: ${p.x},${p.y}`);
  }
});

test('20. vertex snapping gives whole pixels and the painter sort is back to front', () => {
  assert.equal(snap(3.4), 3);
  assert.equal(snap(3.5), 4);
  const cam = battleCamera();
  const tris = projectTriangles(cam, [...box([3, 1, 0], [1, 1, 1], [200, 50, 50]), ...box([3, 1, -4], [1, 1, 1], [50, 50, 200])]);
  assert.ok(tris.length > 0);
  for (const t of tris) for (const p of t.p) { assert.ok(Number.isInteger(p.x)); assert.ok(Number.isInteger(p.y)); }
  const sorted = sortBackToFront(tris);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i - 1].depth >= sorted[i].depth);
});

test('21. 15-bit quantization with the 4x4 dither is deterministic', () => {
  for (const hexColor of Object.values(PALETTE)) {
    const [r, g, b] = hex(hexColor);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const a = quantize15(r, g, b, x, y), c = quantize15(r, g, b, x + 4, y + 8);
      assert.deepEqual(a, quantize15(r, g, b, x, y));
      assert.deepEqual(a, c, 'dither repeats every 4 pixels');
      for (const v of a) assert.ok(new Set(Array.from({ length: 32 }, (_, k) => (k << 3) | (k >> 2))).has(v));
    }
  }
  const data = new Uint8ClampedArray([12, 99, 200, 255, 12, 99, 200, 255]);
  const copy = data.slice();
  ditherFrame(data, 2, 1);
  ditherFrame(copy, 2, 1);
  assert.deepEqual(data, copy);
});

test('affine texture matrix maps texture corners onto the triangle', () => {
  const p = [{ x: 10, y: 10 }, { x: 40, y: 12 }, { x: 14, y: 50 }];
  const m = affineFromTri(p, [[0, 0], [1, 0], [0, 1]], 16, 16);
  const map = (u, v) => [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]];
  assert.deepEqual(map(0, 0).map(Math.round), [10, 10]);
  assert.deepEqual(map(16, 0).map(Math.round), [40, 12]);
  assert.deepEqual(map(0, 16).map(Math.round), [14, 50]);
});

test('textures paint deterministically and models stay in budget', () => {
  for (const id of TEXTURE_IDS) {
    const a = paintTexture(id), b = paintTexture(id);
    assert.deepEqual(a.data, b.data);
  }
  const joints = solveSkeleton(STAND, 1);
  assert.ok(joints.head[1] > joints.pelvis[1]);
  const tris = fighterTriangles(FIGHTER_LOOK, STAND, { x: 3, facing: 1 });
  assert.ok(tris.length > 100 && tris.length <= 300, `fighter has ${tris.length} triangles`);
});

test('faces: placeholder faces are 48x48, deterministic and differ per character; clean render skips snapping', () => {
  const a = paintFace('fighter'), b = paintFace('fighter'), c = paintFace('someoneElse');
  assert.equal(a.w, FACE_SIZE);
  assert.equal(FACE_SIZE, 48);
  assert.deepEqual(a.data, b.data);
  assert.notDeepEqual(a.data, c.data);
  const cam = battleCamera(960, 540);
  const tris = box([6, 1, 0], [1, 1, 1], [200, 50, 50]);
  const clean = projectTriangles(cam, tris, { snap: false });
  assert.ok(clean.some((t) => t.p.some((p) => !Number.isInteger(p.x))), 'clean layer keeps sub-pixel positions');
});
