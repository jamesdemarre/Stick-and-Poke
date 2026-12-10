// @ts-check
import { Router } from './ui/router.js';
import { createTitle } from './ui/title.js';
import { createBattleScreen } from './ui/battle.js';
import { createMenu } from './ui/menu.js';

const root = document.getElementById('screen');
if (!root) throw new Error('#screen missing');
const router = new Router(root);
router.register('title', createTitle);
router.register('battle', createBattleScreen);
router.register('menu', createMenu);
router.show('title');
