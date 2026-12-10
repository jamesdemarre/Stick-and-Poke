import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Router } from '../src/ui/router.js';

function fakeEl() {
  const el = { children: [], classList: { add() {} }, replaceChildren() { this.children = []; }, appendChild(c) { this.children.push(c); } };
  return el;
}

test('router shows one screen at a time and destroys the old one', () => {
  const root = fakeEl();
  const router = new Router(/** @type {any} */ (root));
  let destroyed = 0;
  router.register('a', () => ({ el: /** @type {any} */ (fakeEl()), destroy: () => { destroyed++; } }));
  router.register('b', () => ({ el: /** @type {any} */ (fakeEl()) }));
  router.show('a');
  router.show('b');
  assert.equal(root.children.length, 1);
  assert.equal(destroyed, 1);
  assert.throws(() => router.show('nope'));
});
