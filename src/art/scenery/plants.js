import { PI, TAU, random, cache, mesh, cyl, box, tint, white, stock } from './kit.js';
import { soft, limb, ramp, smoothstep } from './soft.js';
import { posy, LEAF, BLOOM, BARK, frond, softMesh } from './trees.js';
import { bladeLeaf, spray, corolla, along, lamina } from './foliage.js';
import { components } from './pigment.js';
export { tree, shrub, posy } from './trees.js';
// Isolated leaves and flowers for a planter or a memorial. The geometry, including the grain
// of the lamina, can be shared even between plants of different colour.
export function blade(g, c, x, y, z, w, h, d, yaw = 0, tilt = 0) {
  const geo = cache('folded-leaf', () => {
    const S = soft('leaf');
    bladeLeaf(S, [0, 0, 0], PI * 0.5, 1, 0.44, 2.1, 1.1, ramp('#b0b0b0', '#fff'));
    return S.geometry();
  });
  const m = mesh(g, geo, c, x, y, z, w, h, d);
  m.rotation.set(tilt, yaw, 0, 'YXZ');
  return m;
}
export function bloom(g, c, x, y, z, sz, yaw = 0, tilt = 0.32) {
  const geo = cache('flower:' + components(c), () => {
    const S = soft('leaf');
    corolla(S, [0, 0, 0], [0, 1, 0], 1, ramp(tint(c, '#413827', 0.18), c, tint(c, white, 0.15)));
    return S.geometry();
  });
  const m = softMesh(g, geo);
  m.position.set(x, y, z);
  m.scale.setScalar(sz);
  m.rotation.set(tilt, yaw, 0, 'YXZ');
  return m;
}
export function flowerBox(f, x, y, w, c = '#ac7256', v = 0) {
  box(f, stock('wood', c), x, y, 0.22, w, 0.27, 0.49);
  box(f, stock('wood', tint(c, white, 0.35)), x, y + 0.09, 0.24, w + 0.08, 0.087, 0.55);
  box(f, stock('soil', '#5a4034'), x, y + 0.145, 0.24, w - 0.09, 0.035, 0.4);
  posy(f, x, y + 0.13, 0.24, w - 0.12, v);
}
export function grass(g, v, far = false) {
  v &= 3;
  return softMesh(
    g,
    cache(`grass-blades:${v}:${far}`, () => {
      const S = soft('leaf'),
        r = random(v + 41),
        n = far ? 6 : 18;
      for (let i = 0; i < n; i++) {
        const a = r() * TAU,
          w = 0.15 * r(),
          p = along([0, 0, 0], a, 0, w),
          L = 0.14 + 0.15 * r();
        bladeLeaf(
          S,
          p,
          a + 0.5 * r(),
          L,
          0.014 + 0.02 * r(),
          1.9 + r(),
          0.4 + r() * 0.38,
          i % 3 ? LEAF.bush : LEAF.birch,
          far,
        );
      }
      if (!far && v % 2) {
        const o = [0.1, 0, -0.03],
          p = [0.16, 0.66, -0.08];
        limb(S, [o, p], [0.008, 0.004], 3, () => LEAF.birch(0.4));
        spray(S, p, 0.7, 0.11, 0.041, 0.6, 0.4, (t) => BLOOM.gold(t * 0.7), r, {
          pairs: 3,
          needle: true,
          size: 0.014,
        });
      }
      return S.geometry();
    }),
  );
}
export function flowers(g, v, far = false) {
  v &= 3;
  return softMesh(
    g,
    cache(`meadow-bed:${v}:${far}`, () => {
      const S = soft('leaf'),
        r = random(815 + v * 19),
        petals = [
          [BLOOM.red, BLOOM.white],
          [BLOOM.pink, BLOOM.white],
          [BLOOM.gold, BLOOM.white],
          [BLOOM.red, BLOOM.gold],
        ][v];
      for (let i = 0; i < (far ? 7 : 13); i++) {
        const a = i * 2.4 + r() * 0.28,
          d = Math.sqrt((i + 0.25) / (far ? 7 : 13)) * 0.58,
          p = along([0, 0, 0], a, 0.009, d),
          qy = 0.16 + r() * 0.16,
          q = along(p, a + 0.3, qy, 0.04 + 0.05 * r());
        if (!far) {
          S.use('leaf', { size: 0.016 });
          limb(S, [p, q], [0.011, 0.006], 3, (t) => LEAF.bush(0.28 + 0.36 * t));
        }
        for (let j = 0; j < (far ? 2 : 4); j++) {
          const ang = a + j * 1.8,
            L = 0.12 + r() * 0.11;
          S.use('leaf', { size: 0.06, thin: 0.86 });
          lamina(
            S,
            p,
            ang,
            L,
            0.04 + r() * 0.023,
            0.58 + r() * 0.9,
            (r() - 0.5) * 0.65,
            LEAF.bush,
            0.44 + r() * 0.15,
            far || j % 2 === 0,
          );
        }
        corolla(
          S,
          q,
          [Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55],
          (far ? 0.091 : 0.067) + r() * 0.018,
          petals[i % 2],
          far,
        );
      }
      return S.geometry();
    }),
  );
}
export function fern(g, v, far = false) {
  v &= 3;
  return softMesh(
    g,
    cache(`bracken:${v}:${far}`, () => {
      const S = soft('leaf'),
        r = random(10 + v * 13),
        a0 = r() * TAU,
        n = (far ? 5 : 8) + (v % 2);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i * TAU) / n + (r() - 0.5) * 0.22,
          L = 0.52 + r() * 0.28;
        frond(
          S,
          [0, 0.03, 0],
          a,
          L,
          0.16 + r() * 0.07,
          1.05,
          0.82 + r() * 0.1,
          v === 3 ? LEAF.dusk : LEAF.bush,
          7,
          far,
        );
      }
      return S.geometry();
    }),
  );
}
export function stump(g, v) {
  return softMesh(
    g,
    cache('sawn-stump:' + (v & 3), () => {
      const S = soft('bark'),
        n = 12,
        wood = ramp('#9d714c', '#c19a6c', '#ddc5a2'),
        y = 0.7;
      limb(
        S,
        [
          [0, -0.35, 0],
          [0, 0, 0],
          [0, 0.16, 0],
          [0.01, 0.45, 0],
          [0.015, y, 0],
        ],
        [0.49, 0.49, 0.465, 0.44, 0.43],
        n,
        (t, d, p) => BARK.oak(0.35 + 0.38 * smoothstep(0, 0.5, p[1])),
        { swell: (i, a) => 1 + (0.18 + 0.13 * Math.cos(5 * a)) * Math.exp(-Math.max(0, i - 1)) },
      );
      S.use('wood', { flow: [0, 1, 0], size: 0.12 });
      const hub = S.point([-0.03, y + 0.009, 0], [0, 1, 0], wood(0.24));
      let prev = [];
      for (const [j, s] of [0.15, 0.18, 0.38, 0.41, 0.62, 0.66, 0.87, 1].entries()) {
        const ring = [];
        for (let i = 0; i < n; i++) {
          const a = (i * TAU) / n,
            k = 0.43 * s * (1 + 0.02 * Math.sin(a * 3 + v));
          ring.push(
            S.point(
              [0.015 + Math.cos(a) * k, y + 0.008 - s * 0.005, Math.sin(a) * k],
              [0, 1, 0],
              wood(j % 2 ? 0.33 : 0.65),
            ),
          );
        }
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n;
          if (prev.length) S.quad(prev[i], prev[k], ring[k], ring[i]);
          else S.tri(hub, ring[k], ring[i]);
        }
        prev = ring;
      }
      return S.geometry();
    }),
  );
}
