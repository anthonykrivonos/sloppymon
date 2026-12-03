// Furniture shared by the rooms. Each piece stands on the floor at x, z, faces south (the
// camera) unless turned, and declares where it blocks the way. Colours are sRGB swatches.
import { PI, TAU, arc, pill, lit, mix, dice, roundRect, ring, sheer } from './kit.js';
import { FLOOR, ink, dye } from './shell.js';
import { curtain, seatPad, doorFront, vent, blade } from './joinery.js';
import { fluted, counterpane } from './fittings.js';
import { towns, routes, bounds as kanto } from '../atlas.js';
import { STUD, BAR, BEAD, GOLD_STOCK, DISC_R, NUB_R, PROUD, ballTint, swell } from '../art/ball-look.js';

const WHITE = '#fffaf0',
  DARK = '#3a3f4c';

/**
 * The Sloppy Ball as a flat mark: an off-white disc inside its outline, a soft disc in the
 * middle with no ring about it, and a small darker nub in the middle of that.
 * put(colour, points, level) draws one convex shape. o: line (the outline), bottom (the shell),
 * top (the mark of a kind of ball: it picks their tone), or disc and nub named outright.
 */
export function ballMark(put, cx, cy, R, o = {}) {
  const tint = ballTint(o.top);
  put(o.line || DARK, arc(cx, cy, R, 0, TAU, 40), 0);
  put(o.bottom || tint.skin, arc(cx, cy, R * 0.93, 0, TAU, 40), 1);
  put(o.disc || tint.disc, arc(cx, cy, R * DISC_R, 0, TAU, 20), 2);
  put(o.nub || tint.nub, arc(cx, cy, R * NUB_R, 0, TAU, 20), 3);
  if (tint.pierced && !o.nub)
    for (const s of [-1, 1]) put(STUD, arc(cx + s * R * BAR, cy, R * BEAD, 0, TAU, 8), 4);
}
/** A Sloppy Ball mark inlaid in the floor. */
export function floorBall(r, x, z, R, o = {}) {
  ballMark(
    (c, pts, l) =>
      r.floor(ink(c, 'up'), pts, (o.y ?? FLOOR + 0.002) + l * 0.0015, {
        stock: o.stock || 'tile',
        feature: o.feature ?? 0.32,
      }),
    x,
    z,
    R,
    o,
  );
}
/** A Sloppy Ball mark on a wall that faces south. */
export function wallBall(r, x, y, z, R, o = {}) {
  ballMark((c, pts, l) => r.wall(ink(c, 'south'), pts, z + l * 0.002, { m: o.m }), x, y, R, o);
}
export { captureBall } from './instruments.js';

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
    { seg: 18, stock: 'porcelain', m: o.m || 'gloss' },
  );
  r.floor(dye('earth', '#564337', 'up'), arc(x, z, 0.265 * s, 0, TAU, 14), 0.47 * s);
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
    greens = (o.leaf || ['#527347', '#6d864f', '#355b3d']).map((c) => dye('leaf', c)),
    y0 = pot(r, x, z, s, o.pot, { band: o.band });
  if (kind === 'broad') {
    const n = o.n || 9;
    r.cyl(ink('#5d7a3c'), x, y0, z, 0.03 * s, 0.5 * s, { seg: 6, b: 0 });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd() * 0.5,
        tilt = i < n * 0.34 ? 0.25 + rnd() * 0.2 : 0.75 + rnd() * 0.45,
        len = (0.42 + rnd() * 0.2) * s * (i < n * 0.34 ? 1.25 : 1),
        spread = Math.sin(tilt);
      blade(
        r,
        x,
        y0 + 0.07 * s,
        z,
        len,
        0.105 * s,
        Math.cos(tilt),
        spread,
        a,
        greens[i % greens.length],
      );
    }
  } else if (kind === 'palm') {
    const h = (o.h || 1.15) * s;
    r.cyl(dye('bark', '#796045'), x, y0 - 0.02, z, 0.05 * s, h, { rt: 0.035 * s, seg: 8, b: 0 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + rnd() * 0.4,
        tilt = 0.75 + (i % 3) * 0.32,
        len = (0.62 + rnd() * 0.16) * s,
        basal = y0 + h - 0.05 * s;
      blade(
        r,
        x,
        basal,
        z,
        len,
        0.055 * s,
        Math.cos(tilt) - 0.25,
        Math.sin(tilt),
        a,
        greens[i % greens.length],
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
      body = dye('linen', o.body || WHITE),
      cushion = dye(o.stock || 'linen', o.cushion || '#b54943'),
      back = o.back ?? 0.86,
      seats = o.seats || Math.max(1, Math.round(w / 0.8)),
      sw = (w - 0.1) / seats;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        r.box(
          dye('endgrain', o.foot || '#776651'),
          sx * (w / 2 - 0.13),
          0,
          sz * (d / 2 - 0.11),
          0.104,
          0.13,
          0.095,
          { r: 0.007 },
        );
    r.slab(body, 0, 0.08, 0, w, 0.25, d, { cr: 0.12, r: 0.03 });
    for (let i = 0; i < seats; i++)
      seatPad(
        r,
        -w / 2 + 0.05 + sw * (i + 0.5),
        0.31,
        back ? 0.05 : 0,
        sw - 0.03,
        0.14,
        d - (back ? 0.2 : 0.08),
        cushion,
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
  r.puck(dye('board', o.top || WHITE), x, h - 0.06, z, rad, 0.06, {
    r: 0.022,
    bottom: true,
    m: 'gloss',
  });
  r.lathe(
    dye('brushed', o.foot || '#a69d8e'),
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
    const leg = dye(o.legStock || 'board', o.leg || o.top || '#a8825e');
    r.slab(dye(o.stock || 'board', o.top || '#ad8662'), 0, h - 0.07, 0, w, 0.07, d, {
      cr: o.cr ?? 0.07,
      r: 0.02,
      bottom: true,
      m: o.m,
    });
    for (const s of [-1, 1]) {
      r.box(leg, 0, h - 0.155, s * (d / 2 - 0.12), w - 0.24, 0.089, 0.044, { r: 0.004 });
      r.box(leg, s * (w / 2 - 0.12), h - 0.155, 0, 0.044, 0.089, d - 0.24, {
        r: 0.004,
        flow: [0, 0, 1],
      });
    }
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        r.box(leg, sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.12), 0.09, h - 0.07, 0.09, {
          r: 0.007,
          flow: [0, 1, 0],
        });
    r.shadow(0, 0, w, d, { a: 0.24 });
    if (o.solid !== false) r.solid(0, 0, w, d);
  });
}
/** A stool: a cushion on a stem. */
export function stool(r, x, z, o = {}) {
  const h = o.h || 0.46,
    rad = o.r || 0.21;
  r.puck(dye('hide', o.col || '#b54e42'), x, h - 0.1, z, rad, 0.1, {
    r: 0.04,
    bottom: true,
    seg: 16,
  });
  r.cyl(dye('brushed', o.leg || '#b9b7af'), x, 0.03, z, 0.035, h - 0.12, {
    seg: 8,
    b: 0,
    m: 'gloss',
  });
  r.puck(dye('brushed', o.leg || '#b9b7af'), x, 0.02, z, rad * 0.8, 0.035, {
    r: 0.015,
    seg: 14,
    m: 'gloss',
  });
  r.blot(x, z, rad * 0.9, { a: 0.24 });
  if (o.solid !== false) r.solid(x, z, rad * 1.5, rad * 1.5);
}
/** A chair with a back; it faces south unless turned. */
export function chair(r, x, z, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const wood = dye('board', o.wood || '#ad8662'),
      seat = dye(o.seat ? 'linen' : 'board', o.seat || o.wood || '#ad8662');
    r.slab(seat, 0, 0.42, 0, 0.46, 0.07, 0.44, { cr: 0.08, r: 0.025, bottom: true });
    for (const sx of [-1, 1]) {
      r.box(wood, sx * 0.18, 0, 0.17, 0.055, 0.43, 0.055, { r: 0.006, flow: [0, 1, 0] });
      r.box(wood, sx * 0.18, 0, -0.18, 0.055, 0.98, 0.055, { r: 0.006, flow: [0, 1, 0] });
      r.rod(wood, [sx * 0.18, 0.18, -0.18], [sx * 0.18, 0.18, 0.17], 0.014, {
        seg: 8,
        flow: [0, 1, 0],
      });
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
  r.prism(dye('linen', cols[0], 'up'), roundRect(w, d, cr, 4, x, z), y - 0.01, 0.026, { r: 0.012 });
  r.floor(
    dye('linen', cols[1], 'up'),
    pill(x, z, w - 0.32, d - 0.32, Math.max(0.02, cr - 0.12), 4),
    y + 0.018,
  );
  if (cols[2]) {
    r.floor(
      dye('linen', cols[2], 'up'),
      pill(x, z, w - 0.62, d - 0.62, Math.max(0.02, cr - 0.24), 4),
      y + 0.0195,
    );
    r.floor(
      dye('linen', cols[1], 'up'),
      pill(x, z, w - 0.74, d - 0.74, Math.max(0.02, cr - 0.3), 4),
      y + 0.021,
    );
  }
}
/** A round rug of rings. cols from the rim inwards. */
export function roundRug(r, x, z, rad, cols, o = {}) {
  const y = o.y ?? FLOOR;
  r.prism(dye('linen', cols[0], 'up'), ring(rad, 32, x, z), y - 0.01, 0.026, { r: 0.012 });
  for (let i = 1; i < cols.length; i++)
    r.floor(
      dye('linen', cols[i], 'up'),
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
  r.prism(dye('tatami', col, 'up'), roundRect(w, d, 0.16, 4, 0, z), y - 0.01, 0.028, { r: 0.012 });
  r.floor(dye('tatami', o.edge || WHITE, 'up'), pill(0, z, w - 0.22, d - 0.22, 0.1, 4), y + 0.0195);
  r.floor(dye('tatami', col, 'up'), pill(0, z, w - 0.34, d - 0.34, 0.07, 4), y + 0.021);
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
    r.floor(dye('tatami', o.edge || WHITE, 'up'), q, y + 0.0225, { concave: true });
  }
}

/**
 * A bookcase against the far wall. o: wood, back, shelves (count), fill: 'books' | fn(r, x0, x1,
 * y, depth, row) for other goods, d depth, seed.
 */
export function bookcase(r, x, z, w, h, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const d = o.d || 0.42,
      wood = dye(o.stock || 'board', o.wood || '#a9825a'),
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
      ).map((c) => dye('canvas', c));
    r.box(dye(o.stock || 'board', o.kick || '#775b44'), 0, 0, -0.01, w - 0.04, y0, d - 0.04, {
      r: 0,
    });
    r.box(
      dye(o.stock || 'board', o.back || '#775b44'),
      0,
      y0,
      -d / 2 + 0.02,
      w - 0.04,
      h - y0,
      0.03,
      { r: 0 },
    );
    for (const s of [-1, 1])
      r.box(wood, s * (w / 2 - t / 2), 0, 0, t, h, d, { r: 0.006, flow: [0, 1, 0] });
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
          lean = roll > 0.93 ? 0.16 : 0,
          cover = cols[Math.floor(rnd() * cols.length)],
          depth = 0.05 - rnd() * 0.03;
        r.box(cover, u + bw / 2 + lean * bh * 0.5, y + t, depth, bw - 0.006, bh, 0.22, {
          r: 0,
          rz: -lean,
        });
        if (!lean) {
          r.rect(
            dye('paper', '#ded4b9'),
            u + bw / 2,
            depth,
            bw - 0.016,
            0.206,
            y + t + bh + 0.0008,
          );
          if (roll > 0.59)
            r.panel(
              dye('paper', '#d1c5a2'),
              u + bw / 2,
              y + t + bh * 0.72,
              bw * 0.62,
              0.022,
              depth + 0.111,
            );
        }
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
    frame = dye('board', o.frame || '#d4cdc0', 'south'),
    sky = o.sky || ['#8fd3ff', '#e3f6ff'],
    t = 0.07;
  // Jambs and glazing beads stand forward of the glass; a deep sill below them.
  for (const s of [-1, 1]) {
    r.box(frame, x + (s * (w + t)) / 2, y - h / 2 - t, z + 0.077, t, h + t * 2, 0.15, {
      r: 0.006,
      flow: [0, 1, 0],
    });
    r.box(frame, x, y + (s * (h + t)) / 2 - t / 2, z + 0.077, w, t, 0.15, { r: 0.006 });
    r.box(
      dye('rubber', '#514c44'),
      x + (s * (w - 0.018)) / 2,
      y - h / 2,
      z + 0.032,
      0.018,
      h,
      0.034,
      { r: 0.002 },
    );
  }
  const a = dye('litglass', sky[0], 'raw', 0.78),
    b = dye('litglass', sky[1], 'raw', 0.97),
    civic = ['museum', 'center', 'silph', 'lab', 'mart', 'department'].includes(r.address?.kind),
    band =
      o.outlook ||
      (r.address?.town === 'celadon' && ['hall', 'gym'].includes(r.address?.kind)
        ? 3
        : civic
          ? 2
          : 1),
    // Adjacent windows share a continuous panorama; different buildings see different yards.
    seed = Array.from(r.address?.id || 'home').reduce(
      (a, s) => (Math.imul(a, 31) + s.charCodeAt(0)) >>> 0,
      7,
    ),
    view = band + (seed % 71) / 128;
  r.wall(
    a,
    [
      [x - w / 2, y - h / 2],
      [x + w / 2, y - h / 2],
      [x + w / 2, y + h / 2],
      [x - w / 2, y + h / 2],
    ],
    z + 0.026,
    { m: 'glow', cols: [b, b, a, a], view },
  );
  const bars = o.bars ?? 2;
  for (let i = 1; i < bars; i++)
    r.box(frame, x - w / 2 + (w * i) / bars, y - h / 2, z + 0.045, 0.04, h, 0.065, {
      r: 0.003,
      flow: [0, 1, 0],
    });
  if (o.cross !== false)
    r.box(frame, x, y - 0.0225 + (o.crossAt ?? 0), z + 0.075, w, 0.05, 0.055, { r: 0.004 });
  r.box(frame, x, y - h / 2 - t - 0.035, z + 0.11, w + t * 2 + 0.12, 0.05, 0.22, { r: 0.008 });
  if (o.curtain) {
    r.rod(
      dye('brass', o.rod || '#92734e', 'south'),
      [x - w / 2 - 0.26, y + h / 2 + 0.16, z + 0.21],
      [x + w / 2 + 0.26, y + h / 2 + 0.16, z + 0.21],
      0.022,
      { seg: 6 },
    );
    for (const s of [-1, 1])
      curtain(
        r,
        x + s * (w / 2 - 0.061),
        y + h / 2 + 0.122,
        z + 0.21,
        Math.min(0.51, w * 0.27),
        h + 0.24,
        s,
        o.curtain,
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
  const timber = dye('board', o.frame || '#97734f');
  r.box(timber, x, y - h / 2, z + 0.02, w, h, 0.04, { r: 0.005 });
  for (const side of [-1, 1]) {
    r.box(timber, x + side * (w / 2 - 0.017), y - h / 2, z + 0.046, 0.034, h, 0.033, {
      r: 0.004,
      flow: [0, 1, 0],
    });
    r.box(timber, x, y + (side * (h - 0.034)) / 2 - 0.017, z + 0.046, w - 0.068, 0.034, 0.033, {
      r: 0.004,
    });
  }
  r.panel(dye('paper', o.paper || WHITE), x, y, w - 0.084, h - 0.084, z + 0.042);
  let level = 0;
  if (art)
    art((c, pts, f) =>
      r.wall(
        ink(c, 'south'),
        pts.map((p) => [x + p[0], y + p[1]]),
        z + 0.044 + (f?.plate ?? ++level) * 0.00022,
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
  const timber = dye('board', o.frame || '#97734f');
  r.box(timber, x, yc - h / 2, zc, 0.04, h, w, { r: 0.005, flow: [0, 0, 1] });
  for (const s of [-1, 1]) {
    r.box(timber, wall - dir * 0.046, yc - h / 2, zc + s * (w / 2 - 0.017), 0.03, h, 0.034, {
      r: 0.004,
      flow: [0, 1, 0],
    });
    r.box(
      timber,
      wall - dir * 0.046,
      yc + (s * (h - 0.034)) / 2 - 0.017,
      zc,
      0.03,
      0.034,
      w - 0.068,
      { r: 0.004, flow: [0, 0, 1] },
    );
  }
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
  if (art) art((c, pts, f) => quad(c, pts, 0.001 + (f?.plate ?? ++level) * 0.00022, f));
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
 * The SloppyMon storage PC: a terminal with a bright screen. It faces south unless turned.
 * o: body, trim, screen colours.
 */
export function terminal(r, x, z, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const body = dye('enamel', o.body || '#d6d8d3'),
      trim = dye('polymer', o.trim || '#bd4c43'),
      dark = dye('rubber', '#393d40');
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
    vent(r, -0.15, 0.58, 0.335, 0.57, 0.27);
    for (let row = 0; row < 3; row++)
      for (let key = 0; key < 9; key++)
        r.box(
          dye('polymer', '#aeb5b1'),
          -0.255 + key * 0.064,
          0.91 - (row - 1) * 0.009,
          0.123 + row * 0.052,
          0.051,
          0.012,
          0.04,
          { r: 0.003, rx: 0.18 },
        );
    r.pipe(
      dye('rubber', '#353937'),
      [
        [0.5, 0.62, -0.16],
        [0.564, 0.53, -0.16],
        [0.556, 0.2, -0.11],
        [0.45, 0.055, -0.22],
        [0.24, 0.05, -0.37],
      ],
      0.014,
      { seg: 6, steps: 14 },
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
      wood = dye('board', o.wood || '#a9825a'),
      body = dye('polymer', o.body || '#45494c');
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
        (c, pts, k = 1.14, pass) =>
          r.wall(
            ink(c, 'raw', k),
            pts.map((p) => [p[0], sy + p[1]]),
            0.158 + (pass ?? ++level) * 0.00025,
            { m: 'glow' },
          ),
        sw,
        sh,
      );
    // Convex glass over the raster. The reflection bends independently of the broadcast.
    const P = [],
      N = [],
      I = [];
    for (let j = 0; j <= 6; j++)
      for (let i = 0; i <= 12; i++) {
        const u = i / 6 - 1,
          v = j / 3 - 1,
          zz = 0.175 + 0.033 * (1 - u * u) * (1 - v * v);
        P.push(u * sw * 0.502, sy + v * sh * 0.502, zz);
        N.push(0.102 * u * (1 - v * v), 0.19 * v * (1 - u * u), 1);
        if (i && j) {
          const k = j * 13 + i;
          I.push(k - 14, k - 13, k, k - 14, k, k - 1);
        }
      }
    r.put('glass', P, N, sheer(dye('pane', '#889599'), 0.105), I);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 16; i++)
        r.panel(dye('rubber', '#282e2d'), -0.21 + i * 0.023, 0.547 + j * 0.01, 0.014, 0.004, 0.152);
    for (let i = 0; i < 3; i++)
      r.box(dye('polymer', '#626660'), w * 0.32 + i * 0.034, 0.538, 0.149, 0.024, 0.019, 0.012, {
        r: 0.002,
      });
    r.glow(ink(o.screen || '#9aafab', 'raw'), 0, sy, 0.2, 0.78, { k: 0.07 });
    for (const s of [-1, 1])
      r.rod(ink('#9aa3b0'), [s * 0.12, 1.33, -0.05], [s * 0.42, 1.72, -0.12], 0.012, { seg: 5 });
    r.shadow(0, 0.04, w + 0.35, 0.52, { a: 0.3 });
    r.solid(0, 0, w + 0.35, 0.52);
  });
}
/** A spray bottle of medicine. lite leaves out the nozzle, for a full shelf. */
export function potion(r, x, y, z, col, s = 1, lite = false) {
  const bottle = lite
    ? [
        [0.053, 0],
        [0.053, 0.102],
        [0.027, 0.139],
        [0.027, 0.152],
      ]
    : [
        [0.045, 0],
        [0.053, 0.008],
        [0.053, 0.1],
        [0.048, 0.12, 's'],
        [0.027, 0.143],
        [0.027, 0.155],
      ];
  r.lathe(
    dye('polymer', col),
    x,
    y,
    z,
    bottle.map(([u, v, k]) => [u * s, v * s, k]),
    { seg: lite ? 6 : 12 },
  );
  r.lathe(
    dye('polymer', '#deded2'),
    x,
    y + 0.146 * s,
    z,
    [
      [0.031 * s, 0],
      [0.031 * s, 0.035 * s],
      [0, 0.035 * s],
    ],
    { seg: lite ? 6 : 12 },
  );
  r.lathe(
    dye('paper', '#e0dac5'),
    x,
    y + 0.034 * s,
    z,
    [
      [0.054 * s, 0],
      [0.054 * s, 0.051 * s],
    ],
    { a0: 0.57, a1: 2.57, seg: lite ? 4 : 7 },
  );
  r.panel(dye('paint', col), x, y + 0.061 * s, 0.032 * s, 0.009 * s, z + 0.0542 * s);
  if (!lite)
    r.box(ink(WHITE), x + 0.02 * s, y + 0.17 * s, z, 0.09 * s, 0.035 * s, 0.04 * s, {
      r: 0.008,
      m: 'gloss',
    });
}
/** A can with a cap: Repel and the like. */
export function can(r, x, y, z, col, s = 1) {
  r.lathe(
    dye('enamel', col),
    x,
    y,
    z,
    [
      [0.043, 0],
      [0.05, 0.008],
      [0.05, 0.153],
      [0.046, 0.166],
      [0.033, 0.172],
    ].map(([u, v]) => [u * s, v * s]),
    { seg: 8 },
  );
  r.cyl(dye('brushed', '#b9bcb3'), x, y + 0.169 * s, z, 0.037 * s, 0.027 * s, { seg: 8, b: 0 });
  r.panel(dye('paper', '#ded6ba'), x, y + 0.094 * s, 0.063 * s, 0.028 * s, z + 0.049 * s);
}
/** A carton with a white label. */
export function carton(r, x, y, z, col, w = 0.16, h = 0.2, d = 0.1) {
  const paper = dye('paper', '#dfd6ba'),
    front = z + d / 2 + 0.001;
  r.box(dye('paper', col), x, y, z, w, h, d, { r: 0 });
  r.panel(paper, x, y + h * 0.56, w * 0.76, h * 0.33, front);
  r.panel(dye('paper', col), x - w * 0.115, y + h * 0.575, w * 0.36, h * 0.045, front + 0.0005);
  r.rect(paper, x, z - d * 0.14, w * 0.93, d * 0.019, y + h + 0.0005);
}
/**
 * A Sloppy Ball for a shelf: an off-white shell with its disc and nub to the front. `top` is
 * the mark of a kind of ball and picks its tone.
 */
export function shelfBall(r, x, y, z, R = 0.07, top) {
  const tint = ballTint(top),
    cy = y + R;
  r.lathe(
    dye(tint.metal ? GOLD_STOCK : 'skin', tint.skin),
    x,
    cy,
    z,
    [
      [0, -1],
      [0.75, -0.66, 's'],
      [1, 0, 's'],
      [0.75, 0.66, 's'],
      [0, 1],
    ],
    { seg: 8, sx: R, sy: R, sz: R },
  );
  // A low cone for the disc, its rim on the shell, and a small point for the nub.
  const cone = (colour, sides, rim, foot, tip) => {
    const P = [x, cy, z + tip * R],
      N = [0, 0, 1],
      I = [],
      slope = Math.hypot(rim, foot);
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU,
        c = Math.cos(a),
        s = Math.sin(a);
      P.push(x + c * rim * R, cy + s * rim * R, z + foot * R);
      N.push((c * rim) / slope, (s * rim) / slope, foot / slope);
      I.push(0, 1 + i, 1 + ((i + 1) % sides));
    }
    r.put(null, P, N, colour, I);
  };
  const stock = tint.metal ? GOLD_STOCK : 'skin';
  cone(dye(stock, tint.disc), 6, DISC_R, 0.9, swell(0));
  cone(dye(stock, tint.nub), 4, NUB_R, swell(0) - 0.02, swell(0) + PROUD);
  if (tint.pierced) {
    const stud = dye(GOLD_STOCK, STUD);
    for (const s of [-1, 1])
      r.ball(
        stud,
        x + s * BAR * R,
        cy,
        z + (swell(0) + PROUD * 0.5) * R,
        BEAD * R,
        BEAD * R,
        BEAD * R,
        {
          seg: 5,
          rings: 2,
        },
      );
  }
}
/** A vase with flowers, for a table top at height y. */
export function vase(r, x, y, z, o = {}) {
  const blooms = (o.bloom || ['#d48e99', '#ddb95e', '#ece6d8']).map((c) => dye('petal', c));
  r.at(
    x,
    y,
    z,
    0,
    () => {
      const glaze = dye('porcelain', o.col || '#83a5b3'),
        stalk = dye('leaf', '#58734c');
      r.lathe(
        glaze,
        0,
        0,
        0,
        [
          [0.045, 0],
          [0.054, 0.004],
          [0.057, 0.014, 's'],
          [0.077, 0.054, 's'],
          [0.083, 0.096, 's'],
          [0.071, 0.134, 's'],
          [0.038, 0.185, 's'],
          [0.033, 0.219, 's'],
          [0.042, 0.231],
          [0.041, 0.237],
          [0.034, 0.237],
          [0.031, 0.22],
          [0.032, 0.203],
        ],
        { seg: 24 },
      );
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4,
          d = 0.047 + (i % 3) * 0.03,
          tx = Math.sin(a) * d,
          tz = Math.cos(a) * d,
          h = 0.35 + (i % 2) * 0.08 + 0.012 * i;
        r.rod(stalk, [tx * 0.04, 0.19, tz * 0.04], [tx, h, tz], 0.0028, {
          rt: 0.0018,
          seg: 5,
          cap: false,
        });
        blade(
          r,
          tx * 0.55,
          0.19 + (h - 0.19) * 0.55,
          tz * 0.55,
          0.066,
          0.011,
          0.34,
          0.86,
          a + 0.6,
          '#617d58',
        );
        const P = [],
          N = [],
          I = [],
          col = blooms[i % blooms.length],
          tilt = 0.73 + 0.14 * (i % 3);
        // A composite flower: individual cupped rays with slightly different lengths and
        // split tips around a small ochre disc. Turn the heads toward different windows.
        r.at(tx, h, tz, a + 0.3, () => {
          for (let p = 0; p < 10; p++) {
            const t = (p * TAU) / 10,
              length = 0.037 + 0.004 * Math.sin(2.8 * p + i),
              c = Math.cos(t),
              s = Math.sin(t),
              base = P.length / 3;
            for (const [u, v, arch] of [
              [0, 0.006, 0],
              [-0.23, 0.54, 0.12],
              [0, 0.56, 0.042],
              [0.23, 0.54, 0.12],
              [-0.15, 0.96, 0.12],
              [0, 0.92, 0.08],
              [0.15, 0.96, 0.12],
            ]) {
              const px = (u * c + v * s) * length,
                pz = (v * c - u * s) * length,
                py = arch * length;
              P.push(
                px,
                py * Math.cos(tilt) - pz * Math.sin(tilt),
                py * Math.sin(tilt) + pz * Math.cos(tilt),
              );
              const nx = -u * c * 1.4,
                nz = u * s * 1.4,
                inv = 1 / Math.hypot(nx, 1, nz);
              N.push(
                nx * inv,
                (Math.cos(tilt) - nz * Math.sin(tilt)) * inv,
                (Math.sin(tilt) + nz * Math.cos(tilt)) * inv,
              );
            }
            for (const id of [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3])
              I.push(base + id);
          }
          r.put('matte', P, N, col, I, null, {
            stock: 'petal',
            feature: 0.024,
            flow: [0, 0.6, 0.8],
          });
          r.ball(dye('leaf', '#ad813d'), 0, 0.003, 0.003, 0.009, 0.006, 0.009, {
            seg: 10,
            rings: 4,
            rx: tilt,
          });
        });
      }
    },
    o.s || 1,
  );
}
/** A round column with a base and a capital. o: col, trim, r radius. */
export function column(r, x, z, h, o = {}) {
  const rad = o.r || 0.3,
    col = dye('granite', o.col || '#ded6be'),
    trim = dye('granite', o.trim || o.col || '#ded6be');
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
  fluted(r, col, x, z, rad, h - 0.72);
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
  const post = dye('brass', o.post || '#ae945b'),
    rope = dye('canvas', o.rope || '#983c47');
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
  r.slab(dye('board', o.col || '#a9825a'), x, 0, z, w, base, d, { cr: 0.05, r: 0.025 });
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
      wood = dye('board', o.wood || '#a9825a'),
      quilt = dye('linen', o.quilt || '#5a8cae');
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        r.box(wood, sx * w * 0.43, 0, sz * 0.93, 0.09, 0.26, 0.09, { r: 0.008, flow: [0, 1, 0] });
    r.slab(wood, 0, 0.145, 0, w + 0.1, 0.155, 2.1, { cr: 0.025, r: 0.008, flow: [0, 0, 1] });
    r.slab(wood, 0, 0, -1.02, w + 0.14, 0.95, 0.1, { cr: 0.04, r: 0.03 });
    r.slab(dye('linen', WHITE), 0, 0.28, 0, w, 0.2, 2.0, { cr: 0.1, r: 0.06 });
    counterpane(r, w, quilt, dye('linen', o.fold || '#ddd8c7'));
    r.shadow(0, 0, w + 0.1, 2.1, { a: 0.3 });
    r.solid(0, 0, w + 0.1, 2.1);
  });
}
/** A wardrobe against the far wall. */
export function wardrobe(r, x, z, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const w = o.w || 1.3,
      h = o.h || 2.05,
      wood = dye('board', o.wood || '#987452'),
      face = dye('board', o.door || '#b18c67');
    r.box(wood, 0, 0.06, 0, w, h - 0.09, 0.52, { r: 0.009, flow: [0, 1, 0] });
    r.box(wood, 0, 0.015, 0, w + 0.02, 0.064, 0.54, { r: 0.008 });
    r.box(wood, 0, h - 0.036, 0, w + 0.035, 0.048, 0.56, { r: 0.009 });
    for (const s of [-1, 1])
      doorFront(r, s * w * 0.241, h * 0.59, 0.257, w * 0.469, h * 0.745, face, {
        knob: -s * w * 0.15,
      });
    doorFront(r, 0, h * 0.141, 0.257, w * 0.949, h * 0.135, face, { drawer: true });
    r.shadow(0, 0.04, w, 0.56, { a: 0.3 });
    r.solid(0, 0, w, 0.56);
  });
}
export { WHITE, DARK, sheer, mix, lit };
