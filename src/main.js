// @ts-check
/**
 * Boot: preload art behind the loading screen, build the screen router, show the title screen.
 * Loading the save arrives in M6. See docs/GAME_SPEC.md, Section 1.2 and M0.
 */

import { preloadAll } from './render/assets.js';
import { createRouter } from './ui/router.js';
import { titleScreen } from './ui/title.js';

async function boot() {
  const screens = /** @type {HTMLElement} */ (document.getElementById('screens'));
  const loading = document.getElementById('loading');
  const bar = /** @type {HTMLElement | null} */ (document.querySelector('#loading .loading-fill'));

  await preloadAll({
    onProgress(done, total) {
      if (bar) bar.style.width = `${Math.round((done / total) * 100)}%`;
    },
  });

  const router = createRouter(screens);
  router.register('title', titleScreen);
  loading?.remove();
  router.show('title');
}

boot();
