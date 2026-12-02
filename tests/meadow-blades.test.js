import { expect, test } from 'bun:test';
import { meadowBlades } from '../src/render/meadow-blades.js';
test('nine blades with articulated, twisting long leaves at the old 21-triangle cost', () => {
  const a = meadowBlades(),
    n = a.position.length / 3;
  expect(a).toEqual(meadowBlades());
  expect(a.index.length / 3).toBe(21);
  expect(Math.max(...a.index)).toBeLessThan(n);
  expect(a.lean.length).toBe(n * 2);
  expect(a.blade.length).toBe(n * 4);
  expect(a.position.every(Number.isFinite)).toBe(true);
  let roots = 0,
    tips = 0,
    twists = 0,
    prev;
  for (let i = 0; i < n; i++) {
    const [nx, nz, , pack] = a.blade.slice(i * 4, i * 4 + 4),
      t = pack % 2;
    if (t === 0) {
      roots++;
      prev = [nx, nz];
      expect(a.position[i * 3 + 1]).toBe(0);
    }
    if (t === 1) {
      tips++;
      expect(a.position[i * 3 + 1]).toBeGreaterThan(0.15);
      if (Math.hypot(nx - prev[0], nz - prev[1]) > 0.05) twists++;
    }
  }
  expect(roots).toBe(18);
  expect(tips).toBe(9);
  expect(twists).toBeGreaterThan(3);
});
