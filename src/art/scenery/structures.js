import {
  PI,
  TAU,
  cache,
  forge,
  group,
  mesh,
  box,
  cyl,
  beam,
  slab,
  glaze,
  stamp,
  door,
  roof,
  lit,
  stock,
  white,
  cream,
  timber,
  brass,
} from './kit.js';
import { arch } from './architecture.js';
import { components } from './pigment.js';
import { rivet, turned, ropeCoil, endSplit } from './fabrication.js';
import { letters } from './lettering.js';
import { placeName } from '../../locales/names/index.js';
import { soft, limb, ramp, smoothstep } from './soft.js';

// The large structures of the world: windmill, lighthouse, the S.S. Anne, piers, bridge planks and
// sign frames. Each keeps the measures and the origin of the shape it replaces in setpieces.js,
// because collision, walking height and the camera are tuned to those.
const softMesh = (g, S) => mesh(g, S.geometry(), '#ffffff');
/** A round, upright shell through [height, radius] levels, smooth all the way round. */
const shell = (S, levels, sides, paint, o) =>
  limb(
    S,
    levels.map(([y]) => [0, y, 0]),
    levels.map(([, r]) => r),
    sides,
    paint,
    o,
  );
const WOOD = '#988675',
  WOOD_PALE = '#b1a18b',
  WOOD_DARK = '#716456',
  LAMP = '#e5d293';

/** The windmill west of Route 1: a tapering tower 3 m across the foot and 2 m at the eave (7 m),
 * under a pointed cap that ends at 9.7 m. The door faces +Z; the sails turn on (0, 6.4, 2.42). */
export function windmill(g) {
  const S = soft('stone'),
    wall = ramp('#a29b8d', '#c7beaa', '#dfd6bf', '#e7e1d3'),
    cap = ramp('#3b5d57', '#547b6e', '#679082', '#8caa99');
  shell(
    S,
    [
      // The ground at the downhill rim is 1.58 m below the sampled centre. Continue the
      // masonry below datum; the tower, door, collision radius and axle stay put.
      [-1.84, 2.96],
      [-0.45, 3],
      [0, 3],
      [0.9, 2.87],
      [0.94, 2.865],
    ],
    18,
    (t) => wall(0.04 + 0.14 * t),
  );
  S.use('plaster', { size: 0.006 });
  shell(
    S,
    [
      [0.94, 2.865],
      [3.6, 2.49],
      [7, 2.0],
    ],
    18,
    // A course of grey stone at the foot, then pale plaster, shaded under the eave.
    (t, d, p) =>
      p[1] < 0.92
        ? wall(0.02 + 0.16 * smoothstep(0, 0.9, p[1]))
        : wall(0.55 + 0.45 * smoothstep(0.9, 3.4, p[1]) - 0.4 * smoothstep(5.6, 7, p[1])),
  );
  S.use('tile', { size: 0.24 });
  shell(
    S,
    [
      [6.84, 2.74],
      [7.02, 2.62],
      [8.5, 1.22],
      [9.55, 0.14],
    ],
    18,
    (t, d, p, i) => cap(i === 0 ? 0.08 : 0.3 + 0.7 * t),
    { cap: 1 },
  );
  softMesh(g, S);
  cyl(g, '#17665f', 0, 6.86, 0, 2.72, 0.08, 18);
  cyl(g, '#a8a295', 0, 0.06, 0, 3.04, 0.12, 18);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + PI / 8;
    beam(
      g,
      timber,
      [2.93 * Math.sin(a), 0.5, 2.93 * Math.cos(a)],
      [2.03 * Math.sin(a), 6.88, 2.03 * Math.cos(a)],
      0.07,
      1,
      6,
    );
  }
  // The doorway stands a little proud of the leaning wall, under its own small roof.
  slab(g, '#fbf0d8', 0, 0, 2.725, 1.66, 2.62, 0.55, 0.1);
  const f = group(g, 0, 0, 3.0);
  door(f, 0, 1.02, 2.0, { frame: timber, wood: '#b5683a', sash: white });
  const foot = stock('stone', '#b9b2a4', { size: 0.37 });
  box(f, foot, 0, -0.9, 0.1, 1.5, 1.8, 0.62);
  box(f, foot, 0, 0.09, 0.22, 1.5, 0.18, 0.44);
  // The old doorstep hung in space on the south face. Return the flight toward the uphill
  // side, inside the old 6 m width and +3.44 m front; on a level display only the sill shows.
  for (let j = 0; j < 3; j++) {
    const top = 0.035 - j * 0.145,
      bottom = -1.38;
    box(f, foot, -0.89 - j * 0.29, (top + bottom) / 2, 0.075, 0.295, top - bottom, 0.61);
  }
  roof(g, 0, 2.6, 2.74, 0.9, 1.96, 0.5, '#249a8f', {
    yaw: PI / 2,
    cols: 2,
    rows: 2,
    wall: '#fbf0d8',
  });
  for (const [a, y] of [
    [0, 4.6],
    [2.2, 3.1],
    [-2.2, 3.1],
    [PI, 4.4],
  ]) {
    const r = 3 - (y + 0.6) / 7 + 0.015;
    arch(group(g, Math.sin(a) * r, 0, Math.cos(a) * r, a), 0, y, 0.78, 1.2, {
      frame: timber,
      sash: white,
    });
  }
  const mount = group(g, 0, 6.4, 2.09);
  box(mount, stock('metal', '#5e6662'), 0, 0, 0.013, 0.58, 0.56, 0.08);
  for (const x of [-0.22, 0.22]) for (const y of [-0.2, 0.2]) rivet(mount, x, y, 0.058, 0.042);
  beam(g, stock('metal', '#70675c'), [0, 6.4, 1.8], [0, 6.4, 2.4], 0.2, 1, 12);
  for (const s of [-1, 1])
    beam(g, timber, [s * 1.04, 5.63, 2.08], [s * 0.25, 6.45, 2.14], 0.082, 1, 7);
}

/** The sails of the windmill: four arms that reach 4.35 m from the hub at the origin and turn
 * about Z, with the cloth on the trailing side of each arm. */
export function sails(g) {
  for (let i = 0; i < 4; i++) {
    const arm = group(g);
    arm.rotation.z = (i * PI) / 2;
    cyl(arm, WOOD_DARK, 0, 2.05, 0, 0.075, 4.6, 6);
    const sail = cache('reefed-sail', () => {
      const o = forge(),
        p = (u, t) => [
          0.044 + 0.61 * u,
          1.27 + 2.68 * t,
          0.015 +
            0.075 * Math.sin(PI * u) * (0.44 + 0.56 * Math.sin(PI * t)) +
            0.015 * Math.sin(t * TAU * 4) * u,
        ];
      for (let j = 0; j < 8; j++)
        for (let k = 0; k < 3; k++) {
          const u = k / 3,
            v = (k + 1) / 3,
            t = j / 8,
            b = (j + 1) / 8;
          const l = j % 2 ? 0.93 : 1;
          o.quad(p(u, t), p(v, t), p(v, b), p(u, b), l, 0.97 * l, l, l);
        }
      return o.done(55);
    });
    mesh(arm, sail, stock('cloth', cream, { size: 0.0019, thin: 0.54, flow: [0, 1, 0] }));
    for (const j of [0, 1, 2, 3, 4])
      beam(
        arm,
        stock('cloth', '#b5a184'),
        [0.61, 1.35 + j * 0.61, 0.047],
        [0.695, 1.39 + j * 0.61, -0.018],
        0.011,
        1,
        4,
      );
    for (let j = 0; j < 6; j++) box(arm, WOOD, 0.35, 1.3 + j * 0.5, 0.05, 0.72, 0.05, 0.05);
    box(arm, WOOD, 0.68, 2.62, 0.05, 0.07, 2.85, 0.07);
  }
  const hub = cyl(g, WOOD_DARK, 0, 0, 0.06, 0.3, 0.3, 10);
  hub.rotation.x = PI / 2;
  const boss = cyl(g, brass, 0, 0, 0.23, 0.13, 0.08, 8);
  boss.rotation.x = PI / 2;
}

/** A lighthouse: 2.05 m at the foot to 1.35 m under the gallery at 9 m, a red band from 4.05 to
 * 6.15 m, a lamp room 1.04 m in radius at 9.3–10.6 m (it glows) and a cap that ends at 11.9 m. */
export function lighthouse(g) {
  const S = soft('brick'),
    wall = ramp('#b2ad9e', '#ddd8c9', '#eae7dc'),
    red = ramp('#94453d', '#b05244', '#ca7260'),
    at = (y) => 2.05 - (0.7 * y) / 9,
    plain = (t, d, p) =>
      wall(0.25 + 0.75 * smoothstep(0, 2.5, p[1]) - 0.3 * smoothstep(8.2, 9, p[1]));
  shell(
    S,
    [-0.4, 0, 1.6, 4.05].map((y) => [y, at(Math.max(0, y))]),
    20,
    plain,
  );
  shell(
    S,
    [4.05, 5.1, 6.15].map((y) => [y, at(y) + 0.025]),
    20,
    (t) => red(0.25 + 0.6 * t),
  );
  shell(
    S,
    [6.15, 7.6, 9].map((y) => [y, at(y)]),
    20,
    plain,
  );
  S.use('metal', { finish: 0.46 });
  shell(
    S,
    [
      [10.5, 1.62],
      [10.62, 1.52],
      [11.3, 0.8],
      [11.8, 0.1],
    ],
    16,
    (t, d, p, i) => red(i === 0 ? 0.05 : 0.3 + 0.7 * t),
    { cap: 1 },
  );
  softMesh(g, S);
  cyl(g, '#aaa598', 0, 0.2, 0, 2.1, 0.4, 20);
  // Gallery, rail and the lamp room with its dark glazing bars.
  cyl(g, '#35506b', 0, 9.15, 0, 1.78, 0.35, 20);
  cyl(g, white, 0, 9.36, 0, 1.2, 0.1, 16);
  // Lens rings sit behind the lantern-room panes and their steel glazing bars.
  lit(
    cyl(g, stock('glass', '#b5cbd3', { thin: 0.84, finish: 0.97 }), 0, 9.94, 0, 1.04, 1.3, 20),
    0.18,
  );
  for (let k = 0; k < 6; k++) {
    const y = 9.57 + k * 0.136,
      rad = 0.46 + 0.16 * Math.sin(((k + 0.6) / 6.2) * PI);
    lit(
      turned(
        g,
        stock('glass', LAMP, { finish: 1 }),
        [
          [rad * 0.84, y - 0.06],
          [rad, y + 0.025],
          [rad * 0.88, y + 0.06],
        ],
        20,
      ),
    );
  }
  for (const y of [9.42, 10.48])
    turned(
      g,
      stock('metal', '#64726e'),
      [
        [1.06, y],
        [1.06, y + 0.047],
      ],
      24,
    );
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785,
      x = Math.sin(a),
      z = Math.cos(a);
    box(g, '#35506b', x * 1.06, 9.94, z * 1.06, 0.09, 1.34, 0.09).rotation.y = a;
    box(g, white, x * 1.7, 9.6, z * 1.7, 0.06, 0.56, 0.06);
  }
  const rail = mesh(
    g,
    cache('rail-ring', () => railRing()),
    white,
    0,
    9.88,
    0,
    1.7,
    1,
    1.7,
  );
  rail.name = 'gallery rail';
  mesh(g, rail.geometry, stock('metal', white), 0, 9.62, 0, 1.7, 0.57, 1.7);
  cyl(g, '#35506b', 0, 10.54, 0, 1.64, 0.1, 16);
  cyl(g, brass, 0, 11.95, 0, 0.07, 0.3, 6);
  // A door at the foot (+Z) and two small windows up the stair.
  const f = group(g, 0, 0, 2.07);
  arch(f, 0, 0.3, 1.0, 2.0, { frame: '#35506b', fill: '#3f6f9a', sash: white, door: true });
  for (const [a, y] of [
    [1.9, 2.9],
    [-1.7, 6.9],
  ])
    arch(
      group(g, Math.sin(a) * (at(y + 0.5) + 0.02), 0, Math.cos(a) * (at(y + 0.5) + 0.02), a),
      0,
      y,
      0.6,
      1.0,
      {
        frame: '#35506b',
        sash: white,
      },
    );
}
// A thin flat ring of unit radius: the hand rail of a gallery.
function railRing() {
  const o = forge(),
    n = 16,
    w = 0.03;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU,
      p = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r];
    o.quad(p(a, 1 + w, 0.03), p(b, 1 + w, 0.03), p(b, 1 - w, 0.03), p(a, 1 - w, 0.03));
    o.quad(p(a, 1 + w, -0.03), p(b, 1 + w, -0.03), p(b, 1 + w, 0.03), p(a, 1 + w, 0.03));
  }
  return o.done(40);
}

const PORTHOLE = Array.from({ length: 10 }, (_, i) => [
  0.5 * Math.cos((i / 10) * TAU),
  0.5 * Math.sin((i / 10) * TAU),
]);
/** The S.S. Anne: bow towards -Z at z = -11.8, stern at z = 11, 7 m in the beam, main deck at
 * 2.9 m, two funnels that end at 7 m and a mast to 10 m. Windows and portholes glow. */
export function liner(g) {
  const S = soft('paint'),
    navy = ramp('#293d4f', '#456078'),
    belt = ramp('#924237', '#af5345'),
    side = ramp('#b7b3a7', '#dedbd0', '#e9e6dc'),
    // half-beam along the keel: a fine bow, a long parallel body, a rounded stern
    stations = [];
  for (const t of [1, 0.95, 0.85, 0.7, 0.5, 0.25, 0])
    stations.push([
      -(7 * (1 - t) ** 2 + 20 * t * (1 - t) + 11.8 * t * t),
      3.5 * (1 - t) ** 2 + 5.8 * t * (1 - t),
    ]);
  stations.push([-3, 3.5], [1, 3.5]);
  for (const t of [0, 0.3, 0.55, 0.75, 0.9, 1])
    stations.push([
      4 * (1 - t) ** 2 + 18 * t * (1 - t) + 11 * t * t,
      3.5 * (1 - t) ** 2 + 7 * t * (1 - t),
    ]);
  const rows = [
    [-0.38, 0.5, navy(0)],
    [0.12, 0.9, navy(1)],
    [0.13, 0.905, belt(0)],
    [0.6, 0.97, belt(1)],
    [0.61, 0.972, side(0.3)],
    [2.5, 1, side(0.9)],
    [2.88, 0.94, side(1)],
  ];
  for (const sx of [1, -1]) {
    const from = S.mark(),
      first = from.v;
    for (const [z, b] of stations)
      for (const [y, k, c] of rows) S.point([sx * Math.max(0.02, b * k), y, z], [sx, 0, 0], c);
    for (let k = 0; k < stations.length - 1; k++)
      for (let r = 0; r < rows.length - 1; r++) {
        const a = first + k * rows.length + r,
          b = a + rows.length;
        if (sx > 0) S.quad(a, a + 1, b + 1, b);
        else S.quad(a, b, b + 1, a + 1);
      }
    S.smooth(from);
  }
  // The foredeck and the fantail, where the hull runs on past the deck house.
  S.use('wood', { flow: [0, 0, 1] });
  const plank = components(WOOD_PALE);
  for (let k = 0; k < stations.length - 1; k++) {
    const p = (j, sx) => [sx * Math.max(0.02, stations[j][1] * 0.94), 2.88, stations[j][0]],
      a = S.point(p(k, 1), [0, 1, 0], plank),
      b = S.point(p(k, -1), [0, 1, 0], plank),
      c = S.point(p(k + 1, -1), [0, 1, 0], plank),
      d = S.point(p(k + 1, 1), [0, 1, 0], plank);
    S.quad(a, b, c, d);
  }
  softMesh(g, S);
  const blue = '#486d8c';
  slab(g, WOOD_PALE, 0, 2.54, 0, 6.7, 0.36, 16.2, 1.5);
  slab(g, white, 0, 2.76, 0, 5.35, 1.8, 11.8, 0.7);
  slab(g, blue, 0, 4.545, 0, 5.8, 0.25, 12.5, 0.8);
  slab(g, white, 0, 4.75, -2, 4.25, 1.1, 5.5, 0.5);
  slab(g, '#f2c94c', 0, 5.855, -2, 4.75, 0.23, 6.2, 0.6);
  for (const sx of [-1, 1]) {
    const f = group(g, sx * 2.675, 0, 0, (sx * PI) / 2);
    // Cabin windows, bridge windows and a row of portholes low in the hull.
    for (let j = 0; j < 8; j++) glaze(f, (-4.8 + j * 1.38) * -sx, 3.8, 0.02, 0.84, 0.63);
    const b = group(g, sx * 2.125, 0, -2, (sx * PI) / 2);
    for (let j = 0; j < 3; j++) glaze(b, (j - 1) * 1.5, 5.36, 0.02, 1.1, 0.5);
    const h = group(g, sx * 3.42, 0, 0, (sx * PI) / 2);
    for (let j = 0; j < 7; j++)
      lit(
        stamp(
          h,
          'porthole',
          PORTHOLE,
          stock('glass', '#8fd6f2'),
          (-5.5 + j * 1.6) * -sx,
          1.6,
          0.09,
          0.42,
        ),
      );
    for (let j = 0; j < 8; j++) box(g, white, sx * 3.17, 3.1, -7 + j * 2, 0.07, 0.8, 0.07);
    beam(g, white, [sx * 3.17, 3.48, -8], [sx * 3.17, 3.48, 7.9], 0.036, 1, 7);
    beam(g, white, [sx * 3.17, 3.24, -8], [sx * 3.17, 3.24, 7.9], 0.02, 1, 6);
    const flank = group(g, sx * 3.48, 0, 0, (sx * PI) / 2);
    letters(flank, placeName('S.S. Anne'), 0, 2.13, 0.018, 2.64, 0.31, '#223748');
    for (let j = 0; j < 9; j++) {
      const z = -5.6 + j * 1.4;
      box(flank, stock('paint', '#344448'), z, 2.62, 0.014, 0.18, 0.057, 0.025);
    }
    const cradle = group(g, sx * 2.29, 4.73, 2.5);
    const shell = cache('anne-launch', () => {
      const s = soft('wood'),
        rows = [];
      for (const [z, w, h] of [
        [-1.62, 0.025, 0.58],
        [-1.32, 0.31, 0.51],
        [-0.75, 0.43, 0.45],
        [0.54, 0.45, 0.43],
        [1.2, 0.32, 0.46],
        [1.43, 0.19, 0.49],
      ]) {
        const ids = [];
        for (const [u, y] of [
          [-0.91, h],
          [-1, h * 0.85],
          [-0.62, 0.1],
          [0, 0],
          [0.62, 0.1],
          [1, h * 0.85],
          [0.91, h],
        ])
          ids.push(s.point([u * w, y, z], [u, 0.48, 0], [0.51, 0.33, 0.18], [0, 0, 1]));
        rows.push(ids);
      }
      for (let j = 1; j < rows.length; j++)
        for (let i = 1; i < 7; i++)
          s.quad(rows[j - 1][i - 1], rows[j][i - 1], rows[j][i], rows[j - 1][i]);
      s.smooth({ v: 0, i: 0 });
      return s.geometry();
    });
    mesh(cradle, shell, '#fff');
    for (const z of [-0.95, 0.91]) {
      box(cradle, stock('wood', WOOD_PALE), 0, 0.37, z, 0.62, 0.052, 0.14);
      beam(cradle, stock('metal', white), [-sx * 0.5, 0.05, z], [-sx * 0.54, 0.94, z], 0.037, 1, 7);
      beam(cradle, stock('metal', white), [-sx * 0.54, 0.94, z], [0, 0.97, z], 0.033, 1, 7);
      beam(cradle, stock('cloth', '#b29b74'), [0, 0.96, z], [0, 0.38, z], 0.011, 1, 4);
    }
    beam(g, stock('metal', '#747879'), [0, 9.48, -8], [sx * 2.56, 3.18, -7.2], 0.015, 1, 5);
  }
  const front = group(g, 0, 0, -4.75, PI);
  for (let j = 0; j < 3; j++) glaze(front, (j - 1) * 1.25, 5.36, 0.02, 1.0, 0.5);
  for (const z of [1.1, 3.8]) {
    cyl(g, '#e2473a', 0, 5.75, z, 0.63, 2.3, 12);
    cyl(g, white, 0, 6.2, z, 0.645, 0.3, 12);
    cyl(g, '#2e3848', 0, 6.83, z, 0.66, 0.37, 12);
  }
  beam(g, WOOD_DARK, [0, 3, -8], [0, 10, -8], 0.09, 0.6, 8);
  beam(g, '#7c8794', [0, 9.6, -8], [0, 4, -2], 0.03, 1, 5);
  ropeCoil(g, 0.72, 2.91, -7.1, 0.43, '#a89c80', 3);
  const flag = box(g, stock('cloth', '#e2473a'), 0.52, 9.73, -8, 1.13, 0.52, 0.05);
  flag.rotation.z = 0.1;
}
/** A board with softly rounded upper edges, one unit long in Z: `w` wide and `t` thick. */
function board(w, t) {
  return cache(`board:${w}:${t}`, () => {
    const o = forge(),
      c = Math.min(0.07, t * 0.4),
      ring = [
        [-w / 2, -t / 2, 0, -1],
        [w / 2, -t / 2, 0, -1],
        [w / 2, -t / 2, 1, 0],
        [w / 2, t / 2 - c, 1, 0],
        [w / 2 - c, t / 2, 0, 1],
        [-w / 2 + c, t / 2, 0, 1],
        [-w / 2, t / 2 - c, -1, 0],
        [-w / 2, -t / 2, -1, 0],
      ];
    for (let i = 0; i < ring.length - 1; i++) {
      const [ax, ay, anx, any] = ring[i],
        [bx, by, bnx, bny] = ring[i + 1];
      if (ax === bx && ay === by) continue;
      const na = [anx, any, 0],
        nb = [bnx, bny, 0];
      o.quad(
        [ax, ay, -0.5],
        [bx, by, -0.5],
        [bx, by, 0.5],
        [ax, ay, 0.5],
        1,
        1,
        1,
        1,
        na,
        nb,
        nb,
        na,
      );
    }
    for (const z of [0.5, -0.5]) {
      const pts = [1, 3, 4, 5, 6, 7].map((i) => [ring[i][0], ring[i][1], z]);
      for (let i = 1; i < pts.length - 1; i++)
        if (z > 0) o.tri(pts[0], pts[i], pts[i + 1], 0.9);
        else o.tri(pts[0], pts[i + 1], pts[i], 0.9);
    }
    return o.done();
  });
}
/** One plank of a bridge deck: 3.85 m wide, 0.22 m thick, `length` long in Z, centred. */
export function plank(g, v, o) {
  return mesh(
    g,
    board(3.85, 0.22),
    stock('wood', v % 2 ? WOOD_PALE : WOOD, { flow: [1, 0, 0], size: 0.19 }),
    0,
    0,
    0,
    1,
    1,
    o.length ?? o.len ?? 1.05,
  );
}
/** A bridge post: stands on the origin, `height` tall, with a pale cap on top. */
export function bridgepost(g, v, o) {
  const h = o.height ?? o.h ?? 2;
  cyl(g, WOOD_DARK, 0, h / 2, 0, 0.12, h, 6);
  cyl(g, cream, 0, h + 0.01, 0, 0.165, 0.12, 6);
  cyl(g, cream, 0, h + 0.1, 0, 0.165, 0.08, 6, 0.45, 1);
}
/** A pier: `length` planks 0.68 m apart along +Z from the origin, `width` wide, the deck 0.23 m
 * thick about y = 0, on posts every fourth plank that reach 1.9 m below the deck. */
export function pier(g, v, o) {
  const len = Math.max(1, Math.round(o.length ?? o.len ?? 12)),
    w = o.width ?? o.w ?? 3,
    geo = board(w, 0.23),
    boards = [WOOD, '#a2927c', WOOD_PALE, '#958574', '#a18f7e'];
  for (const s of [-1, 1])
    box(
      g,
      stock('wood', WOOD_DARK, { flow: [0, 0, 1] }),
      s * w * 0.35,
      -0.198,
      (len - 1) * 0.34,
      0.16,
      0.24,
      len * 0.68 - 0.07,
    );
  for (let i = 0; i < len; i++) {
    for (const s of [-1, 1]) rivet(g, s * w * 0.35, 0.116, i * 0.68, 0.023, '#767064', 'up');
    mesh(
      g,
      geo,
      stock('wood', boards.at((i * 3 + v) % boards.length), {
        flow: [1, 0, 0],
        size: 0.2,
        finish: 0.17,
      }),
      0,
      0,
      i * 0.68,
      1,
      1,
      0.65,
    );
    if (i % 3 !== 1) {
      const s = i % 2 ? 1 : -1;
      endSplit(
        g,
        s * (w / 2 - 0.075),
        0.1165,
        i * 0.68 + 0.17 * Math.sin(i * 2.71),
        Math.min(w * 0.22, 0.2 + 0.2 * ((i % 5) / 4)),
        s,
        i % 2,
      );
    }
    if (i % 4 === 0)
      for (const s of [-1, 1]) {
        const x = s * (w * 0.5 - 0.11);
        if (i + 4 < len)
          beam(
            g,
            stock('wood', WOOD_DARK),
            [x, -1.54, i * 0.68],
            [x, -0.26, (i + 4) * 0.68],
            0.08,
            1,
            6,
          );
        cyl(g, WOOD_DARK, x, -0.62, i * 0.68, 0.125, 2.6, 8);
        cyl(g, cream, x, 0.7, i * 0.68, 0.17, 0.12, 6);
        cyl(g, cream, x, 0.79, i * 0.68, 0.17, 0.08, 6, 0.45, 1);
      }
  }
}
/** The frame of a lettered sign, the same from both sides. The panel it holds is lettered on
 * both faces: each board is SIGN.w by SIGN.h metres, centred at y = SIGN.y, SIGN.face metres
 * either side of z = 0. A compact waist-high board between two posts. */
export const SIGN = { w: 1.5, h: 0.38, y: 1.06, face: 0.03 };
export function signframe(g) {
  const { w, h, y } = SIGN,
    post = w / 2 + 0.075;
  box(g, '#2f4a3f', 0, y, 0, w + 0.08, h + 0.08, 0.044);
  const rail = (at, r) => {
    const m = cyl(g, WOOD, 0, at, 0, r, post * 2, 6, 1, 1, r * 1.3);
    m.rotation.z = PI / 2;
  };
  rail(y + h / 2 + 0.065, 0.04);
  rail(y - h / 2 - 0.06, 0.032);
  for (const x of [-post, post]) {
    cyl(g, WOOD_DARK, x, (y + h / 2 + 0.15) / 2, 0, 0.05, y + h / 2 + 0.15, 6);
    cyl(g, cream, x, y + h / 2 + 0.17, 0, 0.066, 0.05, 6, 0.4, 1);
    cyl(g, WOOD_DARK, x, 0.04, 0, 0.078, 0.08, 6);
  }
}
