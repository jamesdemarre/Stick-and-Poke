// @ts-check
import { Router } from './ui/router.js';
import { createTitle } from './ui/title.js';
import { createBattleScreen } from './ui/battle.js';
import { createMenu } from './ui/menu.js';
import { createHearth } from './ui/hearth.js';
import { createCredits } from './ui/credits.js';
import { createReplayViewer, createReplayList } from './ui/replay.js';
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
applySettings();
// A small click on every button, and the loading note goes away once everything has loaded.
document.addEventListener('click', (e) => { if (/** @type {HTMLElement} */ (e.target).closest('button')) playSfx('click'); }, true);
const loading = document.getElementById('loading');
if (loading) loading.remove();
router.register('map', createMap);
router.register('node', createNode);
router.register('runEnd', createRunEnd);
router.show('title');

// A share link opens straight into the replay viewer. The code is in the URL fragment, so it never goes to a server.
if (location.hash.startsWith('#replay=')) {
  decodeText(location.hash.slice('#replay='.length)).then((text) => {
    const p = parseReplay(text);
    if (p.ok) router.show('replay', { replay: p.replay, back: 'title' });
  }).catch(() => {});
}

// Dev hook for browser checks: open the page with #dev to reach the router from the console.
if (location.hash === '#dev') /** @type {any} */ (window).sap = { router };
