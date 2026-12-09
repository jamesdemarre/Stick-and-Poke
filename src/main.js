// @ts-check
/**
 * Boot: build the screen router and show the title screen.
 * Generating textures arrives in M0b and loading the save in M6. See docs/GAME_SPEC.md, Section 1.2 and M0.
 */

import { createRouter } from './ui/router.js';
import { titleScreen } from './ui/title.js';

function boot() {
  const screens = /** @type {HTMLElement} */ (document.getElementById('screens'));
  const router = createRouter(screens);
  router.register('title', titleScreen);
  router.show('title');
}

boot();
