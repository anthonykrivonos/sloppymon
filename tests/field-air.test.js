import { test, expect } from 'bun:test';
import * as T from 'three';
import { createFieldAir, traceable } from '../src/field-air.js';
import { AIR, airAtlas } from '../src/air-atlas.js';
import { groundContact } from '../src/field-contact.js';
import { field, terrainCells as N } from '../src/render/ground.js';
import { height } from '../src/atlas.js';

test('feet and decals meet the visible triangle, not a separately curved height field', () => {
  for (const [i, j] of [
    [72, 115],
    [76, 122],
    [52, 111],
    [110, 30],
    [147, 159],
  ]) {
    const x = (f) => field.left + ((i + f) / N) * field.width,
      z = (f) => field.top + ((j + f) / N) * field.depth;
    const at = (u, v) => Math.fround(height(x(u), z(v)));
    for (const [u, v] of [
      [0.1, 0.38],
      [0.7, 0.77],
      [0.25, 0.75],
    ]) {
      const y =
        u + v <= 1
          ? (1 - u - v) * at(0, 0) + u * at(1, 0) + v * at(0, 1)
          : (u + v - 1) * at(1, 1) + (1 - u) * at(0, 1) + (1 - v) * at(1, 0);
      expect(groundContact(x(u), z(v))).toBeCloseTo(y, 5);
    }
  }
});
test('the eight particle textures have distinct covered regions and transparent gutters', () => {
  const tex = airAtlas(),
    { data, width } = tex.image;
  expect(airAtlas()).toBe(tex);
  expect(tex.generateMipmaps).toBe(true);
  const sums = new Set();
  for (const k of Object.values(AIR)) {
    const x = (k % 4) * 64,
      y = (k >> 2) * 64;
    let sum = 0,
      n = 0;
    for (let j = 0; j < 64; j++)
      for (let i = 0; i < 64; i++) {
        const a = data[((y + j) * width + x + i) * 4 + 3];
        sum += a * (1 + i + j);
        n += a > 15;
      }
    expect(n).toBeGreaterThan(80);
    expect(n).toBeLessThan(3700);
    expect(data[(y * width + x) * 4 + 3]).toBe(0);
    sums.add(sum);
  }
  expect(sums.size).toBe(8);
});
test('walking prints alternating boot soles on a dirt trail; waiting, travel and paving do not', () => {
  const s = new T.Scene(),
    a = createFieldAir(s, []);
  expect(traceable(0, 98)).toBe(true);
  expect(traceable(141, -6)).toBe(false);
  for (let i = 0; i < 30; i++) a.update(0, 99, 0.04, { moving: true, heading: Math.PI });
  expect(a.stats.sole).toBe(0);
  for (let i = 0; i < 25; i++) a.update(0, 99 - 0.13 * i, 0.03, { moving: true, heading: Math.PI });
  expect(a.stats.sole).toBeGreaterThanOrEqual(2);
  expect(a.stats.dust).toBeGreaterThan(0);
  const { aAt } = a.mesh.geometry.attributes,
    xs = [];
  for (let i = 0; i < a.mesh.geometry.instanceCount; i++)
    if (aAt.getW(i) === AIR.sole) xs.push(aAt.getX(i));
  expect(Math.min(...xs)).toBeLessThan(-0.05);
  expect(Math.max(...xs)).toBeGreaterThan(0.05);
  a.update(140, -6, 1 / 60, { moving: true });
  expect(a.stats.sole).toBe(0);
  expect(a.stats.dust).toBe(0);
  a.dispose();
  expect(s.children).toHaveLength(0);
});
test('canopies and chimneys emit locally; nothing switches the layer off, and spray comes off water', () => {
  const sc = new T.Scene(),
    sources = [
      { kind: 'plume', x: -2, y: 10, z: 96 },
      { kind: 'petal', x: 2, y: 7, z: 97, radius: 2.2 },
    ],
    a = createFieldAir(sc, sources, true);
  a.update(0, 98, 0.06);
  expect(a.stats.plume).toBeGreaterThan(0);
  expect(a.stats.petal + a.stats.pollen).toBeGreaterThan(0);
  expect(a.mesh.geometry.instanceCount).toBeLessThanOrEqual(48);
  // An old caller's motion flag is not an option of the layer any more: the air keeps moving.
  a.update(0, 98, 0.06, { still: true });
  expect(a.mesh.visible).toBe(true);
  expect(a.mesh.geometry.instanceCount).toBeGreaterThan(0);
  for (let i = 0; i < 14; i++) a.update(20, 160 + 0.16 * i, 0.04, { water: true, moving: true });
  expect(a.stats.ring).toBeGreaterThan(0);
  expect(a.stats.spray).toBeGreaterThan(0);
  expect(a.stats.sole + a.stats.plume + a.stats.petal).toBe(0);
  expect(a.mesh.castShadow).toBe(false);
  expect(a.mesh.receiveShadow).toBe(true);
  a.dispose();
});
