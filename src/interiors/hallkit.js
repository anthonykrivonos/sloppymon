// What the battle halls share: the set (floor, far wall, side walls), the court, and the marks
// under the two trainers. A hall is wider and taller than a room, because the battle camera
// stands further back and, on a tall screen, looks much higher up the far wall.
//
// The stage (src/stage.js): the two Pokémon stand either side of the origin, the trainers behind
// them; the camera looks north from about (-0.8, 1.6, 5.8). So the middle is kept clear and
// flat, and a hall is dressed along its far wall (z < -4.3) and out on its wings (|x| > 5.3).
import { TAU, arc, roundRect, lit } from './kit.js';
import { FLOOR, ink, tiles } from './shell.js';
import { spots } from '../stage.js';

export const HW = 9.6,
  SOUTH = 10,
  TOP = 5.4,
  HEIGHT = 10.6;

/**
 * Floor, far wall and side walls. o:
 *   wall { upper, dado, rail, base, cap, attic } colours as seen, dadoH, top (height of the
 *   cornice), h, tiles (options of tiles(), laid over the whole floor),
 *   stripes { col, step, width } wallpaper between the rail and the cornice,
 *   shade (how dark the corners are painted), wash (light on the middle of the far wall).
 * Returns the measures { hw, north, south, h, top, dadoH }.
 */
export function hallShell(r, o) {
  const hw = o.hw ?? HW,
    north = r.north,
    south = o.south ?? SOUTH,
    h = o.h ?? HEIGHT,
    top = o.top ?? TOP,
    c = o.wall,
    dadoH = o.dadoH ?? 1.25,
    railH = o.railH ?? 0.1,
    baseH = o.baseH ?? 0.2,
    len = south - north,
    zc = (north + south) / 2;
  if (o.tiles) tiles(r, { x0: -hw, x1: hw, z0: north, z1: south, ...o.tiles });
  // The far wall: flat bands, which take the light of the lamps on it, behind raised trim.
  const far = (col, y0, y1) => r.panel(ink(col, 'south'), 0, (y0 + y1) / 2, hw * 2, y1 - y0, north);
  r.panel(ink(c.upper, 'south'), 0, h / 2, hw * 2 + 1, h + 1, north - 0.3);
  far(c.dado, 0, dadoH);
  far(c.upper, dadoH, top);
  far(c.attic || c.upper, top, h);
  r.box(ink(c.base || c.rail || c.dado, 'south'), 0, 0, north + 0.03, hw * 2, baseH, 0.06, {
    r: 0.02,
  });
  r.box(ink(c.rail || c.dado, 'south'), 0, dadoH, north + 0.025, hw * 2, railH, 0.05, {
    r: 0.02,
  });
  r.box(ink(c.cap || c.rail || c.upper, 'south'), 0, top, north + 0.05, hw * 2, 0.16, 0.1, {
    r: 0.03,
  });
  if (o.stripes) {
    const s = o.stripes,
      step = s.step || 1,
      sw = s.width || step / 2,
      n = Math.floor((hw * 2) / step);
    for (let i = 0; i < n; i++)
      r.panel(
        ink(s.col, 'south'),
        (i - n / 2 + 0.5) * step,
        (dadoH + railH + top) / 2,
        sw,
        top - dadoH - railH,
        north + 0.002,
      );
    for (const face of [-1, 1])
      for (let z = north + (step - sw) / 2; z < south - sw; z += step)
        r.side(
          ink(s.col, face < 0 ? 'west' : 'east'),
          [
            [z, dadoH + railH],
            [z + sw, dadoH + railH],
            [z + sw, top],
            [z, top],
          ],
          face * (hw - 0.002),
          -face,
        );
  }
  // The side walls. They darken towards the far corner.
  for (const s of [-1, 1]) {
    const face = s < 0 ? 'west' : 'east',
      x = s * hw,
      band = (col, y0, y1) => {
        const k = ink(col, face),
          dim = lit(k, 0.8),
          mid = north + 1.5;
        r.side(
          k,
          [
            [north, y0],
            [mid, y0],
            [mid, y1],
            [north, y1],
          ],
          x,
          -s,
          { cols: [dim, k, k, dim] },
        );
        r.side(
          k,
          [
            [mid, y0],
            [south, y0],
            [south, y1],
            [mid, y1],
          ],
          x,
          -s,
        );
      };
    band(c.dado, 0, dadoH);
    band(c.upper, dadoH, top);
    band(c.attic || c.upper, top, h);
    r.box(ink(c.base || c.rail || c.dado, face), s * (hw - 0.03), 0, zc, 0.06, baseH, len, {
      r: 0.02,
    });
    r.box(ink(c.rail || c.dado, face), s * (hw - 0.025), dadoH, zc, 0.05, railH, len, {
      r: 0.02,
    });
    r.box(ink(c.cap || c.rail || c.upper, face), s * (hw - 0.05), top, zc, 0.1, 0.16, len, {
      r: 0.03,
    });
  }
  // The hall's own soft shade, where the walls meet the floor and each other.
  const a = o.shade ?? 0.22,
    edge = { shape: 'box', r: 0.01 };
  r.mark('floor', { ...edge, a, x: 0, y: 0, z: north, hu: hw, hv: 0.02, fade: 1.0, res: 1 });
  r.mark('far', {
    ...edge,
    a: a * 0.7,
    x: 0,
    y: 0,
    z: north + 0.15,
    hu: hw,
    hv: 0.02,
    fade: 0.6,
    res: 0.6,
  });
  for (const s of [-1, 1]) {
    // (only as far forward as the camera can see the foot of a side wall)
    r.mark('floor', {
      ...edge,
      a,
      x: s * hw,
      y: 0,
      z: (north - 1) / 2,
      hu: 0.02,
      hv: (-1 - north) / 2,
      fade: 1,
      res: 1,
    });
    r.mark('far', {
      ...edge,
      a: a * 0.8,
      x: s * hw,
      y: h / 2,
      z: north + 0.15,
      hu: 0.02,
      hv: h / 2,
      fade: 1.2,
      res: 1.2,
    });
  }
  // A wash of light on the middle of the far wall, and a pool of it on the field.
  if (o.wash !== 0)
    r.light('south', 0.6, 2.4, north + 0.15, 9, { k: o.wash ?? 0.12, rz: 4.4, tint: o.light });
  if (o.pool !== 0) r.light('up', 0, 0, -0.5, 7.5, { k: o.pool ?? 0.14, rz: 5, tint: o.light });
  return { hw, north, south, h, top, dadoH: dadoH + railH };
}

/**
 * A battle court: a rounded field, the border line set in from its edge, the line across the
 * middle, and a mark under each trainer. o: w, d, cx, cz, cr corner, fill (the field), inner
 * (the field inside the line, when it differs), edge (a rim round the field) and rim its width,
 * line and t its width, inset, circle (radius of the one round the middle, 0 for none),
 * plate [colours] of the trainers' marks, y.
 * Without fill only the lines are drawn, over whatever floor is there.
 */
export function field(r, o = {}) {
  const cx = o.cx ?? 0,
    cz = o.cz ?? -0.6,
    w = o.w ?? 10,
    d = o.d ?? 6.6,
    cr = o.cr ?? 0.5,
    t = o.t ?? 0.1,
    inset = o.inset ?? 0.32,
    y = o.y ?? FLOOR + 0.003,
    line = ink(o.line || '#fffaf0', 'up'),
    loop = (by) =>
      roundRect(w - by * 2, d - by * 2, Math.max(0.04, cr - by), 5, cx, cz).map((p) => [
        p[0],
        p[1],
      ]);
  if (o.edge) r.band(ink(o.edge, 'up'), loop(-(o.rim ?? 0.22)), loop(0), y);
  if (o.fill) r.floor(ink(o.fill, 'up'), loop(0), y);
  if (o.inner) r.floor(ink(o.inner, 'up'), loop(inset + t), y + 0.001);
  r.band(line, loop(inset), loop(inset + t), y + 0.002);
  r.rect(line, 0, cz, t, d - inset * 2 - t * 2, y + 0.002);
  // the circle round the middle, as on any court
  const round = o.circle ?? Math.min(2.2, cz + d / 2 - inset - t - 0.1);
  if (round > 0) r.annulus(line, 0, 0, round - t, round, y + 0.002, { seg: 56 });
  if (o.plate)
    for (const p of [spots.red, spots.trainer]) rings(r, p[0], p[1], 0.62, o.plate, y + 0.004);
  return { cx, cz, w, d, y: y + 0.004 };
}
/**
 * A strip of carpet or paving from the far side of the court to the wall: `edge` shows as a
 * border either side of `fill`. It lies under the court, so that it runs in beneath its rim.
 */
export function path(r, w, z0, z1, edge, fill, border = 0.12) {
  r.rect(ink(edge, 'up'), 0, (z0 + z1) / 2, w, z1 - z0, FLOOR + 0.001);
  r.rect(ink(fill, 'up'), 0, (z0 + z1) / 2, w - border * 2, z1 - z0, FLOOR + 0.002);
}
/** Rings set in the floor, the widest first. */
export function rings(r, x, z, R, cols, y = FLOOR + 0.008) {
  cols.forEach((c, i) =>
    r.floor(
      ink(c, 'up'),
      arc(x, z, R * (1 - i * (0.72 / cols.length)), 0, TAU, 36),
      y + i * 0.0012,
    ),
  );
}
/** A heavy bag hung in a wooden frame. */
export function bag(r, x, z) {
  const wood = ink('#7a5c40');
  for (const s of [-1, 1]) {
    r.box(wood, x + s * 0.7, 0, z, 0.14, 2.6, 0.14, { r: 0.03 });
    r.box(wood, x + s * 0.7, 0, z, 0.2, 0.1, 0.9, { r: 0.03 });
  }
  r.box(wood, x, 2.5, z, 1.7, 0.14, 0.14, { r: 0.03 });
  r.rod(ink('#4a4350'), [x, 2.5, z], [x, 2.05, z], 0.02, { seg: 5 });
  r.cyl(ink('#b9433f'), x, 0.75, z, 0.3, 1.3, { seg: 14, b: 0.08 });
  for (const yy of [1.05, 1.7])
    r.lathe(
      ink('#7a2a28'),
      x,
      yy,
      z,
      [
        [0.3, 0],
        [0.315, 0.03, 's'],
        [0.3, 0.06],
      ],
      { seg: 14 },
    );
  r.shadow(x, z, 1.6, 0.8, { a: 0.26 });
}
