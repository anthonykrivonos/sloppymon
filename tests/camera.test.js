import { expect, test } from 'bun:test';
import { clearView } from '../src/camera.js';

const target = { x: 10, y: 2, z: -4 };
// A wall standing `gap` metres behind the target (the camera sits toward +Z), `tall` metres high.
const wall =
  (gap, tall = 100) =>
  (x, y, z) =>
    z >= target.z + gap && y < tall;
test('the follow camera keeps its full distance when nothing is in the way', () => {
  expect(clearView(target, 0, 1, 6.36, 2.6, () => false)).toBe(6.36);
});
test('the camera always stops in front of the first obstacle, however close it is', () => {
  for (const gap of [0.05, 0.3, 0.6, 1, 1.4, 2.5, 4, 6.2]) {
    const distance = clearView(target, 0, 1, 6.36, 2.6, wall(gap));
    // Nothing in the game stands closer than 0.38 m to a wall; 0.1 m is the hard minimum.
    expect(distance, `wall at ${gap} m`).toBeLessThan(Math.max(gap, 0.1001));
    expect(distance).toBeGreaterThanOrEqual(0.1);
    // It does not give up more view than it has to: at most 0.7 m short of the wall.
    if (gap > 0.8) expect(gap - distance).toBeLessThan(0.71);
  }
  // A wall beyond the camera changes nothing.
  expect(clearView(target, 0, 1, 6.36, 2.6, wall(7))).toBe(6.36);
});
test('the camera looks over a low obstacle and works in any direction', () => {
  // A waist-high fence 3 m back: the sight line is already above it there.
  expect(clearView(target, 0, 1, 6.36, 2.6, wall(3, 2.5))).toBe(6.36);
  // The same wall, approached with the camera to the west.
  const west = (x, y) => x <= target.x - 2 && y < 100;
  const d = clearView(target, -1, 0, 6.36, 2.6, west);
  expect(d).toBeLessThan(2);
  expect(d).toBeGreaterThan(1.2);
});
