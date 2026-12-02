// Macro relief only: the shader lays individual tile faces and mortar in metre-space.
// The silhouette is real: each lower course casts a fine shadow on the one beneath it, the
// last course shows its scalloped toes, and the clay ridge rolls overlap rather than float.
import * as T from 'three';
import { surface } from '../../render/surfaces.js';
export function courses(nCols, nRows) {
  const pos = [],
    col = [],
    norm = [],
    surf = [],
    ix = [];
  const point = (x, y, z, l, kiln, n, batch) => {
      pos.push(x, y, z);
      // Hot and cool pockets in a firing change the oxide tint as well as its value.
      col.push(l * (1 + 0.035 * kiln), l * (1 - 0.033 * kiln), l * (1 - 0.071 * kiln));
      norm.push(...n);
      surf.push(...surface('tile', { size: 0.255, finish: 0.34 + 0.075 * kiln + 0.085 * batch }));
      return pos.length / 3 - 1;
    },
    quad = (a, b, c, d) => ix.push(a, b, c, a, c, d),
    up = [0, 1, 0];
  for (let j = 0; j < nRows; j++) {
    const a = j / nRows - 0.5,
      b = (j + 1) / nRows - 0.5,
      eave = j === nRows - 1,
      num = eave ? nCols * 2 : Math.max(2, Math.ceil(nCols / 4)),
      cuts = new Set(Array.from({ length: num + 1 }, (_, i) => i / num)),
      repair =
        nCols > 6 && j % 3 === 1
          ? (1 + ((j * 7 + nRows) % (nCols - 3)) + 0.5 * (j & 1)) / nCols
          : -2;
    if (repair > 0) {
      cuts.add(repair);
      cuts.add(repair + 1 / nCols);
    }
    const xs = [...cuts].sort((a, b) => a - b),
      section = (u, batch) => {
        const x = u - 0.5,
          i = Math.round(u * num),
          kiln =
            Math.sin((x + 0.5) * 7.3 + j * 1.76) * 0.63 + Math.cos(16 * x - 1.2 * j) * 0.37 + batch,
          shade = 0.94 + 0.088 * kiln + 0.027 * Math.sin(j * 2.37),
          y = 0.019 + 0.002 * kiln - (eave && i % 2 === 0 ? 0.009 : 0),
          z = b - (eave && i % 2 === 0 ? 0.003 : 0);
        return [
          point(x, 0.004, a, shade * 0.93, kiln, up, batch),
          point(x, y, z, shade, kiln, up, batch),
          point(x, y, z, shade * 0.85, kiln, [0, 0, 1], batch),
          point(x, 0.001, z, shade * 0.68, kiln, [0, 0, 1], batch),
        ];
      };
    let last, prior;
    for (let i = 1; i < xs.length; i++) {
      // Occasional replacements weather and glaze differently on either side of a joint.
      // Split their existing row at two actual tile edges; never overdraw the roof.
      const u = (xs[i] + xs[i - 1]) / 2,
        batch = u > repair && u < repair + 1 / nCols ? (j % 2 ? -0.94 : 0.86) : 0;
      if (!last || batch !== prior) last = section(xs[i - 1], batch);
      const row = section(xs[i], batch);
      quad(last[0], last[1], row[1], row[0]);
      quad(last[2], last[3], row[3], row[2]);
      last = row;
      prior = batch;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('surf', new T.Float32BufferAttribute(surf, 4));
  g.setIndex(ix);
  return g;
}
// Hollow half-round galvanised channel, one metre long along X. Bearings and the end caps
// are part of the section, rather than boxes painted to resemble a gutter.
export function halfRound() {
  const pts = [],
    idx = [],
    colors = [],
    ring = [];
  for (const rad of [0.071, 0.058])
    for (let i = 0; i <= 8; i++) {
      const a = (Math.PI * i) / 8;
      ring.push([-0.014 - rad * Math.sin(a), rad * Math.cos(a)]);
    }
  for (const x of [-0.5, 0.5])
    for (const [y, z] of ring) {
      pts.push(x, y, z);
      const k = 0.75 + (0.22 * (z / 0.071 + 1)) / 2;
      colors.push(k, k, k);
    }
  for (let i = 0; i < 8; i++) {
    idx.push(i, i + 18, i + 19, i, i + 19, i + 1);
    const a = i + 9;
    idx.push(a, a + 1, a + 19, a, a + 19, a + 18);
    for (const side of [0, 18]) {
      const j = side + i;
      idx.push(j, j + 1, j + 10, j, j + 10, j + 9);
    }
  }
  const g = new T.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
