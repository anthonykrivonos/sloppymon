// Small, seamless *material* samples, not colour maps. Keep the model's own pigment. The
// millimetre marks go through the texture unit's mip filter, rather than sparkling as a
// procedural sine/hash would when the camera pulls back. Built once, only when a GL program uses them.
import * as T from 'three';
import { joinerySamples } from './joinery.js';

const TAU = 2 * Math.PI;
const sat = (x) => Math.min(1, Math.max(0, x));
const frac = (x) => x - Math.floor(x);
const mix = (a, b, t) => a + (b - a) * t;
const ease = (x) => (x = sat(x)) * x * (3 - 2 * x);
const wrap = (x, n) => ((x % n) + n) % n;
function generator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const rng = generator(45132);
const seeds = Float32Array.from({ length: 4096 }, rng);
const seed = (x, y, z = 0) =>
  seeds[(Math.imul(x, 157) + Math.imul(y, 379) + Math.imul(z, 569)) & 4095];
function noise(u, v, nx, ny, k) {
  const x = Math.floor((u *= nx)),
    y = Math.floor((v *= ny)),
    a = ease(frac(u)),
    b = ease(frac(v));
  const at = (i, j) => seed(wrap(i, nx), wrap(j, ny), k);
  return mix(mix(at(x, y), at(x + 1, y), a), mix(at(x, y + 1), at(x + 1, y + 1), a), b);
}
function filter(t) {
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
let solid, swatches;
// Four independent readings in one lookup: fog/cloud, distance to a pore, distance to a
// cell boundary (a rock fracture), and fine grit. All six faces of the volume repeat.
export function volume() {
  if (solid) return solid;
  const N = 48,
    C = 8,
    data = new Uint8Array(N ** 3 * 4);
  for (let z = 0, i = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++, i += 4) {
        const px = ((x + 0.5) * C) / N,
          py = ((y + 0.5) * C) / N,
          pz = ((z + 0.5) * C) / N;
        const X = Math.floor(px),
          Y = Math.floor(py),
          Z = Math.floor(pz);
        let a = 12,
          b = 12;
        for (let iz = Z - 1; iz <= Z + 1; iz++)
          for (let iy = Y - 1; iy <= Y + 1; iy++)
            for (let ix = X - 1; ix <= X + 1; ix++) {
              const k = wrap(ix, C) + C * wrap(iy, C) + C * C * wrap(iz, C);
              const dx = ix + 0.1 + 0.8 * seeds[k] - px,
                dy = iy + 0.1 + 0.8 * seeds[512 + k] - py,
                dz = iz + 0.1 + 0.8 * seeds[1024 + k] - pz;
              const d = dx * dx + dy * dy + dz * dz;
              if (d < a) {
                b = a;
                a = d;
              } else if (d < b) b = d;
            }
        const ax = px,
          ay = py,
          az = pz,
          A = Math.floor(ax),
          B = Math.floor(ay),
          D = Math.floor(az);
        const cloud = (dz) => {
          const at = (dx, dy) => seed(wrap(A + dx, C), wrap(B + dy, C), wrap(D + dz, C) + 13);
          return mix(
            mix(at(0, 0), at(1, 0), ease(frac(ax))),
            mix(at(0, 1), at(1, 1), ease(frac(ax))),
            ease(frac(ay)),
          );
        };
        data[i] = 255 * mix(cloud(0), cloud(1), ease(frac(az)));
        data[i + 1] = 255 * sat(Math.sqrt(a) * 1.12);
        data[i + 2] = 255 * sat((Math.sqrt(b) - Math.sqrt(a)) * 2.65);
        data[i + 3] = 255 * seed(x, y, z);
      }
  solid = filter(new T.Data3DTexture(data, N, N, N));
  solid.format = T.RGBAFormat;
  solid.wrapR = T.RepeatWrapping;
  solid.name = 'Surface grains · solid';
  return solid;
}

const S = 192;
// R is pigment, G physical relief, B how high a shaft stands (or polish), A is a second mask.
// Overdraw actual tapering, bent filaments instead of parallel stripes. Some cross neighbours;
// their roots, lengths, clump directions and pigment are independent. Tile in both directions.
function fibres(buf, base, hair = false) {
  const random = generator(hair ? 9022 : 9947);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = base + 4 * (x + y * S),
        bed = noise(x / S, y / S, 17, 3, 9);
      buf[d] = 50 + 54 * bed;
      buf[d + 1] = 27 + 41 * bed;
      buf[d + 2] = 10 + 35 * bed;
      buf[d + 3] = 255 * bed;
    }
  for (let j = 0; j < (hair ? 670 : 980); j++) {
    const x0 = random() * S,
      y0 = Math.floor(random() * S),
      len = (hair ? 0.22 + random() * 0.63 : 0.09 + random() * 0.39) * S;
    const phase = random(),
      life = 0.29 + random() * 0.71,
      dye = 0.31 + random() * 0.65;
    const lean = (random() - 0.5) * (hair ? 0.039 : 0.06),
      width = (hair ? 0.38 : 0.45) + random() * 0.6;
    for (let i = 0; i < len; i++) {
      const t = i / len,
        v = (y0 + i) / S;
      const wave =
        Math.sin(TAU * (v + (x0 / S) * 2.0)) +
        0.42 * Math.sin(TAU * (v * 2 - (x0 / S) * 3.0 + phase * 0.23));
      const cx =
        x0 +
        len * t * lean +
        (hair ? 3.8 : 2.0) * wave +
        Math.sin(TAU * (t * 0.65 + phase)) * (hair ? 0.8 : 1.35);
      const radius = width * (0.24 + 0.76 * Math.sqrt(1 - t)),
        taper = ease(i / 3) * ease((1 - t) * 11);
      const h = life * taper * (0.66 + 0.34 * Math.sin(Math.PI * t));
      for (let k = Math.floor(cx - 1); k <= Math.ceil(cx + 1); k++) {
        const w = sat(radius + 0.5 - Math.abs(k - cx)) * taper;
        if (!w) continue;
        const d = base + 4 * (wrap(k, S) + S * ((y0 + i) % S));
        buf[d] = mix(buf[d], 255 * dye * (0.79 + 0.21 * t), w * 0.88);
        buf[d + 1] = Math.max(buf[d + 1], 255 * (0.23 + w * h * 0.76));
        buf[d + 2] = Math.max(buf[d + 2], 255 * w * h);
      }
    }
  }
}
// Staggered overlapping plates. The lower edge of the upstream plate occludes the next
// row; an asymmetric crown and pores break up the highlight on each individual scale.
function plate(u, v, feather) {
  let x = u * 4,
    y = v * (feather ? 2 : 4);
  x += (noise(u, v, 4, 4, 17) - 0.5) * (feather ? 0.1 : 0.23);
  y += (noise(u, v, 4, 4, 29) - 0.5) * (feather ? 0.08 : 0.2);
  const row = Math.floor(y),
    fy = frac(y);
  for (let r = row - 1; r <= row; r++) {
    const u1 = x + (r & 1) * 0.5,
      cell = Math.floor(u1),
      dx = frac(u1) - 0.5;
    const w = Math.abs(dx) * 2,
      age = y - r;
    const tip = 1.03 + (feather ? 0.77 : 0.48) * (1 - Math.pow(w, feather ? 1.6 : 2.35));
    if (age > tip && r < row) continue;
    const id = seed(wrap(cell, 4), wrap(r, feather ? 2 : 4), feather ? 91 : 80),
      lip = ease((tip - age) * (feather ? 11 : 12));
    const edge = ease((0.51 - Math.abs(dx)) * 17),
      dome = (1 - w * w) * edge;
    const shaft = Math.exp(-Math.abs(dx) * 51) * ease((tip - age) * 6);
    const barb =
      0.5 +
      0.5 * Math.sin(TAU * (age * 14.0 - w * 3.8 + dx * 0.8 + noise(u, v, 14, 15, 64) * 0.55));
    const ridges = 0.5 + 0.5 * Math.cos(TAU * (w * 2.7 + age * 2.2 + id));
    if (feather)
      return [
        0.23 + 0.25 * id + 0.24 * lip + 0.1 * (barb - 0.5) + 0.18 * shaft,
        0.09 + 0.45 * dome + 0.24 * lip + 0.14 * shaft + 0.065 * barb,
        sat(0.16 + 0.45 * lip + 0.33 * shaft + 0.12 * barb),
        shaft,
      ];
    return [
      0.26 + 0.22 * id + 0.25 * lip + 0.1 * dome + 0.045 * ridges,
      0.08 + 0.43 * dome + 0.32 * lip + 0.08 * ridges,
      0.32 + 0.38 * lip + 0.25 * dome,
      id,
    ];
  }
  return [0.5, 0.5, 0.5, fy];
}
// Yarn goes over the crossing yarn, then under it. A three-over-one twill has a diagonal
// rib even where the individual fibres are just below a pixel. The weave repeats in 8 threads.
function weave(u, v) {
  const x = u * 8 + 0.1 * Math.sin(TAU * v * 2),
    y = v * 8 + 0.075 * Math.sin(TAU * u * 3);
  const i = Math.floor(x),
    j = Math.floor(y),
    over = ((i - j) & 3) !== 0;
  const warp = Math.sin(Math.PI * frac(x)),
    weft = Math.sin(Math.PI * frac(y));
  const top = over ? warp : weft,
    under = over ? weft : warp;
  const twist = 0.5 + 0.5 * Math.sin(TAU * (over ? 5 * x + y : 5 * y - x));
  const rise = Math.max(top * 0.91, under * 0.42),
    dye = seed(wrap(i, 8), wrap(j, 8), 61);
  return [
    0.22 + 0.38 * rise + 0.115 * twist + 0.14 * dye + (over ? 0.06 : 0),
    0.13 + 0.65 * rise + 0.09 * twist,
    top,
    +over,
  ];
}
function leaf(u, v) {
  const w = Math.abs(frac(u * 2) - 0.5) * 2,
    mid = Math.exp(-w * 27);
  const branches =
    Math.exp(-Math.abs(frac(v * 9 - w * 1.8 - 0.38 * w * w + 0.5) - 0.5) * 16) * (1 - w * 0.72);
  const lace = noise(u, v, 24, 13, 44);
  return [
    0.44 + 0.24 * mid + 0.14 * branches + 0.14 * (lace - 0.5),
    0.19 + 0.54 * mid + 0.29 * branches + 0.12 * lace,
    branches,
    mid,
  ];
}
// The integer slice is never filtered into the adjacent material. WebGL2 generates a separate
// mip pyramid for each slice; unlike a grid atlas it cannot bleed across material boundaries.
export const LAYER = Object.freeze({
  fur: 0,
  scales: 1,
  feathers: 2,
  leaf: 3,
  hair: 4,
  cloth: 5,
  wood: 6,
  bark: 7,
  brick: 8,
  roof: 9,
  paving: 10,
});
export function atlas() {
  if (swatches) return swatches;
  const n = Object.keys(LAYER).length,
    stride = S * S * 4,
    buf = new Uint8Array(stride * n);
  const samples = {
    ...joinerySamples({ noise, seed, ease, sat, frac, wrap }),
    leaf,
    cloth: weave,
    scales: (u, v) => plate(u, v, false),
    feathers: (u, v) => plate(u, v, true),
  };
  for (const [name, layer] of Object.entries(LAYER)) {
    const base = layer * stride;
    if (name === 'fur' || name === 'hair') {
      fibres(buf, base, name === 'hair');
      continue;
    }
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = (x + 0.5) / S,
          v = (y + 0.5) / S;
        const k = samples[name](u, v);
        const d = base + 4 * (x + y * S);
        for (let i = 0; i < 4; i++) buf[d + i] = 255 * sat(k[i]);
      }
  }
  swatches = filter(new T.DataArrayTexture(buf, S, S, n));
  swatches.anisotropy = 4;
  swatches.name = 'Surface samples · grain and relief';
  return swatches;
}

/** Optional: generate once on a loading screen, and upload now if the renderer already exists. */
export function warmSurfaces(renderer) {
  const grain = volume(),
    swatch = atlas();
  if (renderer) {
    renderer.initTexture(grain);
    renderer.initTexture(swatch);
  }
}
