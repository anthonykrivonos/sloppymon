import { test, expect } from 'bun:test';
import { clearView, followClearance } from '../src/camera.js';
import { height, routes, towns } from '../src/atlas.js';
test('the static camera survey reuses only identical rays, not positions rounded to the same pixel', () => {
  let walls = 0,
    hills = 0;
  const probe = followClearance(
    () => {
      walls++;
      return false;
    },
    () => {
      hills++;
      return false;
    },
  );
  const a = { x: 1, y: 2, z: 3 };
  const args = [0, 1, 6, 2];
  const res = probe(a, ...args);
  expect(res).toEqual({ wall: 6, free: 6 });
  const n = walls;
  expect(n).toBeGreaterThan(20);
  for (let i = 0; i < 300; i++) probe({ ...a }, ...args);
  expect(walls).toBe(n);
  expect(hills).toBe(n);
  for (const k of ['x', 'y', 'z']) {
    const was = walls;
    a[k] += 1e-10;
    probe(a, ...args);
    expect(walls).toBeGreaterThan(was);
  }
  for (let i = 0; i < 4; i++) {
    const was = walls;
    args[i] += 1e-10;
    probe(a, ...args);
    expect(walls).toBeGreaterThan(was);
  }
});
test('cached outdoor distances stay exactly equal to the original two sweeps while walking, standing, orbiting and zooming along every route', () => {
  const wall = (x, y, z) => Math.abs(x + 7) < 0.65 && Math.abs(z + 12) < 5 && y < 11,
    hill = (x, y, z) => height(x, z) > y - 0.18;
  const probe = followClearance(wall, hill),
    places = [...routes.flatMap((r) => r.points), ...towns.map((t) => [t.x, t.z])];
  for (const [x, z] of places)
    for (const angle of [0, 0.45, 2.1])
      for (const range of [2.7, 5.6, 11.45]) {
        const target = { x, y: height(x, z) + 1.22, z },
          sx = Math.sin(angle),
          sz = Math.cos(angle),
          rise = range * 0.35;
        const w = clearView(target, sx, sz, range, rise, wall),
          g = clearView(target, sx, sz, range, rise, hill),
          expected = { wall: w, free: Math.min(w, Math.max(0.22 * range, g)) };
        expect(probe(target, sx, sz, range, rise)).toEqual(expected);
        expect(probe({ ...target }, sx, sz, range, rise)).toEqual(expected);
      }
});
