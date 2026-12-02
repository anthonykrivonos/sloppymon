import { expect, test } from 'bun:test';
import { createAtlasArt, survey } from '../src/ui/atlas.js';
import { atlas, shore, towns, routes } from '../src/atlas.js';

import * as N from '../src/locales/names/index.js';
const { bounds } = atlas,
  mapXY = (x, z) => [
    34 + Math.min(1, Math.max(0, (x - bounds.minX) / (bounds.maxX - bounds.minX))) * 550,
    21 + Math.min(1, Math.max(0, (z - bounds.minZ) / (bounds.maxZ - bounds.minZ))) * 397,
  ];
test('the map panel draws its land from the real shoreline', () => {
  const strips = [
      ...survey(shore, mapXY, bounds).matchAll(/M([\d.]+) ([\d.]+)H([\d.]+)V([\d.]+)/g),
    ].map((m) => m.slice(1).map(Number)),
    drawn = (x, z) => {
      const [px, py] = mapXY(x, z);
      return strips.some(([x0, y0, x1, y1]) => px >= x0 && px <= x1 && py >= y0 && py <= y1);
    };
  expect(strips.length).toBeGreaterThan(300);
  // Every town is on drawn land, and so is every corner of a land trail that is on land.
  for (const t of towns) expect(drawn(t.x, t.z), t.name).toBe(true);
  for (const r of routes.filter((r) => !r.water))
    for (const [x, z] of r.points)
      if (shore(x, z) > 3) expect(drawn(x, z), `${r.name} ${x},${z}`).toBe(true);
  // Open sea, the river under Nugget Bridge and the lake under Silence Bridge are water.
  for (const [x, z] of [
    [120, 200],
    [-60, 180],
    [134, -98],
    [211, 29],
  ]) {
    expect(shore(x, z)).toBeLessThan(-2);
    expect(drawn(x, z), `${x},${z}`).toBe(false);
  }
});
test('the map still draws without a shoreline to survey', () => {
  const state = { party: [], player: { x: 0, z: 99 } },
    plain = createAtlasArt({ towns, routes, bounds })(state, { visited: ['pallet'] }, 'pallet'),
    surveyed = createAtlasArt({ ...atlas, shore })(state, { visited: ['pallet'] }, 'pallet');
  for (const html of [plain, surveyed]) {
    expect(html).toContain('fu-at-land');
    expect(html).toContain(N.placeName('Pallet Town'));
  }
  expect(surveyed.length).toBeGreaterThan(plain.length);
});
