// The set of a room: floor, three walls and the dark void around them. The south side is open
// to the camera. A swatch describes the material, not a target pixel under a particular lamp.
import { tone, lit, dice } from './kit.js';
import { overhead } from './architecture.js';

/** Height of the top of the floor. Characters stand a little above it. */
export const FLOOR = 0.04;

// `tone` decodes CSS sRGB once and passes linear inputs through. The legacy facing argument
// describes placement only; it never alters the pigment. k is an authored tint or emitter gain.
const pigments = new Map();
export function dye(stock, colour, _facing, k = 1) {
  if (!stock && k === 1) return tone(colour);
  stock ||= colour.stock;
  const key = `${stock || ''}|${colour}|${k}`;
  let rgb = pigments.get(key);
  if (!rgb) {
    const [r, g, b] = tone(colour);
    rgb = [r * k, g * k, b * k];
    if (stock) rgb.stock = stock;
    pigments.set(key, rgb);
  }
  return rgb;
}
export const ink = (colour, facing, k) => dye(null, colour, facing, k);

/**
 * Floor of tiles in two tones. o: x0 x1 z0 z1 extent, size (or sx, sz for oblong tiles),
 * cols [a, b] (sRGB swatches), grout, gap, y, seed, m layer, skip(x, z) leaves out the tiles whose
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
    grout = dye('grout', o.grout || o.cols[1] || o.cols[0], 'up', 0.82),
    material = { m: o.m, stock: o.stock || 'tile', feature: o.feature ?? Math.min(sx, sz) };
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
        material,
      );
    }
}
/** Floor of wooden boards. o: x0 x1 z0 z1, width, cols (sRGB swatches), gap colour, along 'x' | 'z'. */
export function planks(r, o) {
  const wd = o.width || 0.18,
    y = o.y ?? FLOOR,
    rnd = dice(o.seed || 11),
    cols = o.cols.map((c) => ink(c, 'up')),
    alongX = o.along !== 'z',
    material = { stock: 'board', feature: wd, flow: alongX ? [1, 0, 0] : [0, 0, 1] },
    u0 = alongX ? o.x0 : o.z0,
    u1 = alongX ? o.x1 : o.z1,
    v0 = alongX ? o.z0 : o.x0,
    v1 = alongX ? o.z1 : o.x1;
  r.rect(
    dye('board', o.gap || o.cols[0], 'up', 0.56),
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
        a = Math.max(u0, u + 0.0018),
        b = Math.min(u1, u + len - 0.0018),
        c = v + 0.0015,
        d = Math.min(v1, v + wd - 0.0015),
        col = lit(cols[Math.floor(rnd() * cols.length)], 0.965 + rnd() * 0.07);
      if (b - a > 0.02)
        alongX
          ? r.rect(col, (a + b) / 2, (c + d) / 2, b - a, d - c, y, material)
          : r.rect(col, (c + d) / 2, (a + b) / 2, d - c, b - a, y, material);
      u += len;
    }
  }
}

/**
 * Floor slab, three walls and the void. o:
 *   w width, north (z of the far wall's face), south, h wall height,
 *   wall { upper, dado, rail, base, cap } material swatches, dadoH, railH,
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
  r.envelope = { hw, north, south, h, open: !!o.horizon };
  // The far wall.
  const band = (col, y0, y1, out, face, stock) => {
    if (y1 - y0 < 0.005) return;
    r.box(
      ink(col, face === 0 ? 'south' : face < 0 ? 'west' : 'east'),
      face * (hw + t / 2 - out / 2),
      y0,
      face ? zc : north - t / 2 + out / 2,
      face ? t + out : w + t * 2,
      y1 - y0,
      face ? len : t + out,
      {
        r: out ? 0.008 : 0,
        stock,
        flow: stock === 'board' ? (face ? [0, 0, 1] : [1, 0, 0]) : undefined,
      },
    );
  };
  for (const face of [0, -1, 1]) {
    const trim = o.trimStock || 'board';
    band(c.base || c.rail || c.dado, 0, baseH - 0.022, 0.048, face, trim);
    band(c.base || c.rail || c.dado, baseH - 0.022, baseH, 0.032, face, trim);
    band(c.dado, baseH, dadoH, 0, face, o.dadoStock || 'paint');
    band(c.rail || c.dado, dadoH, dadoH + railH, c.rail ? 0.035 : 0, face, trim);
    band(c.upper, dadoH + railH, h, 0, face, o.wallStock || 'plaster');
    band(c.cap || c.upper, h, h + 0.1, 0.03, face, trim);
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
        dye('plaster', s.col, 'south'),
        (i - count / 2 + 0.5) * step,
        (y0 + y1) / 2,
        sw,
        y1 - y0,
        north + 0.002,
      );
    for (const face of [-1, 1])
      for (let z = north + (step - sw) / 2; z < south - sw; z += step)
        r.side(
          dye('plaster', s.col, face < 0 ? 'west' : 'east'),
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
  // The void: the room stands in the dark, like a set. Unlit, so it stays the same everywhere.
  const dark = dye('blackout', o.void || '#11131b', 'raw'),
    X = o.horizon ? 46 : hw + t + 0.5,
    N = o.horizon ? north - 38 : north - t - 0.5;
  r.wall(
    dark,
    [
      [-60, -6],
      [60, -6],
      [60, 50],
      [-60, 50],
    ],
    N,
    o.horizon
      ? {
          m: 'glow',
          cols: [
            ink('#d9d9ca', 'raw'),
            ink('#d9d9ca', 'raw'),
            ink('#849fac', 'raw'),
            ink('#849fac', 'raw'),
          ],
        }
      : { m: 'glow' },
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
  overhead(r, r.envelope, dye);
  return { hw, north, south, h, dadoH: dadoH + railH, wall: c };
}
/**
 * A free-standing block of wall with the bands of the room's walls: a stairwell, a partition,
 * a pillar. c: the wall swatches. o: dadoH, facing (orientation of the wall).
 */
export function pier(r, x0, x1, z0, z1, h, c, o = {}) {
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    w = x1 - x0,
    d = z1 - z0,
    dadoH = o.dadoH ?? 1.05,
    k = (col) => ink(col, o.facing || 'south');
  r.box(k(c.base || c.rail || c.dado), x, 0, z, w + 0.08, 0.17, d + 0.08, { r: 0.02 });
  r.box(k(c.dado), x, 0.17, z, w, dadoH - 0.17, d, { r: 0, stock: 'plaster' });
  r.box(k(c.rail || c.dado), x, dadoH, z, w + (c.rail ? 0.06 : 0), 0.09, d + (c.rail ? 0.06 : 0), {
    r: c.rail ? 0.02 : 0,
  });
  r.box(k(c.upper), x, dadoH + 0.09, z, w, h - dadoH - 0.09, d, { r: 0, stock: 'plaster' });
  r.box(k(c.cap || c.upper), x, h, z, w + 0.06, 0.1, d + 0.06, { r: 0.02 });
}
