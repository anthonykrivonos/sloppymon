import { expect, test } from 'bun:test';
import { createFollowArm, forecastWall } from '../src/follow-arm.js';
import { controlHints } from '../src/ui/control-hints.js';
test('open-ground sprint keeps a constant boom at 20–120 Hz, including alternating frame intervals', () => {
  for (const base of [1 / 20, 1 / 30, 1 / 60, 1 / 120]) {
    let target = 99,
      player = 99,
      prev = 99 + 6,
      arm = createFollowArm();
    for (let i = 0; i < 180; i++) {
      const dt = base * (i % 2 ? 0.78 : 1.22);
      player -= 7 * dt;
      target += (player - target) * (1 - Math.exp(-8 * dt));
      const d = arm.step(6, 6, 6, dt, i === 0),
        eye = target + d;
      expect(d).toBe(6);
      expect(eye).toBeLessThanOrEqual(prev + 1e-9);
      expect(Math.abs(eye - prev)).toBeLessThanOrEqual(7 * dt + 0.22);
      prev = eye;
    }
  }
});
test('walls cap travel, tiny gaps do not pump the lens, and it returns gently after the obstruction clears', () => {
  const arm = createFollowArm();
  arm.step(6, 6, 6, 1 / 60, true);
  expect(arm.step(6, 0.8, 0.8, 1 / 60)).toBe(0.8);
  for (let i = 0; i < 6; i++) expect(arm.step(6, 6, 6, 1 / 60)).toBe(0.8);
  let prev = 0.8;
  for (let i = 0; i < 120; i++) {
    const x = arm.step(6, 6, 6, 1 / 60);
    expect(x).toBeGreaterThanOrEqual(prev);
    expect(x - prev).toBeLessThan(0.45);
    prev = x;
  }
  expect(prev).toBeGreaterThan(5.99);
  expect(arm.floor(4, 5, 1 / 60, true)).toBe(5);
  expect(arm.floor(4, 4, 1 / 60)).toBeGreaterThan(4.8);
});
test('a side-on sprint sees a coming obstruction but open space does not shorten the lens', () => {
  const p = { x: 0, y: 1.2, z: 0 },
    w = (x, y, z) => x > 1 && z > 1 && z < 2,
    q = {};
  expect(forecastWall(p, 7, 0, 0, 1, 6, 2, w, q)).toBeLessThan(6);
  expect(forecastWall(p, 7, 0, 0, 1, 6, 2, () => false, q)).toBe(6);
  expect(forecastWall(p, 0, 0, 0, 1, 6, 2, w, q)).toBe(6);
});
test('touch guidance names usable controls and does not leak desktop shortcuts', () => {
  const t = controlHints(true),
    k = controlHints(false);
  expect(t.interact).toBe('A');
  expect(t.run).toBe('B');
  expect(t.start).toBe('TAP');
  expect(t.legend.flat().join(' ')).not.toMatch(/WASD|Shift|Esc|Enter|\bE\b/);
  expect(k.interact).toBe('E');
  expect(k.run).toBe('Shift');
});
