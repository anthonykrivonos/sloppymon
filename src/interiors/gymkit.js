// What the eight gyms share: the two statues by the door, the badge on the far wall, the
// leader's mark on the floor, and a few building blocks.
import { PI, TAU, arc, dice } from './kit.js';
import { FLOOR, ink } from './shell.js';
import { WHITE, DARK } from './props.js';

/** One gym statue: a stout horned Pokémon in stone on a plinth with a brass plate. */
export function statue(r, x, z, o = {}) {
  r.at(x, 0, z, o.ry || 0, () => {
    const stone = ink(o.stone || '#cfd4dc'),
      pale = ink(o.pale || '#e6e9ee'),
      base = ink(o.base || '#9aa3b0');
    r.slab(base, 0, 0, 0, 0.78, 0.12, 0.78, { cr: 0.07, r: 0.025 });
    r.slab(stone, 0, 0.1, 0, 0.64, 0.42, 0.64, { cr: 0.08, r: 0.03 });
    r.slab(base, 0, 0.52, 0, 0.72, 0.07, 0.72, { cr: 0.07, r: 0.025, bottom: true });
    r.panel(ink('#f2c14e', 'south'), 0, 0.31, 0.38, 0.2, 0.322, { m: 'gloss' });
    for (let i = 0; i < 2; i++)
      r.panel(ink('#b98a2e', 'south'), 0, 0.345 - i * 0.07, 0.28, 0.022, 0.324);
    // the figure
    r.ball(stone, 0, 0.87, -0.01, 0.23, 0.27, 0.2, { seg: 14, rings: 8 });
    r.ball(pale, 0, 0.84, 0.1, 0.15, 0.19, 0.11, { seg: 12, rings: 7 });
    r.ball(stone, 0, 1.2, 0.03, 0.17, 0.155, 0.17, { seg: 14, rings: 8 });
    r.ball(stone, 0, 1.165, 0.16, 0.1, 0.075, 0.09, { seg: 10, rings: 6 });
    r.lathe(
      pale,
      0,
      1.21,
      0.2,
      [
        [0.04, 0],
        [0, 0.15],
      ],
      { seg: 8, rx: 0.55 },
    );
    for (const s of [-1, 1]) {
      r.lathe(
        stone,
        s * 0.11,
        1.3,
        -0.02,
        [
          [0.05, 0],
          [0, 0.13],
        ],
        { seg: 6, rz: -s * 0.35 },
      );
      r.ball(stone, s * 0.22, 0.9, 0.06, 0.07, 0.11, 0.07, { seg: 8, rings: 5, rz: s * 0.5 });
      r.ball(stone, s * 0.12, 0.64, 0.05, 0.095, 0.07, 0.13, { seg: 8, rings: 5 });
      r.wall(ink(DARK, 'south'), arc(s * 0.07, 1.225, 0.018, 0, TAU, 6), 0.196);
    }
    r.lathe(
      stone,
      0,
      0.74,
      -0.16,
      [
        [0.09, 0],
        [0, 0.26],
      ],
      { seg: 8, rx: -1.9 },
    );
    r.shadow(0, 0, 0.78, 0.78, { a: 0.32 });
    r.solid(0, 0, 0.78, 0.78);
  });
}
/** The two statues that stand either side of a gym's door. */
export function statues(r, o = {}) {
  const x = o.x ?? 2.55,
    z = o.z ?? 3.85;
  statue(r, -x, z, o);
  statue(r, x, z, o);
  // The brass plate names the gym, its leader and those who have won here.
  if (o.gym)
    for (const s of [-1, 1])
      r.use('Read the statue', s * x, z, o.gym, o.plate, { reach: 1.5, h: 1.8 });
}
// The eight badges, as flat shapes of radius 1 around 0, 0: [colour, points, concave].
const flame = (s) => [
  [0, 1.05 * s],
  [0.28 * s, 0.5 * s],
  [0.5 * s, 0.62 * s],
  [0.62 * s, 0.05 * s],
  [0.48 * s, -0.5 * s],
  [0, -0.82 * s],
  [-0.48 * s, -0.5 * s],
  [-0.62 * s, 0.05 * s],
  [-0.42 * s, 0.42 * s],
  [-0.26 * s, 0.2 * s],
];
const BADGES = {
  boulder: () => [
    ['#aab1bd', arc(0, 0, 0.95, PI / 8, PI / 8 + TAU, 8)],
    ['#d3d8e0', arc(0, 0, 0.68, PI / 8, PI / 8 + TAU, 8)],
    ['#eef0f4', arc(-0.12, 0.14, 0.3, PI / 8, PI / 8 + TAU, 8)],
  ],
  cascade: () => [
    ['#3f9fe6', [[0, 1.1], ...arc(0, -0.25, 0.7, PI * 0.83, PI * 2.17, 22)], true],
    ['#8fd3ff', [[0, 0.62], ...arc(0, -0.25, 0.42, PI * 0.8, PI * 2.2, 16)], true],
    ['#e3f6ff', arc(-0.16, -0.12, 0.12, 0, TAU, 10)],
  ],
  thunder: () => {
    const star = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        q = i % 2 ? 0.58 : 1;
      star.push([Math.sin(a) * q, Math.cos(a) * q]);
    }
    return [
      ['#f59b2e', star, true],
      ['#ffe066', arc(0, 0, 0.42, 0, TAU, 20)],
    ];
  },
  rainbow: () => {
    const out = [];
    [
      '#e8483f',
      '#f59b2e',
      '#ffe066',
      '#6fcf7a',
      '#4fb3ee',
      '#5f6fe0',
      '#b56fc4',
      '#f58aa8',
    ].forEach((c, i) => {
      const a = (i / 8) * TAU;
      out.push([c, arc(Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0.34, 0, TAU, 14)]);
    });
    out.push([WHITE, arc(0, 0, 0.4, 0, TAU, 18)], ['#ffe066', arc(0, 0, 0.26, 0, TAU, 16)]);
    return out;
  },
  soul: () => {
    const heart = (s) => [
      ...arc(0.38 * s, 0.3 * s, 0.42 * s, -0.5, PI * 0.95, 12),
      ...arc(-0.38 * s, 0.3 * s, 0.42 * s, PI * 0.05, PI + 0.5, 12),
      [0, -0.9 * s],
    ];
    return [
      ['#f0569a', heart(1), true],
      ['#ff9cc6', heart(0.62).map((p) => [p[0], p[1] + 0.06]), true],
    ];
  },
  marsh: () => [
    ['#f2c14e', arc(0, 0, 0.95, 0, TAU, 30)],
    ['#c98f25', arc(0, 0, 0.7, 0, TAU, 26)],
    ['#f7d774', arc(0, 0, 0.5, 0, TAU, 22)],
    ['#c98f25', arc(0, 0, 0.26, 0, TAU, 16)],
  ],
  volcano: () => [
    ['#f0503a', flame(1), true],
    ['#ff9a3d', flame(0.62).map((p) => [p[0], p[1] - 0.16]), true],
    ['#ffe066', flame(0.3).map((p) => [p[0], p[1] - 0.3]), true],
  ],
  earth: () => {
    const leaf = (s) => [
      ...arc(-0.62 * s, 0, 1.2 * s, -1.028, 1.028, 12),
      ...arc(0.62 * s, 0, 1.2 * s, PI - 1.028, PI + 1.028, 12),
    ];
    return [
      ['#4fae5f', leaf(1), true],
      ['#8fdc8a', leaf(0.66), true],
      [
        '#4fae5f',
        [
          [-0.03, -0.62],
          [0.03, -0.62],
          [0.03, 0.62],
          [-0.03, 0.62],
        ],
      ],
    ];
  },
};
/** A gym's badge on a round shield on the far wall. */
export function badge(r, kind, x, y, z, R = 0.85, o = {}) {
  r.cyl(ink(o.rim || '#f2c14e', 'south'), x, y, z, R * 1.2, 0.08, {
    rx: PI / 2,
    seg: 40,
    b: 0.03,
    m: 'gloss',
  });
  r.wall(ink(o.field || WHITE, 'south'), arc(x, y, R * 1.06, 0, TAU, 40), z + 0.082, {
    m: 'gloss',
  });
  BADGES[kind]().forEach(([c, pts, concave], i) =>
    r.wall(
      ink(c, 'south'),
      pts.map((p) => [x + p[0] * R * 0.78, y + p[1] * R * 0.78]),
      z + 0.084 + i * 0.002,
      { m: 'gloss', concave },
    ),
  );
  r.glow(ink(o.glow || '#fff0cf', 'raw'), x, y, z + 0.02, R * 2.6, { k: o.k ?? 0.16 });
}
/** The leader's place: rings set in the floor. */
export function mark(r, x, z, R, cols) {
  cols.forEach((c, i) =>
    r.floor(
      ink(c, 'up'),
      arc(x, z, R * (1 - i * (0.72 / cols.length)), 0, TAU, 36),
      FLOOR + 0.003 + i * 0.0015,
    ),
  );
}
/** The lines of a battle court on the floor, centred on cx, cz. */
export function court(r, cx, cz, w, d, col, o = {}) {
  const t = o.t || 0.09,
    y = (o.y ?? FLOOR + 0.004) + 0.0005,
    k = ink(col, 'up'),
    bar = (x, z, bw, bd) => r.rect(k, x, z, bw, bd, y);
  bar(cx, cz - d / 2, w, t);
  bar(cx, cz + d / 2, w, t);
  bar(cx - w / 2, cz, t, d);
  bar(cx + w / 2, cz, t, d);
  bar(cx, cz, w, t * 0.8);
  const R = o.R || Math.min(w, d) * 0.2;
  r.floor(k, arc(cx, cz, R, 0, TAU, 28), y + 0.001);
  r.floor(ink(o.fill, 'up'), arc(cx, cz, R - t, 0, TAU, 28), y + 0.002);
  r.floor(k, arc(cx, cz, R * 0.34, 0, TAU, 16), y + 0.003);
}
/** Courses of stone on the far wall and the side walls, drawn as joints. */
export function masonry(r, hw, north, south, y0, y1, o = {}) {
  const bh = o.h || 0.5,
    bw = o.w || 1.1,
    t = o.t || 0.022,
    col = o.col || '#8a7860';
  let row = 0;
  for (let y = y0; y < y1 + 0.001; y += bh, row++) {
    if (y > y0 + 0.01) {
      r.panel(ink(col, 'south'), 0, y, hw * 2, t, north + 0.003);
      for (const s of [-1, 1])
        r.side(
          ink(col, s < 0 ? 'west' : 'east'),
          [
            [north, y - t / 2],
            [south, y - t / 2],
            [south, y + t / 2],
            [north, y + t / 2],
          ],
          s * (hw - 0.003),
          -s,
        );
    }
    const h = Math.min(bh, y1 - y);
    if (h < 0.05) break;
    for (let x = -hw + (row % 2 ? bw / 2 : bw); x < hw - 0.1; x += bw)
      r.panel(ink(col, 'south'), x, y + h / 2, t, h, north + 0.003);
    for (const s of [-1, 1])
      for (let z = north + (row % 2 ? bw / 2 : bw); z < south - 0.1; z += bw)
        r.side(
          ink(col, s < 0 ? 'west' : 'east'),
          [
            [z - t / 2, y],
            [z + t / 2, y],
            [z + t / 2, y + h],
            [z - t / 2, y + h],
          ],
          s * (hw - 0.003),
          -s,
        );
  }
}
/** A smooth boulder with a smaller one against it. o: moss colour, seed. */
export function rock(r, x, z, s = 1, col = '#a39a8c', o = {}) {
  const rnd = dice(o.seed || Math.round(x * 19 + z * 23) + 2),
    k = ink(col),
    a = rnd() * TAU;
  r.ball(k, x, s * 0.34, z, s * 0.6, s * 0.46, s * 0.52, { seg: 12, rings: 7, ry: a });
  r.ball(
    ink(col, 'mid', 0.9),
    x + Math.cos(a) * s * 0.5,
    s * 0.2,
    z + Math.sin(a) * s * 0.42,
    s * 0.34,
    s * 0.27,
    s * 0.3,
    { seg: 10, rings: 6, ry: a * 2 },
  );
  if (rnd() > 0.4)
    r.ball(
      ink(col, 'mid', 1.08),
      x - Math.cos(a) * s * 0.42,
      s * 0.16,
      z + Math.sin(a + 2) * s * 0.4,
      s * 0.24,
      s * 0.2,
      s * 0.22,
      { seg: 8, rings: 5 },
    );
  if (o.moss)
    r.ball(ink(o.moss), x, s * 0.7, z, s * 0.42, s * 0.12, s * 0.36, { seg: 10, rings: 5, ry: a });
  r.shadow(x, z, s * 1.5, s * 1.2, { a: 0.3, r: s * 0.5 });
  if (o.solid !== false) r.solid(x, z, s * 1.25, s * 1.0);
}
