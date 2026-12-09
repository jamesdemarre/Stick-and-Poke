// @ts-check
/**
 * Screen router: shows one DOM screen at a time inside the stage.
 * See docs/GAME_SPEC.md, Section 1.2.
 */

/**
 * A screen builds its DOM when shown and may return a cleanup function.
 * @typedef {(root: HTMLElement, params: Record<string, unknown>) => (void | (() => void))} Screen
 */

/**
 * @param {HTMLElement} root The element screens are drawn into.
 */
export function createRouter(root) {
  /** @type {Map<string, Screen>} */
  const screens = new Map();
  /** @type {(() => void) | null} */
  let cleanup = null;
  /** @type {string | null} */
  let current = null;

  return {
    /**
     * @param {string} name
     * @param {Screen} screen
     */
    register(name, screen) {
      screens.set(name, screen);
    },

    /**
     * Tears down the current screen and shows another.
     * @param {string} name
     * @param {Record<string, unknown>} [params]
     */
    show(name, params = {}) {
      const screen = screens.get(name);
      if (!screen) throw new Error(`Unknown screen "${name}"`);
      if (cleanup) cleanup();
      cleanup = null;
      root.replaceChildren();
      root.dataset.screen = name;
      current = name;
      cleanup = screen(root, params) || null;
    },

    /** @returns {string | null} */
    get current() {
      return current;
    },
  };
}

/** @typedef {ReturnType<typeof createRouter>} Router */
