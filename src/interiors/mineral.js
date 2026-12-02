// Weathered outcrop: long joint planes run through tilted bedding; a chipped shoulder changes
// the silhouette. The normals carry the broad fractures, the rock shader the grains and pits.
import { dice, lit, mix, TAU } from './kit.js';
export function outcrop(r, x, z, rx, rz, h, colour, seed, standing = false, lichen = null) {
  const rand = dice(seed),
    sides = 11,
    twist = rand() * TAU,
    shear = (rand() - 0.5) * 0.35,
    radii = Array.from({ length: sides }, () => 0.77 + rand() * 0.29),
    angles = radii.map((_, i) => twist + ((i + (rand() - 0.5) * 0.46) * TAU) / sides),
    slopeX = (rand() - 0.5) * 0.19,
    slopeZ = (rand() - 0.5) * 0.13,
    breakAt = Math.floor(rand() * sides),
    levels = standing
      ? [
          [0, 0.9],
          [0.075, 1],
          [0.38, 0.91],
          [0.405, 0.85],
          [0.72, 0.78],
          [0.9, 0.67],
          [1, 0.33],
        ]
      : [
          [0, 0.85],
          [0.13, 1],
          [0.5, 0.91],
          [0.54, 0.87],
          [0.79, 0.7],
          [0.96, 0.43],
          [1, 0.26],
        ],
    rows = [],
    P = [],
    N = [],
    C = [],
    I = [];
  for (let j = 0; j < levels.length; j++) {
    const [t, scale] = levels[j];
    rows.push(
      angles.map((a, i) => {
        const c = Math.cos(a),
          s = Math.sin(a),
          notch = i === breakAt && t > 0.4 ? 0.78 : 1,
          rad = radii[i] * scale * notch,
          y =
            t === 0
              ? 0
              : Math.max(
                  0.022,
                  t +
                    (slopeX * c + slopeZ * s) * Math.min(t, 1 - 0.6 * t) +
                    0.012 * Math.sin(3 * a + j * 0.2),
                );
        return [x + rx * (rad * c + t * shear), h * y, z + rz * rad * s];
      }),
    );
  }
  const face = (a, b, c, tint) => {
    const u = b.map((q, i) => q - a[i]),
      v = c.map((q, i) => q - a[i]);
    const nx = u[1] * v[2] - u[2] * v[1],
      ny = u[2] * v[0] - u[0] * v[2],
      nz = u[0] * v[1] - u[1] * v[0],
      l = Math.hypot(nx, ny, nz) || 1,
      base = P.length / 3;
    for (const q of [a, b, c]) {
      const stain = lichen
        ? Math.max(
            0,
            Math.min(0.64, 2.4 * (q[1] / h - 0.71) + 0.26 * Math.sin(q[0] * 7.3 + q[2] * 3.8)),
          )
        : 0;
      P.push(...q);
      N.push(nx / l, ny / l, nz / l);
      C.push(...lit(stain ? mix(colour, lichen, stain) : colour, tint));
    }
    I.push(base, base + 1, base + 2);
  };
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < sides; i++) {
      const n = (i + 1) % sides,
        k = (j === 3 ? 0.79 : 0.94) + 0.045 * Math.cos(angles[i] * 2 + j * 0.6);
      face(rows[j - 1][i], rows[j][i], rows[j - 1][n], k);
      face(rows[j][i], rows[j][n], rows[j - 1][n], k * 0.99);
    }
  const top = rows.at(-1),
    c = [x + rx * shear, h * 1.006, z];
  for (let i = 0; i < sides; i++) face(c, top[(i + 1) % sides], top[i], 1.025);
  r.put('matte', P, N, C, I, null, { stock: 'crag', feature: standing ? 0.12 : 0.068 });
}
