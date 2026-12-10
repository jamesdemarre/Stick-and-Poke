// @ts-check
// Title screen. M0: gold logo over a sunset gradient. M0b replaces the backdrop with the low-poly scene.

/** @type {import('./router.js').ScreenFactory} */
export function createTitle(router) {
  const el = document.createElement('div');
  el.className = 'title';
  el.innerHTML = `
    <h1 class="logo">STICK AND POKE</h1>
    <div class="window"><button class="btn" type="button" id="begin">Begin</button></div>`;
  return { el };
}
