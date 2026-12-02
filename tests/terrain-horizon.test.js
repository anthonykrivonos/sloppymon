import { test, expect } from 'bun:test';
import { terrainHorizon } from '../src/render/terrain-horizon.js';
const dirs = Array.from({ length: 8 }, (_, i) => [
  Math.cos((i * Math.PI) / 4 + 0.18),
  Math.sin((i * Math.PI) / 4 + 0.18),
]);
test('terrain horizon agrees with direct rays at borders and within an asymmetric valley', () => {
  const w = 140,
    h = 92,
    s = 4,
    step = 0.6325,
    ys = Float32Array.from({ length: w * h }, (_, k) => {
      const x = k % w,
        z = Math.floor(k / w);
      return 4 * Math.sin(x * 0.15) + 0.018 * (x - z) ** 2 + 9 * Math.cos(z * 0.33);
    });
  const { horizon, open } = terrainHorizon(ys, w, h, s, step, dirs);
  for (let j = 0, k = 0; j < h / s; j++)
    for (let i = 0; i < w / s; i++, k++) {
      const x = i * s + 2,
        z = j * s + 2,
        y = ys[x + z * w];
      let sky = 0;
      for (let d = 0; d < 8; d++) {
        let slope = 0;
        for (const r of [3, 6, 11, 19, 32, 52, 80, 122, 176]) {
          const X = x + Math.round(dirs[d][0] * r),
            Z = z + Math.round(dirs[d][1] * r);
          if (X >= 0 && X < w && Z >= 0 && Z < h)
            slope = Math.max(slope, (ys[X + Z * w] - y) * (1 / (r * step)));
        }
        if (d < 4)
          expect(horizon[4 * k + d]).toBe(Math.round(((Math.atan(slope) * 2) / Math.PI) * 255));
        sky += 1 / (1 + slope * slope);
      }
      expect(open[k]).toBe(Math.round((255 * sky) / 8));
    }
});
