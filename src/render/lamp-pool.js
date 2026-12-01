// A projected lamp texture, not a disc forced through a hill. Clip the actual terrain's two
// triangles per cell against the lamp footprint, interpolating height on each triangle. The
// mesh follows creases exactly (even when the procedural height function curves between grid
// vertices). One draw, no uniforms or per-frame updates. Material/texture belong to caller.
import * as T from 'three';
import { height } from '../atlas.js';
import { field, terrainCells } from './ground.js';
const sides = 24,
  planes = Array.from({ length: sides }, (_, i) => [
    Math.cos(((i + 0.5) * 2 * Math.PI) / sides),
    Math.sin(((i + 0.5) * 2 * Math.PI) / sides),
  ]);
/** makeGroundPool(x,z,radius,material) -> positioned Mesh. Add it directly to the same space
 * as the terrain. Do not reposition it vertically. Dispose mesh.geometry when removing it. */
export function makeGroundPool(x, z, radius, material) {
  if (![x, z, radius].every(Number.isFinite) || radius <= 0)
    throw new RangeError('A ground pool needs a finite centre and positive radius');
  const { left, top, width, depth } = field,
    M = terrainCells,
    sx = width / M,
    sz = depth / M,
    base = height(x, z),
    pos = [],
    uv = [],
    idx = [],
    apothem = radius * Math.cos(Math.PI / sides);
  const a = Math.max(0, Math.floor((x - radius - left) / sx)),
    b = Math.min(M - 1, Math.floor((x + radius - left) / sx)),
    c = Math.max(0, Math.floor((z - radius - top) / sz)),
    d = Math.min(M - 1, Math.floor((z + radius - top) / sz));
  const corners = new Map();
  function point(i, j) {
    const key = j * (M + 1) + i;
    if (!corners.has(key)) {
      const px = left + (i / M) * width,
        pz = top + (j / M) * depth;
      corners.set(key, [px - x, Math.fround(height(px, pz)) - base + 0.012, pz - z]);
    }
    return corners.get(key);
  }
  function face(poly) {
    for (const [nx, nz] of planes) {
      const next = [];
      let old = poly[poly.length - 1],
        v = nx * old[0] + nz * old[2] - apothem;
      for (const cur of poly) {
        const w = nx * cur[0] + nz * cur[2] - apothem;
        if (v < 0 !== w < 0) {
          const t = v / (v - w);
          next.push([
            old[0] + (cur[0] - old[0]) * t,
            old[1] + (cur[1] - old[1]) * t,
            old[2] + (cur[2] - old[2]) * t,
          ]);
        }
        if (w <= 0) next.push(cur);
        old = cur;
        v = w;
      }
      if (next.length < 3) return;
      poly = next;
    }
    const k = pos.length / 3;
    for (const p of poly) {
      pos.push(...p);
      uv.push(0.5 + p[0] / (2 * radius), 0.5 - p[2] / (2 * radius));
    }
    for (let j = 1; j + 1 < poly.length; j++) idx.push(k, k + j, k + j + 1);
  }
  for (let j = c; j <= d; j++)
    for (let i = a; i <= b; i++) {
      const p = point(i, j),
        q = point(i + 1, j),
        r = point(i, j + 1),
        s = point(i + 1, j + 1);
      face([p, r, q]);
      face([q, r, s]);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, material);
  mesh.name = 'Grounded lamp pool';
  mesh.position.set(x, base, z);
  mesh.renderOrder = 2;
  return mesh;
}
