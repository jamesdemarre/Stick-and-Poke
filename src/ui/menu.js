// @ts-check
// Temporary hub until the run map exists (M5+): practice against any Act 1 enemy, or play the First Steps puzzles.
import { ENEMIES } from '../data/enemies.act1.js';
import { FIRST_STEPS } from '../data/puzzles/firstSteps.js';
import { solvedIds, ownedCharms, toggleCharm } from './progress.js';
import { CHARMS } from '../data/charms.js';

/** @type {import('./router.js').ScreenFactory} */
export function createMenu(router) {
  const el = document.createElement('div');
  el.className = 'menu';
  const solved = new Set(solvedIds());
  const own = new Set(ownedCharms());
  const enemies = ['dummy', 'goblin', 'pikeman', 'troll', 'crow'];
  el.innerHTML = `<div class="menu-box window">
    <h2>First Steps</h2>
    <div class="menu-list">${FIRST_STEPS.map((p, i) => `<button class="btn" data-puzzle="${i}" type="button">${i + 1}. ${p.title}${solved.has(p.id) ? ' &#10003;' : ''}</button>`).join('')}</div>
    <h2>Charms (practice)</h2>
    <div class="menu-list">${Object.values(CHARMS).map((c) => `<button class="btn charm ${own.has(c.id) ? 'on' : ''}" data-charm="${c.id}" title="${c.text}" type="button">${c.name}: ${c.text}</button>`).join('')}</div>
    <h2>Practice fight</h2>
    <div class="menu-list">${enemies.map((id) => `<button class="btn" data-enemy="${id}" type="button">${ENEMIES[id].name}</button>`).join('')}</div>
    <button class="btn small" id="back" type="button">Back</button></div>`;
  /** @param {number} i */
  const chain = (i) => ({ puzzle: FIRST_STEPS[i], next: FIRST_STEPS[i + 1] ? chain(i + 1) : undefined });
  el.addEventListener('click', (e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!b) return;
    if (b.dataset.puzzle !== undefined) {
      const i = Number(b.dataset.puzzle);
      router.show('battle', chain(i));
    } else if (b.dataset.enemy) router.show('battle', { enemy: b.dataset.enemy, seed: `practice-${Date.now() % 100000}`, charms: ownedCharms() });
    else if (b.dataset.charm) { toggleCharm(b.dataset.charm); b.classList.toggle('on'); }
    else if (b.id === 'back') router.show('title');
  });
  return { el };
}
