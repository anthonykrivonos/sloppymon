import { test, expect } from 'bun:test';
import { lockGameSurface } from '../src/ui/game-surface.js';
test('touch guard neither scrolls the page nor blocks one finger scrolling an inner list or native editing', () => {
  const handlers = {};
  const game = { addEventListener: (k, f) => (handlers[k] = f), contains: () => true };
  lockGameSurface(game);
  const list = { scrollHeight: 400, clientHeight: 100, scrollTop: 120, parentElement: null };
  const target = (node, edit = false) => ({
    closest: (q) => (q.startsWith('input,') ? (edit ? {} : null) : node),
  });
  function move(node, y, count = 1) {
    let blocked = false;
    handlers.touchmove({
      cancelable: true,
      target: node,
      touches: Array.from({ length: count }, (_, i) => ({ identifier: i, clientY: y })),
      preventDefault: () => (blocked = true),
    });
    return blocked;
  }
  const start = () => handlers.touchstart({ touches: [{ identifier: 0, clientY: 70 }] });
  start();
  expect(move(target(list), 45)).toBe(false);
  list.scrollTop = 300;
  start();
  expect(move(target(list), 45)).toBe(true);
  list.scrollTop = 0;
  start();
  expect(move(target(list), 90)).toBe(true);
  expect(move(target(null), 40)).toBe(true);
  expect(move(target(null), 40, 2)).toBe(true);
  expect(move(target(null, true), 25)).toBe(false);
  let stopped = false;
  handlers.gesturestart({ cancelable: true, preventDefault: () => (stopped = true) });
  expect(stopped).toBe(true);
});
