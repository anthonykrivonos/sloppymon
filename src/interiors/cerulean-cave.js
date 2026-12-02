// Cerulean's two chambers are a river-cut limestone system, not furnished rectangular rooms.
// One spring outline drives the eroded bed, waterline, shelving banks AND walking barrier.
import * as T from 'three';
import { Room, TAU, dice, lit, mix, tone } from './kit.js';
import { model } from './sculpt.js';
import { outcrop } from './mineral.js';
import { etch } from './inscription.js';
import { FLOOR } from './shell.js';

const { sin, cos, abs, max, min, sqrt } = Math;
const shaft = { x: 4.05, z: -3.7, w: 1.15, d: 1.35 };
const ladder = { x: -4.45, z: 2.68 };
const limestone = '#8e8877',
  shale = '#424c51',
  iron = '#4d625d',
  bronze = '#a5895b';
const bounds = { minX: -5.7, maxX: 5.7, minZ: -4.55, maxZ: 5.06 };
const stone = { stock: 'crag' },
  metal = { stock: 'cast' },
  brass = { stock: 'brass' };

// A gentle continuous grid. Winding determines its normals; no unlit texture or stamped shadow.
function sheet(r, nu, nv, point, o = {}, reverse = false) {
  const P = [],
    C = [],
    I = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [p, c] = point(i / nu, j / nv);
      P.push(...p);
      C.push(...tone(c));
      if (i && j) {
        const d = j * (nu + 1) + i,
          c = d - 1,
          b = d - nu - 1,
          a = b - 1;
        if (reverse) I.push(a, c, b, b, c, d);
        else I.push(a, b, c, b, d, c);
      }
    }
  model(r, limestone, P, I, C, o);
}
function cliffs(r, w, n, s, h, phase) {
  const curve = new T.CatmullRomCurve3(
    [
      [-w - 0.8, s + 1],
      [-w, 0.4],
      [-w + 0.18, n + 2.65],
      [-w + 1.5, n + 0.55],
      [-w * 0.47, n - 0.2],
      [0.25, n - 0.38],
      [w * 0.55, n - 0.05],
      [w - 1.1, n + 1],
      [w, n + 3.35],
      [w + 0.12, 0.9],
      [w + 0.75, s + 1],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  const cols = 132,
    points = Array.from({ length: cols + 1 }, (_, i) => {
      const p = curve.getPoint(i / cols),
        t = curve.getTangent(i / cols);
      return [p.x, p.z, -t.z, t.x];
    });
  sheet(
    r,
    cols,
    32,
    (u, v) => {
      const [x, z, nx, nz] = points[Math.round(u * cols)],
        a = u * 42 + phase,
        fold = 0.29 * sin(a * 0.63) + 0.13 * sin(a * 2.1 + 0.18 * v) + 0.095 * cos(a * 4.3 + v * 2),
        plane = v * 15.3 + 0.55 * sin(a * 0.32) + 0.19 * sin(a * 1.47),
        seam = abs(sin(plane * Math.PI)),
        rough = 0.135 * sin(a * 3.33 + v * 28) + 0.06 * cos(a * 6.3 - v * 17),
        face = fold + 0.21 * seam ** 0.63 + rough + max(0, v - 0.52) ** 2 * 7.4,
        y = -0.55 + v * (h + 0.7) + 0.13 * sin(a * 0.38 + v * 1.3) + 0.058 * sin(a * 1.2 - v),
        beds = 0.24 + 0.23 * cos(plane * 0.79) + 0.13 * sin(a * 0.83 + v * 4.2) + 0.25 * seam;
      return [
        [x + nx * face, y, z + nz * face],
        lit(mix('#29383e', '#817766', max(0.02, min(0.96, beds))), 0.76 + 0.24 * seam),
      ];
    },
    stone,
  );
  // Deep shadow beyond the cutaway, including its open sides on a wide screen.
  const dark = { m: 'glow', stock: 'blackout' };
  r.panel('#10181c', 0, 8, 120, 35, n - 4, dark);
  for (const side of [-1, 1])
    r.side(
      '#10181c',
      [
        [n - 4, -4],
        [s + 8, -4],
        [s + 8, 21],
        [n - 4, 21],
      ],
      side * (w + 3),
      -side,
      dark,
    );
}
// Sections of a speleothem. Narrow wet gutters run down its ribs; growth bands are not
// horizontal rings painted over a cylinder. The base actually disappears into its parent bed.
function dripstone(r, x, y, z, length, rad, seed, ceiling) {
  const rand = dice(seed),
    phase = rand() * TAU,
    lean = (rand() - 0.5) * 0.33,
    flutes = 5 + Math.floor(rand() * 5);
  sheet(
    r,
    22,
    12,
    (u, v) => {
      const a = u * TAU,
        t = Math.max(0.004, 1 - v),
        rib = (0.5 + 0.5 * cos(a * flutes + phase + 0.34 * sin(v * 6 + phase))) ** 2,
        band = 0.5 + 0.5 * sin(v * 24 + 1.3 * sin(a * 2.0 + phase)),
        spread =
          rad * t ** 0.72 * (1 + 0.36 * Math.exp(-v * 10)) * (0.78 + 0.26 * rib + 0.06 * band),
        col = mix('#73583f', '#d0c69d', 0.26 + 0.31 * rib + 0.13 * band + 0.17 * v);
      return [
        [
          x + lean * v + spread * cos(a),
          y + (ceiling ? -1 : 1) * length * v,
          z + spread * sin(a) * 0.78,
        ],
        col,
      ];
    },
    { stock: 'marble', feature: 0.018 },
    !ceiling,
  );
}
function stoneOrgan(r, x, z, width, h) {
  // The speleothems grow out of a dark bedding ledge, several metres deep into the wall.
  // Its exposed underside is visible between them, not a bright rectangular cut edge.
  const ledge = (u, v) => {
    const t = u * 2 - 1,
      xx = x + t * (width * 0.76),
      front = z + 0.61 + 0.36 * sin(6 * u + 1.3) + 0.12 * cos(u * 29) - 3.3 * abs(t) ** 5,
      zz = front - 3.1 * v,
      yy =
        h * (0.85 + 0.1 * cos(u * 4.4) + 0.045 * sin(21 * u)) +
        0.2 * v +
        0.085 * sin(xx * 2.1 + v * 6);
    return [xx, yy, zz];
  };
  sheet(
    r,
    64,
    12,
    (u, v) => [ledge(u, v), mix('#454b47', '#817963', 0.4 + 0.26 * cos(u * 29 - v * 7))],
    stone,
    true,
  );
  sheet(
    r,
    64,
    10,
    (u, v) => {
      const [xx, yy, zz] = ledge(u, 0);
      return [
        [xx, yy + v * (2.45 + 0.44 * cos(u * 9)), zz - v * 0.85 + 0.065 * sin(39 * v + u * 6)],
        mix('#56594f', '#8d8772', 0.32 + 0.24 * sin(v * 42 + u * 8)),
      ];
    },
    stone,
  );
  const d = dice(237);
  for (let i = 0; i < 19; i++) {
    const u = 0.075 + (0.82 * i) / 18,
      v = 0.18 + 0.15 * d(),
      [xx, yy, zz] = ledge(u, v),
      a = 0.5 + 0.5 * cos(i * 0.76 - 0.6),
      len = yy * (0.22 + 0.53 * a + 0.21 * d()),
      rad = 0.15 + 0.19 * a + 0.13 * d();
    dripstone(r, xx, yy + 0.19, zz, len, rad, 97 + i, true);
    if (i % 3 === 1)
      dripstone(
        r,
        xx - 0.12,
        0,
        zz + 0.13,
        yy * (0.09 + 0.34 * d()),
        rad * (0.89 + d() * 0.38),
        35 + i,
        false,
      );
  }
}
// Flowstone bridge: a scalloped limestone span carved from one tilted bed.
function flowstone(r, x, z, width, h) {
  const ribs = 9,
    count = ribs * 12;
  const profile = (u, v) => {
    const t = 2 * u - 1,
      flute = u * ribs + 0.16 * sin(u * 12.4) + 0.12 * sin(v * 3 + u * 6),
      peak = (0.5 + 0.5 * cos(TAU * flute)) ** 2,
      roof =
        h * (0.07 + 0.86 * max(0, 1 - t * t) ** 0.58 + 0.072 * sin(u * 15) + 0.033 * cos(u * 23)),
      span = max(0, 1 - ((t + 0.07) / 0.74) ** 2) ** 0.65,
      lip = max(-0.06, h * (0.66 * span - 0.038 * peak + 0.023 * sin(u * 35))),
      y = lip + (roof - lip) * v,
      bedding = 0.5 + 0.5 * sin(y * 18 + 0.8 * sin(u * 9) + 2.8 * u),
      front =
        0.26 +
        0.19 * peak +
        0.22 * cos(u * 11.3) +
        0.061 * bedding +
        0.2 * (1 - v) ** 2 -
        0.57 * v ** 3,
      colour = mix('#5e6259', '#bbb293', 0.19 + 0.27 * peak + 0.26 * bedding + 0.12 * sin(u * 32));
    return {
      x: x + width * t * 0.5 + 0.12 * sin(5 * v + u * 18) - 0.16 * v,
      y,
      z: z + front,
      colour,
      peak,
    };
  };
  sheet(
    r,
    count,
    12,
    (u, v) => {
      const p = profile(u, v);
      return [[p.x, p.y, p.z], p.colour];
    },
    { stock: 'hewn', feature: 0.023 },
  );
  sheet(
    r,
    count,
    4,
    (u, v) => {
      const p = profile(u, 0);
      return [
        [p.x, p.y - 0.035 * sin(v * Math.PI), p.z - v * (0.43 + p.peak * 0.19)],
        lit(p.colour, 0.84),
      ];
    },
    { stock: 'hewn' },
    true,
  );
  sheet(
    r,
    count,
    5,
    (u, v) => {
      const p = profile(u, v);
      return [[p.x, p.y, p.z - (0.43 + p.peak * 0.19) * (1 - v) - 0.7 * v], lit(p.colour, 0.88)];
    },
    { stock: 'hewn' },
    true,
  );
  sheet(
    r,
    count,
    7,
    (u, v) => {
      const p = profile(u, 1);
      return [[p.x, p.y + 0.18 * sin(v * Math.PI), p.z - v * 2.9], p.colour];
    },
    stone,
  );
  for (const u of [0, 1])
    sheet(
      r,
      3,
      7,
      (s, v) => {
        const p = profile(u, v);
        return [[p.x, p.y, p.z - s * ((0.43 + p.peak * 0.19) * (1 - v) + 0.7 * v)], p.colour];
      },
      stone,
      u === 1,
    );
}
function banks(p, t) {
  const mid = p.x + 0.17 * p.rx * sin(t * 2.5 + 0.2),
    span = p.rx * sqrt(max(0, 1 - t * t)) * (0.94 + 0.087 * sin(t * 6.4) + 0.038 * cos(t * 11));
  return [mid - span, mid + span];
}
function grit(x, z, seed) {
  return mix(
    '#4b514c',
    '#918774',
    0.48 +
      0.17 * sin(0.79 * x + 0.36 * z + seed) +
      0.11 * cos(1.82 * z - 0.43 * x) +
      0.075 * sin(3.1 * x + z * 2),
  );
}
function bed(r, w, n, s, p, hatch) {
  // For the upper floor, reserve the rear strip for a real second opening: the ladder shaft.
  const seam = hatch ? p.z - p.rz - 0.34 : n;
  const shore = (a) => {
    const t = sin(a),
      b = banks(p, t);
    return [b[cos(a) < 0 ? 0 : 1], p.z + p.rz * t];
  };
  sheet(
    r,
    104,
    15,
    (u, v) => {
      const [x, z] = shore(u * TAU),
        dx = x - p.x,
        dz = z - p.z,
        hit = min(
          abs(dx) < 0.00001 ? Infinity : ((dx < 0 ? -w : w) - p.x) / dx,
          abs(dz) < 0.00001 ? Infinity : ((dz < 0 ? seam : s) - p.z) / dz,
        ),
        k = 1 + (hit - 1) * v,
        xx = p.x + dx * k,
        zz = p.z + dz * k,
        dry = min(1, Math.hypot(xx - x, zz - z) * 1.25);
      return [[xx, FLOOR, zz], mix('#6d7368', grit(xx, zz, p.x), dry)];
    },
    { stock: 'granite', feature: 0.062 },
  );
  if (hatch) {
    const x0 = shaft.x - shaft.w / 2,
      x1 = shaft.x + shaft.w / 2,
      z0 = shaft.z - shaft.d / 2,
      z1 = shaft.z + shaft.d / 2;
    for (const [l, t, rr, b] of [
      [-w, n, w, z0],
      [-w, z1, w, seam],
      [-w, z0, x0, z1],
      [x1, z0, w, z1],
    ])
      sheet(
        r,
        max(2, Math.ceil((rr - l) * 2)),
        max(2, Math.ceil((b - t) * 2)),
        (u, v) => {
          const x = l + (rr - l) * u,
            z = t + (b - t) * v;
          return [[x, FLOOR, z], grit(x, z, p.x)];
        },
        { stock: 'granite' },
        true,
      );
  }
  // Inclined calcite terraces with one common waterline: submerged ochre marl to wet stone.
  const depths = [
    [0, FLOOR],
    [0.055, -0.045],
    [0.105, -0.065],
    [0.155, -0.19],
    [0.23, -0.22],
    [0.32, -0.48],
    [0.64, -0.78],
    [1, -0.98],
  ];
  sheet(
    r,
    104,
    depths.length - 1,
    (u, v) => {
      const [pct, y] = depths[Math.round(v * (depths.length - 1))],
        [sx, sz] = shore(TAU * u),
        k = 1 - pct;
      return [
        [p.x + (sx - p.x) * k, y, p.z + (sz - p.z) * k],
        mix('#919b86', '#193e43', pct ** 0.61),
      ];
    },
    { stock: 'marble' },
    true,
  );
  // Fine undulation breaks the reflection into ripples: the bed is visible through actual glass.
  sheet(
    r,
    104,
    14,
    (u, v) => {
      const [sx, sz] = shore(u * TAU),
        k = (0.87 + 0.005 * sin(u * TAU * 7)) * v,
        x = p.x + (sx - p.x) * k,
        z = p.z + (sz - p.z) * k,
        wave =
          0.009 * sin(18 * Math.hypot(x - p.x - 0.65, z - p.z + 0.2)) +
          0.005 * sin(8 * z + x * 3.8);
      return [
        [x, -0.109 + wave, z],
        [...mix('#12565c', '#508a81', v ** 2), 0.83 - 0.14 * v],
      ];
    },
    { m: 'glass', stock: 'pane' },
  );
  for (let j = 0; j < 16; j++) {
    const t = (j + 0.5) / 8 - 1,
      [lo, hi] = banks(p, t);
    r.solid((lo + hi) * 0.5, p.z + t * p.rz, hi - lo, p.rz / 8);
  }
}
function scree(r, w, n, p, seed, hall = false) {
  const d = dice(seed);
  for (let i = 0; i < (hall ? 24 : 34); i++) {
    const side = i % 2 ? 1 : -1,
      back = i % 3 === 0,
      x = back ? (d() - 0.5) * w * 1.8 : side * (w - 0.45 - d() * 0.62),
      z = back ? n + d() * 0.5 : n + 2.1 + d() * (hall ? 10 : 8.7),
      sz = 0.15 + d() * (back ? 0.65 : 0.57);
    outcrop(
      r,
      x,
      z,
      sz * 1.4,
      sz,
      sz * (0.58 + d() * 0.85),
      mix(shale, limestone, d() * 0.6),
      i + seed,
    );
  }
  // Shallow shale plates cleave on the same strike at the shore and underfoot. Taper
  // each one back into the walking plane; these are rock strata, not obstacles.
  for (let i = 0; i < 45; i++) {
    const t = d() * 1.86 - 0.93,
      side = d() < 0.53 ? 0 : 1,
      sg = side ? 1 : -1,
      span = 0.13 + d() ** 1.5 * 0.69,
      x = banks(p, t)[side] + sg * (span * 1.2 + 0.14 + d() ** 2 * 1.8),
      z = p.z + t * p.rz,
      deep = 0.06 + d() * 0.17,
      elevation = 0.007 + d() * 0.019,
      angle = -0.41 + d() * 0.27,
      cut = d();
    r.at(x, FLOOR, z, angle, () => {
      const P = [
          -span,
          0,
          0,
          -span * 0.43,
          elevation,
          -deep,
          span * (0.65 + 0.3 * cut),
          elevation * 0.45,
          -deep * 0.45,
          span,
          0,
          0,
          span * 0.32,
          elevation * 0.72,
          deep,
          -span * 0.63,
          elevation * 0.5,
          deep * 0.73,
          0,
          elevation,
          0,
        ],
        I = [0, 6, 1, 1, 6, 2, 2, 6, 3, 3, 6, 4, 4, 6, 5, 5, 6, 0],
        c = mix('#545b56', '#a49b81', d());
      model(
        r,
        c,
        P,
        I,
        Array.from({ length: 7 }, (_, j) => lit(c, j === 6 ? 1.06 : 0.76 + 0.16 * d())).flat(),
        { stock: 'granite' },
      );
    });
  }
  // Small broken laminae on the banks, not a regular perimeter of identical stones.
  for (let i = 0; i < 76; i++) {
    const t = d() * 1.94 - 0.97,
      side = d() < 0.58 ? 0 : 1,
      x = banks(p, t)[side] + (side ? 1 : -1) * (0.009 + d() * 0.19),
      z = p.z + t * p.rz,
      rad = 0.018 + d() ** 2 * 0.1;
    r.ball(mix('#4d5b58', '#aa9c81', d()), x, 0.039, z, rad * (1 + d()), rad * 0.32, rad * 0.71, {
      ...stone,
      rings: 3,
      seg: 6,
      ry: d() * TAU,
    });
  }
}
function surveyLamp(r, x, z, h) {
  // A side arm leaves the bulb's underside open. A pole directly under the light would cast
  // a giant column of shadow across the entire ledge.
  r.cyl('#4f5a55', x + 0.32, 0, z - 0.14, 0.042, h + 0.48, { ...metal, seg: 10 });
  r.pipe(
    iron,
    [
      [x + 0.32, h + 0.43, z - 0.14],
      [x + 0.3, h + 0.54, z - 0.14],
      [x + 0.13, h + 0.55, z - 0.04],
      [x, h + 0.49, z],
      [x, h + 0.4, z],
    ],
    0.03,
    { ...metal, steps: 12 },
  );
  for (const [a, b] of [
    [0.06, 0.12],
    [0.16, 0.072],
  ])
    r.cyl('#85755b', x + 0.32, a, z - 0.14, b, 0.079, { ...brass, seg: 12 });
  const y = h + 0.02;
  r.ball(lit('#ffe1aa', 1.65), x, y + 0.15, z, 0.103, 0.18, 0.103, {
    m: 'glow',
    stock: 'litglass',
    rings: 7,
  });
  r.cyl('#4c5955', x, y + 0.35, z, 0.19, 0.085, { ...metal, rt: 0.12, seg: 16 });
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6,
      dx = 0.145 * cos(a),
      dz = 0.145 * sin(a);
    r.rod(bronze, [x + dx, y, z + dz], [x + dx, y + 0.35, z + dz], 0.009, brass);
  }
  r.solid(x + 0.26, z - 0.1, 0.3, 0.3);
}
function gauge(r, x, z) {
  r.box('#596258', x, 0.02, z, 0.25, 1.64, 0.12, metal);
  r.box('#d0cbb1', x, 0.18, z + 0.073, 0.195, 1.42, 0.025, { stock: 'enamel' });
  for (let i = 0; i < 23; i++)
    r.box(
      i % 5 ? '#3e5756' : '#964d39',
      x - 0.05 + (i % 5 ? 0 : 0.018),
      0.23 + i * 0.057,
      z + 0.091,
      i % 5 ? 0.069 : 0.114,
      0.014,
      0.007,
      { stock: 'enamel', r: 0 },
    );
  r.solid(x, z, 0.27, 0.16);
  r.use(
    'Read the flood gauge',
    x,
    z,
    'Spillway gauge',
    'A brass scratch marks the height of the river outside. The lower pool hasn’t reached it in years. Follow the bank to the survey ladder.',
    { h: 1.65 },
  );
}
function rails(r, x, z, low, high) {
  for (const s of [-1, 1])
    r.rod(iron, [x + s * 0.34, low, z], [x + s * 0.34, high, z], 0.039, metal);
  for (let y = low + 0.13; y < high - 0.13; y += 0.27)
    r.rod(bronze, [x - 0.34, y, z], [x + 0.34, y, z], 0.027, brass);
}
function downShaft(r) {
  const { x, z, w, d } = shaft,
    k = { stock: 'hewn', r: 0 },
    y = -1.62;
  for (const s of [-1, 1]) {
    r.box(shale, x + (s * (w + 0.08)) / 2, y, z, 0.08, 1.71, d + 0.17, k);
    r.box(shale, x, y, z + (s * (d + 0.08)) / 2, w, 1.71, 0.08, k);
  }
  r.rect('#212827', x, z, w, d, y, { stock: 'crag' });
  rails(r, x, z - d * 0.5 + 0.17, -1.57, 0.66);
  for (const side of [-1, 1])
    r.pipe(
      iron,
      [
        [x + side * 0.34, 0.62, z - d * 0.5 + 0.17],
        [x + side * 0.34, 0.74, z - d * 0.5 + 0.1],
        [x + side * 0.34, 0.64, z - d * 0.5 - 0.1],
        [x + side * 0.34, 0.07, z - d * 0.5 - 0.16],
      ],
      0.037,
      { ...metal, steps: 12 },
    );
  r.solid(x, z, w, d);
  r.stairs('Descend to the Stillwater Vault', x, z, 2, [ladder.x + 1.12, ladder.z - 0.12], {
    reach: 1.82,
    h: 0.67,
  });
}
export function cavern(_building, floor) {
  const r = new Room(),
    deep = floor === 2,
    p = deep
      ? { x: -1.28, z: -0.36, rx: 2.52, rz: 1.54 }
      : { x: 0.1, z: -0.62, rx: 3.29, rz: 1.57 };
  r.envelope = { hw: 7.35, north: -6.15, south: 7.8, h: 5.95 };
  bed(r, 8.1, -7, 8.2, p, !deep);
  cliffs(r, 7.35, -6.15, 7.6, 5.95, deep ? 12 : 0);
  scree(r, 7.35, -6.1, p, deep ? 73 : 113);
  if (!deep) {
    flowstone(r, -1.23, -3.95, 5.85, 3.05);
    r.solid(-3.65, -3.78, 1.05, 0.8);
    r.solid(1.2, -3.8, 0.81, 0.78);
    surveyLamp(r, 3.27, -2.56, 1.71);
    gauge(r, -3.52, 0.12);
    downShaft(r);
    // Flush walking threshold, rails silhouetted against the hatch as you turn back south.
    for (let i = 0; i < 5; i++)
      r.box('#827861', 0, FLOOR, 4.33 + i * 0.19, 1.27, 0.015, 0.048, brass);
  } else {
    stoneOrgan(r, -1.9, -4.73, 5.84, 4.1);
    r.solid(-1.85, -4.43, 5.55, 0.78);
    outcrop(r, ladder.x, ladder.z - 0.65, 0.96, 0.71, 3.36, '#525957', 89, true);
    rails(r, ladder.x, ladder.z, 0.04, 3.22);
    r.solid(ladder.x, ladder.z - 0.52, 1.35, 1.0);
    r.stairs(
      'Climb back to the spillway',
      ladder.x,
      ladder.z,
      1,
      [shaft.x - 1.08, shaft.z + 0.42],
      { h: 1.7 },
    );
    surveyLamp(r, 3.85, -2.78, 1.63);
    r.company('Mewtwo', 'Mewtwo', 1.86, -3.37, -0.33, 'Mewtwo turns as you approach.');
    Object.assign(r.cast[0], { encounter: 'legendary-mewtwo', prompt: 'Approach Mewtwo' });
    r.box('#48544e', 3.9, 0.1, -2.79, 0.48, 0.67, 0.24, metal);
    r.box('#a69c7b', 3.9, 0.48, -2.655, 0.4, 0.22, 0.016, brass);
    etch(r, 'B2', 3.9, 0.54, -2.641, 0.085, '#374c4c');
    r.use(
      'Read the survey plate',
      3.9,
      -2.79,
      'Station B2 · Stillwater',
      'The hanging ribs were laid down a film of water at a time. An old pencil note beneath the plate reads: “The echo stops on the far shore.”',
      { h: 0.84, reach: 1.42 },
    );
  }
  return { obj: r.build(), solids: r.solids, bounds };
}
// Mewtwo's fight stays in the lower cavern. The same flowstone, water and banks are dressed
// out beyond the playable battle field; never place a rock between the fighters and the lens.
export function caveHall(r) {
  const p = { x: -3.1, z: -7.3, rx: 2.33, rz: 1.05 };
  bed(r, 14, -12, 16, p, false);
  cliffs(r, 11.3, -9.4, 10.4, 9.2, 12);
  stoneOrgan(r, -2.3, -7.9, 7.2, 4.45);
  scree(r, 11.3, -9.1, p, 73, true);
  surveyLamp(r, 4.85, -5.82, 1.73);
}
