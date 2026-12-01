// Furniture shared by the rooms. Each piece stands on the floor at x, z, faces south (the
// camera) unless turned, and brings its own contact shadow and, where it blocks the way, its
// solid. Colours are given as seen on screen.
import { PI, TAU, arc, pill, lit, mix, dice, roundRect, ring, sheer } from './kit.js';
import { FLOOR, ink } from './shell.js';
import { towns, routes, bounds as kanto } from '../atlas.js';

const WHITE = '#fffaf0',
  DARK = '#3a3f4c';

/** The Poké Ball as a flat mark. put(colour, points, level) draws one convex shape. */
export function ballMark(put, cx, cy, R, o = {}) {
  const line = o.line || DARK,
    top = o.top || '#e8483f',
    bottom = o.bottom || WHITE,
    flip = o.flip ? 1 : 0,
    d = Math.asin((o.band ?? 0.09) / 0.93),
    halves = [
      [d, PI - d],
      [PI + d, TAU - d],
    ];
  put(line, arc(cx, cy, R, 0, TAU, 40), 0);
  put(top, arc(cx, cy, R * 0.93, ...halves[flip], 20), 1);
  put(bottom, arc(cx, cy, R * 0.93, ...halves[1 - flip], 20), 1);
  put(line, arc(cx, cy, R * 0.3, 0, TAU, 20), 2);
  put(o.button || bottom, arc(cx, cy, R * 0.19, 0, TAU, 20), 3);
}
/** A Poké Ball mark inlaid in the floor; the red half is the far one. */
export function floorBall(r, x, z, R, o = {}) {
  ballMark(
    (c, pts, l) => r.floor(ink(c, 'up'), pts, (o.y ?? FLOOR + 0.002) + l * 0.0015),
    x,
    z,
    R,
    {
      flip: true,
      ...o,
    },
  );
}
/** A Poké Ball mark on a wall that faces south. */
export function wallBall(r, x, y, z, R, o = {}) {
  ballMark((c, pts, l) => r.wall(ink(c, 'south'), pts, z + l * 0.002, { m: o.m }), x, y, R, o);
}
/** A Poké Ball. x, y, z is its centre; turn is the way the button faces. */
export function pokeball(r, x, y, z, R = 0.12, o = {}) {
  const seg = o.seg || 12,
    turn = o.turn || 0,
    half = (a0, a1) => {
      const p = [];
      for (let i = 0; i <= 4; i++) {
        const a = a0 + ((a1 - a0) * i) / 4;
        p.push([Math.cos(a), Math.sin(a), 's']);
      }
      return p;
    },
    lo = half(-PI / 2, -0.07),
    hi = half(0.07, PI / 2),
    s = { seg, sx: R, sy: R, sz: R, m: 'gloss', ry: turn, rx: o.tilt || 0 };
  lo[0][0] = hi[4][0] = 0;
  r.lathe(ink(o.bottom || WHITE), x, y, z, lo, s);
  r.lathe(ink(o.top || '#e8483f'), x, y, z, hi, s);
  r.lathe(
    ink(DARK),
    x,
    y,
    z,
    [
      [0.99, -0.075],
      [1.012, -0.07],
      [1.012, 0.07],
      [0.99, 0.075],
    ],
    s,
  );
  const fx = Math.sin(turn),
    fz = Math.cos(turn);
  r.cyl(ink(DARK), x + fx * R * 0.93, y, z + fz * R * 0.93, R * 0.27, R * 0.1, {
    ry: turn,
    rx: PI / 2,
    seg: 10,
    b: 0,
    m: 'gloss',
  });
  r.cyl(ink(WHITE), x + fx * R * 0.97, y, z + fz * R * 0.97, R * 0.16, R * 0.1, {
    ry: turn,
    rx: PI / 2,
    seg: 10,
    b: 0,
    m: 'gloss',
  });
}

/** A pot. Returns the height of its rim. */
export function pot(r, x, z, s = 1, col = WHITE, o = {}) {
  r.lathe(
    ink(col),
    x,
    0,
    z,
    [
      [0, 0.02],
      [0.19 * s, 0.02, 'b'],
      [0.22 * s, 0.05],
      [0.29 * s, 0.4 * s, 'b'],
      [0.315 * s, 0.43 * s],
      [0.315 * s, 0.49 * s, 'b'],
      [0.29 * s, 0.52 * s],
      [0.26 * s, 0.5 * s],
    ],
    { seg: 18, m: o.m || 'gloss' },
  );
  r.floor(ink('#6b4a3a', 'up'), arc(x, z, 0.265 * s, 0, TAU, 14), 0.47 * s);
  if (o.band)
    r.lathe(
      ink(o.band),
      x,
      0,
      z,
      [
        [0.262 * s, 0.2 * s],
        [0.279 * s, 0.2 * s + 0.004],
        [0.293 * s, 0.3 * s],
        [0.276 * s, 0.3 * s],
      ],
      { seg: 18, m: 'gloss' },
    );
  r.blot(x, z, 0.36 * s, { a: 0.3 });
  return 0.47 * s;
}
/**
 * A potted plant. kind: 'broad' big glossy leaves, 'palm' tall fronds, 'bush' a round shrub,
 * 'flower' blossoms. o: s size, pot colour, band, leaf colours, seed, solid false.
 */
export function plant(r, x, z, o = {}) {
  const s = o.s || 1,
    kind = o.kind || 'broad',
    rnd = dice(o.seed || Math.round(x * 31 + z * 17) + 5),
    greens = (o.leaf || ['#3fa35a', '#57bb62', '#2f8f52']).map((c) => ink(c)),
    y0 = pot(r, x, z, s, o.pot, { band: o.band });
  if (kind === 'broad') {
    const n = o.n || 9;
    r.cyl(ink('#5d7a3c'), x, y0, z, 0.03 * s, 0.5 * s, { seg: 6, b: 0 });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd() * 0.5,
        tilt = i < n * 0.34 ? 0.25 + rnd() * 0.2 : 0.75 + rnd() * 0.45,
        len = (0.42 + rnd() * 0.2) * s * (i < n * 0.34 ? 1.25 : 1),
        d = Math.sin(tilt) * len * 0.55,
        up = y0 + 0.08 * s + Math.cos(tilt) * len * 0.55;
      r.ball(
        greens[i % greens.length],
        x + Math.sin(a) * d,
        up,
        z + Math.cos(a) * d,
        0.17 * s,
        len * 0.5,
        0.045 * s,
        {
          ry: a,
          rx: tilt,
          seg: 8,
          rings: 5,
          m: 'gloss',
        },
      );
    }
  } else if (kind === 'palm') {
    const h = (o.h || 1.15) * s;
    r.cyl(ink('#8a6a48'), x, y0 - 0.02, z, 0.05 * s, h, { rt: 0.035 * s, seg: 8, b: 0 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + rnd() * 0.4,
        tilt = 0.75 + (i % 3) * 0.32,
        len = (0.62 + rnd() * 0.16) * s,
        d = Math.sin(tilt) * len * 0.5,
        up = y0 + h - 0.05 * s + Math.cos(tilt) * len * 0.5;
      r.ball(
        greens[i % greens.length],
        x + Math.sin(a) * d,
        up,
        z + Math.cos(a) * d,
        0.1 * s,
        len * 0.52,
        0.03 * s,
        {
          ry: a,
          rx: tilt,
          seg: 6,
          rings: 5,
          m: 'gloss',
        },
      );
    }
  } else if (kind === 'bush') {
    for (const [dx, dy, dz, q] of [
      [0, 0.36, 0, 0.36],
      [0.2, 0.26, 0.08, 0.25],
      [-0.2, 0.24, 0.06, 0.26],
      [0.02, 0.24, -0.2, 0.26],
      [-0.03, 0.58, 0.04, 0.24],
    ])
      r.ball(
        greens[Math.floor(rnd() * greens.length)],
        x + dx * s,
        y0 + dy * s,
        z + dz * s,
        q * s,
        q * s * 0.92,
        q * s,
        { seg: 10, rings: 6 },
      );
  } else {
    const blooms = (o.bloom || ['#ff8fa0', '#ffd45c', '#ffffff']).map((c) => ink(c));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + rnd(),
        d = (0.07 + rnd() * 0.13) * s,
        h = (0.26 + rnd() * 0.22) * s;
      r.rod(
        greens[i % greens.length],
        [x, y0, z],
        [x + Math.sin(a) * d, y0 + h, z + Math.cos(a) * d],
        0.013 * s,
        { seg: 5, cap: false },
      );
      r.ball(
        blooms[i % blooms.length],
        x + Math.sin(a) * d,
        y0 + h,
        z + Math.cos(a) * d,
        0.075 * s,
        0.06 * s,
        0.075 * s,
        { seg: 8, rings: 4 },
      );
      r.ball(
        greens[(i + 1) % greens.length],
        x + Math.sin(a + 1) * d * 0.9,
        y0 + h * 0.45,
        z + Math.cos(a + 1) * d * 0.9,
        0.09 * s,
        0.03 * s,
        0.05 * s,
        { seg: 6, rings: 4, ry: a },
      );
    }
  }
  if (o.solid !== false) r.solid(x, z, 0.5 * s, 0.5 * s);
}

/** A cushioned bench or sofa, w wide. o: body, cushion, back (height, 0 for none), arms, d. */
export function sofa(r, x, z, w, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const d = o.d || 0.78,
      body = ink(o.body || WHITE),
      cushion = ink(o.cushion || '#e8483f'),
      back = o.back ?? 0.86,
      seats = o.seats || Math.max(1, Math.round(w / 0.8)),
      sw = (w - 0.1) / seats;
    r.slab(ink(o.foot || '#b9a58c'), 0, 0, 0, w - 0.12, 0.09, d - 0.14, { cr: 0.08, r: 0 });
    r.slab(body, 0, 0.08, 0, w, 0.25, d, { cr: 0.12, r: 0.03 });
    for (let i = 0; i < seats; i++)
      r.slab(
        cushion,
        -w / 2 + 0.05 + sw * (i + 0.5),
        0.31,
        back ? 0.05 : 0,
        sw - 0.03,
        0.14,
        d - (back ? 0.2 : 0.08),
        { cr: 0.1, r: 0.05 },
      );
    if (back) {
      r.slab(body, 0, 0.08, -d / 2 + 0.09, w, back - 0.08, 0.18, { cr: 0.08, r: 0.04 });
      for (let i = 0; i < seats; i++)
        r.slab(
          cushion,
          -w / 2 + 0.05 + sw * (i + 0.5),
          0.42,
          -d / 2 + 0.22,
          sw - 0.05,
          back - 0.48,
          0.13,
          { cr: 0.06, r: 0.04 },
        );
    }
    if (o.arms)
      for (const s of [-1, 1])
        r.slab(body, s * (w / 2 - 0.07), 0.08, 0, 0.16, 0.5, d, { cr: 0.07, r: 0.04 });
    r.shadow(0, 0, w, d, { a: 0.3 });
    r.solid(0, 0, w, d);
  });
}
/** A round table on a foot. o: top, foot colours, rug. */
export function roundTable(r, x, z, rad = 0.6, h = 0.5, o = {}) {
  r.puck(ink(o.top || WHITE), x, h - 0.06, z, rad, 0.06, { r: 0.022, bottom: true, m: 'gloss' });
  r.lathe(
    ink(o.foot || '#c9b9a2'),
    x,
    0,
    z,
    [
      [0, 0.03],
      [rad * 0.52, 0.03, 'b'],
      [rad * 0.5, 0.06],
      [0.07, 0.1, 's'],
      [0.055, h - 0.1, 's'],
      [0.16, h - 0.06],
    ],
    { seg: 14 },
  );
  r.blot(x, z, rad * 0.95, { a: 0.26 });
  if (o.solid !== false) r.solid(x, z, rad * 1.5, rad * 1.5);
}
/** A table with four legs. o: top, leg colours, cr corner radius, cloth. */
export function table(r, x, z, w, d, h = 0.72, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const leg = ink(o.leg || o.top || '#c58a52');
    r.slab(ink(o.top || '#c58a52'), 0, h - 0.07, 0, w, 0.07, d, {
      cr: o.cr ?? 0.07,
      r: 0.02,
      bottom: true,
      m: o.m,
    });
    r.box(leg, 0, h - 0.16, 0, w - 0.22, 0.09, d - 0.22, { r: 0 });
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        r.box(leg, sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.12), 0.09, h - 0.07, 0.09, { r: 0.015 });
    r.shadow(0, 0, w, d, { a: 0.24 });
    if (o.solid !== false) r.solid(0, 0, w, d);
  });
}
/** A stool: a cushion on a stem. */
export function stool(r, x, z, o = {}) {
  const h = o.h || 0.46,
    rad = o.r || 0.21;
  r.puck(ink(o.col || '#e8483f'), x, h - 0.1, z, rad, 0.1, { r: 0.04, bottom: true, seg: 16 });
  r.cyl(ink(o.leg || '#d9d4cc'), x, 0.03, z, 0.035, h - 0.12, { seg: 8, b: 0, m: 'gloss' });
  r.puck(ink(o.leg || '#d9d4cc'), x, 0.02, z, rad * 0.8, 0.035, { r: 0.015, seg: 14, m: 'gloss' });
  r.blot(x, z, rad * 0.9, { a: 0.24 });
  if (o.solid !== false) r.solid(x, z, rad * 1.5, rad * 1.5);
}
/** A chair with a back; it faces south unless turned. */
export function chair(r, x, z, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const wood = ink(o.wood || '#c58a52'),
      seat = ink(o.seat || o.wood || '#c58a52');
    r.slab(seat, 0, 0.42, 0, 0.46, 0.07, 0.44, { cr: 0.08, r: 0.025, bottom: true });
    for (const sx of [-1, 1]) {
      r.box(wood, sx * 0.18, 0, 0.17, 0.055, 0.43, 0.055, { r: 0.012 });
      r.box(wood, sx * 0.18, 0, -0.18, 0.055, 0.98, 0.055, { r: 0.012 });
    }
    r.slab(wood, 0, 0.72, -0.18, 0.44, 0.24, 0.05, { cr: 0.02, r: 0.02, bottom: true });
    r.shadow(0, 0, 0.46, 0.44, { a: 0.22, soft: 0.2 });
    if (o.solid !== false) r.solid(0, 0, 0.46, 0.44);
  });
}
/** A rug with a border. cols: [border, field, (inner line)] as seen. */
export function rug(r, x, z, w, d, cols, o = {}) {
  const cr = o.cr ?? 0.18,
    y = o.y ?? FLOOR;
  r.prism(ink(cols[0], 'up'), roundRect(w, d, cr, 4, x, z), y - 0.01, 0.026, { r: 0.012 });
  r.floor(
    ink(cols[1], 'up'),
    pill(x, z, w - 0.32, d - 0.32, Math.max(0.02, cr - 0.12), 4),
    y + 0.018,
  );
  if (cols[2]) {
    r.floor(
      ink(cols[2], 'up'),
      pill(x, z, w - 0.62, d - 0.62, Math.max(0.02, cr - 0.24), 4),
      y + 0.0195,
    );
    r.floor(
      ink(cols[1], 'up'),
      pill(x, z, w - 0.74, d - 0.74, Math.max(0.02, cr - 0.3), 4),
      y + 0.021,
    );
  }
}
/** A round rug of rings. cols from the rim inwards. */
export function roundRug(r, x, z, rad, cols, o = {}) {
  const y = o.y ?? FLOOR;
  r.prism(ink(cols[0], 'up'), ring(rad, 32, x, z), y - 0.01, 0.026, { r: 0.012 });
  for (let i = 1; i < cols.length; i++)
    r.floor(
      ink(cols[i], 'up'),
      arc(x, z, rad * (o.radii ? o.radii[i - 1] : 1 - i / cols.length), 0, TAU, 32),
      y + 0.017 + i * 0.0015,
    );
}
/** The mat at the door, in the middle of the south side, with arrows that point out. */
export function doormat(r, col, o = {}) {
  const z = o.z ?? 4.5,
    w = o.w || 2.3,
    d = o.d || 1.5,
    y = FLOOR;
  r.prism(ink(col, 'up'), roundRect(w, d, 0.16, 4, 0, z), y - 0.01, 0.028, { r: 0.012 });
  r.floor(ink(o.edge || WHITE, 'up'), pill(0, z, w - 0.22, d - 0.22, 0.1, 4), y + 0.0195);
  r.floor(ink(col, 'up'), pill(0, z, w - 0.34, d - 0.34, 0.07, 4), y + 0.021);
  for (const dz of [-0.2, 0.18]) {
    const zz = z + dz,
      q = [
        [-0.34, zz - 0.13],
        [0, zz + 0.13],
        [0.34, zz - 0.13],
        [0.34, zz - 0.27],
        [0, zz - 0.01],
        [-0.34, zz - 0.27],
      ];
    r.floor(ink(o.edge || WHITE, 'up'), q, y + 0.0225, { concave: true });
  }
}

/**
 * A bookcase against the far wall. o: wood, back, shelves (count), fill: 'books' | fn(r, x0, x1,
 * y, depth, row) for other goods, d depth, seed.
 */
export function bookcase(r, x, z, w, h, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const d = o.d || 0.42,
      wood = ink(o.wood || '#c58a52'),
      n = o.shelves || Math.max(2, Math.round((h - 0.2) / 0.42)),
      rnd = dice(o.seed || Math.round(x * 13 + z * 7 + w * 5) + 3),
      t = 0.05,
      y0 = 0.12,
      gap = (h - y0 - t) / n,
      cols = (
        o.books || [
          '#e8554a',
          '#3f8fd6',
          '#f2b83a',
          '#49b57a',
          '#8c6fd1',
          '#f08a4b',
          '#f4efe2',
          '#2f6f9f',
        ]
      ).map((c) => ink(c));
    r.box(ink(o.kick || '#8a5f3c'), 0, 0, -0.01, w - 0.04, y0, d - 0.04, { r: 0 });
    r.box(ink(o.back || '#8a5f3c'), 0, y0, -d / 2 + 0.02, w - 0.04, h - y0, 0.03, { r: 0 });
    for (const s of [-1, 1]) r.box(wood, s * (w / 2 - t / 2), 0, 0, t, h, d, { r: 0.012 });
    r.box(wood, 0, h - t, 0, w + 0.04, t + 0.01, d + 0.03, { r: 0.015 });
    for (let j = 0; j < n; j++) {
      const y = y0 + j * gap;
      r.box(wood, 0, y, 0, w - t * 2, t, d - 0.02, { r: 0 });
      if (typeof o.fill === 'function') {
        o.fill(r, -w / 2 + t + 0.03, w / 2 - t - 0.03, y + t, d, j, rnd, gap - t);
        continue;
      }
      let u = -w / 2 + t + 0.02;
      const end = w / 2 - t - 0.02;
      while (u < end - 0.05) {
        const roll = rnd();
        if (roll < 0.07) {
          u += 0.07 + rnd() * 0.1;
          continue;
        }
        if (roll < 0.14 && end - u > 0.32) {
          // a few books lying flat
          const k = 2 + Math.floor(rnd() * 2);
          for (let q = 0; q < k; q++)
            r.box(
              cols[Math.floor(rnd() * cols.length)],
              u + 0.14,
              y + t + q * 0.05,
              0.04,
              0.26,
              0.048,
              0.2,
              { r: 0 },
            );
          u += 0.3;
          continue;
        }
        const bw = Math.min(end - u, 0.045 + rnd() * 0.05),
          bh = (gap - t) * (0.62 + rnd() * 0.3),
          lean = roll > 0.93 ? 0.16 : 0;
        r.box(
          cols[Math.floor(rnd() * cols.length)],
          u + bw / 2 + lean * bh * 0.5,
          y + t,
          0.05 - rnd() * 0.03,
          bw - 0.006,
          bh,
          0.22,
          { r: 0, rz: -lean },
        );
        u += bw + lean * bh;
      }
    }
    r.shadow(0, 0.05, w, d, { a: 0.3 });
    r.solid(0, 0, w, d);
  });
}

/**
 * A window in the far wall: frame, panes of bright sky and a sill. o: z wall face, frame,
 * sky [top, bottom] colours, bars (columns of panes), curtain colour, arch.
 */
export function windowN(r, x, y, w, h, o = {}) {
  const z = o.z ?? -5.3,
    frame = ink(o.frame || WHITE, 'south'),
    sky = o.sky || ['#8fd3ff', '#e3f6ff'],
    t = 0.07;
  r.box(frame, x, y - h / 2 - t, z + 0.025, w + t * 2, h + t * 2, 0.05, { r: 0.02 });
  const a = ink(sky[0], 'raw', 1.25),
    b = ink(sky[1], 'raw', 1.35);
  r.wall(
    a,
    [
      [x - w / 2, y - h / 2],
      [x + w / 2, y - h / 2],
      [x + w / 2, y + h / 2],
      [x - w / 2, y + h / 2],
    ],
    z + 0.052,
    { m: 'glow', cols: [b, b, a, a] },
  );
  const bars = o.bars ?? 2;
  for (let i = 1; i < bars; i++)
    r.box(frame, x - w / 2 + (w * i) / bars, y - h / 2, z + 0.045, 0.045, h, 0.03, { r: 0 });
  if (o.cross !== false)
    r.box(frame, x, y - 0.0225 + (o.crossAt ?? 0), z + 0.045, w, 0.045, 0.03, { r: 0 });
  r.box(frame, x, y - h / 2 - t - 0.035, z + 0.07, w + t * 2 + 0.12, 0.05, 0.14, { r: 0.02 });
  if (o.curtain) {
    const c = ink(o.curtain, 'south');
    r.rod(
      ink(o.rod || '#b98556', 'south'),
      [x - w / 2 - 0.26, y + h / 2 + 0.16, z + 0.1],
      [x + w / 2 + 0.26, y + h / 2 + 0.16, z + 0.1],
      0.022,
      { seg: 6 },
    );
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        r.slab(
          c,
          x + s * (w / 2 + 0.04 - i * 0.1),
          y - h / 2 - 0.1,
          z + 0.1 + (i % 2) * 0.015,
          0.13,
          h + 0.26,
          0.05,
          { cr: 0.024, r: 0.01, seg: 2 },
        );
  }
  if (o.glow !== false)
    r.glow(ink(sky[1], 'raw'), x, y, z + 0.12, Math.min(1.9, w * 0.85), {
      k: 0.1,
      rz: Math.min(1.5, h * 0.8),
    });
}
/** A framed picture on the far wall. art(put) draws it: put(colour, points) in metres from the centre. */
export function picture(r, x, y, w, h, o = {}, art) {
  const z = o.z ?? -5.3;
  r.box(ink(o.frame || '#c58a52', 'south'), x, y - h / 2, z + 0.02, w, h, 0.04, { r: 0.015 });
  r.panel(ink(o.paper || WHITE, 'south'), x, y, w - 0.1, h - 0.1, z + 0.042);
  let level = 0;
  if (art)
    art((c, pts, f) =>
      r.wall(
        ink(c, 'south'),
        pts.map((p) => [x + p[0], y + p[1]]),
        z + 0.044 + ++level * 0.0015,
        f,
      ),
    );
}
/**
 * A framed picture on a side wall. wall: x of the wall face; dir: -1 the west wall, +1 the east
 * wall. art(put) draws it: put(colour, points) in metres from the centre, u to the right as seen.
 */
export function sidePicture(r, wall, dir, zc, yc, w, h, o = {}, art) {
  const face = dir < 0 ? 'west' : 'east',
    x = wall - dir * 0.02;
  r.box(ink(o.frame || '#c58a52', face), x, yc - h / 2, zc, 0.04, h, w, { r: 0.015 });
  const quad = (c, pts, lift, f) =>
    r.side(
      ink(c, face),
      pts.map((q) => [zc + dir * q[0], yc + q[1]]),
      wall - dir * (0.042 + lift),
      -dir,
      f,
    );
  quad(
    o.paper || WHITE,
    [
      [-w / 2 + 0.05, -h / 2 + 0.05],
      [w / 2 - 0.05, -h / 2 + 0.05],
      [w / 2 - 0.05, h / 2 - 0.05],
      [-w / 2 + 0.05, h / 2 - 0.05],
    ],
    0,
  );
  let level = 0;
  if (art) art((c, pts, f) => quad(c, pts, ++level * 0.0015, f));
}
/**
 * The Town Map: Kanto as the game has it, with its routes and towns. put(colour, points) draws
 * a flat shape in metres around the middle of a sheet w by h; north is up.
 */
export function kantoMap(put, w, h) {
  const s = Math.min(w / (kanto.maxX - kanto.minX), h / (kanto.maxZ - kanto.minZ)) * 0.94,
    mx = (kanto.minX + kanto.maxX) / 2,
    mz = (kanto.minZ + kanto.maxZ) / 2,
    at = (x, z) => [(x - mx) * s, -(z - mz) * s],
    stroke = (a, b, t, col) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy) || 1,
        nx = (-dy / l) * t,
        ny = (dx / l) * t;
      put(col, [
        [a[0] - nx, a[1] - ny],
        [b[0] - nx, b[1] - ny],
        [b[0] + nx, b[1] + ny],
        [a[0] + nx, a[1] + ny],
      ]);
    };
  put('#8fd0f5', [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ]);
  const land = routes.filter((r) => !r.water);
  for (const r of land)
    for (let i = 1; i < r.points.length; i++) {
      stroke(at(...r.points[i - 1]), at(...r.points[i]), w * 0.045, '#7ccf7e');
      put('#7ccf7e', arc(...at(...r.points[i]), w * 0.045, 0, TAU, 8));
    }
  for (const t of towns) put('#7ccf7e', arc(...at(t.x, t.z), w * 0.062, 0, TAU, 10));
  for (const r of routes)
    for (let i = 1; i < r.points.length; i++)
      stroke(
        at(...r.points[i - 1]),
        at(...r.points[i]),
        w * 0.008,
        r.water ? '#dff3ff' : '#fff3c9',
      );
  for (const t of towns) {
    const [u, v] = at(t.x, t.z),
      q = w * 0.022;
    put('#fffaf0', [
      [u - q * 1.35, v - q * 1.35],
      [u + q * 1.35, v - q * 1.35],
      [u + q * 1.35, v + q * 1.35],
      [u - q * 1.35, v + q * 1.35],
    ]);
    put('#e8483f', [
      [u - q, v - q],
      [u + q, v - q],
      [u + q, v + q],
      [u - q, v + q],
    ]);
  }
}
/** A soft pool of light on the floor. */
export function pool(r, x, z, rad, col = '#fff3d6', k = 0.12, rz) {
  r.glow(ink(col, 'raw'), x, FLOOR + 0.03, z, rad, { face: 'up', k, rz });
}
/** A wall lamp on the far wall: a small shade and its halo. */
export function sconce(r, x, y, z, o = {}) {
  r.lathe(
    ink(o.col || '#fff1cf', 'raw', 1.6),
    x,
    y,
    z + 0.1,
    [
      [0.05, -0.1],
      [0.11, 0.08, 's'],
      [0.07, 0.12],
    ],
    { seg: 10, m: 'glow' },
  );
  r.box(ink(o.arm || '#c9a45c', 'south'), x, y - 0.14, z + 0.03, 0.06, 0.1, 0.1, {
    r: 0.01,
    m: 'gloss',
  });
  r.glow(ink(o.col || '#ffe2a8', 'raw'), x, y + 0.05, z + 0.02, o.r || 0.9, { k: o.k ?? 0.22 });
}
/**
 * The Pokémon storage PC: a terminal with a bright screen. It faces south unless turned.
 * o: body, trim, screen colours.
 */
export function terminal(r, x, z, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const body = ink(o.body || '#eef1f4'),
      trim = ink(o.trim || '#e8483f'),
      dark = ink('#4b5262');
    r.slab(ink('#9aa3b0'), 0, 0, 0.02, 0.98, 0.08, 0.6, { cr: 0.06, r: 0 });
    r.slab(body, 0, 0.07, 0, 1.06, 0.78, 0.66, { cr: 0.09, r: 0.035, m: 'gloss' });
    r.slab(trim, 0, 0.3, 0.01, 1.075, 0.09, 0.68, { cr: 0.095, r: 0.01, m: 'gloss' });
    // keyboard deck, tilted towards the user
    r.box(body, 0, 0.84, 0.16, 0.92, 0.07, 0.36, { r: 0.025, rx: 0.2, m: 'gloss' });
    r.box(dark, 0, 0.885, 0.18, 0.66, 0.03, 0.2, { r: 0.008, rx: 0.2 });
    for (let i = 0; i < 3; i++)
      r.box(
        ink(['#f2b83a', '#49b57a', '#3f8fd6'][i]),
        0.4,
        0.9,
        0.08 + i * 0.09,
        0.05,
        0.03,
        0.05,
        { r: 0.01, rx: 0.2, m: 'gloss' },
      );
    // monitor
    r.slab(body, 0, 0.85, -0.17, 0.94, 0.78, 0.26, { cr: 0.08, r: 0.04, m: 'gloss' });
    r.panel(dark, 0, 1.26, 0.76, 0.56, -0.038);
    const s0 = ink(o.screen || '#59c8ff', 'raw', 1.5),
      s1 = ink(o.screen2 || '#bfeeff', 'raw', 1.6);
    r.wall(
      s0,
      [
        [-0.34, 1.02],
        [0.34, 1.02],
        [0.34, 1.5],
        [-0.34, 1.5],
      ],
      -0.036,
      { m: 'glow', cols: [s0, s0, s1, s1] },
    );
    const ui = ink('#ffffff', 'raw', 1.7);
    for (let i = 0; i < 3; i++)
      r.panel(ui, -0.12 + (i % 2) * 0.05, 1.4 - i * 0.1, 0.3 - (i % 2) * 0.1, 0.045, -0.034, {
        m: 'glow',
      });
    r.wall(ink('#ff6a5c', 'raw', 1.5), arc(0.2, 1.16, 0.075, 0, TAU, 12), -0.034, { m: 'glow' });
    r.glow(ink('#59c8ff', 'raw'), 0, 1.26, 0.02, 0.8, { k: 0.2 });
    r.box(trim, 0, 1.62, -0.17, 0.5, 0.05, 0.2, { r: 0.02, m: 'gloss' });
    r.shadow(0, 0.05, 1.06, 0.66, { a: 0.3 });
    r.solid(0, 0, 1.06, 0.66);
  });
}
/** A television on a low cabinet; the picture is painted by show(put) in metres from its centre. */
export function television(r, x, z, o = {}, show) {
  r.at(x, 0, z, o.ry || 0, () => {
    const w = o.w || 1.25,
      wood = ink(o.wood || '#c58a52'),
      body = ink(o.body || '#4b5262');
    r.slab(wood, 0, 0, 0, w + 0.35, 0.5, 0.52, { cr: 0.05, r: 0.025 });
    for (const s of [-1, 1]) {
      r.panel(
        ink(o.door || '#dba468'),
        s * (w + 0.35) * 0.24,
        0.27,
        (w + 0.35) * 0.42,
        0.34,
        0.262,
      );
      r.ball(ink('#f6e2b5'), s * 0.06, 0.27, 0.27, 0.025, 0.025, 0.02, {
        seg: 6,
        rings: 4,
        m: 'gloss',
      });
    }
    r.slab(body, 0, 0.5, -0.03, w, 0.84, 0.36, { cr: 0.09, r: 0.05, m: 'gloss' });
    r.box(ink('#2c303a'), 0, 0.56, 0.14, w - 0.16, 0.7, 0.03, { r: 0.012 });
    const a = ink(o.screen || '#7fd0ff', 'raw', 1.4),
      b = ink(o.screen2 || '#d9f3ff', 'raw', 1.5),
      sw = w - 0.26,
      sh = 0.58,
      sy = 0.91;
    r.wall(
      a,
      [
        [-sw / 2, sy - sh / 2],
        [sw / 2, sy - sh / 2],
        [sw / 2, sy + sh / 2],
        [-sw / 2, sy + sh / 2],
      ],
      0.157,
      { m: 'glow', cols: [a, a, b, b] },
    );
    let level = 0;
    if (show)
      show(
        (c, pts, k = 1.4) =>
          r.wall(
            ink(c, 'raw', k),
            pts.map((p) => [p[0], sy + p[1]]),
            0.158 + ++level * 0.001,
            { m: 'glow' },
          ),
        sw,
        sh,
      );
    r.glow(ink(o.screen || '#7fd0ff', 'raw'), 0, sy, 0.2, 0.95, { k: 0.16 });
    for (const s of [-1, 1])
      r.rod(ink('#9aa3b0'), [s * 0.12, 1.33, -0.05], [s * 0.42, 1.72, -0.12], 0.012, { seg: 5 });
    r.shadow(0, 0.04, w + 0.35, 0.52, { a: 0.3 });
    r.solid(0, 0, w + 0.35, 0.52);
  });
}
/** A spray bottle of medicine. lite leaves out the nozzle, for a full shelf. */
export function potion(r, x, y, z, col, s = 1, lite = false) {
  r.cyl(ink(col), x, y, z, 0.055 * s, 0.13 * s, {
    seg: lite ? 6 : 8,
    b: lite ? 0 : 0.012,
    m: 'gloss',
  });
  r.cyl(ink(WHITE), x, y + 0.13 * s, z, 0.03 * s, 0.05 * s, { seg: 6, b: 0, m: 'gloss' });
  if (!lite)
    r.box(ink(WHITE), x + 0.02 * s, y + 0.17 * s, z, 0.09 * s, 0.035 * s, 0.04 * s, {
      r: 0.008,
      m: 'gloss',
    });
}
/** A can with a cap: Repel and the like. */
export function can(r, x, y, z, col, s = 1) {
  r.cyl(ink(col), x, y, z, 0.05 * s, 0.17 * s, { seg: 6, b: 0, m: 'gloss' });
  r.cyl(ink(WHITE), x, y + 0.17 * s, z, 0.035 * s, 0.035 * s, { seg: 6, b: 0, m: 'gloss' });
}
/** A carton with a white label. */
export function carton(r, x, y, z, col, w = 0.16, h = 0.2, d = 0.1) {
  r.box(ink(col), x, y, z, w, h, d, { r: 0 });
  r.panel(ink(WHITE, 'south'), x, y + h * 0.56, w * 0.62, h * 0.3, z + d / 2 + 0.002);
}
/** A Poké Ball for a shelf: two halves and a dark belt, without the button. */
export function shelfBall(r, x, y, z, R = 0.07, top = '#e8483f') {
  const lo = [
      [0, -1],
      [0.75, -0.66, 's'],
      [1, -0.06, 's'],
    ],
    hi = [
      [1, 0.06, 's'],
      [0.75, 0.66, 's'],
      [0, 1],
    ],
    s = { seg: 8, sx: R, sy: R, sz: R, m: 'gloss' };
  r.lathe(ink(WHITE), x, y + R, z, lo, s);
  r.lathe(ink(top), x, y + R, z, hi, s);
  r.lathe(
    ink(DARK),
    x,
    y + R,
    z,
    [
      [1, -0.06],
      [1, 0.06],
    ],
    s,
  );
}
/** A vase with flowers, for a table top at height y. */
export function vase(r, x, y, z, o = {}) {
  const s = o.s || 1;
  r.lathe(
    ink(o.col || '#7fc8f0'),
    x,
    y,
    z,
    [
      [0, 0],
      [0.05 * s, 0, 'b'],
      [0.065 * s, 0.015 * s],
      [0.085 * s, 0.1 * s, 's'],
      [0.04 * s, 0.2 * s, 's'],
      [0.05 * s, 0.24 * s],
    ],
    { seg: 10, m: 'gloss' },
  );
  const blooms = (o.bloom || ['#ff8fa0', '#ffd45c', '#ffffff']).map((c) => ink(c));
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4,
      d = (0.05 + (i % 3) * 0.03) * s,
      h = (0.36 + (i % 2) * 0.08) * s;
    r.rod(
      ink('#3fa35a'),
      [x, y + 0.2 * s, z],
      [x + Math.sin(a) * d, y + h, z + Math.cos(a) * d],
      0.008 * s,
      { seg: 4, cap: false },
    );
    r.ball(
      blooms[i % blooms.length],
      x + Math.sin(a) * d,
      y + h,
      z + Math.cos(a) * d,
      0.05 * s,
      0.04 * s,
      0.05 * s,
      { seg: 7, rings: 4 },
    );
  }
}
/** A round column with a base and a capital. o: col, trim, r radius. */
export function column(r, x, z, h, o = {}) {
  const rad = o.r || 0.3,
    col = ink(o.col || '#f4efe6'),
    trim = ink(o.trim || o.col || '#f4efe6');
  r.slab(trim, x, 0, z, rad * 2.9, 0.16, rad * 2.9, { cr: 0.05, r: 0.03 });
  r.lathe(
    trim,
    x,
    0.15,
    z,
    [
      [rad * 1.3, 0],
      [rad * 1.3, 0.06, 's'],
      [rad * 1.05, 0.14, 's'],
      [rad * 1.05, 0.18],
    ],
    { seg: 16 },
  );
  r.lathe(
    col,
    x,
    0.32,
    z,
    [
      [rad, 0],
      [rad * 0.9, (h - 0.72) * 0.5, 's'],
      [rad * 0.86, h - 0.72],
    ],
    { seg: 16, m: o.m },
  );
  r.lathe(
    trim,
    x,
    h - 0.4,
    z,
    [
      [rad * 0.9, 0],
      [rad * 1.0, 0.06, 's'],
      [rad * 1.35, 0.2, 's'],
      [rad * 1.35, 0.26],
    ],
    { seg: 16, m: o.trimM },
  );
  r.slab(trim, x, h - 0.15, z, rad * 3.0, 0.15, rad * 3.0, {
    cr: 0.05,
    r: 0.03,
    bottom: true,
    m: o.trimM,
  });
  r.shadow(x, z, rad * 2.9, rad * 2.9, { a: 0.3 });
  if (o.solid !== false) r.solid(x, z, rad * 2.6, rad * 2.6);
}
/** Posts joined by a rope, through the points [x, z]. o: post, rope colours, closed. */
export function ropes(r, pts, o = {}) {
  const post = ink(o.post || '#e2b23f'),
    rope = ink(o.rope || '#c4343c');
  pts.forEach(([x, z], i) => {
    r.puck(post, x, 0, z, 0.13, 0.035, { r: 0.012, seg: 10, m: 'gloss' });
    r.cyl(post, x, 0.03, z, 0.028, 0.86, { seg: 6, b: 0, m: 'gloss' });
    r.ball(post, x, 0.92, z, 0.05, 0.05, 0.05, { seg: 8, rings: 5, m: 'gloss' });
    r.blot(x, z, 0.13, { a: 0.2 });
    const q = pts[i + 1] || (o.closed ? pts[0] : null);
    if (q)
      r.pipe(
        rope,
        [
          [x, 0.84, z],
          [(x + q[0]) / 2, 0.68, (z + q[1]) / 2],
          [q[0], 0.84, q[1]],
        ],
        0.022,
        { seg: 5, steps: 8 },
      );
  });
}
/** A glass case on a base, for one exhibit; show(y) puts the exhibit on its shelf at height y. */
export function showcase(r, x, z, o = {}, show) {
  const w = o.w || 0.9,
    d = o.d || 0.7,
    base = o.base || 0.85,
    h = o.h || 0.7;
  r.slab(ink(o.col || '#c58a52'), x, 0, z, w, base, d, { cr: 0.05, r: 0.025 });
  r.slab(ink(o.top || '#3d4450'), x, base, z, w + 0.04, 0.05, d + 0.04, {
    cr: 0.06,
    r: 0.02,
    bottom: true,
  });
  r.panel(ink('#f2c14e', 'south'), x, base * 0.55, w * 0.5, 0.14, z + d / 2 + 0.002, {
    m: 'gloss',
  });
  if (show) show(base + 0.05);
  r.box(sheer(ink('#dff3ff'), 0.2), x, base + 0.05, z, w - 0.06, h, d - 0.06, { r: 0, m: 'glass' });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      r.box(
        ink('#d5dde4'),
        x + sx * (w / 2 - 0.03),
        base + 0.05,
        z + sz * (d / 2 - 0.03),
        0.025,
        h,
        0.025,
        { r: 0, m: 'gloss' },
      );
  r.box(ink('#d5dde4'), x, base + 0.05 + h, z, w - 0.03, 0.03, d - 0.03, { r: 0.008, m: 'gloss' });
  r.glow(ink(o.glow || '#fff3d0', 'raw'), x, base + 0.4, z + d / 2 + 0.05, 0.7, { k: 0.14 });
  r.shadow(x, z, w, d, { a: 0.3 });
  if (o.solid !== false) r.solid(x, z, w, d);
}
/** A bed, head to the north. o: wood, quilt colours, w. */
export function bed(r, x, z, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const w = o.w || 1.15,
      wood = ink(o.wood || '#c58a52'),
      quilt = ink(o.quilt || '#6fb8e8');
    r.slab(wood, 0, 0, 0, w + 0.1, 0.3, 2.1, { cr: 0.06, r: 0.02 });
    r.slab(wood, 0, 0, -1.02, w + 0.14, 0.95, 0.1, { cr: 0.04, r: 0.03 });
    r.slab(ink(WHITE), 0, 0.28, 0, w, 0.2, 2.0, { cr: 0.1, r: 0.06 });
    r.slab(quilt, 0, 0.3, 0.3, w + 0.04, 0.22, 1.42, { cr: 0.12, r: 0.07 });
    r.slab(ink(o.fold || WHITE), 0, 0.32, -0.36, w + 0.04, 0.21, 0.2, { cr: 0.08, r: 0.06 });
    r.slab(ink(WHITE), 0, 0.46, -0.72, w * 0.7, 0.12, 0.4, { cr: 0.12, r: 0.05 });
    r.shadow(0, 0, w + 0.1, 2.1, { a: 0.3 });
    r.solid(0, 0, w + 0.1, 2.1);
  });
}
/** A wardrobe against the far wall. */
export function wardrobe(r, x, z, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const w = o.w || 1.3,
      h = o.h || 2.05,
      wood = ink(o.wood || '#c58a52');
    r.slab(wood, 0, 0, 0, w, h, 0.56, { cr: 0.05, r: 0.03 });
    for (const s of [-1, 1]) {
      r.panel(ink(o.door || '#dba468', 'south'), s * w * 0.24, h * 0.52, w * 0.44, h * 0.84, 0.282);
      r.ball(ink('#f6e2b5'), s * 0.06, h * 0.5, 0.29, 0.025, 0.05, 0.02, {
        seg: 6,
        rings: 4,
        m: 'gloss',
      });
    }
    r.shadow(0, 0.04, w, 0.56, { a: 0.3 });
    r.solid(0, 0, w, 0.56);
  });
}
export { WHITE, DARK, sheer, mix, lit };
