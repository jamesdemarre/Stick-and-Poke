// @ts-check
/**
 * Painted art: the image manifest, preloading and lookup (docs/GAME_SPEC.md, Section 10.6).
 *
 * Every consumer of getImage() must handle `null` by drawing its code fallback.
 * A missing or broken image never throws. src/core/ must never import this module.
 * Importing this module has no side effects, so Node tests can read the manifest.
 */

/** Image id → path, relative to index.html. */
export const MANIFEST = Object.freeze({
  title: './assets/art/title.webp',
  hearth: './assets/art/hearth.webp',
  map_parchment: './assets/art/map_parchment.webp',
  bg_act1: './assets/art/bg_act1.webp',
  bg_act2: './assets/art/bg_act2.webp',
  bg_act3: './assets/art/bg_act3.webp',

  portrait_goblin: './assets/art/portrait_goblin.webp',
  portrait_skeleton: './assets/art/portrait_skeleton.webp',
  portrait_troll: './assets/art/portrait_troll.webp',
  portrait_brigand: './assets/art/portrait_brigand.webp',
  portrait_warden: './assets/art/portrait_warden.webp',
  portrait_fighter: './assets/art/portrait_fighter.webp',
  portrait_duelist: './assets/art/portrait_duelist.webp',
  portrait_ascendant: './assets/art/portrait_ascendant.webp',
  portrait_ascendant_kindled: './assets/art/portrait_ascendant_kindled.webp',
  portrait_ascendant_tempest: './assets/art/portrait_ascendant_tempest.webp',
  portrait_ascendant_ascended: './assets/art/portrait_ascendant_ascended.webp',
  portrait_contestant: './assets/art/portrait_contestant.webp',
  // Not used by the current roster (Section 10.6); kept until the owner decides.
  portrait_rogue: './assets/art/portrait_rogue.webp',
  portrait_cardcaster: './assets/art/portrait_cardcaster.webp',

  charm_whetstone: './assets/art/charm_whetstone.webp',
  charm_boots: './assets/art/charm_boots.webp',
  charm_trollhide: './assets/art/charm_trollhide.webp',
  charm_lantern: './assets/art/charm_lantern.webp',
  charm_gauntlet: './assets/art/charm_gauntlet.webp',
  charm_feather: './assets/art/charm_feather.webp',
  charm_hourglass: './assets/art/charm_hourglass.webp',
  charm_wolftooth: './assets/art/charm_wolftooth.webp',
  charm_purse: './assets/art/charm_purse.webp',
  charm_stone: './assets/art/charm_stone.webp',
  charm_buckler: './assets/art/charm_buckler.webp',
  charm_spade: './assets/art/charm_spade.webp',
});

/** @typedef {keyof typeof MANIFEST} ImageId */

/** Longest the loading screen waits before the game starts anyway (ms). */
export const PRELOAD_TIMEOUT_MS = 8000;

/** @type {Map<string, HTMLImageElement>} Images that finished loading successfully. */
const loaded = new Map();

/**
 * Loads one image. Always resolves: true on success, false on failure.
 * @param {string} id
 * @param {string} src
 * @returns {Promise<boolean>}
 */
function loadOne(id, src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      loaded.set(id, img);
      resolve(true);
    };
    img.onerror = () => {
      console.warn(`[assets] image "${id}" failed to load; using its code fallback.`);
      resolve(false);
    };
    img.src = src;
  });
}

/**
 * Preloads every image in the manifest. Never rejects. Resolves when every image has
 * settled or after `timeoutMs`, whichever is first; images still loading after the
 * timeout keep loading and become available to getImage() when they arrive.
 * @param {{ onProgress?: (done: number, total: number) => void, timeoutMs?: number }} [options]
 * @returns {Promise<{ ok: string[], failed: string[] }>}
 */
export function preloadAll(options = {}) {
  const { onProgress, timeoutMs = PRELOAD_TIMEOUT_MS } = options;
  const entries = Object.entries(MANIFEST);
  const ok = /** @type {string[]} */ ([]);
  const failed = /** @type {string[]} */ ([]);
  let done = 0;
  onProgress?.(0, entries.length);

  const all = Promise.all(
    entries.map(([id, src]) =>
      loadOne(id, src).then((success) => {
        (success ? ok : failed).push(id);
        done += 1;
        onProgress?.(done, entries.length);
      }),
    ),
  );
  const timeout = new Promise((resolve) => setTimeout(resolve, timeoutMs));
  return Promise.race([all, timeout]).then(() => ({ ok: [...ok], failed: [...failed] }));
}

/**
 * Returns the loaded image, or null if it failed, hasn't loaded yet, or the id is unknown.
 * @param {string} id
 * @returns {HTMLImageElement | null}
 */
export function getImage(id) {
  return loaded.get(id) ?? null;
}
