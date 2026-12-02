// Draw exactly the same terrain triangles, vertices, UVs, normals and collision heights. Pack
// the indices of visible survey blocks into the one terrain draw; never decimate the far shore.
import * as T from 'three';
export function terrainWindow(g, cells, step = 16) {
  const src = g.index.array,
    p = g.attributes.position,
    blocks = [],
    point = new T.Vector3();
  for (let j = 0; j < cells; j += step)
    for (let i = 0; i < cells; i += step) {
      const x1 = Math.min(cells, i + step),
        z1 = Math.min(cells, j + step),
        ids = new src.constructor((x1 - i) * (z1 - j) * 6),
        box = new T.Box3();
      for (let z = j; z <= z1; z++)
        for (let x = i; x <= x1; x++)
          box.expandByPoint(point.fromBufferAttribute(p, z * (cells + 1) + x));
      let at = 0;
      for (let z = j; z < z1; z++) {
        const n = (x1 - i) * 6,
          from = (z * cells + i) * 6;
        ids.set(src.subarray(from, from + n), at);
        at += n;
      }
      blocks.push({ ids, box: box.expandByScalar(0.01), visible: null });
    }
  const index = g.index;
  index.setUsage(T.DynamicDrawUsage);
  return (frustum) => {
    let changed = false;
    for (const b of blocks) {
      const show = frustum.intersectsBox(b.box);
      if (show !== b.visible) changed = true;
      b.visible = show;
    }
    if (!changed) return;
    let n = 0;
    for (const b of blocks)
      if (b.visible) {
        src.set(b.ids, n);
        n += b.ids.length;
      }
    g.setDrawRange(0, n);
    if (n) {
      index.clearUpdateRanges();
      index.addUpdateRange(0, n);
      index.needsUpdate = true;
    }
  };
}
