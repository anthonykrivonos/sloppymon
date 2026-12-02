// The two Pewter mounts. Each fossil has an armature a preparator could actually assemble:
// ceramic-lined saddles, thin steel ties, articulated long bones and numbered specimens.
import * as T from 'three';
import { PI, lit, mix } from './kit.js';
import { dye } from './shell.js';
import { loft, bone, pierced, ellipse, model } from './sculpt.js';
import { etch } from './inscription.js';
const boneTint = () => dye('fossil', '#b39b76'),
  jointTint = () => dye('fossil', '#81694f'),
  steel = () => dye('brushed', '#454b4b');
const mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function strut(r, a, b, rad = 0.016) {
  r.rod(steel(), a, b, rad, { seg: 8 });
}
function support(r, x, z, y) {
  r.puck(steel(), x, 0.342, z, 0.13, 0.032, { seg: 16, r: 0.006 });
  r.cyl(steel(), x, 0.369, z, 0.032, y - 0.37, { seg: 12, b: 0.004 });
  for (const sx of [-1, 1])
    r.cyl(dye('brass', '#a29172'), x + sx * 0.085, 0.374, z, 0.014, 0.009, { seg: 6, b: 0 });
}
function column(r, pts, count, radius, tall = false) {
  const curve = new T.CatmullRomCurve3(
      pts.map((p) => new T.Vector3(...p)),
      false,
      'centripetal',
    ),
    b = boneTint(),
    d = jointTint();
  r.pipe(d, pts, 0.024, { seg: 7, steps: count * 2 });
  for (let i = 0; i < count; i++) {
    const a = curve.getPointAt((i + 0.035) / count).toArray(),
      c = curve.getPointAt((i + 0.94) / count).toArray(),
      f = (i + 0.5) / count,
      w = radius * (0.49 + 0.51 * Math.sin(f * PI * 0.81));
    loft(
      r,
      i % 5 === 2 ? lit(b, 0.9) : b,
      [
        [...a, w * 0.9, w * 0.8],
        [...mid(a, c, 0.16), w * 1.08, w * 0.86],
        [...mid(a, c, 0.53), w * 0.68, w * 0.63],
        [...mid(a, c, 0.84), w, w * 0.87],
        [...c, w * 0.9, w * 0.77],
      ],
      { sides: 8, transport: true },
    );
    if (i % 2 === 0 || f > 0.4) {
      const p = mid(a, c, 0.44),
        axis = tall ? [0, 0.042, -0.107] : [0, 0.13, -0.064];
      loft(
        r,
        b,
        [
          [...p, w * 0.56, w * 0.43],
          [p[0], p[1] + axis[1] * 0.5, p[2] + axis[2] * 0.5, w * 0.39, w * 0.35],
          [p[0], p[1] + axis[1], p[2] + axis[2], w * 0.16, 0.009],
        ],
        { sides: 7 },
      );
    }
  }
}
function fang(r, p, end, size) {
  const b = dye('fossil', '#d0b391');
  loft(
    r,
    b,
    [
      [...p, size, size * 0.78],
      [...mid(p, end, 0.3), size * 0.91, size * 0.67],
      [...mid(p, end, 0.7), size * 0.49, size * 0.34],
      [...end, 0.0008, 0.0007],
    ],
    { sides: 8 },
  );
}
function pterosaurHead(r) {
  const b = boneTint(),
    d = jointTint();
  const outline = [
      [-0.29, -0.059],
      [-0.311, 0.028],
      [-0.277, 0.128],
      [-0.183, 0.188],
      [-0.079, 0.227],
      [0.024, 0.212],
      [0.129, 0.152],
      [0.27, 0.121],
      [0.419, 0.096],
      [0.565, 0.062],
      [0.649, 0.002],
      [0.628, -0.043],
      [0.557, -0.052],
      [0.328, -0.036],
      [0.119, -0.054],
      [0.007, -0.091],
      [-0.137, -0.115],
      [-0.234, -0.101],
    ],
    holes = [
      ellipse(-0.113, 0.052, 0.095, 0.098, 15, 0.014),
      ellipse(0.172, 0.057, 0.097, 0.042, 13, -0.008),
      ellipse(0.443, 0.032, 0.059, 0.023, 10),
    ];
  for (const s of [-1, 1]) {
    pierced(r, b, s * 0.132, 0, 0, outline, holes, {
      depth: 0.024,
      edge: 0.007,
      relief: (z) => s * (0.017 * Math.cos((z + 0.12) * 4) - 0.116 * Math.max(0, z - 0.04)),
    });
    // Brow and the two swept-back head processes are thickened parts of the skull.
    loft(
      r,
      b,
      [
        [s * 0.137, 0.124, 0.029, 0.039, 0.031],
        [s * 0.15, 0.184, -0.063, 0.043, 0.035],
        [s * 0.133, 0.232, -0.192, 0.042, 0.04],
        [s * 0.122, 0.32, -0.325, 0.024, 0.024],
        [s * 0.106, 0.373, -0.39, 0.003, 0.003],
      ],
      { sides: 11, transport: true },
    );
    loft(
      r,
      b,
      [
        [s * 0.135, -0.057, -0.086, 0.036, 0.036],
        [s * 0.143, -0.042, 0.038, 0.037, 0.031],
        [s * 0.133, -0.026, 0.224, 0.03, 0.028],
        [s * 0.111, -0.02, 0.39, 0.029, 0.026],
        [s * 0.078, -0.028, 0.548, 0.03, 0.022],
        [s * 0.045, -0.018, 0.609, 0.024, 0.016],
      ],
      { sides: 10 },
    );
    const jaw = [
      [s * 0.126, -0.074, -0.184, 0.054, 0.052],
      [s * 0.151, -0.107, -0.082, 0.048, 0.055],
      [s * 0.148, -0.174, 0.096, 0.035, 0.046],
      [s * 0.126, -0.206, 0.265, 0.033, 0.039],
      [s * 0.093, -0.21, 0.447, 0.027, 0.031],
      [s * 0.051, -0.192, 0.552, 0.024, 0.024],
      [s * 0.018, -0.17, 0.6, 0.015, 0.014],
    ];
    loft(r, d, jaw, { sides: 10, square: 2.35 });
    for (let k = 0; k < 7; k++) {
      const z = 0.057 + k * 0.082,
        xx = s * (0.143 - 0.101 * Math.max(0, z - 0.04)),
        y = -0.051 + 0.008 * Math.sin(k * 1.3),
        len = k === 1 || k === 5 ? 0.117 : 0.063 + (k % 3) * 0.009;
      fang(r, [xx, y, z], [xx * 0.958, y - len, z - 0.018], k === 1 || k === 5 ? 0.021 : 0.015);
      if (k > 1)
        fang(
          r,
          [s * (0.155 - 0.18 * Math.max(0, z - 0.12)), -0.183, z - 0.037],
          [s * (0.15 - 0.18 * Math.max(0, z - 0.12)), -0.124, z - 0.045],
          0.012,
        );
    }
  }
  // The vault connects the two cheek walls, not the spaces behind the orbits.
  loft(
    r,
    b,
    [
      [0, 0.099, -0.255, 0.124, 0.046],
      [0, 0.172, -0.137, 0.158, 0.051],
      [0, 0.19, -0.051, 0.159, 0.042],
      [0, 0.145, 0.115, 0.137, 0.034],
      [0, 0.104, 0.291, 0.122, 0.027],
      [0, 0.074, 0.457, 0.101, 0.023],
      [0, 0.037, 0.566, 0.081, 0.025],
      [0, -0.006, 0.63, 0.063, 0.02],
    ],
    { sides: 14, square: 2.3 },
  );
  bone(r, d, [-0.127, -0.073, -0.171], [0.127, -0.073, -0.171], 0.047, { sides: 9 });
  loft(
    r,
    d,
    [
      [0, -0.203, 0.416, 0.06, 0.02],
      [0, -0.193, 0.495, 0.075, 0.023],
      [0, -0.179, 0.564, 0.054, 0.025],
      [0, -0.158, 0.607, 0.011, 0.014],
    ],
    { sides: 11 },
  );
}
export function aeroMount(r) {
  const Y = 2.48,
    b = boneTint(),
    d = jointTint();
  support(r, 0.018, -0.27, Y - 0.32);
  for (const s of [-1, 1]) {
    strut(r, [0.018, Y - 0.41, -0.27], [s * 0.25, Y - 0.15, -0.12]);
    r.ball(steel(), s * 0.25, Y - 0.15, -0.12, 0.034, 0.034, 0.031, { seg: 8, rings: 4 });
  }
  r.at(0, 0, -0.03, 0.33, () => {
    const pts = [
      [0.24, Y - 0.52, -1.85],
      [0.18, Y - 0.39, -1.45],
      [0.078, Y - 0.22, -0.93],
      [0, Y - 0.04, -0.43],
      [0, Y + 0.08, 0.04],
      [0.008, Y + 0.17, 0.29],
      [0.021, Y + 0.34, 0.5],
      [0.045, Y + 0.47, 0.635],
    ];
    column(r, pts, 19, 0.079);
    // Arrow-shaped tail spar and the deep blade of the sternum.
    loft(
      r,
      b,
      [
        [0.26, Y - 0.535, -2.02, 0.004, 0.004],
        [0.249, Y - 0.53, -1.94, 0.092, 0.027],
        [0.24, Y - 0.517, -1.87, 0.12, 0.03],
        [0.227, Y - 0.5, -1.81, 0.029, 0.023],
      ],
      { sides: 10 },
    );
    loft(
      r,
      d,
      [
        [0, Y - 0.28, -0.39, 0.026, 0.05],
        [0, Y - 0.322, -0.18, 0.065, 0.091],
        [0, Y - 0.315, 0.11, 0.071, 0.124],
        [0, Y - 0.258, 0.32, 0.054, 0.098],
        [0, Y - 0.16, 0.4, 0.019, 0.038],
      ],
      { sides: 10 },
    );
    for (let i = 0; i < 8; i++)
      for (const s of [-1, 1]) {
        const t = i / 7,
          z = -0.59 + 0.81 * t,
          rr = 0.193 + 0.114 * Math.sin(t * PI * 0.95),
          dy = Y - 0.06 + t * 0.145,
          depth = 0.273 + 0.13 * Math.sin(t * PI);
        loft(
          r,
          i % 4 === 1 ? lit(b, 0.9) : b,
          [
            [s * 0.035, dy, z, 0.032, 0.028],
            [s * rr * 0.63, dy - 0.045, z + 0.006, 0.035, 0.027],
            [s * rr * 0.96, dy - 0.134, z + 0.046, 0.031, 0.022],
            [s * rr, dy - depth * 0.7, z + 0.101, 0.025, 0.018],
            [s * rr * 0.64, dy - depth * 0.93, z + 0.148, 0.019, 0.013],
            [s * 0.043, dy - depth, z + 0.155, 0.01, 0.008],
          ],
          { sides: 7, transport: true, right: [0, 0, 1] },
        );
      }
    r.at(0.046, Y + 0.49, 0.795, -0.69, () => pterosaurHead(r));
    for (const s of [-1, 1]) {
      const bank = s > 0 ? 0.085 : -0.075,
        sh = [s * 0.216, Y + 0.113, 0.09],
        el = [s * 1.015, Y + 0.46 + bank, -0.082],
        wr = [s * 1.84, Y + 0.29 + bank, 0.16];
      bone(r, b, [0, Y + 0.065, 0.04], sh, 0.092, { bow: [0, 0.034, 0] });
      bone(r, d, [s * 0.027, Y - 0.25, 0.29], sh, 0.056, { bow: [s * 0.04, 0, 0.015] });
      bone(r, b, sh, el, 0.091, { bow: [0, 0.042, -0.059], flat: 0.7 });
      const offset = (p, dy, dz) => [p[0], p[1] + dy, p[2] + dz];
      bone(r, b, offset(el, -0.007, -0.018), offset(wr, -0.012, -0.021), 0.063, {
        bow: [0, -0.018, -0.075],
        tip: 0.72,
      });
      bone(r, b, offset(el, 0.032, 0.054), offset(wr, 0.019, 0.043), 0.046, {
        bow: [0, 0.024, 0.035],
        tip: 0.73,
      });
      for (const [n, delta] of [
        [0, [3.16, 0.07, 0.09]],
        [1, [2.72, -0.38, -0.39]],
        [2, [2.07, -0.66, -0.62]],
      ]) {
        const end = [s * delta[0], Y + delta[1] + bank, delta[2]],
          k1 = mid(wr, end, 0.49),
          k2 = mid(wr, end, 0.82);
        k1[1] += 0.054 - n * 0.016;
        k1[2] += 0.04;
        bone(r, b, wr, k1, 0.038, { sides: 7, tip: 0.81 });
        bone(r, b, k1, k2, 0.027, { sides: 7, tip: 0.68 });
        bone(r, d, k2, end, 0.017, { sides: 6, tip: 0.31 });
      }
      for (let i = 0; i < 3; i++) {
        const a = [wr[0] + s * i * 0.022, wr[1] + 0.018, wr[2] + i * 0.026],
          e = [a[0] + s * 0.054, a[1] + 0.045 - i * 0.014, a[2] + 0.12];
        bone(r, b, a, e, 0.018, { sides: 6 });
        fang(r, e, [e[0] + s * 0.018, e[1] - 0.038, e[2] + 0.036], 0.014);
      }
      const hip = [s * 0.101, Y - 0.13, -0.66],
        knee = [s * 0.313, Y - 0.51, -0.77],
        heel = [s * 0.278, Y - 0.74, -0.53],
        toe = [s * 0.254, Y - 0.82, -0.34];
      bone(r, b, hip, knee, 0.074);
      bone(r, b, knee, heel, 0.048);
      bone(r, d, heel, toe, 0.036);
      for (let i = -1; i <= 1; i++) {
        const e = [toe[0] + i * 0.065, toe[1] - 0.02, toe[2] + 0.11 - Math.abs(i) * 0.021];
        bone(r, b, toe, e, 0.018, { sides: 6 });
        fang(r, e, [e[0] + i * 0.01, e[1] - 0.041, e[2] + 0.042], 0.012);
      }
    }
  });
}
function scythe(r, b, side, el) {
  // Cross sections have a deep dorsal spine, two broad blade faces and a paper-thin inner
  // cutting rim. A curved rod cannot make this silhouette when the exhibit turns side-on.
  const s = side,
    rows = [
      [el[0], el[1], el[2], 0.05, 0.045],
      [s * 0.78, 1.84, 0.46, 0.105, 0.055],
      [s * 0.97, 1.94, 0.59, 0.14, 0.049],
      [s * 1.063, 1.82, 0.75, 0.166, 0.042],
      [s * 1.08, 1.6, 0.9, 0.13, 0.032],
      [s * 1.015, 1.34, 1.02, 0.091, 0.023],
      [s * 0.903, 1.107, 1.09, 0.058, 0.013],
      [s * 0.76, 0.944, 1.13, 0.004, 0.002],
    ];
  const P = [],
    I = [],
    C = [];
  for (let j = 0; j < rows.length; j++) {
    const [x, y, z, w, d] = rows[j],
      t = j / (rows.length - 1),
      a = 0.22 + t * 1.92,
      nx = s * Math.sin(a),
      ny = Math.cos(a);
    for (const [u, v, k] of [
      [-1, 0, 1.17],
      [-0.08, 0.86, 0.94],
      [0.83, 0.44, 0.84],
      [1, 0, 0.68],
      [0.63, -0.48, 0.81],
      [-0.13, -0.7, 0.92],
    ]) {
      P.push(x + nx * w * u, y + ny * w * u, z + d * v);
      C.push(...lit(b, k));
    }
    if (j)
      for (let i = 0; i < 6; i++) {
        const o = (j - 1) * 6 + i,
          n = (j - 1) * 6 + ((i + 1) % 6);
        if (s > 0) I.push(o, o + 6, n + 6, o, n + 6, n);
        else I.push(o, n, n + 6, o, n + 6, o + 6);
      }
  }
  model(r, b, P, I, C, { stock: 'fossil' });
}
export function kabuMount(r) {
  const b = dye('fossil', '#a78b65'),
    d = dye('fossil', '#745e47');
  support(r, 0, -0.245, 1.38);
  column(
    r,
    [
      [0.09, 0.6, -0.82],
      [0.04, 0.83, -0.53],
      [0, 1.02, -0.31],
      [0, 1.31, -0.12],
      [0, 1.69, 0.016],
      [0, 1.985, 0.14],
    ],
    12,
    0.077,
    true,
  );
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const t = i / 5,
        y = 1.13 + t * 0.55,
        z = -0.18 + 0.26 * t,
        w = 0.13 + 0.15 * t;
      loft(
        r,
        i % 3 === 0 ? d : b,
        [
          [s * 0.031, y + 0.064, z - 0.06, 0.041, 0.029],
          [s * w * 0.69, y + 0.06, z - 0.015, 0.052, 0.033],
          [s * w, y + 0.018, z + 0.104, 0.046, 0.025],
          [s * w * 0.83, y - 0.051, z + 0.187, 0.035, 0.018],
          [s * w * 0.36, y - 0.085, z + 0.233, 0.013, 0.009],
        ],
        { sides: 8, transport: true },
      );
    }
  // The fossil's shield runs all the way from one pointed cheek to the other; the two horns
  // are continuations of its swept posterior rim, not spikes glued to a round head.
  shield(r, b, d);
  const mask = [
      [-0.266, 0.118],
      [-0.17, 0.146],
      [0, 0.134],
      [0.174, 0.146],
      [0.266, 0.115],
      [0.22, 0.021],
      [0.164, -0.04],
      [0.092, -0.093],
      [0.039, -0.15],
      [0, -0.166],
      [-0.058, -0.136],
      [-0.1, -0.085],
      [-0.17, -0.04],
      [-0.225, 0.024],
    ],
    orbit = [
      [-0.202, 0.079],
      [-0.091, 0.041],
      [-0.068, 0.011],
      [-0.111, -0.013],
      [-0.167, 0.001],
      [-0.187, 0.023],
    ];
  pierced(r, b, 0, 1.985, 0.358, mask, [orbit, orbit.map(([x, y]) => [-x, y])], {
    ry: 0,
    depth: 0.035,
    edge: 0.006,
    relief: (x, y) => x * x * 1.2 - y * 0.25,
  });
  loft(
    r,
    d,
    [
      [0, 1.838, 0.31, 0.034, 0.025],
      [0, 1.887, 0.343, 0.065, 0.037],
      [0, 1.976, 0.365, 0.057, 0.034],
      [0, 2.054, 0.38, 0.069, 0.025],
      [0, 2.096, 0.377, 0.065, 0.018],
    ],
    { sides: 11 },
  );
  for (const s of [-1, 1]) {
    bone(r, d, [s * 0.18, 2.098, 0.197], [s * 0.154, 1.955, 0.316], 0.032, { sides: 8 });
    bone(r, b, [s * 0.053, 2.096, 0.143], [s * 0.263, 2.096, 0.333], 0.04);
    const sh = [s * 0.217, 1.715, 0.026],
      el = [s * 0.596, 1.612, 0.298];
    bone(r, d, [0, 1.665, 0.052], sh, 0.083);
    bone(r, b, sh, el, 0.079, { bow: [s * 0.018, 0.041, 0], flat: 0.65 });
    scythe(r, b, s, el);
    const hip = [s * 0.116, 1.006, -0.25],
      knee = [s * 0.34, 0.686, 0.077],
      ankle = [s * 0.279, 0.434, -0.067],
      foot = [s * 0.272, 0.404, 0.151];
    bone(r, b, hip, knee, 0.084, { flat: 0.77 });
    bone(r, b, knee, ankle, 0.06);
    bone(r, d, ankle, foot, 0.045);
    for (let i = 0; i < 2; i++) {
      const p = [foot[0] + (i - 0.5) * 0.071, 0.402, 0.114],
        end = [p[0] + (i - 0.5) * 0.051, 0.36, 0.293];
      fang(r, p, end, 0.033);
    }
  }
}
// Calcified shell with a fine stepped anterior lip, paired growth ridges and a pointed
// trailing cheek on either side. The ridge and the underside share the same silhouette.
function shield(r, b, d) {
  const P = [],
    C = [],
    I = [],
    nx = 26,
    nz = 12,
    L = (nx + 1) * (nz + 1);
  for (let layer = 0; layer < 2; layer++)
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const u = (2 * i) / nx - 1,
          a = Math.abs(u),
          t = j / nz,
          f = 1 - a ** 1.65,
          back = -0.132 - 0.095 * a,
          depth = 0.65 * f + 0.011,
          lift = (1 - u * u) * Math.sin(Math.PI * t),
          rib = Math.cos(t * PI * 12 + a * 0.9),
          lip = t > 0.89 ? 0.016 * (1 - a) : 0;
        P.push(
          u * 0.684,
          2.089 +
            0.013 * f +
            (layer ? -0.03 * f : 0.209 * Math.max(0, lift) ** 0.72 + 0.006 * lift * rib + lip),
          back + t * depth,
        );
        C.push(...mix(d, b, layer ? 0.27 : 0.59 + 0.28 * lift + 0.065 * rib));
        if (i && j) {
          const z = layer * L + j * (nx + 1) + i,
            a0 = z - nx - 2,
            a1 = z - nx - 1,
            a2 = z - 1;
          layer ? I.push(a0, a1, z, a0, z, a2) : I.push(a0, z, a1, a0, a2, z);
        }
      }
  const edge = (a, c) => I.push(a, c, c + L, a, c + L, a + L);
  for (let i = 0; i < nx; i++) {
    edge(i + 1, i);
    edge(nz * (nx + 1) + i, nz * (nx + 1) + i + 1);
  }
  for (let j = 0; j < nz; j++) {
    edge(j * (nx + 1), (j + 1) * (nx + 1));
    edge((j + 1) * (nx + 1) + nx, j * (nx + 1) + nx);
  }
  model(r, b, P, I, C, { stock: 'fossil' });
}
export function caption(r, x, cy, z, title, no) {
  const plate = dye('brass', '#ae9366'),
    ink = dye('enamel', '#373a35');
  r.box(plate, x, cy - 0.108, z, 0.82, 0.216, 0.021, { r: 0.004 });
  etch(r, title, x, cy + 0.012, z + 0.011, 0.064, ink);
  etch(r, no, x, cy - 0.071, z + 0.011, 0.032, ink);
}
