// A repeatable physical sample of the ground, 1.68 m square: small mineral fragments are
// embedded in fine earth. RG stores the height gradient (not brightness); B the aggregate's
// mineral value and A the exposed stone. Generated once. Mipmaps average away sub-pixel relief.
import * as T from 'three';
import { rand32 } from '../atlas.js';
export const SAMPLE_METRES = 1.68;
export function aggregateTile() {
  const N = 256,
    C = 32,
    rng = rand32(0x51ea),
    cells = Array.from({ length: C * C }, () => ({
      x: 0.08 + 0.84 * rng(),
      z: 0.08 + 0.84 * rng(),
      a: 0.17 + 0.42 * rng(),
      b: 0.13 + 0.29 * rng(),
      bearing: Math.PI * rng(),
      mineral: rng(),
      rise: 0.003 + 0.012 * rng(),
    }));
  for (const c of cells) {
    c.co = Math.cos(c.bearing);
    c.si = Math.sin(c.bearing);
  }
  const y = new Float32Array(N * N),
    bytes = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) * C) / N,
        v = ((j + 0.5) * C) / N,
        k = j * N + i;
      let h = 0,
        show = 0,
        stone = 0.5;
      for (let t = -1; t <= 1; t++)
        for (let s = -1; s <= 1; s++) {
          const x = Math.floor(u) + s,
            z = Math.floor(v) + t,
            c = cells[(z & (C - 1)) * C + (x & (C - 1))];
          const dx = u - x - c.x,
            dz = v - z - c.z,
            ax = (c.co * dx + c.si * dz) / c.a,
            az = (c.co * dz - c.si * dx) / c.b;
          const face = Math.max(0, 1 - Math.sqrt(ax * ax + az * az));
          const cap = Math.sqrt(face) * c.rise;
          if (cap > h) {
            h = cap;
            show = Math.min(1, face * 5);
            stone = c.mineral;
          }
        }
      const grit = rng() - 0.5;
      y[k] = h + 0.0018 * grit;
      bytes[k * 4 + 2] = Math.round(255 * (0.45 + 0.13 * grit + show * (stone - 0.43) * 0.75));
      bytes[k * 4 + 3] = Math.round(255 * show);
    }
  const at = (i, j) => y[(j & 255) * N + (i & 255)],
    pack = (v) => Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, v)));
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = (j * N + i) * 4;
      bytes[k] = pack(((at(i + 1, j) - at(i - 1, j)) * N) / (2 * SAMPLE_METRES));
      bytes[k + 1] = pack(((at(i, j + 1) - at(i, j - 1)) * N) / (2 * SAMPLE_METRES));
    }
  return tile(bytes, N);
}
// A separate sample of the bottom few centimetres of the meadow: overlapping curved leaves
// with a dark root, central vein and a brighter tip. Taller blades are actual moving geometry.
export function swardTile() {
  const N = 256,
    bytes = new Uint8Array(N * N * 4),
    rng = rand32(0x17ad);
  for (let k = 0; k < bytes.length; k += 4) {
    bytes[k] = bytes[k + 1] = 127;
    bytes[k + 2] = 72 + 38 * rng();
    bytes[k + 3] = 30;
  }
  for (let b = 0; b < 4200; b++) {
    const x = rng() * N,
      y = rng() * N,
      a = rng() * 6.283,
      dx = Math.cos(a),
      dy = Math.sin(a),
      length = 4 + 22 * rng(),
      curl = (rng() - 0.5) * length * 0.7,
      w = 0.55 + rng() * 1.1,
      age = rng();
    for (let j = 0; j <= length; j++) {
      const t = j / length,
        bend = curl * t * t,
        px = x + dx * j - dy * bend,
        py = y + dy * j + dx * bend;
      for (let q = -1; q <= 1; q++) {
        const i = Math.floor(px + dy * q * w * (1 - t)),
          z = Math.floor(py - dx * q * w * (1 - t)),
          k = ((z & 255) * N + (i & 255)) * 4;
        bytes[k] = 127 + dx * q * 36;
        bytes[k + 1] = 127 + dy * q * 36;
        bytes[k + 2] = 111 + 72 * t + 26 * age + (q === 0 ? 14 : 0);
        bytes[k + 3] = 46 + 145 * age;
      }
    }
  }
  return tile(bytes, N);
}
function tile(bytes, N) {
  const t = new T.DataTexture(bytes, N, N, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
