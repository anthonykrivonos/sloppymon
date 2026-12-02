// Use the original vertices outside the lodge sector; along the measured headwall spend
// vertices on survey breaks (saddles and spur toes), not on concentric sheets of triangles.
import * as T from 'three';
import { lodgeAspect, rangeCut, rangeUV } from './range-relief.js';
const N = 320,
  div = 64;
function levels(layer, u, part) {
  const levels = [0],
    ys = new Float64Array(div + 1),
    tol = 1.36 + layer * 0.13;
  if (part > 0.001) for (let j = 0; j <= div; j++) ys[j] = rangeCut(layer, u, j / div)[1];
  function split(i, j) {
    let best = tol,
      at = 0;
    if (part > 0.001)
      for (let k = i + 1; k < j; k++) {
        const d = Math.abs(ys[k] - (ys[i] + ((ys[j] - ys[i]) * (k - i)) / (j - i)));
        if (d > best) {
          best = d;
          at = k;
        }
      }
    if (at) {
      split(i, at);
      split(at, j);
    } else levels.push(j / div);
  }
  const step = part > 0.005 ? 16 : 8;
  for (let j = 0; j < div; j += step) split(j, j + step);
  return levels;
}
export function rangeMesh(layer) {
  const pos = [],
    uv = [],
    idx = [],
    blocks = [],
    p = new T.Vector3();
  let prior, first, box, start;
  for (let k = 0; k <= N; k++) {
    // Retain R2's exterior lattice exactly. Refine the new bearings at half the old angle.
    const count = k < N && lodgeAspect((k + 0.5) / N) > 0 ? 2 : 1;
    for (let h = 0; h < count; h++) {
      const u = (k + h / count) / N,
        part = lodgeAspect(u),
        ts = levels(layer, u, part);
      const b = pos.length / 3,
        column = { b, ts };
      for (const v of ts) {
        pos.push(...rangeCut(layer, u, v));
        uv.push(...rangeUV(layer, u, v));
      }
      if (prior) {
        let i = 0,
          j = 0;
        while (i < prior.ts.length - 1 || j < ts.length - 1) {
          const a = prior.b + i,
            c = b + j;
          if ((prior.ts[i + 1] ?? 2) <= (ts[j + 1] ?? 2)) {
            idx.push(a, c, a + 1);
            i++;
          } else {
            idx.push(a, c, c + 1);
            j++;
          }
        }
      }
      // Bounded consecutive index windows; retain an immutable index on every movement frame.
      if (!h && k % 8 === 0) {
        if (box) {
          for (let v = b; v < pos.length / 3; v++) box.expandByPoint(p.fromArray(pos, 3 * v));
          blocks.push({ box: box.expandByScalar(0.02), start, end: idx.length });
        }
        first ??= column;
        box = new T.Box3();
        start = idx.length;
      }
      for (let v = b; v < pos.length / 3; v++) box.expandByPoint(p.fromArray(pos, 3 * v));
      prior = column;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const normals = g.attributes.normal,
    v0 = new T.Vector3(),
    v1 = new T.Vector3();
  for (let j = 0; j < first.ts.length; j++) {
    const k = prior.b + j;
    v0.fromBufferAttribute(normals, j).add(v1.fromBufferAttribute(normals, k)).normalize();
    normals.setXYZ(j, v0.x, v0.y, v0.z);
    normals.setXYZ(k, v0.x, v0.y, v0.z);
  }
  // A contiguous visible arc may cross north/u=0. A second set of static indices lets it
  // wrap in the same draw, without a new buffer upload or vertex duplication every frame.
  const total = idx.length,
    hits = new Uint8Array(blocks.length);
  g.setIndex(idx.concat(idx));
  g.setDrawRange(0, total);
  g.userData.uniqueIndices = total;
  function select(frustum) {
    let count = 0;
    for (let i = 0; i < blocks.length; i++)
      count += hits[i] = +frustum.intersectsBox(blocks[i].box);
    if (!count || count === hits.length) {
      g.setDrawRange(0, count ? total : 0);
      return;
    }
    let last = 0,
      gap = 0,
      longest = 0;
    for (let k = 0; k < hits.length * 2; k++) {
      if (hits[k % hits.length]) gap = 0;
      else if (++gap > longest) {
        longest = gap;
        last = (k + 1) % hits.length;
      }
    }
    const head = blocks[last].start,
      tail = blocks[(last - longest + hits.length) % hits.length].start;
    g.setDrawRange(head, (tail - head + total) % total);
  }
  return { geometry: g, select };
}
