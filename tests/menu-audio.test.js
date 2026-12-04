// What the interface asks the sound for (src/interface.js): the original's presses. Moving the
// cursor asks for a sound the game answers with silence; a choice and going back are the same
// press; opening Start has its own; a page of text sounds when it is turned; and a text that
// waits for a sound is not turned or closed until the sound has ended (docs/SOUND-EFFECTS.md).
import { afterEach, expect, test } from 'bun:test';
import { createUI } from '../src/interface.js';
import { createGame } from '../src/core/game.js';
import { makePage } from './fixtures/mini-dom.js';

let undo = null;
afterEach(() => {
  undo?.();
  undo = null;
});
function stage() {
  const page = makePage({ storage: { 'kanto.yellow.text-speed': 'instant' } });
  undo = page.install();
  const sounds = [],
    state = { held: false };
  const ui = createUI(
    page.root,
    (action, payload) => {
      if (action === 'menu-sound') sounds.push(payload);
      if (action === 'close') ui.close();
    },
    {},
    { holding: () => state.held },
  );
  ui.play();
  ui.sync(createGame(), {});
  return { page, ui, sounds, state, take: () => sounds.splice(0) };
}

test('Start opens with its own sound; a move of the cursor, a choice and going back each say what they are', () => {
  const { page, take } = stage();
  page.key('Enter');
  expect(take()).toEqual(['start']);
  page.key('ArrowDown');
  expect(take()).toEqual(['move']);
  page.key('Enter');
  expect(take()).toEqual(['confirm']);
  page.key('Escape');
  expect(take()).toEqual(['back']);
});

test('a page of text sounds when it is turned and when the window closes, also while the sound is off', () => {
  const { page, ui, take } = stage();
  ui.sync(createGame(), { muted: true });
  ui.dialogue('Sign', 'One.');
  expect(ui.talking()).toBe(true);
  page.key('Enter');
  expect(take()).toEqual(['next']);
  expect(ui.talking()).toBe(false);
  // The ▼ under the text is the same press, once.
  ui.dialogue('Sign', 'Two.');
  page.root.querySelector('.pk-more').click();
  expect(take()).toEqual(['next']);
  expect(ui.talking()).toBe(false);
});

test('a text that waits for a sound is not turned and not closed until the sound has ended', () => {
  const { page, ui, state, take } = stage();
  ui.dialogue('Clerk', 'Here you are.');
  state.held = true;
  page.key('Enter');
  page.key('Escape');
  ui.confirm();
  expect(ui.talking()).toBe(true);
  expect(take()).toEqual([]); // a press that does nothing has no sound
  state.held = false;
  page.key('Enter');
  expect(ui.talking()).toBe(false);
  expect(take()).toEqual(['next']);
});
