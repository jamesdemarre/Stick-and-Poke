// @ts-check
// Credits (spec M9): who made what, and the licenses of the three fonts.

/** @type {import('./router.js').ScreenFactory} */
export function createCredits(router) {
  const el = document.createElement('div');
  el.className = 'run-screen node-screen';
  el.innerHTML = `<div class="panel-box window"><h2>Credits</h2>
    <p><b>Stick and Poke.</b> A turn-based roguelite fighter that plays in the browser. All names, models, textures, animation and sound are made in code for this game; the only pictures are the owner's face photos.</p>
    <h3>Fonts</h3>
    <ul class="stats">
      <li><b>Cinzel</b> (the logo). SIL Open Font License 1.1. Copyright the Cinzel Project Authors. License text: assets/fonts/Cinzel-OFL.txt</li>
      <li><b>Pixelify Sans</b> (the interface). SIL Open Font License 1.1. Copyright the Pixelify Sans Project Authors. License text: assets/fonts/PixelifySans-OFL.txt</li>
      <li><b>Alegreya</b> (the readable-text setting). SIL Open Font License 1.1. Copyright the Alegreya Project Authors. License text: assets/fonts/Alegreya-OFL.txt</li>
    </ul>
    <button class="btn" data-act="back" type="button">Back</button></div>`;
  el.addEventListener('click', (e) => { if (/** @type {HTMLElement} */ (e.target).closest('[data-act=back]')) router.show('hearth'); });
  return { el };
}
