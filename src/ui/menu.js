// @ts-check
// Temporary hub until the run map exists (M5+): practice against any Act 1 enemy, or play the First Steps puzzles.
import { startRun } from './run.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { FIRST_STEPS } from '../data/puzzles/firstSteps.js';
import { solvedIds, ownedCharms, toggleCharm, practiceKit, savePracticeKit } from './progress.js';
import { FIGHTER_MOVES, FIGHTER_START_LOADOUT } from '../data/moves.fighter.js';
import { CHARMS } from '../data/charms.js';

/** @type {import('./router.js').ScreenFactory} */
export function createMenu(router) {
  const el = document.createElement('div');
  el.className = 'menu';
  const solved = new Set(solvedIds());
  const own = new Set(ownedCharms());
  const enemies = ['dummy', 'goblin', 'pikeman', 'troll', 'crow', 'captain', 'warden', 'hexAcolyte'];
  const kit = practiceKit();
  const pool = Object.keys(FIGHTER_MOVES).filter((id) => id !== 'longStun');
  const chosen = () => (kit.loadout.length ? kit.loadout : FIGHTER_START_LOADOUT);
  /** @returns {Record<string, number>} */
  const upgradeMap = () => Object.fromEntries(chosen().map((id) => [id, kit.level]));
  el.innerHTML = `<div class="menu-box window">
    <button class="btn big" id="newrun" type="button">Begin a run: Act 1</button>
    <h2>First Steps</h2>
    <div class="menu-list">${FIRST_STEPS.map((p, i) => `<button class="btn" data-puzzle="${i}" type="button">${i + 1}. ${p.title}${solved.has(p.id) ? ' &#10003;' : ''}</button>`).join('')}</div>
    <h2>Charms (practice)</h2>
    <div class="menu-list">${Object.values(CHARMS).map((c) => `<button class="btn charm ${own.has(c.id) ? 'on' : ''}" data-charm="${c.id}" title="${c.text}" type="button">${c.name}: ${c.text}</button>`).join('')}</div>
    <h2>Practice loadout (up to 8 moves)</h2>
    <div class="menu-list" id="kit"></div>
    <div class="menu-list"><button class="btn small" id="level" type="button"></button><button class="btn small" id="kitreset" type="button">Starter kit</button></div>
    <h2>Practice fight</h2>
    <div class="menu-list">${enemies.map((id) => `<button class="btn" data-enemy="${id}" type="button">${ENEMIES[id].name}</button>`).join('')}</div>
    <button class="btn small" id="back" type="button">Back</button></div>`;
  const drawKit = () => {
    const sel = new Set(chosen());
    /** @type {HTMLElement} */ (el.querySelector('#kit')).innerHTML = pool.map((id) => `<button class="btn charm ${sel.has(id) ? 'on' : ''}" data-move="${id}" title="${FIGHTER_MOVES[id].text}" type="button">${FIGHTER_MOVES[id].name}</button>`).join('');
    /** @type {HTMLElement} */ (el.querySelector('#level')).textContent = `Upgrades: ${['none', '+', '++'][kit.level]}`;
  };
  drawKit();
  /** @param {number} i */
  const chain = (i) => ({ puzzle: FIRST_STEPS[i], next: FIRST_STEPS[i + 1] ? chain(i + 1) : undefined });
  el.addEventListener('click', (e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!b) return;
    if (b.dataset.puzzle !== undefined) {
      const i = Number(b.dataset.puzzle);
      router.show('battle', chain(i));
    } else if (b.dataset.enemy) router.show('battle', { enemy: b.dataset.enemy, seed: `practice-${Date.now() % 100000}`, charms: ownedCharms(), loadout: chosen(), upgrades: upgradeMap() });
    else if (b.dataset.move) {
      const cur = [...chosen()];
      const at = cur.indexOf(b.dataset.move);
      if (at >= 0) cur.splice(at, 1); else if (cur.length < 8) cur.push(b.dataset.move);
      kit.loadout = cur; savePracticeKit(kit); drawKit();
    } else if (b.id === 'level') { kit.level = (kit.level + 1) % 3; savePracticeKit(kit); drawKit(); }
    else if (b.id === 'kitreset') { kit.loadout = []; kit.level = 0; savePracticeKit(kit); drawKit(); }
    else if (b.dataset.charm) { toggleCharm(b.dataset.charm); b.classList.toggle('on'); }
    else if (b.id === 'newrun') startRun(router, `${Date.now()}`);
    else if (b.id === 'back') router.show('title');
  });
  return { el };
}
