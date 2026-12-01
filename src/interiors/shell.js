// The set of a room: floor, three walls and the dark void around them. The south side is open
// to the camera. Colours here are given as they should look on screen; ink() works out the paint
// that the indoor lights and the film curve of the renderer turn into that colour.
import * as T from 'three';
import { tone, lit, dice, FILL } from './kit.js';

/** Height of the top of the floor. Characters stand a little above it. */
export const FLOOR = 0.04;

const cut = (c, k) => tone(c).map((v) => (v * k) / Math.PI),
  unit = (v) => v.map((x) => x / Math.hypot(...v)),
  between = (a, b) => a.map((v, i) => (v + b[i]) / 2);
/**
 * A set of lamps: what they give a surface, by the way it faces. sky and ground are the
 * [colour, strength] of the hemisphere light, key that of the lamp that stands at `from`, and
 * fill { dir, col } a lamp that the materials add; hue: paint keeps its hue where these lamps
 * cannot make it bright enough (see ink). Linear RGB, already divided by pi.
 * Returns { id, on(normal), light }: light holds the facings that ink() knows.
 */
export function lamps(id, o) {
  const sky = cut(...o.sky),
    ground = cut(...o.ground),
    key = cut(...o.key),
    dir = unit(o.from),
    fdir = o.fill ? unit(o.fill.dir) : null,
    on = (n) => {
      const up = 0.5 + 0.5 * n[1],
        k = Math.max(0, n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2]),
        f = fdir ? Math.max(0, n[0] * fdir[0] + n[1] * fdir[1] + n[2] * fdir[2]) : 0;
      return [0, 1, 2].map(
        (i) => ground[i] + (sky[i] - ground[i]) * up + key[i] * k + (fdir ? o.fill.col[i] * f : 0),
      );
    },
    light = { up: on([0, 1, 0]), south: on([0, 0, 1]) };
  light.mid = between(light.up, light.south);
  // The side walls are painted for a light half-way to that of the far wall, so that they stay
  // a little apart from it without going dull. west and east name the wall, not the way it faces.
  light.west = between(on([1, 0, 0]), light.south);
  light.east = between(on([-1, 0, 0]), light.south);
  return { id, on, light, hue: !!o.hue };
}
// The lamps of a room: the sky and ground fill and the key lamp of the indoor scene (lightRoom
// in src/render/light.js), plus the fill lamp of the room materials. If the indoor lights change
// there, change them here to match.
const ROOM = lamps('', {
  sky: ['#fff4df', 2.0],
  ground: ['#a9a88f', 2.0],
  key: ['#ffe8bf', 2.02],
  from: [-4, 8, 6],
  fill: FILL,
});
let NOW = ROOM;
/** Runs fn with ink() and shown() working for another set of lamps, such as a battle hall's. */
export function under(set, fn) {
  const was = NOW;
  NOW = set;
  try {
    return fn();
  } finally {
    NOW = was;
  }
}
// How much of the lamps' warmth the rooms keep: 0 paints it out, 1 leaves it in.
const WARMTH = 0.45;

// The curve between the light of the scene and the screen. Two are known: the ACES film look
// with the tint of the first finishing pass, and the game's own grade (src/render/grade.js),
// which is found by its name in the tone-mapping shader chunk, with its numbers read from there.
const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
function aces(c) {
  const x = [c[0] * 1.7 * 0.9616, c[1] * 1.7, c[2] * 1.7 * 1.0384],
    m = [
      fit(0.59719 * x[0] + 0.35458 * x[1] + 0.04823 * x[2]),
      fit(0.076 * x[0] + 0.90834 * x[1] + 0.01566 * x[2]),
      fit(0.0284 * x[0] + 0.13383 * x[1] + 0.83777 * x[2]),
    ];
  return [
    1.60475 * m[0] - 0.53108 * m[1] - 0.07367 * m[2],
    -0.10208 * m[0] + 1.10813 * m[1] - 0.00605 * m[2],
    -0.00327 * m[0] - 0.07276 * m[1] + 1.07602 * m[2],
  ];
}
function kantoGrade(src) {
  const read = (re, d) => {
    const m = src.match(re);
    return m ? m.slice(1).map(Number) : d;
  };
  const [gain, toe] = read(/c = ([\d.]+) \* c \* c \/ \( c \+ ([\d.]+) \)/, [1.2, 0.02]),
    [from, to] = read(/smoothstep\( ([\d.]+), ([\d.]+), hi \)/, [0.25, 1]),
    [sat, vib, wash] = read(
      /chroma = ([\d.]+) \+ \( 1\.0 - purity \* purity \) \* mix\( ([\d.]+), (-?[\d.]+)(?: \* warm)?, bright \)/,
      [1.05, 0.2, -0.5],
    ),
    // only warm pale colours are washed in full light: how warm, from red against blue
    warmth = read(/warm = smoothstep\( ([\d.]+), ([\d.]+), \( c\.r - c\.b \)/, null),
    [shoulder] = read(/if \( peak > ([\d.]+) \)/, [0.5]),
    [whiten] = read(/1\.0 \/ \( ([\d.]+) \* \( peak - mapped \) \+ 1\.0 \)/, [0.18]);
  return (c) => {
    let v = c.map((x) => {
      x = Math.max(0, x);
      return (gain * x * x) / (x + toe);
    });
    const grey = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2],
      hi = Math.max(...v),
      lo = Math.min(...v),
      purity = (hi - lo) / Math.max(hi, 1e-4),
      t = Math.min(1, Math.max(0, (hi - from) / (to - from))),
      bright = t * t * (3 - 2 * t),
      w = warmth
        ? Math.min(
            1,
            Math.max(0, ((v[0] - v[2]) / Math.max(hi, 1e-4) - warmth[0]) / (warmth[1] - warmth[0])),
          )
        : 1,
      warm = w * w * (3 - 2 * w),
      chroma = sat + (1 - purity * purity) * (vib + (wash * warm - vib) * bright);
    v = v.map((x) => Math.max(0, grey + (x - grey) * chroma));
    const peak = Math.max(...v);
    if (peak > shoulder) {
      const room = 1 - shoulder,
        mapped = 1 - (room * room) / (peak + room - shoulder),
        k = 1 - 1 / (whiten * (peak - mapped) + 1);
      v = v.map((x) => (x * mapped) / peak).map((x) => x + (mapped - x) * k);
    }
    return v;
  };
}
let film = null;
function screen(c) {
  if (!film) {
    const src = T.ShaderChunk.tonemapping_pars_fragment || '';
    film = src.includes('KantoGrade') ? kantoGrade(src) : aces;
  }
  return film(c);
}
const inks = new Map();
/**
 * The paint that shows on screen as the CSS colour `seen`. facing: 'mid' furniture, 'up' floors,
 * 'south' the far wall, 'west' and 'east' the side walls, 'raw' unlit layers (glow, halo).
 * k scales the result, to push a glow past white or to dim a paint.
 * The curve is run backwards by trial: a paint cannot be brighter than white, so a colour the
 * lamps cannot reach comes out as near to it as they allow.
 */
export function ink(seen, facing = 'mid', k = 1) {
  const key = NOW.id + seen + facing + k;
  let p = inks.get(key);
  if (p) return p;
  const t = tone(seen).map((v) => Math.min(0.93, Math.max(0, v))),
    L = NOW.light[facing],
    grey = L ? (L[0] + L[1] + L[2]) / 3 : 1,
    light = [0, 1, 2].map((i) => (L ? L[i] * WARMTH + grey * (1 - WARMTH) : 1));
  const solve = (want, cap) => {
    let q = want.slice();
    for (let n = 0; n < 60; n++) {
      const y = screen(q.map((v, i) => v * light[i]));
      q = q.map((v, i) =>
        Math.min(
          cap,
          Math.max(1e-5, v) * Math.min(4, (want[i] + 1e-4) / (Math.max(0, y[i]) + 1e-4)) ** 0.7,
        ),
      );
    }
    return q;
  };
  p = solve(t, L ? 1 : Infinity);
  // Lamps that keep the hue: a colour they cannot reach gives up brightness, not its hue.
  if (L && NOW.hue && Math.max(...solve(t, 4)) > 1.001) {
    let lo = 0,
      hi = 1;
    for (let n = 0; n < 9; n++) {
      const mid = (lo + hi) / 2;
      if (
        Math.max(
          ...solve(
            t.map((v) => v * mid),
            4,
          ),
        ) > 1
      )
        hi = mid;
      else lo = mid;
    }
    p = solve(
      t.map((v) => v * lo),
      1,
    );
  }
  // an unlit colour may pass white, to glow, but not without limit
  p = p.map((v) => Math.min(4, v * k));
  inks.set(key, p);
  return p;
}
/** What a paint looks like on screen under the lamps: the check of ink(). Linear RGB. */
export function shown(paint, facing = 'mid') {
  const L = NOW.light[facing] || [1, 1, 1];
  return screen(paint.map((v, i) => v * L[i]));
}

/**
 * Floor of tiles in two tones. o: x0 x1 z0 z1 extent, size (or sx, sz for oblong tiles),
 * cols [a, b] (as seen), grout, gap, y, seed, m layer, skip(x, z) leaves out the tiles whose
 * centre it accepts (a pool, a pit); the grout is then laid tile by tile.
 */
export function tiles(r, o) {
  const sx = o.sx || o.size || 1,
    sz = o.sz || o.size || 1,
    gap = o.gap ?? 0.022,
    y = o.y ?? FLOOR,
    rnd = dice(o.seed || 7),
    a = ink(o.cols[0], 'up'),
    b = ink(o.cols[1] || o.cols[0], 'up'),
    grout = ink(o.grout || o.cols[1] || o.cols[0], 'up', 0.82);
  if (!o.skip)
    r.rect(grout, (o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, o.x1 - o.x0, o.z1 - o.z0, y - 0.004, {
      m: o.m,
    });
  const i0 = Math.floor(o.x0 / sx),
    i1 = Math.ceil(o.x1 / sx),
    j0 = Math.floor(o.z0 / sz),
    j1 = Math.ceil(o.z1 / sz);
  for (let i = i0; i < i1; i++)
    for (let j = j0; j < j1; j++) {
      if (o.skip && o.skip((i + 0.5) * sx, (j + 0.5) * sz)) continue;
      const xa = Math.max(o.x0, i * sx),
        xb = Math.min(o.x1, (i + 1) * sx),
        za = Math.max(o.z0, j * sz),
        zb = Math.min(o.z1, (j + 1) * sz);
      if (xb - xa < 0.02 + gap || zb - za < 0.02 + gap) continue;
      if (o.skip)
        r.rect(grout, (xa + xb) / 2, (za + zb) / 2, xb - xa, zb - za, y - 0.004, { m: o.m });
      r.rect(
        lit((i + j) & 1 ? a : b, 0.97 + rnd() * 0.06),
        (xa + xb) / 2,
        (za + zb) / 2,
        xb - xa - gap,
        zb - za - gap,
        y,
        { m: o.m },
      );
    }
}
/** Floor of wooden boards. o: x0 x1 z0 z1, width, cols (as seen), gap colour, along 'x' | 'z'. */
export function planks(r, o) {
  const wd = o.width || 0.46,
    y = o.y ?? FLOOR,
    rnd = dice(o.seed || 11),
    cols = o.cols.map((c) => ink(c, 'up')),
    alongX = o.along !== 'z',
    u0 = alongX ? o.x0 : o.z0,
    u1 = alongX ? o.x1 : o.z1,
    v0 = alongX ? o.z0 : o.x0,
    v1 = alongX ? o.z1 : o.x1;
  r.rect(
    ink(o.gap || o.cols[0], 'up', 0.62),
    (o.x0 + o.x1) / 2,
    (o.z0 + o.z1) / 2,
    o.x1 - o.x0,
    o.z1 - o.z0,
    y - 0.004,
  );
  for (let v = v0, row = 0; v < v1 - 0.01; v += wd, row++) {
    let u = u0 - rnd() * 1.6;
    while (u < u1) {
      const len = 1.5 + rnd() * 1.7,
        a = Math.max(u0, u + 0.008),
        b = Math.min(u1, u + len - 0.008),
        c = v + 0.008,
        d = Math.min(v1, v + wd - 0.008),
        col = lit(cols[Math.floor(rnd() * cols.length)], 0.965 + rnd() * 0.07);
      if (b - a > 0.02)
        alongX
          ? r.rect(col, (a + b) / 2, (c + d) / 2, b - a, d - c, y)
          : r.rect(col, (c + d) / 2, (a + b) / 2, d - c, b - a, y);
      u += len;
    }
  }
}

/**
 * Floor slab, three walls and the void. o:
 *   w width, north (z of the far wall's face), south, h wall height,
 *   wall { upper, dado, rail, base, cap } colours as seen, dadoH, railH,
 *   stripes { col, step, width } wallpaper on the upper wall, void colour.
 * Returns the measures { hw, north, south, h, dadoH }.
 */
export function shell(r, o) {
  const w = o.w ?? 14,
    hw = w / 2,
    north = o.north ?? -5.3,
    south = o.south ?? 6.6,
    h = o.h ?? 3.4,
    t = 0.36,
    c = o.wall,
    dadoH = o.dadoH ?? 1.05,
    railH = o.railH ?? 0.09,
    baseH = o.baseH ?? 0.17,
    zc = (north - t + south) / 2,
    len = south - north + t;
  // The far wall.
  const band = (col, y0, y1, out, face) => {
    if (y1 - y0 < 0.005) return;
    r.box(
      ink(col, face === 0 ? 'south' : face < 0 ? 'west' : 'east'),
      face * (hw + t / 2 - out / 2),
      y0,
      face ? zc : north - t / 2 + out / 2,
      face ? t + out : w + t * 2,
      y1 - y0,
      face ? len : t + out,
      { r: out ? 0.02 : 0 },
    );
  };
  for (const face of [0, -1, 1]) {
    band(c.base || c.rail || c.dado, 0, baseH, 0.045, face);
    band(c.dado, baseH, dadoH, 0, face);
    band(c.rail || c.dado, dadoH, dadoH + railH, c.rail ? 0.035 : 0, face);
    band(c.upper, dadoH + railH, h, 0, face);
    band(c.cap || c.upper, h, h + 0.1, 0.03, face);
  }
  if (o.stripes) {
    const s = o.stripes,
      step = s.step || 0.6,
      sw = s.width || step / 2,
      y0 = dadoH + railH,
      y1 = h - (s.top || 0);
    const count = Math.floor(w / step);
    for (let i = 0; i < count; i++)
      r.panel(
        ink(s.col, 'south'),
        (i - count / 2 + 0.5) * step,
        (y0 + y1) / 2,
        sw,
        y1 - y0,
        north + 0.002,
      );
    for (const face of [-1, 1])
      for (let z = north + (step - sw) / 2; z < south - sw; z += step)
        r.side(
          ink(s.col, face < 0 ? 'west' : 'east'),
          [
            [z, y0],
            [z + sw, y0],
            [z + sw, y1],
            [z, y1],
          ],
          face * (hw - 0.002),
          -face,
        );
  }
  // Soft shade where the walls meet the floor and each other, and under the top of the walls:
  // the room's own occlusion, painted once.
  if (o.shade !== false) {
    const k = [0.1, 0.07, 0.09],
      a = o.shade ?? 0.2,
      top = h > 4 ? 1.7 : 0.7,
      d = 0.8,
      y = FLOOR + 0.0015,
      e = 0.0035,
      band = (map, n, pts, alphas) =>
        r.flat(k, pts, map, n, { m: 'shade', cols: alphas.map((v) => [...k, v]) }),
      onFloor = (u, v) => [u, y, v],
      onFar = (u, v) => [u, v, north + e];
    band(
      onFloor,
      [0, 1, 0],
      [
        [-hw, north],
        [hw, north],
        [hw - d, north + d],
        [-hw + d, north + d],
      ],
      [a, a, 0, 0],
    );
    band(
      onFar,
      [0, 0, 1],
      [
        [-hw, h - top],
        [hw, h - top],
        [hw, h],
        [-hw, h],
      ],
      [0, 0, a, a],
    );
    for (const s of [-1, 1]) {
      const onSide = (u, v) => [s * (hw - e), v, u];
      band(
        onFloor,
        [0, 1, 0],
        [
          [s * hw, north],
          [s * (hw - d), north + d],
          [s * (hw - d), south],
          [s * hw, south],
        ],
        [a, 0, 0, a],
      );
      band(
        onSide,
        [-s, 0, 0],
        [
          [north, h - top],
          [south, h - top],
          [south, h],
          [north, h],
        ],
        [0, 0, a, a],
      );
      band(
        onFar,
        [0, 0, 1],
        [
          [s * hw, 0],
          [s * (hw - 0.6), 0],
          [s * (hw - 0.6), h],
          [s * hw, h],
        ],
        [a * 0.8, 0, 0, a * 0.8],
      );
      band(
        onSide,
        [-s, 0, 0],
        [
          [north, 0],
          [north + 0.6, 0],
          [north + 0.6, h],
          [north, h],
        ],
        [a * 0.8, 0, 0, a * 0.8],
      );
    }
  }
  // The void: the room stands in the dark, like a set. Unlit, so it stays the same everywhere.
  const dark = ink(o.void || '#11131b', 'raw'),
    X = hw + t + 0.5,
    N = north - t - 0.5;
  r.wall(
    dark,
    [
      [-60, -6],
      [60, -6],
      [60, 50],
      [-60, 50],
    ],
    N,
    { m: 'glow' },
  );
  for (const s of [-1, 1])
    r.side(
      dark,
      [
        [N, -6],
        [16, -6],
        [16, 50],
        [N, 50],
      ],
      s * X,
      -s,
      { m: 'glow' },
    );
  r.floor(
    dark,
    [
      [-60, N],
      [60, N],
      [60, 16],
      [-60, 16],
    ],
    o.pit ?? -0.03,
    { m: 'glow' },
  );
  return { hw, north, south, h, dadoH: dadoH + railH, wall: c };
}
/**
 * A free-standing block of wall with the bands of the room's walls: a stairwell, a partition,
 * a pillar. c: the wall colours. o: dadoH, facing (the light it is painted for).
 */
export function pier(r, x0, x1, z0, z1, h, c, o = {}) {
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    w = x1 - x0,
    d = z1 - z0,
    dadoH = o.dadoH ?? 1.05,
    k = (col) => ink(col, o.facing || 'south');
  r.box(k(c.base || c.rail || c.dado), x, 0, z, w + 0.08, 0.17, d + 0.08, { r: 0.02 });
  r.box(k(c.dado), x, 0.17, z, w, dadoH - 0.17, d, { r: 0 });
  r.box(k(c.rail || c.dado), x, dadoH, z, w + (c.rail ? 0.06 : 0), 0.09, d + (c.rail ? 0.06 : 0), {
    r: c.rail ? 0.02 : 0,
  });
  r.box(k(c.upper), x, dadoH + 0.09, z, w, h - dadoH - 0.09, d, { r: 0 });
  r.box(k(c.cap || c.upper), x, h, z, w + 0.06, 0.1, d + 0.06, { r: 0.02 });
}
