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
test('no two town names on the map run into each other, at the small size either', () => {
  // The names are SVG text in the map's own units: 11 of them a line on a wide map, 14 on a
  // phone held upright (src/ui/handheld-layout.css). PocketInk sets about 0.78 of a size a
  // letter. Found in play at 390 px: "Indica Plateau" ran into "Pooter City".
  const state = { party: [], player: { x: 0, z: 99 } },
    html = createAtlasArt({ ...atlas, shore })(state, { visited: ['pallet'] }, 'pallet');
  const marks = [
    ...html.matchAll(
      /<g class="fu-at-mark[^"]*" transform="translate\(([\d.]+) ([\d.]+)\)">.*?<text x="(-?[\d.]+)" y="(-?[\d.]+)" text-anchor="(\w+)" class="fu-at-label">([^<]*)<\/text>/g,
    ),
  ].map((m) => ({ px: +m[1], py: +m[2], dx: +m[3], dy: +m[4], anchor: m[5], name: m[6].replace(/&[^;]+;/g, 'x') }));
  expect(marks).toHaveLength(towns.length);
  for (const size of [11, 14]) {
    const boxes = marks.map((m) => {
      const w = m.name.length * size * 0.78,
        x = m.px + m.dx - (m.anchor === 'middle' ? w / 2 : m.anchor === 'end' ? w : 0);
      return { name: m.name, x0: x, x1: x + w, y0: m.py + m.dy - size * 0.8, y1: m.py + m.dy + size * 0.2 };
    });
    for (let i = 0; i < boxes.length; i++) {
      const a = boxes[i];
      // On the map: its picture is 620 units wide.
      expect(a.x0, `${a.name} at ${size}`).toBeGreaterThanOrEqual(0);
      expect(a.x1, `${a.name} at ${size}`).toBeLessThanOrEqual(620);
      for (let j = i + 1; j < boxes.length; j++) {
        const b = boxes[j],
          apart = a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0;
        expect(apart, `${a.name} and ${b.name} at ${size}`).toBe(true);
      }
    }
  }
});
