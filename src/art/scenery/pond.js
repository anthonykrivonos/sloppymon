import { TAU, cache, mesh, random } from './kit.js';
import { soft, ramp, clump, limb } from './soft.js';
import { bladeLeaf, corolla } from './foliage.js';
import { LEAF, BLOOM } from './trees.js';
// One quiet pool set into a level lot. At scale one the entire bank fits 7 x 4 m, centred
// on (0,0). Horizontal stretch does not raise the water (7 cm) or grow the rushes taller.
export const pondFootprint = [7, 4];
const body = ramp('#254b4c', '#376c69', '#58918a', '#98b6a2'),
  bank = ramp('#6c6850', '#978865', '#b7aa84'),
  pebble = ramp('#635e54', '#89857a', '#b8b6a0'),
  rush = ramp('#687c45', '#829455', '#aea76e');
function basin(v) {
  return cache('quiet-pond:' + v, () => {
    const S = soft('glass'),
      rd = random(311 + v * 17),
      n = 42,
      phase = rd() * TAU,
      level = 0.07,
      up = [0, 1, 0],
      edge = (a, k) => {
        const wob =
          1 +
          0.042 * Math.cos(2 * a + phase) +
          0.041 * Math.sin(3 * a - phase) +
          0.024 * Math.sin(5 * a + 1.3);
        return [3.35 * k * wob * Math.cos(a), 1.92 * k * wob * Math.sin(a)];
      },
      hub = S.point([0, level, 0], up, body(0.02)),
      ring = (k, h, fn) =>
        Array.from({ length: n }, (_, i) => {
          const a = (i * TAU) / n,
            [x, z] = edge(a, k);
          return S.point([x, h, z], up, fn(a), [0, 0, 0]);
        }),
      join = (a, b) => {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          S.quad(a[i], a[j], b[j], b[i]);
        }
      };
    let last = null;
    for (const [k, t] of [
      [0.39, 0.16],
      [0.73, 0.48],
      [0.91, 0.83],
    ]) {
      const row = ring(k, level, (a) => body(t + 0.055 * Math.sin(3 * a + k)));
      if (last) join(last, row);
      else for (let i = 0; i < n; i++) S.tri(hub, row[(i + 1) % n], row[i]);
      last = row;
    }
    S.use('soil', { size: 0.023, finish: 0.64 });
    last = ring(0.9, 0.057, (a) => bank(0.31));
    for (const [k, y, t] of [
      [0.94, 0.105, 0.51],
      [0.975, 0.081, 0.73],
      [1, 0, 0.52],
    ]) {
      const row = ring(k, y, (a) => bank(t + 0.09 * Math.sin(a * 4)));
      join(last, row);
      last = row;
    }
    const stones = [];
    for (let i = 0; i < 24; i++) {
      const a = ((i + rd() * 0.45) * TAU) / 24;
      if (Math.cos(2 * a - phase) > 0.71) continue;
      const [x, z] = edge(a, 0.94),
        s = 0.12 + rd() * 0.16;
      stones.push({
        c: [x, 0.075, z],
        r: [s * 1.37, s * 0.48, s * 0.84],
        yaw: -a + 0.4 * rd(),
        f: i % 3 ? 2 : 1,
      });
    }
    S.use('rock', { size: 0.052, finish: 0.64 });
    clump(S, stones, {
      paint: (l, p, i) => pebble(l * 0.82 + 0.05 * (i % 3)),
      seed: 311 + v,
      lump: 0.1,
      bend: 0.11,
      floor: 0.04,
    });
    for (const a of [phase + 1, phase + 3.1, phase + 4.3]) {
      const [x, z] = edge(a, 0.85);
      for (let i = 0; i < 11; i++) {
        const phi = rd() * TAU,
          o = [x + (rd() - 0.5) * 0.19, level, z + (rd() - 0.5) * 0.15];
        bladeLeaf(S, o, phi, 0.18 + rd() * 0.24, 0.008 + rd() * 0.012, 1.6 + rd(), 0.35, rush);
      }
      for (let i = 0; i < 2; i++) {
        const h = 0.55 + rd() * 0.34,
          dx = (rd() - 0.5) * 0.13;
        S.use('leaf', { size: 0.012 });
        limb(
          S,
          [
            [x, level, z],
            [x + dx, h, z + 0.04],
          ],
          [0.009, 0.006],
          4,
          () => rush(0.45),
        );
        S.use('bark', { size: 0.008 });
        limb(
          S,
          [
            [x + dx, h, z + 0.04],
            [x + dx * 1.1, h + 0.13, z + 0.052],
          ],
          [0.021, 0.017],
          6,
          () => [0.19, 0.105, 0.044],
          { cap: 2 },
        );
      }
    }
    for (let j = 0; j < 8; j++) {
      const a = phase + j * 2.4,
        [x, z] = edge(a, 0.57 + 0.18 * rd()),
        r = 0.085 + 0.082 * rd(),
        yy = level + 0.013;
      S.use('leaf', { size: r, thin: 0.36 });
      const c = S.point([x, yy, z], up, LEAF.bush(0.53)),
        rim = [];
      for (let k = 0; k < 12; k++) {
        const t = a + (TAU * k) / 12.5;
        rim.push(
          S.point(
            [x + r * Math.cos(t), yy + 0.004 * Math.sin(2 * t), z + r * 0.84 * Math.sin(t)],
            up,
            LEAF.bush(0.34 + 0.13 * Math.sin(t)),
            [Math.cos(t), 0, Math.sin(t)],
          ),
        );
      }
      for (let k = 1; k < rim.length; k++) S.tri(c, rim[k], rim[k - 1]);
      if (j === 2) corolla(S, [x + r * 0.46, yy + 0.025, z], [0.14, 1, 0.2], 0.069, BLOOM.white);
    }
    const g = S.geometry(),
      pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0) pos.setY(i, 0);
    g.computeBoundingBox();
    const b = g.boundingBox,
      scaleX = 7 / (b.max.x - b.min.x),
      scaleZ = 4 / (b.max.z - b.min.z);
    g.translate(-(b.min.x + b.max.x) / 2, 0, -(b.min.z + b.max.z) / 2);
    g.scale(scaleX, 1, scaleZ);
    return g;
  });
}
export function pond(g, v, o) {
  const s = o.scale ?? 1,
    num = (n) => (Number.isFinite(+n) && +n > 0 ? +n : 1),
    sx = o.width ? num(o.width) / 7 : num(Array.isArray(s) ? s[0] : s),
    sz = o.depth ? num(o.depth) / 4 : num(Array.isArray(s) ? s[1] : s);
  return mesh(g, basin(v & 3), '#fff', 0, 0, 0, sx, 1, sz);
}
