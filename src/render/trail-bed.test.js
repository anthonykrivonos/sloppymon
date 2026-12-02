import { test, expect } from 'bun:test';
import * as T from 'three';
import { trafficAt, trailBeds } from './trail-bed.js';
import { shelterColumns } from './shelter-columns.js';
import { field, terrainCells } from './ground.js';
import { buildings, pathInfo, townInfo, townPavings } from '../atlas.js';
const tread = (x, z) => trafficAt(x, z, pathInfo(x, z), townInfo(x, z));
test('worn centres follow real Route 1, the forest bend and the narrower doorstep; untrodden margins survive', () => {
  const { door, town } = buildings.find((b) => b.id === 'home');
  const lane = townPavings[town].find((s) => s.ax === door.x && s.az === door.z);
  expect(lane).toBeDefined();
  const dx = lane.bx - lane.ax,
    dz = lane.bz - lane.az,
    n = Math.hypot(dx, dz);
  const x = lane.ax + dx * 0.45,
    z = lane.az + dz * 0.45;
  for (const [a, b] of [
    [0, 86],
    [-4, -25],
    [door.x, door.z],
    [x, z],
    [lane.bx, lane.bz],
  ])
    expect(tread(a, b)).toBeGreaterThan(0.96);
  expect(tread(-1.8, 86)).toBeLessThan(0.08);
  for (const offset of [-lane.width, lane.width])
    expect(tread(x - (dz * offset) / n, z + (dx * offset) / n)).toBeLessThan(0.23);
  expect(tread(-23, 94)).toBe(0);
});
test('consolidated fines and settled leaves are distinct, deterministic height, pigment and occupancy layers', () => {
  const size = 128,
    span = 1.92,
    N = size * size,
    make = () => {
      const b = new Uint8Array(5 * N * 4);
      trailBeds(b, size, span);
      return b;
    },
    a = make();
  expect(a).toEqual(make());
  const counts = [];
  for (const l of [3, 4]) {
    let n = 0,
      d = 0;
    for (let i = l * N * 4; i < (l + 1) * N * 4; i += 4) {
      n += a[i + 3] > 110;
      d += Math.abs(a[i] - 128) + Math.abs(a[i + 1] - 128);
    }
    expect(d).toBeGreaterThan(N);
    counts.push(n);
  }
  expect(counts[0]).not.toBe(counts[1]);
  expect(counts[1]).toBeGreaterThan(0.04 * N);
  expect(counts[1]).toBeLessThan(0.65 * N);
});
test('a moved real overhang changes the surveyed interval, not the entire plan or a circle around the camera', () => {
  const flat = { corners: new Float32Array((terrainCells + 1) ** 2), tread: new Uint8Array(16) },
    point = (t, x, z) => {
      const n = t.image.width;
      const k =
        (Math.floor(((z - field.top) * n) / field.depth) * n +
          Math.floor(((x - field.left) * n) / field.width)) *
        4;
      return Array.from(t.image.data.slice(k, k + 4));
    };
  const scan = (z) => {
    const sc = new T.Scene(),
      g = new T.BoxGeometry(7, 0.28, 2);
    g.translate(0, 3, z);
    g.computeBoundingBox();
    const m = new T.InstancedMesh(g, new T.MeshBasicMaterial(), 1);
    m.setMatrixAt(0, new T.Matrix4().makeTranslation(-9, 2.8, 90));
    sc.add(m);
    const s = shelterColumns(sc, flat, true),
      a = point(s.volume, -9, 93.5),
      b = point(s.volume, -9, 87);
    expect(s.count).toBe(1);
    expect(point(s.bed, -9, 93.5)[1]).toBe(0);
    for (const t of [s.volume, s.colour, s.bed, g, m.material]) t.dispose();
    return [a, b];
  };
  const p = scan(3.5),
    q = scan(-3);
  expect(p[0][2]).toBeGreaterThan(180);
  expect((p[0][0] * 64) / 255 - 6).toBeGreaterThan(5.3);
  expect(p[1][2]).toBe(0);
  expect(q[0][2]).toBe(0);
  expect(q[1][2]).toBeGreaterThan(180);
});
