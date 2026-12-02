import { test, expect } from 'bun:test';
import { indexFieldPrompts } from '../src/field-prompts.js';
import { people, buildings, props } from '../src/atlas.js';
import { sites } from '../src/expeditions.js';
const ferries = [
  { x: 0, z: 116 },
  { x: -5, z: 219 },
  { x: 70, z: 140 },
];
const all = { people, buildings, sites, signs: props.filter((v) => v.kind === 'sign'), ferries };
const radius = (k, v) =>
  ({
    people: v.species && !v.sleepFlag ? 4.2 : 2.8,
    buildings: 2.28,
    sites: 2.35,
    signs: 1.65,
    ferries: 2.35,
  })[k];
const near = indexFieldPrompts(people, buildings, sites, props, ferries);
const at = (k, v) => (k === 'buildings' ? v.door : v);
test('every door, person, sign, site and ferry remains discoverable across cell boundaries and at maximum interaction radius', () => {
  let checked = 0;
  for (const [k, list] of Object.entries(all))
    for (const v of list) {
      const h = at(k, v),
        r = radius(k, v);
      for (let j = 0; j < 16; j++)
        for (const d of [0, r - 1e-6, r]) {
          const a = (j * Math.PI) / 8,
            b = near(h.x + Math.cos(a) * d, h.z + Math.sin(a) * d);
          expect(b[k]).toContain(v);
          checked++;
        }
    }
  expect(checked).toBeGreaterThan(13500);
});
test('broad phase leaves the same valid anchors and tie order as a whole-world scan, including negative cells and margins', () => {
  const points = [];
  for (let x = -130; x <= 252; x += 5.15)
    for (let z = -137; z <= 249; z += 5.4) points.push([x, z]);
  for (const [k, items] of Object.entries(all))
    for (const v of items) {
      const h = at(k, v);
      points.push([h.x, h.z], [Math.floor(h.x / 8) * 8, Math.ceil(h.z / 8) * 8]);
    }
  for (const [x, z] of points) {
    const bin = near(x, z);
    for (const k of Object.keys(all)) {
      const ok = (v) => {
        const h = at(k, v);
        return Math.hypot(h.x - x, h.z - z) < radius(k, v);
      };
      const expected = all[k].filter(ok),
        live = bin[k].filter(ok);
      if (expected.length !== live.length || !expected.every((v, i) => v === live[i]))
        throw Error(`Differing ${k} at ${x},${z}`);
    }
  }
  expect(points.length).toBeGreaterThan(5750);
});
