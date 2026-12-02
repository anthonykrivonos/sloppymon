// Red has a closed anatomical cheek/palate/floor bag in his facial cage. Keep it connected to
// both lips. The donor 'teeth' are open fitting guides, not crowns; it is wrong to render them.
// These two dental arcades, attached gum collars and supported tongue occupy that real volume.
import { BufferAttribute, Vector3 } from 'three';
import { surface } from '../../../render/surfaces.js';
import { jawTravel } from './speech.js';
const enamel = surface('horn', { size: 0.0007, finish: 0.58 }),
  gingiva = surface('skin', { size: 0.00064, finish: 0.52 }),
  muscle = surface('slime', { size: 0.00059, finish: 0.39 });
// Atlas white sample used only for these authored tissues. No changes to the skin/eye map.
const white = [0.207763671875, 0.994873046875];
export function oralCavity(g, r, detail) {
  const a = g.attributes,
    m = g.morphAttributes,
    count = a.position.count,
    si = m.position.findIndex((x) => x.name === 'speech'),
    vi = m.position.findIndex((x) => x.name === 'vowel');
  const extra = Object.fromEntries(Object.keys(a).map((x) => [x, []])),
    indices = [],
    md = m.position.map(() => []),
    level = detail >= 0.8 ? 0 : detail >= 0.48 ? 1 : 2;
  function vertex(x, y, z, tag, paint, surf, carry = 0, vowel = 0) {
    const id = count + extra.position.length / 3,
      old = jawTravel(y, z, r);
    extra.position.push(x * r[0], y * r[1], z * r[2]);
    extra.normal.push(0, 0, 0);
    extra.color.push(...paint);
    extra.surf.push(...surf);
    extra.flow.push(0, 0, 0);
    extra.glow.push(0);
    extra.uv.push(...white);
    extra.redLens.push(...r, tag);
    md.forEach((d, i) =>
      d.push(
        0,
        i === si ? old[0] * carry : i === vi ? vowel * r[1] : 0,
        i === si ? old[1] * carry : i === vi ? -vowel * r[2] * 0.31 : 0,
      ),
    );
    return id;
  }
  function tri(a, b, c) {
    indices.push(a, b, c);
  }
  // Each crown and tongue is closed. Flip each part as a whole from its signed volume, not
  // using a view-dependent winding. The main mesh remains single-sided for correct occlusion.
  function orient(begin) {
    let vol = 0;
    const P = extra.position;
    for (let i = begin; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3).map((n) => (n - count) * 3);
      vol +=
        P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) +
        P[a + 1] * (P[b + 2] * P[c] - P[b] * P[c + 2]) +
        P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
    }
    if (vol < 0)
      for (let i = begin; i < indices.length; i += 3)
        [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  }
  function bridge(a, b) {
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length;
      tri(a[j], a[k], b[k]);
      tri(a[j], b[k], b[j]);
    }
  }
  function cap(row, reverse) {
    for (let j = 1; j < row.length - 1; j++)
      if (reverse) tri(row[0], row[j + 1], row[j]);
      else tri(row[0], row[j], row[j + 1]);
  }
  function arch(t, low) {
    const rx = low ? 0.325 : 0.352,
      rz = low ? 0.372 : 0.414,
      base = low ? 0.451 : 0.463;
    const x = rx * Math.sin(t),
      z = base + rz * Math.cos(t),
      dx = rx * Math.cos(t),
      dz = -rz * Math.sin(t),
      len = Math.hypot(dx, dz);
    return [x, z, dx / len, dz / len, -dz / len, dx / len];
  }
  const slots = [0, 0.228, 0.431, 0.641, 0.856, 1.074, 1.3];
  for (const low of [0, 1]) {
    const nTooth = [5, 4, 3][level],
      ng = [7, 5, 4][level];
    for (const side of [-1, 1])
      for (let j = 0; j < nTooth; j++) {
        const begin = indices.length,
          t = side * (slots[j] + slots[j + 1]) * 0.5,
          [x, z, tx, tz, nx, nz] = arch(t, low),
          L = arch(slots[j], low),
          R = arch(slots[j + 1], low),
          w = Math.hypot(L[0] - R[0], L[1] - R[1]) * 0.494,
          thick = (j < 2 ? 0.022 : j === 2 ? 0.03 : 0.04) * (low ? 0.86 : 1),
          tip =
            -0.639 + (low ? -0.057 : 0.014) * (1 - Math.cos(t)) + 0.0022 * Math.sin(j * 3.7 + side),
          height = (low ? 0.073 : 0.092) * (j === 2 ? 1.12 : 1),
          dir = low ? -1 : 1,
          n = j >= 3 ? 5 : [8, 6, 5][level],
          rings = [];
        for (const [u, ww, depth] of [
          [0, 0.67, 0.72],
          [0.37, 0.97, 1],
          [0.82, 1, 0.83],
          [1, 0.96, 0.41],
        ].filter((v, i) => (level === 0 && j < 3) || i !== 1)) {
          const row = [];
          for (let h = 0; h < n; h++) {
            const ang = (2 * Math.PI * h) / n,
              cos = Math.cos(ang),
              sin = Math.sin(ang),
              bx = Math.sign(cos) * Math.abs(cos) ** 0.57,
              bz = Math.sign(sin) * Math.abs(sin) ** 0.71,
              cross = bx * w * ww,
              out = bz * thick * depth + 0.0043 * u,
              cusp = (j === 2 ? 0.012 : j > 2 ? 0.008 : 0.0027) * (1 - bx * bx),
              y =
                tip +
                dir *
                  ((1 - u) * height +
                    u * (0.003 * bx * bx - cusp) +
                    side * (j === 0 ? 0.0012 : 0.0019) * bx),
              // A real crown has a warmer cervix and a slightly translucent incisal edge.
              shade = (j > 2 ? 0.87 : 1) * (0.94 + 0.044 * Math.sin(j * 1.78 + side * 0.62)),
              color = [
                (0.64 + 0.18 * u) * shade,
                (0.53 + 0.23 * u) * shade,
                (0.43 + 0.27 * u) * shade,
              ];
            row.push(
              vertex(
                x + tx * cross + nx * out,
                y,
                z + tz * cross + nz * out,
                low ? -5 : -4,
                color,
                enamel,
                low,
              ),
            );
          }
          if (rings.length) bridge(rings.at(-1), row);
          rings.push(row);
        }
        cap(rings[0], true);
        cap(rings.at(-1), false);
        orient(begin);
      }
    // Rounded gingival ridge behind the crowns; no enamel spans a diastema or buccal corridor.
    let prev, first;
    const begin = indices.length,
      nt = ng * 2;
    for (let j = 0; j <= nt; j++) {
      const t = (j / ng - 1) * 1.36,
        [x, z, tx, tz, nx, nz] = arch(t, low),
        base = low ? -0.72 : -0.539,
        dy = low ? -0.028 : 0.033;
      const row = [
        [-0.031, -0.04],
        [-0.008, -0.015],
        [0.02, 0.009],
        [0.023, 0.033],
        [-0.024, 0.049],
      ].map(([d, h], i) => {
        const rim = 0.0041 * Math.cos((2 * Math.PI * t) / 0.215);
        return vertex(
          x + nx * d,
          base + dy * 0.26 + (low ? -1 : 1) * (h + rim),
          z + nz * d,
          -6,
          i === 2 ? [0.31, 0.066, 0.06] : [0.21, 0.041, 0.043],
          gingiva,
          low,
        );
      });
      if (prev) bridge(prev, row);
      else first = row;
      prev = row;
    }
    cap(first, true);
    cap(prev, false);
    orient(begin);
  }
  // Tip rests behind the LOWER incisors. The dorsum is a grooved double curvature, not a flat
  // board behind the uppers. It follows the floor; consonant shape can raise the free blade.
  const begin = indices.length;
  let prev, first;
  const len = [8, 6, 4][level],
    cols = [12, 9, 7][level];
  for (let j = 0; j <= len; j++) {
    const t = j / len,
      z = 0.295 + 0.509 * t,
      widen = (0.111 + 0.147 * Math.sin(Math.PI * t) ** 0.61) * (1 - 0.92 * t ** 6),
      baseY = -0.69 + 0.027 * Math.sin(Math.PI * t) - 0.007 * t,
      round = 0.035 + 0.031 * Math.sin(t * Math.PI);
    const row = [];
    for (let h = 0; h < cols; h++) {
      const a = (2 * Math.PI * h) / cols,
        c = Math.cos(a),
        s = Math.sin(a),
        top = Math.max(0, s),
        groove = 0.012 * Math.exp(-16 * c * c) * top * (1 - t * t),
        x = c * widen,
        y = baseY + round * s * (1 - 0.74 * t ** 5) - groove,
        red = (0.325 + 0.11 * top) * (0.9 + 0.1 * t);
      row.push(
        vertex(
          x,
          y,
          z - 0.002 * x * x,
          -7,
          [red, 0.072 + 0.04 * top, 0.086 + 0.042 * top],
          muscle,
          0.44 + 0.23 * t,
          (0.013 + 0.031 * t * t) * top,
        ),
      );
    }
    if (prev) bridge(prev, row);
    else first = row;
    prev = row;
  }
  cap(first, true);
  cap(prev, false);
  orient(begin);
  // Vertex normals for the new closed volumes only. Existing face and eye normals are unchanged.
  const P = extra.position,
    N = extra.normal,
    A = new Vector3(),
    B = new Vector3(),
    C = new Vector3();
  for (let j = 0; j < indices.length; j += 3) {
    const [aa, b, c] = indices.slice(j, j + 3).map((n) => (n - count) * 3);
    A.fromArray(P, aa);
    B.fromArray(P, b).sub(A);
    C.fromArray(P, c).sub(A);
    B.cross(C);
    for (const i of [aa, b, c]) {
      N[i] += B.x;
      N[i + 1] += B.y;
      N[i + 2] += B.z;
    }
  }
  for (let i = 0; i < N.length; i += 3) A.fromArray(N, i).normalize().toArray(N, i);
  for (const [name, x] of Object.entries(extra)) {
    const orig = a[name],
      next = new Float32Array(orig.array.length + x.length);
    next.set(orig.array);
    next.set(x, orig.array.length);
    g.setAttribute(name, new BufferAttribute(next, orig.itemSize));
  }
  for (const type of ['position', 'normal'])
    m[type] = m[type].map((v, i) => {
      const b = new Float32Array(v.array.length + md[i].length);
      b.set(v.array);
      if (type === 'position') b.set(md[i], v.array.length);
      const at = new BufferAttribute(b, 3);
      at.name = v.name;
      return at;
    });
  const ix = new Uint16Array(g.index.count + indices.length);
  ix.set(g.index.array);
  ix.set(indices, g.index.count);
  g.setIndex(new BufferAttribute(ix, 1));
}
