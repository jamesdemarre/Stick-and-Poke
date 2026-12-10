// @ts-check
import { Router } from './ui/router.js';
import { createTitle } from './ui/title.js';

const root = document.getElementById('screen');
if (!root) throw new Error('#screen missing');
const router = new Router(root);
router.register('title', createTitle);
router.show('title');
