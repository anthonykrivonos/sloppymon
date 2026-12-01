// Macro relief only: the shader lays individual tile faces and mortar in metre-space.
// The silhouette is real: each lower course casts a fine shadow on the one beneath it, the
// last course shows its scalloped toes, and the clay ridge rolls overlap rather than float.
import * as T from 'three';
export function courses(nCols, nRows) {
  const pos = [],
    col = [],
    norm = [],
    ix = [];
  const point = (x, y, z, l, n) => {
      pos.push(x, y, z);
      col.push(l, l, l);
      norm.push(...n);
      return pos.length / 3 - 1;
    },
    quad = (a, b, c, d) => ix.push(a, b, c, a, c, d),
    up = [0, 1, 0];
  for (let j = 0; j < nRows; j++) {
    const a = j / nRows - 0.5,
      b = (j + 1) / nRows - 0.5,
      shade = 0.965 + 0.028 * Math.sin(j * 2.37),
      num = j === nRows - 1 ? nCols * 2 : 2;
    let last;
    for (let i = 0; i <= num; i++) {
      const x = i / num - 0.5,
        y = 0.021 - (num > 2 && i % 2 === 0 ? 0.01 : 0),
        z = b - (num > 2 && i % 2 === 0 ? 0.003 : 0);
      const row = [
        point(x, 0.004, a, shade * 0.91, up),
        point(x, y, z, shade, up),
        point(x, 0.001, z, shade * 0.64, [0, 0, 1]),
      ];
      if (last) {
        quad(last[0], last[1], row[1], row[0]);
        quad(last[1], last[2], row[2], row[1]);
      }
      last = row;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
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
