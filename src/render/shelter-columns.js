// A survey of what actually hangs over the field. Rasterise each static art prototype once;
// stamp it with the real instance transforms. In particular the little roof over the door is
// not the building's bounding box. A crown stores leaf area per cubic metre, not a solid lid.
import * as T from 'three';
import { buildings } from '../atlas.js';
import { SURF } from './surfaces.js';
import { canopyCover } from './canopy-atlas.js';
import { field, terrainCells } from './ground.js';
const addresses = new Map(
  buildings.map((b) => [`${Math.round(b.x * 10)},${Math.round(b.z * 10)}`, b]),
);
const modelCaches = [new WeakMap(), new WeakMap()];
const unit = (x) => Math.max(0, Math.min(1, x));
const byte = (x) => Math.round(255 * unit(x));
const elevation = (y) => byte((y + 6) / 64);
function model(geo, house) {
  const models = modelCaches[house ? 1 : 0];
  let cached = models.get(geo);
  if (cached !== undefined) return cached;
  const p = geo.attributes.position,
    s = geo.attributes.surf,
    col = geo.attributes.color,
    ind = geo.index?.array;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  let leaf = false;
  if (!house && s && max.y > 2.4)
    for (let i = 0; i < p.count; i += Math.max(1, Math.floor(p.count / 400))) {
      if (Math.round(s.getX(i)) === SURF.leaf && p.getY(i) > 2) {
        leaf = true;
        break;
      }
    }
  if (!house && !leaf) {
    models.set(geo, null);
    return null;
  }
  const pitch = Math.max(0.22, (max.x - min.x) / 112, (max.z - min.z) / 112),
    x0 = min.x - pitch,
    z0 = min.z - pitch,
    nx = Math.ceil((max.x - x0) / pitch) + 1,
    nz = Math.ceil((max.z - z0) / pitch) + 1,
    lo = new Float32Array(nx * nz).fill(Infinity),
    hi = new Float32Array(nx * nz).fill(-Infinity),
    area = new Float32Array(nx * nz),
    paint = [0, 0, 0],
    upper = house ? new Float32Array(nx * nz).fill(Infinity) : null,
    sections = house ? Array.from({ length: nz }, () => []) : null;
  let painted = 0;
  const emit = (i, j, y, leafArea) => {
    if (i < 0 || j < 0 || i >= nx || j >= nz) return;
    const k = j * nx + i;
    lo[k] = Math.min(lo[k], y);
    hi[k] = Math.max(hi[k], y);
    area[k] += leafArea;
    if (upper && y > 1.55) upper[k] = Math.min(upper[k], y);
  };
  // Buildings: sample the actual capped columns between projected faces. Even a near-vertical
  // wall contributes its outline. Leaves: integrate triangle area (both orientations); a narrow
  // twig or a hole in a branch whorl does not suddenly become an opaque canopy disc.
  for (let t = 0, end = ind?.length ?? p.count; t < end; t += 3) {
    const a = ind ? ind[t] : t,
      b = ind ? ind[t + 1] : t + 1,
      c = ind ? ind[t + 2] : t + 2;
    if (leaf && Math.round(s.getX(a)) !== SURF.leaf) continue;
    const x = p.getX(a),
      y = p.getY(a),
      z = p.getZ(a),
      dx = p.getX(b) - x,
      dy = p.getY(b) - y,
      dz = p.getZ(b) - z,
      ex = p.getX(c) - x,
      ey = p.getY(c) - y,
      ez = p.getZ(c) - z,
      cross = dx * ez - dz * ex,
      ar = 0.5 * Math.hypot(dy * ez - dz * ey, cross, dx * ey - dy * ex);
    if (ar < 1e-8) continue;
    if (col && (leaf || (Math.abs(cross) < ar * 0.9 && y > 0.7))) {
      painted += ar;
      paint[0] += (ar * (col.getX(a) + col.getX(b) + col.getX(c))) / 3;
      paint[1] += (ar * (col.getY(a) + col.getY(b) + col.getY(c))) / 3;
      paint[2] += (ar * (col.getZ(a) + col.getZ(b) + col.getZ(c))) / 3;
    }
    if (leaf) {
      const samples = Math.max(1, Math.min(96, Math.ceil((ar * 2.3) / (pitch * pitch))));
      for (let i = 0; i < samples; i++) {
        const u = Math.sqrt((i + 0.5) / samples),
          v = ((i + 1) * 0.61803398875 + (t % 13) * 0.077) % 1,
          f = u * (1 - v),
          g = u * v;
        // The broadleaf carrier is not itself a leaf. Survey the same cutout as the sun,
        // otherwise small open shoots would become solid lids in sky fill and bed litter.
        const chart = geo.attributes.crownUv;
        const areaFraction = chart
          ? canopyCover(
              (1 - u) * chart.getX(a) + f * chart.getX(b) + g * chart.getX(c),
              (1 - u) * chart.getY(a) + f * chart.getY(b) + g * chart.getY(c),
            )
          : 1;
        if (areaFraction < 0.015) continue;
        emit(
          Math.floor((x + f * dx + g * ex - x0) / pitch),
          Math.floor((z + f * dz + g * ez - z0) / pitch),
          y + f * dy + g * ey,
          (ar * areaFraction) / samples,
        );
      }
    } else {
      // A door canopy and the step below it do NOT make a solid pillar. Slice the model at
      // waist height and use winding to find the actual occupied wall section under each roof.
      if (Math.min(y, y + dy, y + ey) < 1.24 && Math.max(y, y + dy, y + ey) >= 1.24) {
        const cuts = [];
        for (const [i, j] of [
          [a, b],
          [b, c],
          [c, a],
        ]) {
          const iy = p.getY(i),
            jy = p.getY(j);
          if (iy < 1.24 === jy < 1.24) continue;
          const f = (1.24 - iy) / (jy - iy);
          cuts.push([
            p.getX(i) + (p.getX(j) - p.getX(i)) * f,
            p.getZ(i) + (p.getZ(j) - p.getZ(i)) * f,
          ]);
        }
        if (cuts.length === 2) {
          const [[ax, az], [bx, bz]] = cuts;
          if (Math.abs(az - bz) > 1e-6) {
            const inc = dy * ez - dz * ey < 0 ? 1 : -1;
            for (
              let j = Math.max(0, Math.ceil((Math.min(az, bz) - z0) / pitch - 0.5));
              j < nz && z0 + (j + 0.5) * pitch < Math.max(az, bz);
              j++
            )
              sections[j].push([ax + ((bx - ax) * (z0 + (j + 0.5) * pitch - az)) / (bz - az), inc]);
          }
        }
      }
      if (Math.abs(cross) > 0.00002) {
        const i0 = Math.max(0, Math.ceil((Math.min(x, x + dx, x + ex) - x0) / pitch - 0.5)),
          i1 = Math.min(nx - 1, Math.floor((Math.max(x, x + dx, x + ex) - x0) / pitch - 0.5)),
          j0 = Math.max(0, Math.ceil((Math.min(z, z + dz, z + ez) - z0) / pitch - 0.5)),
          j1 = Math.min(nz - 1, Math.floor((Math.max(z, z + dz, z + ez) - z0) / pitch - 0.5));
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const X = x0 + (i + 0.5) * pitch - x,
              Z = z0 + (j + 0.5) * pitch - z,
              u = (X * ez - Z * ex) / cross,
              v = (dx * Z - dz * X) / cross;
            if (u >= 0 && v >= 0 && u + v <= 1) emit(i, j, y + u * dy + v * ey, 0);
          }
      }
      // Small facets and perfectly vertical edges can miss every cell centre.
      for (const q of [a, b, c])
        emit(
          Math.floor((p.getX(q) - x0) / pitch),
          Math.floor((p.getZ(q) - z0) / pitch),
          p.getY(q),
          0,
        );
    }
  }
  if (house)
    for (let j = 0; j < nz; j++) {
      const row = sections[j].sort((a, b) => a[0] - b[0]);
      let winding = 0,
        a = 0;
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        while (a < row.length && row[a][0] < x0 + (i + 0.5) * pitch) winding += row[a++][1];
        if (winding && Number.isFinite(hi[k])) lo[k] = Math.min(lo[k], 0.12);
        else if (Number.isFinite(upper[k])) lo[k] = upper[k];
      }
    }
  const reflect = paint.map((v) => byte(painted ? v / painted : 0.3));
  cached = {
    nx,
    nz,
    x0,
    z0,
    pitch,
    lo,
    hi,
    area,
    leaf,
    reflect,
    r: Math.hypot(Math.max(-min.x, max.x), Math.max(-min.z, max.z)),
  };
  models.set(geo, cached);
  return cached;
}
// Separable area average: the fall/drift of last season's leaves outside the actual crown.
// It is static ground material. There are no particles, decals, moving tiles, or camera stamps.
function spread(src, n, r) {
  const tmp = new Float32Array(n * n),
    out = new Float32Array(n * n),
    w = 2 * r + 1;
  for (let j = 0; j < n; j++) {
    let s = 0;
    for (let x = -r; x <= r; x++) s += src[j * n + Math.max(0, x)];
    for (let i = 0; i < n; i++) {
      tmp[j * n + i] = s / w;
      s += src[j * n + Math.min(n - 1, i + r + 1)] - src[j * n + Math.max(0, i - r)];
    }
  }
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[Math.max(0, y) * n + i];
    for (let j = 0; j < n; j++) {
      out[j * n + i] = s / w;
      s += tmp[Math.min(n - 1, j + r + 1) * n + i] - tmp[Math.max(0, j - r) * n + i];
    }
  }
  return out;
}
const texture = (bytes, n, filter) => {
  const t = new T.DataTexture(bytes, n, n, T.RGBAFormat);
  t.minFilter = t.magFilter = filter;
  t.needsUpdate = true;
  return t;
};
export function shelterColumns(scene, survey, low) {
  const n = low ? 512 : 960,
    pitch = field.width / n,
    intervals = new Uint8Array(n * n * 4),
    pigments = new Uint8Array(n * n * 4),
    bed = new Uint8Array(n * n * 4),
    fall = new Uint8Array(n * n),
    built = new Uint8Array(n * n),
    near = new Uint8Array(n * n),
    m = new T.Matrix4(),
    world = new T.Matrix4();
  let count = 0;
  const index = (x, origin, span) => ((x - origin) * n) / span;
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh || !mesh.geometry?.attributes.position) continue;
    mesh.updateWorldMatrix(true, false);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      world.multiplyMatrices(mesh.matrixWorld, m);
      const e = world.elements,
        x = e[12],
        z = e[14],
        scale = Math.hypot(e[0], e[1], e[2]),
        b = addresses.get(`${Math.round(x * 10)},${Math.round(z * 10)}`);
      const g = mesh.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const house =
        !!b && g.boundingBox.max.y > 2.6 && g.boundingBox.max.x - g.boundingBox.min.x > b.w * 0.6;
      const c = model(g, house);
      if (!c) continue;
      count++;
      const radius = c.r * scale,
        i0 = Math.max(0, Math.floor(index(x - radius, field.left, field.width))),
        i1 = Math.min(n - 1, Math.ceil(index(x + radius, field.left, field.width))),
        j0 = Math.max(0, Math.floor(index(z - radius, field.top, field.depth))),
        j1 = Math.min(n - 1, Math.ceil(index(z + radius, field.top, field.depth))),
        s2 = scale * scale;
      const horizon = Math.ceil(16 / pitch);
      for (let j = Math.max(j0 - horizon, 0); j <= Math.min(j1 + horizon, n - 1); j++)
        near.fill(255, j * n + Math.max(0, i0 - horizon), j * n + Math.min(n, i1 + horizon + 1));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const dx = field.left + ((i + 0.5) * field.width) / n - x,
            dz = field.top + ((j + 0.5) * field.depth) / n - z,
            localX = (dx * e[0] + dz * e[2]) / s2,
            localZ = (dx * e[8] + dz * e[10]) / s2;
          let bot = 0,
            top = -Infinity,
            lai = 0,
            cover = 0;
          for (const a of [-0.24, 0.24])
            for (const b of [-0.24, 0.24]) {
              const u = Math.floor(
                  (localX + ((e[0] * a + e[2] * b) * pitch) / s2 - c.x0) / c.pitch,
                ),
                v = Math.floor((localZ + ((e[8] * a + e[10] * b) * pitch) / s2 - c.z0) / c.pitch);
              if (u < 0 || v < 0 || u >= c.nx || v >= c.nz) continue;
              const k = v * c.nx + u;
              if (!Number.isFinite(c.lo[k])) continue;
              bot += 0.25 * c.lo[k];
              top = Math.max(top, c.hi[k]);
              lai += c.area[k] / (c.pitch * c.pitch * 4);
              cover += 0.25;
            }
          if (!cover) continue;
          const at = j * n + i,
            k = 4 * at,
            y0 = e[13] + (bot * scale) / cover,
            y1 = e[13] + top * scale;
          if (c.leaf) fall[at] = Math.max(fall[at], byte(1 - Math.exp(-lai)));
          else built[at] = 255;
          if (c.leaf && intervals[k + 2] && intervals[k + 3] === 0) continue;
          const lower = elevation(y0 - (c.leaf ? 0.21 : 0.06)),
            upper = elevation(y1 + (c.leaf ? 0.21 : 0.07));
          intervals[k] = intervals[k + 2] ? Math.min(intervals[k], lower) : lower;
          intervals[k + 1] = Math.max(intervals[k + 1], upper);
          // Half the area per unit volume for isotropic leaves, reduced for transmission
          // and the open gaps within a finite clump, rather than treating a leaf as masonry.
          intervals[k + 2] = c.leaf
            ? Math.max(
                intervals[k + 2],
                byte(Math.min(2.6, (0.39 * lai) / Math.max(0.42, y1 - y0 + 0.42)) / 2.6),
              )
            : byte(cover);
          intervals[k + 3] = c.leaf ? 255 : 0;
          pigments[k] = c.reflect[0];
          pigments[k + 1] = c.reflect[1];
          pigments[k + 2] = c.reflect[2];
        }
    }
  }
  const tight = spread(fall, n, Math.max(1, Math.round(1.4 / pitch))),
    drift = spread(tight, n, Math.max(1, Math.round(2.35 / pitch))),
    lee = spread(built, n, Math.max(1, Math.round(2.1 / pitch)));
  const M = terrainCells,
    C = survey.corners,
    W = M + 1,
    S = Math.sqrt(survey.tread.length);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        o = k * 4,
        u = ((i + 0.5) * M) / n,
        v = ((j + 0.5) * M) / n,
        a = Math.floor(u),
        b = Math.floor(v),
        f = u - a,
        g = v - b,
        base = b * W + a;
      const h =
        f + g <= 1
          ? C[base] * (1 - f - g) + C[base + 1] * f + C[base + W] * g
          : C[base + W + 1] * (f + g - 1) + C[base + W] * (1 - f) + C[base + 1] * (1 - g);
      bed[o] = elevation(h);
      const wind = j * n + Math.max(i - Math.round(1 / pitch), 0);
      bed[o + 1] = Math.min(255, Math.round(0.42 * tight[k] + 0.86 * drift[wind]));
      bed[o + 2] = (near[k] ? 128 : 0) + Math.round(0.498 * lee[k]);
      const tx = Math.max(0, Math.min(S - 1.001, ((i + 0.5) * S) / n - 0.5)),
        tz = Math.max(0, Math.min(S - 1.001, ((j + 0.5) * S) / n - 0.5)),
        ix = Math.floor(tx),
        iz = Math.floor(tz),
        fx = tx - ix,
        fz = tz - iz,
        q = iz * S + ix,
        t = survey.tread;
      bed[o + 3] = Math.round(
        (1 - fz) * ((1 - fx) * t[q] + fx * t[q + 1]) +
          fz * ((1 - fx) * t[q + S] + fx * t[q + S + 1]),
      );
    }
  return {
    count,
    volume: texture(intervals, n, T.NearestFilter),
    colour: texture(pigments, n, T.NearestFilter),
    bed: texture(bed, n, T.LinearFilter),
  };
}
