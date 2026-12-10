// @ts-check
// Seeded PRNG (mulberry32). The state is a plain JSON object so it lives inside the saved game state.

/** @typedef {{ s: number }} RngState */

/** FNV-1a hash of a string to an unsigned 32-bit int. @param {string} str */
export function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** @param {string|number} seed @returns {RngState} */
export function createRng(seed) {
  const s = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
  return { s };
}

/** Next float in [0,1). Mutates the state. @param {RngState} rng */
export function nextFloat(rng) {
  rng.s = (rng.s + 0x6d2b79f5) >>> 0;
  let t = rng.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Integer in [0, n). @param {RngState} rng @param {number} n */
export function nextInt(rng, n) {
  return Math.floor(nextFloat(rng) * n);
}

/** @template T @param {RngState} rng @param {T[]} arr @returns {T} */
export function pick(rng, arr) {
  return arr[nextInt(rng, arr.length)];
}
