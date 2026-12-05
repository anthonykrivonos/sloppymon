// The Sloppy Ball in the round, as plain lists of numbers that every maker of a solid ball
// turns into its own kind of mesh: a ball of radius 1 whose up is y and whose front is +z. The
// stripes are bands of the shell itself; the plate is a strip of tin bent round the front, a
// little proud of the shell, with the number on it.
import { STRIPES, PLATE, LINE, BARS } from './ball-look.js';

/** What a vertex belongs to. A maker gives each part its colour (see `paints`). */
export const PART = Object.freeze({ shell: 0, stripe: 1, edge: 2, plate: 3, digit: 4 });
/** The colours of a look (art/ball-look.js: `ballTint`) in the order of `PART`. */
export const paints = (look) => [look.shell, look.stripe, look.edge, look.plate, look.digits];
/**
 * How far from the axis of the ball the plate lies: its dark edge, its coloured ground and the
 * digits, each a hair above the one before. The shell never reaches past 1, so none of them
 * touches it.
 */
export const RISE = Object.freeze({ edge: 1.012, plate: 1.022, digit: 1.03 });
/**
 * Where the sides of the plate end: inside a shell of `seg` faces, whose flats lie nearer the
 * axis than 1, also at the height of the plate's upper and lower edge.
 */
export const backOf = (seg) =>
  Math.sqrt(1 - (PLATE.h / 2 + LINE) ** 2) * Math.cos(Math.PI / seg) - 0.01;

/**
 * o.seg     how many faces round the ball;
 * o.cap     how many more rings each white cap has than its one;
 * o.cols    how many faces across the plate between its corners (0: no plate at all);
 * o.corner  how many faces round each corner of the plate;
 * o.digits  whether the number is on the plate (a ball seen small leaves it out);
 * o.skirt   whether the plate has sides, so that it is a solid thing seen from beside it;
 * o.back    whether the plate has a back, for a ball that opens behind it;
 * o.seam    half the height of a gap left at the middle, for a ball in two halves.
 * Returns { position, normal, part, index }: three numbers a vertex, one part a vertex.
 */
export function ballSolid(o = {}) {
  const seg = o.seg ?? 16,
    cap = o.cap ?? 0,
    cols = o.cols ?? 4,
    corner = o.corner ?? 1,
    seam = o.seam ?? 0,
    BACK = backOf(seg),
    position = [],
    normal = [],
    part = [],
    index = [];
  const vertex = (x, y, z, nx, ny, nz, p) => {
    position.push(x, y, z);
    normal.push(nx, ny, nz);
    part.push(p);
    return part.length - 1;
  };
  // Three corners, wound so that the face looks the way its first corner's normal does.
  const face = (a, b, c) => {
    const [ax, ay, az] = position.slice(a * 3, a * 3 + 3),
      [bx, by, bz] = position.slice(b * 3, b * 3 + 3),
      [cx, cy, cz] = position.slice(c * 3, c * 3 + 3),
      ux = bx - ax,
      uy = by - ay,
      uz = bz - az,
      vx = cx - ax,
      vy = cy - ay,
      vz = cz - az,
      out =
        (uy * vz - uz * vy) * normal[a * 3] +
        (uz * vx - ux * vz) * normal[a * 3 + 1] +
        (ux * vy - uy * vx) * normal[a * 3 + 2];
    if (out >= 0) index.push(a, b, c);
    else index.push(a, c, b);
  };

  // The shell: a band for each stripe and each stretch of white between, pole to pole.
  const top = Math.asin(STRIPES.at(-1)[1]),
    heights = [-1];
  for (let j = cap; j >= 1; j--)
    heights.push(-Math.sin(top + ((Math.PI / 2 - top) * j) / (cap + 1)));
  for (const [lo, hi] of STRIPES) heights.push(lo, hi);
  for (let j = 1; j <= cap; j++)
    heights.push(Math.sin(top + ((Math.PI / 2 - top) * j) / (cap + 1)));
  heights.push(1);
  const bands = [];
  for (let i = 0; i < heights.length - 1; i++) {
    const lo = heights[i],
      hi = heights[i + 1],
      dark = STRIPES.some(([a, b]) => lo >= a - 1e-9 && hi <= b + 1e-9);
    if (seam && lo < 0 && hi > 0) bands.push([lo, -seam, dark], [seam, hi, dark]);
    else bands.push([lo, hi, dark]);
  }
  for (const [lo, hi, dark] of bands) {
    const p = dark ? PART.stripe : PART.shell,
      ring = (y) => {
        const r = Math.sqrt(Math.max(0, 1 - y * y)),
          first = part.length;
        if (r < 1e-6) return [vertex(0, y, 0, 0, y, 0, p)];
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * Math.PI * 2,
            x = Math.sin(a) * r,
            z = Math.cos(a) * r;
          vertex(x, y, z, x, y, z, p);
        }
        return Array.from({ length: seg + 1 }, (_, i) => first + i);
      },
      a = ring(lo),
      b = ring(hi);
    for (let i = 0; i < seg; i++) {
      if (a.length === 1) face(b[i], b[i + 1], a[0]);
      else if (b.length === 1) face(a[i], a[i + 1], b[0]);
      else {
        face(a[i], a[i + 1], b[i + 1]);
        face(a[i], b[i + 1], b[i]);
      }
    }
  }
  if (!cols) return { position, normal, part, index };

  // The plate. A point of it is [u, v]: u along the middle of the ball from the front, as an
  // angle, and v up. `columns` are the upright cuts through a rounded outline, left to right.
  const columns = (grow, steps) => {
    const a = PLATE.w / 2 + grow,
      b = PLATE.h / 2 + grow,
      r = Math.max(0, PLATE.r + grow),
      left = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * (Math.PI / 2);
      left.push([-a + r * (1 - Math.cos(t)), b - r * (1 - Math.sin(t))]);
    }
    const out = [...left];
    for (let i = 1; i < cols; i++) out.push([-(a - r) + ((a - r) * 2 * i) / cols, b]);
    for (const [u, v] of left.reverse()) out.push([-u, v]);
    return out;
  };
  const on = (u, v, rise, p, facing = 1) =>
    vertex(
      Math.sin(u) * rise,
      v,
      Math.cos(u) * rise,
      Math.sin(u) * facing,
      0,
      Math.cos(u) * facing,
      p,
    );
  const sheet = (cuts, rise, p, facing = 1) => {
    const ids = cuts.map(([u, v]) => [on(u, -v, rise, p, facing), on(u, v, rise, p, facing)]);
    for (let i = 0; i < ids.length - 1; i++) {
      face(ids[i][0], ids[i + 1][0], ids[i + 1][1]);
      face(ids[i][0], ids[i + 1][1], ids[i][1]);
    }
  };
  const outer = columns(LINE, corner);
  sheet(outer, RISE.edge, PART.edge);
  sheet(columns(-LINE, 1), RISE.plate, PART.plate);
  if (o.back) sheet(outer, BACK, PART.edge, -1);
  if (o.skirt ?? true) {
    // The sides: from the outline of the dark edge back into the shell, all the way round.
    const loop = [...outer.map(([u, v]) => [u, v]), ...outer.map(([u, v]) => [u, -v]).reverse()],
      n = loop.length;
    for (let i = 0; i < n; i++) {
      const [u0, v0] = loop[i],
        [u1, v1] = loop[(i + 1) % n],
        du = u1 - u0,
        dv = v1 - v0,
        l = Math.hypot(du, dv);
      if (l < 1e-9) continue;
      // the outline runs with the clock as it is seen from the front, so its left is outwards
      const nu = -dv / l,
        nv = du / l,
        side = (u, v, rise) =>
          vertex(
            Math.sin(u) * rise,
            v,
            Math.cos(u) * rise,
            Math.cos(u) * nu,
            nv,
            -Math.sin(u) * nu,
            PART.edge,
          ),
        a = side(u0, v0, RISE.edge),
        b = side(u1, v1, RISE.edge),
        c = side(u1, v1, BACK),
        d = side(u0, v0, BACK);
      face(a, b, c);
      face(a, c, d);
    }
  }
  if (o.digits ?? true)
    for (const [x0, y0, x1, y1] of BARS) {
      const a = on(x0, y0, RISE.digit, PART.digit),
        b = on(x1, y0, RISE.digit, PART.digit),
        c = on(x1, y1, RISE.digit, PART.digit),
        d = on(x0, y1, RISE.digit, PART.digit);
      face(a, b, c);
      face(a, c, d);
    }
  return { position, normal, part, index };
}
