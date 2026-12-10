// @ts-check
import { Router } from './ui/router.js';
import { createTitle } from './ui/title.js';
import { createBattleScreen } from './ui/battle.js';
import { createMenu } from './ui/menu.js';
import { createHearth } from './ui/hearth.js';
import { createCredits } from './ui/credits.js';
import { createReplayViewer, createReplayList } from './ui/replay.js';
import { createDaily } from './ui/daily.js';
import { createVersusSetup, createVersusEnd } from './ui/versus.js';
import { createRivalIntro } from './ui/run.js';
import { decodeText } from './platform/codec.js';
import { parseReplay } from './core/replay.js';
import { applySettings } from './ui/app.js';
import { playSfx } from './platform/audio.js';
import { createMap, createNode, createRunEnd } from './ui/run.js';

const root = document.getElementById('screen');
if (!root) throw new Error('#screen missing');
const router = new Router(root);
router.register('title', createTitle);
router.register('battle', createBattleScreen);
router.register('menu', createMenu);
router.register('hearth', createHearth);
router.register('credits', createCredits);
router.register('replay', createReplayViewer);
router.register('replays', createReplayList);
router.register('daily', createDaily);
router.register('versus', createVersusSetup);
router.register('versusEnd', createVersusEnd);
router.register('rivalIntro', createRivalIntro);
applySettings();
// A small click on every button, and the loading note goes away once everything has loaded.
document.addEventListener('click', (e) => { if (/** @type {HTMLElement} */ (e.target).closest('button')) playSfx('click'); }, true);
const loading = document.getElementById('loading');
if (loading) loading.remove();
router.register('map', createMap);
router.register('node', createNode);
router.register('runEnd', createRunEnd);
router.show('title');

// A "How it works" card on every screen (docs/CORE_LOOP.md).
{
  const help = document.createElement('button');
  help.className = 'help-btn'; help.type = 'button'; help.textContent = '?'; help.setAttribute('aria-label', 'How it works');
  const card = document.createElement('div');
  card.className = 'help-card window hidden';
  card.innerHTML = `<h2>How it works</h2><ol><li><b>Read.</b> The enemy panel shows what they will do next, and red cells show where it lands.</li><li><b>Pick.</b> Hover a move to see a ghost of exactly what happens. Previews are free and always true.</li><li><b>Commit.</b> Both fighters act at once, tick by tick. Nothing is random in a fight.</li><li><b>A run</b> is a short path of fights. Win one, add a new move. Beat the boss, or fall and keep your Embers.</li><li><b>The Hearth</b> turns Embers into permanent power and new characters.</li></ol><button class="btn small" type="button">Got it</button>`;
  help.addEventListener('click', () => card.classList.toggle('hidden'));
  /** @type {HTMLElement} */ (card.querySelector('button')).addEventListener('click', () => card.classList.add('hidden'));
  document.getElementById('stage')?.append(help, card);
}

// A share link opens straight into the replay viewer. The code is in the URL fragment, so it never goes to a server.
if (location.hash.startsWith('#replay=')) {
  decodeText(location.hash.slice('#replay='.length)).then((text) => {
    const p = parseReplay(text);
    if (p.ok) router.show('replay', { replay: p.replay, back: 'title' });
  }).catch(() => {});
}

// Dev hook for browser checks: open the page with #dev to reach the router from the console.
if (location.hash === '#dev') /** @type {any} */ (window).sap = { router };
