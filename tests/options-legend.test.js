// Options → Controls. The list of keys opens under the last setting; on a laptop (760 px high)
// that is below the fold of the page. Found in play: pressing Controls there changed nothing
// that could be seen but the button's own name. The list is now brought into view.
import { afterEach, expect, test } from 'bun:test';
import { createUI } from '../src/interface.js';
import { createGame } from '../src/core/game.js';
import { makePage } from './fixtures/mini-dom.js';

let undo = [];
afterEach(() => {
  for (const f of undo.splice(0).reverse()) f();
});

test('opening the controls in Options brings the list into view; closing them asks for nothing', () => {
  const p = makePage();
  undo.push(p.install());
  const ui = createUI(p.root, () => {});
  ui.play();
  ui.sync(createGame(), {});
  ui.panel('settings', createGame());
  const shown = [];
  // The fixture lays nothing out; it only notes who was asked to come into view, and how.
  const proto = Object.getPrototypeOf(p.doc.createElement('dl'));
  const before = proto.scrollIntoView;
  proto.scrollIntoView = function (how) {
    shown.push([this.className, how]);
  };
  undo.push(() => {
    if (before) proto.scrollIntoView = before;
    else delete proto.scrollIntoView;
  });
  const button = () => p.root.querySelector('[data-fu=legend]');
  expect(p.root.querySelector('.pk-key-legend')).toBeNull();
  p.tap(button());
  expect(p.root.querySelector('.pk-key-legend')).not.toBeNull();
  // (The interface also keeps whatever has the cursor in view: here the button itself.)
  const list = () => shown.filter(([cls]) => cls === 'pk-key-legend');
  expect(list()).toEqual([['pk-key-legend', { block: 'nearest' }]]);
  // The list is asked for after its button, so it is the list that ends up in view.
  expect(shown.at(-1)[0]).toBe('pk-key-legend');
  p.tap(button());
  expect(p.root.querySelector('.pk-key-legend')).toBeNull();
  expect(list()).toHaveLength(1);
});
