import { test, expect } from 'bun:test';
import { wildBrush } from '../src/render/wild-brush.js';
const mover = (species = 'Rattata') => ({ species, behavior: 'chase', speed: 4, x: -0.1, z: 0 });
test('a wake follows actual ground contact and fades in place after the last stride', () => {
  const b = wildBrush(),
    a = mover(),
    p = { x: 1, z: 0 };
  for (let i = 0; i < 20; i++) {
    a.x += 0.05;
    b.step([a], p, 1 / 60);
  }
  expect(b.strip.x).toBe(a.x);
  expect(b.strip.tailX).toBeLessThan(a.x - 0.1);
  expect(b.strip.strength).toBeGreaterThan(0.9);
  const stop = b.strip.x;
  a.behavior = 'watch';
  for (let i = 0; i < 60; i++) b.step([a], p, 1 / 60);
  expect(b.strip.strength).toBe(0);
  expect(b.strip.x).toBe(stop);
});
test('water, hovering, idle and distant animals leave no blade trail; no marks bridge a jump', () => {
  const b = wildBrush(),
    p = { x: 0, z: 0 };
  b.step(
    [
      mover('Zubat'),
      { ...mover(), aquatic: true },
      { ...mover(), speed: 0 },
      { ...mover(), x: 10 },
    ],
    p,
    0.05,
  );
  expect(b.strip.strength).toBe(0);
  const a = mover();
  b.step([a], p, 0.05);
  a.x = 5;
  b.step([a], p, 0.05);
  expect(b.strip.tailX).toBe(5);
  b.clear();
  expect(b.strip.strength).toBe(0);
});
