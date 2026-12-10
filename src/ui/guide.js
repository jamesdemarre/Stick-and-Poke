// @ts-check
// First-run guidance (docs/CORE_LOOP.md): a short plain-language tip the first time a player reaches each screen of a run.
// Each tip shows once, with a "Got it" button, and is remembered in the save.
import { app } from './app.js';

/** @type {Record<string, string>} */
export const TIPS = {
  map: 'This is your path. Click a glowing spot to go there. Fights (⚔) give you a new move. Shops ($) sell moves and charms. Rests (♨) heal you. The crown at the top is the boss.',
  fight: 'Same as the lessons: read what they will do (left panel), hover a move to preview it, then Commit. Win to earn a new move.',
  reward: 'Pick ONE new move to add to your kit. It will be in your move bar next fight. Taking nothing is allowed too.',
  shop: 'Spend gold if you like. Nothing here is required. A move you buy goes into your kit.',
  rest: 'Choose one: heal, upgrade a move, or change which moves you carry.',
  event: 'Pick one option. Each trades something for something else.',
  forge: 'The altar fuses two of your moves into one hybrid: it keeps the first move and gains one trait from the second. Both are used up, so choose carefully. You will see the finished card before you confirm.',
  rival: 'A crest on the map marks Ser Vale, your rival. He copies the moves you used most last run. It is an Elite-level fight with a bonus reward, and you can skip it.',
  cliff: 'This stage has a cliff. A hard knockback over the edge is an instant KO, for you or for the enemy. Stay off the red cell, or push them toward it.',
  hearth: 'Your first run is over. The Hearth is open: spend Embers on upgrades, and unlock new characters at the Shrine.',
};

/** @returns {Record<string, boolean>} */
const seen = () => {
  const m = app.save.meta;
  if (!m.intro) m.intro = { done: false, all: false };
  return (m.intro.tips ||= {});
};

/** Is this tip still to be shown? Everything is hidden once "Unlock everything" has been used. @param {string} kind */
export const tipDue = (kind) => !seen()[kind] && !(app.save.meta.intro && app.save.meta.intro.all) && !!TIPS[kind];

/** The tip's HTML, or '' when it has been seen. @param {string} kind */
export function tipHtml(kind) {
  return tipDue(kind) ? `<div class="tip window" data-tip="${kind}"><span>${TIPS[kind]}</span><button class="btn small" data-tipok="${kind}" type="button">Got it</button></div>` : '';
}

/** Make "Got it" buttons inside `root` dismiss and remember their tip. @param {HTMLElement} root */
export function bindTips(root) {
  root.addEventListener('click', (e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('[data-tipok]');
    if (!b) return;
    e.stopPropagation();
    seen()[/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.tipok)] = true;
    app.persist();
    const box = b.closest('.tip');
    if (box) box.remove();
  }, true);
}
