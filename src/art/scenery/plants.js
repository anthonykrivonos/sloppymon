import { PI, TAU, random, cache, forge, mesh, cyl, box, tint, white } from './kit.js';
import { soft, clump, limb, ramp, smoothstep } from './soft.js';

import { posy, LEAF, BLOOM, BARK, leafPaint, frond, daisy, softMesh } from './trees.js';
export { tree, shrub, posy } from './trees.js';

function bladeGeo() {
  return cache('blade', () => {
    const o = forge(),
      a = [-0.48, 0, 0],
      b = [0.48, 0, 0],
      u = [-0.33, 0.53, 0.11],
      v = [0.33, 0.5, 0.13],
      t = [0.08, 1, 0.42];
    o.tri(a, [0, 0.52, 0.23], u, 0.59, 0.88, 0.74);
    o.tri(a, b, [0, 0.52, 0.23], 0.6, 0.68, 0.81);
    o.tri(b, v, [0, 0.52, 0.23], 0.68, 0.88, 0.84);
    o.tri(u, [0, 0.52, 0.23], t, 0.75, 0.87, 1);
    o.tri([0, 0.52, 0.23], v, t, 0.86, 0.88, 1);
    return o.done();
  });
}
export function blade(g, c, x, y, z, w, h, d, yaw = 0, tilt = 0) {
  const m = mesh(g, bladeGeo(), c, x, y, z, w, h, d);
  m.rotation.set(tilt, yaw, 0, 'YXZ');
  return m;
}
function bloomGeo() {
  return cache('cupped-daisy', () => {
    const o = forge(),
      n = 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        p = (r, t, h) => [Math.cos(a + t) * r, h, Math.sin(a + t) * r],
        b = p(0.12, 0, -0.05),
        s = p(0.65, -0.39, 0.04),
        t = p(1, -0.19, 0.32),
        u = p(0.99, 0.21, 0.29),
        v = p(0.63, 0.4, 0.05);
      o.tri(b, s, t, 0.76, 0.91, 1);
      o.tri(b, t, u, 0.8, 1, 0.98);
      o.tri(b, u, v, 0.81, 1, 0.91);
    }
    return o.done();
  });
}
export function bloom(g, c, x, y, z, sz, yaw = 0, tilt = 0.32) {
  const m = mesh(g, bloomGeo(), c, x, y, z, sz, sz, sz);
  m.rotation.set(tilt, yaw, 0, 'YXZ');
  cyl(g, '#efc868', x, y + 0.018, z + 0.012, sz * 0.27, 0.042, 6);
}
// A whole box is a handful of painterly leaf and petal strokes, not fifty stems.
export function flowerBox(f, x, y, w, c = '#ac7256', v = 0) {
  box(f, c, x, y, 0.22, w, 0.27, 0.49);
  box(f, tint(c, white, 0.35), x, y + 0.09, 0.24, w + 0.08, 0.087, 0.55);
  box(f, '#5a4034', x, y + 0.145, 0.24, w - 0.09, 0.035, 0.4);
  posy(f, x, y + 0.13, 0.24, w - 0.12, v);
}
export function grass(g, v) {
  const r = random(v + 41);
  for (let i = 0; i < 10; i++) {
    const a = r() * TAU,
      d = r() * 0.22;
    blade(
      g,
      i % 3 === 0 ? '#9eae60' : i % 3 === 1 ? '#7c9c55' : '#618954',
      d * Math.cos(a),
      0,
      d * Math.sin(a),
      0.1 + r() * 0.11,
      0.3 + r() * 0.48,
      0.28 + r() * 0.18,
      a,
      r() * 0.29,
    );
  }
}
const kind4 = (v) => (((v | 0) % 4) + 4) % 4;
/** A low mound of leaves crowned with blossoms, two colours to a bed. */
export function flowers(g, v) {
  const k = kind4(v);
  softMesh(
    g,
    cache(`bed:${k}`, () => {
      const S = soft(),
        r = random(815 + k * 19),
        leaves = [];
      // One broad mound and two smaller ones beside it.
      leaves.push({ c: [0, 0.04, 0], r: [0.62, 0.25, 0.52], f: 2 });
      for (let i = 0; i < 2; i++) {
        const a = r() * TAU + i * 2.6;
        leaves.push({
          c: [Math.cos(a) * 0.5, 0.03, Math.sin(a) * 0.42],
          r: [0.34, 0.2 + r() * 0.04, 0.32],
          f: 2,
        });
      }
      clump(S, leaves, {
        paint: leafPaint(LEAF.bush),
        seed: k + 5,
        floor: 0,
        lump: 0.04,
        bend: 0.3,
      });
      const pair = [
        [BLOOM.red, BLOOM.gold],
        [BLOOM.pink, BLOOM.white],
        [BLOOM.gold, BLOOM.white],
        [BLOOM.red, BLOOM.pink],
      ][k];
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4 + 1 + r() * 0.4,
          d = Math.sqrt((i + 0.3) / 10) * 0.6,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d * 0.8;
        daisy(S, [x, 0.31 - 0.17 * (d / 0.6) ** 2, z], [x * 1.2, 1, z * 1.2], 0.135, pair[i % 2]);
      }
      return S.geometry();
    }),
  );
}
/** A rosette of arching fronds. */
export function fern(g, v) {
  const k = kind4(v);
  softMesh(
    g,
    cache(`fern:${k}`, () => {
      const S = soft(),
        r = random(10 + k * 7),
        a0 = r() * TAU,
        n = 6 + (k % 2);
      for (let i = 0; i < n; i++)
        frond(
          S,
          [0, 0.04, 0],
          a0 + (i / n) * TAU + (r() - 0.5) * 0.3,
          0.78 + r() * 0.25,
          0.17,
          0.72 + r() * 0.2,
          0.7 + r() * 0.2,
          k === 3 ? LEAF.dusk : LEAF.bush,
          4,
        );
      return S.geometry();
    }),
  );
}
/** A sawn stump: flared roots, smooth bark and a pale cut face with a darker heart. */
export function stump(g, v) {
  softMesh(
    g,
    cache('stump', () => {
      const S = soft(),
        wood = ramp('#b98248', '#e9c58a', '#f6dba6'),
        path = [
          [0, -0.35, 0],
          [0, 0, 0],
          [0, 0.16, 0],
          [0, 0.45, 0],
          [0, 0.7, 0],
        ];
      limb(
        S,
        path,
        [0.5, 0.5, 0.47, 0.44, 0.43],
        8,
        (t, d, p) => BARK.oak(0.45 + 0.4 * smoothstep(0, 0.5, p[1])),
        {
          swell: (i, a) =>
            1 + (0.22 + 0.12 * Math.cos(4 * a)) * Math.exp(-Math.max(0, path[i][1]) / 0.2),
        },
      );
      const heart = S.point([0, 0.712, 0], [0, 1, 0], wood(0.15)),
        ring = [],
        rim = [];
      for (let j = 0; j < 8; j++) {
        const a = -(j / 8) * TAU,
          x = Math.cos(a),
          z = Math.sin(a);
        ring.push(S.point([x * 0.23, 0.712, z * 0.23], [0, 1, 0], wood(0.95)));
        rim.push(S.point([x * 0.43, 0.704, z * 0.43], [0, 1, 0], wood(0.5)));
      }
      for (let j = 0; j < 8; j++) {
        const n = (j + 1) % 8;
        S.tri(heart, ring[j], ring[n]);
        S.quad(ring[j], rim[j], rim[n], ring[n]);
      }
      return S.geometry();
    }),
  );
}
