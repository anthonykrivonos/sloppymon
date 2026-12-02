// One small mipmapped sheet for ambient and contact particles. The masks are distinct: density
// lobes in vapour, a toothed blade with a midrib, a cleft petal, drops, water rings and boot lugs.
import * as T from 'three';
import { clamp, noise, smooth } from './atlas.js';
export const AIR = Object.freeze({
  plume: 0,
  leaf: 1,
  petal: 2,
  pollen: 3,
  spray: 4,
  ring: 5,
  dust: 6,
  sole: 7,
});
const tile = 64;
let map;
const lobe = (x, y, a, b) => 1 - smooth(0.68, 1, Math.hypot(x / a, y / b));
export function airAtlas() {
  if (map) return map;
  const w = 4 * tile,
    h = 2 * tile,
    data = new Uint8Array(w * h * 4);
  for (let k = 0; k < 8; k++)
    for (let j = 0; j < tile; j++)
      for (let i = 0; i < tile; i++) {
        const x = ((i + 0.5) * 2) / tile - 1,
          y = ((j + 0.5) * 2) / tile - 1,
          n =
            0.53 * noise(x * 4 + 19, y * 4 + 72) +
            0.29 * noise(x * 9 + 7, y * 9 - 13) +
            0.18 * noise(x * 21, y * 21 + 32),
          r = Math.hypot(x, y);
        let a = 0,
          relief = 0.52,
          ridge = 0;
        if (k === AIR.dust) {
          // Fine billows breaking away from a heavier, low crescent of grit.
          const apron = 1 - smooth(0.22, 0.92, Math.hypot(x, y * 1.22 + 0.17) + (n - 0.5) * 0.35);
          const wisps = 1 - smooth(0.12, 0.58, Math.hypot(x + 0.31, y - 0.22) + (n - 0.53) * 0.64);
          a = Math.max(apron * 0.83, wisps * 0.56) * smooth(0.18, 0.78, n + 0.12);
          relief = 0.48 + 0.38 * n;
          ridge = clamp(0.56 - 0.29 * y + 0.24 * n);
        } else if (k === AIR.plume) {
          const soft = 1 - smooth(0.36, 0.91, r + (n - 0.5) * 0.54);
          a = soft * smooth(0.15, 0.78, n + 0.2 * (1 - r));
          relief = 0.28 + 0.65 * n;
          ridge = clamp(0.52 + 0.4 * (y - x) - 0.21 * r);
        } else if (k === AIR.leaf) {
          const u = (y + 1) * 0.5,
            half = 0.47 * Math.sin(Math.PI * u) ** 0.82 * (1 + 0.07 * Math.sin(y * 53)),
            mid = 0.105 * Math.sin(3.2 * u) - 0.04,
            d = Math.abs(x - mid);
          a = (1 - smooth(half - 0.045, half + 0.016, d)) * smooth(0, 0.09, u) * smooth(1, 0.94, u);
          ridge = Math.max(
            1 - smooth(0.012, 0.043, d),
            0.52 * (1 - smooth(0.04, 0.13, Math.abs(Math.sin(y * 29 - d * 21)))),
          );
          relief = 0.4 + 0.28 * (1 - d) + 0.1 * n;
        } else if (k === AIR.petal) {
          const d = Math.hypot(x / (0.66 + 0.16 * y), (y + 0.04) / 0.85),
            cleft = (1 - smooth(0.025, 0.16, Math.abs(x + 0.12 * y))) * smooth(0.48, 0.77, y);
          a = (1 - smooth(0.94, 1.04, d)) * (1 - cleft);
          relief = 0.52 + (0.37 * (y + 0.7)) / 1.7;
          ridge = 0.46 * (1 - smooth(0.02, 0.09, Math.abs(x - 0.09 * y)));
        } else if (k === AIR.ring) {
          const arc = noise(x * 7 + 11, y * 7 + 62),
            ring = Math.abs(r - 0.76);
          a = (1 - smooth(0.018, 0.085, ring)) * (0.21 + 0.79 * smooth(0.12, 0.8, arc));
          relief = 0.79;
          ridge = 0.64 + 0.28 * y;
        } else if (k === AIR.sole) {
          const shift = x + 0.1 * Math.sin(y * 3),
            outline = Math.max(
              lobe(shift + 0.06, y - 0.29, 0.4, 0.6),
              lobe(shift - 0.04, y + 0.53, 0.29, 0.29),
            );
          const tread = Math.abs(Math.sin(y * 24 + Math.abs(shift) * 10));
          a = outline * smooth(0.26, 0.72, tread) * (0.45 + 0.55 * n);
          relief = 0.48 + 0.16 * n;
        } else if (k === AIR.spray) {
          a = lobe(x, y, 0.29, 0.8);
          relief = 0.84;
          ridge = lobe(x + 0.095, y - 0.23, 0.1, 0.25);
        } else {
          a = (1 - smooth(0.36, 0.83, r)) * (0.75 + 0.25 * n);
          relief = 0.74 + 0.17 * n;
          ridge = 1 - smooth(0.15, 0.7, r);
        }
        const p = 4 * (((k >> 2) * tile + j) * w + (k % 4) * tile + i);
        data[p] = Math.round(clamp(relief) * 255);
        data[p + 1] = Math.round(clamp(ridge) * 255);
        data[p + 2] = Math.round(n * 255);
        data[p + 3] = Math.round(clamp(a) * 255);
      }
  map = new T.DataTexture(data, w, h, T.RGBAFormat);
  map.name = 'Wind, water and track masks';
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
