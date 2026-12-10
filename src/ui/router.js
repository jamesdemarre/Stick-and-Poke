// @ts-check
// Shows one screen at a time. A screen is a function (ctx) => { el: HTMLElement, destroy?: () => void }.

/**
 * @typedef {{ el: HTMLElement, destroy?: () => void }} ScreenInstance
 * @typedef {(router: Router, params?: any) => ScreenInstance} ScreenFactory
 */

export class Router {
  /** @param {HTMLElement} root */
  constructor(root) {
    this.root = root;
    /** @type {ScreenInstance|null} */
    this.current = null;
    /** @type {Record<string, ScreenFactory>} */
    this.screens = {};
  }

  /** @param {string} name @param {ScreenFactory} factory */
  register(name, factory) {
    this.screens[name] = factory;
  }

  /** @param {string} name @param {any} [params] */
  show(name, params) {
    const factory = this.screens[name];
    if (!factory) throw new Error(`Unknown screen: ${name}`);
    if (this.current && this.current.destroy) this.current.destroy();
    this.root.replaceChildren();
    this.current = factory(this, params);
    this.current.el.classList.add('screen');
    this.root.appendChild(this.current.el);
  }
}
