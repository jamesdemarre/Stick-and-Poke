// @ts-check
import { Router } from './ui/router.js';
import { createTitle } from './ui/title.js';
import { createBattleScreen } from './ui/battle.js';
import { createMenu } from './ui/menu.js';
import { createHearth } from './ui/hearth.js';
import { createMap, createNode, createRunEnd } from './ui/run.js';

const root = document.getElementById('screen');
if (!root) throw new Error('#screen missing');
const router = new Router(root);
router.register('title', createTitle);
router.register('battle', createBattleScreen);
router.register('menu', createMenu);
router.register('hearth', createHearth);
router.register('map', createMap);
router.register('node', createNode);
router.register('runEnd', createRunEnd);
router.show('title');

// Dev hook for browser checks: open the page with #dev to reach the router from the console.
if (location.hash === '#dev') /** @type {any} */ (window).sap = { router };
