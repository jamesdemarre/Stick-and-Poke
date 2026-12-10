// @ts-check
// Local Versus screens: setup (characters, stage), the match loop (best of 3) and the final result.
import { app } from './app.js';
import { versusSetup, newMatch, recordRound } from '../core/versus.js';
import { CHARACTERS } from '../data/hearth.js';
import { STAGES } from '../data/stages.js';
import { makeStage } from '../core/stages.js';
import { FIGHTER_START_LOADOUT } from '../data/moves.fighter.js';
import { DUELIST_LOADOUT } from '../data/moves.duelist.js';

const esc = (/** @type {string} */ s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

/** Default kit for a character (versus uses each character's starting kit). @param {string} id */
export function kitFor(id) {
  if (id === 'duelist') return { defId: id, loadout: [...DUELIST_LOADOUT] };
  return { defId: id };
}

/** @type {import('./router.js').ScreenFactory} */
export function createVersusSetup(router) {
  const chars = CHARACTERS.filter((c) => c.built);
  const pick = [chars[0].id, (chars[1] || chars[0]).id];
  let stage = 'forestClearing';
  const el = document.createElement('div');
  el.className = 'run-screen node-screen';
  const draw = () => {
    el.innerHTML = `<div class="panel-box window"><h2>Local Versus</h2>
      <p class="c-text">Two players, one computer. Best of 3 rounds. When both of you can act, each picks in secret (the screen is handed over between picks).
      Every character is available here, whatever you have unlocked. Each fights with their starting moves.</p>
      ${[0, 1].map((i) => `<h3>Player ${i + 1}</h3><div class="alt-row">${chars.map((c) => `<button class="btn small ${pick[i] === c.id ? 'on' : ''}" data-p="${i}:${c.id}" type="button">${esc(c.name)}</button>`).join('')}</div>`).join('')}
      <h3>Stage</h3><div class="alt-row">${Object.values(STAGES).filter((s) => !s.boss).map((s) => `<button class="btn small ${stage === s.id ? 'on' : ''}" data-stage="${s.id}" type="button">${esc(s.name)}</button>`).join('')}</div>
      <button class="btn big" data-act="go" type="button">Start the match</button> <button class="btn" data-act="back" type="button">Back</button></div>`;
  };
  draw();
  el.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!t) return;
    if (t.dataset.p) { const [i, id] = t.dataset.p.split(':'); pick[Number(i)] = id; draw(); }
    else if (t.dataset.stage) { stage = t.dataset.stage; draw(); }
    else if (t.dataset.act === 'back') router.show(app.save.meta.stats.runs ? 'hearth' : 'menu');
    else if (t.dataset.act === 'go') playRound(router, { pick, stage, match: newMatch(), seed: `versus-${Date.now()}` });
  });
  return { el };
}

/** @param {import('./router.js').Router} router @param {{pick: string[], stage: string, match: ReturnType<typeof newMatch>, seed: string}} v */
function playRound(router, v) {
  const names = v.pick.map((id, i) => `P${i + 1} ${(CHARACTERS.find((c) => c.id === id) || { name: id }).name}`);
  router.show('battle', {
    versus: { names, setup: versusSetup(`${v.seed}:${v.match.round}:${v.match.wins.join('')}`, kitFor(v.pick[0]), kitFor(v.pick[1]), makeStage(v.stage)) },
    onEnd: (/** @type {any} */ state) => {
      const w = state.result ? (state.result.winner === 'player' ? 0 : state.result.winner === 'enemy' ? 1 : -1) : -1;
      recordRound(v.match, w);
      if (v.match.over) { router.show('versusEnd', { names, match: v.match, again: () => playRound(router, { ...v, match: newMatch(), seed: `versus-${Date.now()}` }) }); return; }
      playRound(router, v);
    },
  });
}

/** @type {import('./router.js').ScreenFactory} */
export function createVersusEnd(router, params) {
  const el = document.createElement('div');
  el.className = 'run-screen node-screen';
  const { names, match, again } = params;
  el.innerHTML = `<div class="panel-box window"><h2>${esc(names[match.winner])} wins the match!</h2><p>Rounds: ${match.wins[0]} to ${match.wins[1]}.</p>
    <button class="btn big" data-act="again" type="button">Rematch</button> <button class="btn" data-act="setup" type="button">Change fighters</button> <button class="btn" data-act="menu" type="button">Back</button></div>`;
  el.addEventListener('click', (e) => {
    const a = /** @type {HTMLElement} */ (e.target).closest('button')?.dataset.act;
    if (a === 'again') again(); else if (a === 'setup') router.show('versus'); else if (a === 'menu') router.show(app.save.meta.stats.runs ? 'hearth' : 'menu');
  });
  return { el };
}
