// Construction details that are visible at player height. These are ordinary pieces in the
// room's existing batches; none introduces a light, a collision box or a draw call.
import { PI, TAU, roundRect, lit } from './kit.js';
import { dye } from './shell.js';

// A cut and hemmed curtain hung from rings. Gathered pleats at the header open out into softer,
// heavier folds below; warp runs down them. The hem is two rows of the mesh, not a black line.
export function curtain(r, x, y, z, width, height, hand, colour) {
  const cut = 30,
    rows = [0, 0.035, 0.38, 0.67, 0.965, 1],
    P = [],
    N = [],
    C = [],
    I = [],
    cloth = dye('drape', colour),
    rings = 5;
  const point = (u, v) => {
    const folds = Math.cos(TAU * (u * rings + 0.12 * v * Math.sin(PI * u))),
      foot = v * v,
      flare = 0.78 + 0.3 * foot - 0.12 * Math.sin(v * PI);
    return [
      x + hand * ((u - 0.5) * width * flare + 0.035 * Math.sin(v * PI)),
      y - height * v - 0.016 * foot * (1 - folds),
      z + (0.026 + 0.029 * v) * folds + 0.035 * Math.sin(v * PI),
    ];
  };
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i <= cut; i++) {
      const u = i / cut,
        v = rows[j],
        p = point(u, v),
        a = point(u + 0.001, v),
        b = point(u, v + 0.001),
        ax = a[0] - p[0],
        ay = a[1] - p[1],
        az = a[2] - p[2],
        bx = b[0] - p[0],
        by = b[1] - p[1],
        bz = b[2] - p[2],
        nx = (az * by - ay * bz) * hand,
        ny = (ax * bz - az * bx) * hand,
        nz = (ay * bx - ax * by) * hand,
        len = Math.hypot(nx, ny, nz) || 1,
        k = j === 0 || j === rows.length - 1 ? 0.85 : 1;
      P.push(...p);
      N.push(nx / len, ny / len, nz / len);
      C.push(...lit(cloth, k));
      if (j && i) {
        const d = j * (cut + 1) + i;
        I.push(d - cut - 2, d - cut - 1, d, d - cut - 2, d, d - 1);
      }
    }
  r.put('matte', P, N, C, I, null, { stock: 'drape', flow: [0, -1, 0] });
  for (let i = 0; i < rings; i++) {
    const px = x + hand * ((i + 0.5) / rings - 0.5) * width * 0.78;
    r.lathe(
      dye('brass', '#92734e'),
      px,
      y + 0.038,
      z,
      [
        [0.03, 0],
        [0.041, 0],
        [0.041, 0.014],
        [0.03, 0.014],
        [0.03, 0],
      ],
      { seg: 12, rz: PI / 2 },
    );
  }
}

// A crowned seat cushion with a welt sewn into the perimeter between the two boxing pieces.
export function seatPad(r, x, y, z, w, h, d, cloth) {
  const cr = Math.min(0.077, d * 0.2, w * 0.2),
    edge = roundRect(w, d, cr, 4, x, z),
    seam = lit(cloth, 0.71);
  r.slab(cloth, x, y, z, w, h, d, { cr, r: Math.min(0.035, h * 0.3), bottom: true });
  const yy = y + h * 0.72;
  r.prism(seam, edge, yy, 0.009, { r: 0.004, stock: cloth.stock || 'linen' });
  r.slab(cloth, x, y + h - 0.012, z, w - 0.035, 0.022, d - 0.035, {
    cr,
    r: 0.009,
    stock: cloth.stock || 'linen',
  });
}

// A framed door: the center panel sits behind the stiles and rails, and the gap is open all
// round. x, cy at its centre, z at the cabinet's front. For wide drawers use a bridge pull.
export function doorFront(r, x, cy, z, w, h, face, { knob = 0, drawer = false } = {}) {
  const rail = Math.min(0.059, w * 0.14, h * 0.19),
    base = cy - h / 2,
    vert = { r: 0.004, flow: [0, 1, 0] },
    hor = { r: 0.004 };
  r.box(lit(face, 0.76), x, base + 0.008, z + 0.008, w - 0.014, h - 0.016, 0.026, { r: 0.003 });
  r.box(face, x, base + rail * 0.8, z + 0.018, w - rail * 1.45, h - rail * 1.6, 0.021, {
    r: 0.006,
    flow: drawer ? [1, 0, 0] : [0, 1, 0],
  });
  for (const s of [-1, 1]) {
    r.box(face, x + (s * (w - rail)) / 2, base, z + 0.03, rail, h, 0.032, vert);
    r.box(face, x, cy + (s * (h - rail)) / 2 - rail / 2, z + 0.03, w - rail * 2, rail, 0.032, hor);
  }
  const brass = dye('brass', '#b4a17b'),
    front = z + 0.056;
  if (drawer) {
    const half = Math.min(0.12, w * 0.16);
    for (const sx of [-1, 1])
      r.rod(brass, [x + sx * half, cy, front - 0.02], [x + sx * half, cy, front + 0.03], 0.009, {
        seg: 7,
      });
    r.rod(brass, [x - half, cy, front + 0.03], [x + half, cy, front + 0.03], 0.013, { seg: 8 });
  } else {
    r.cyl(brass, x + knob, cy, front - 0.01, 0.027, 0.031, { rx: PI / 2, seg: 10, b: 0.004 });
    r.ball(brass, x + knob, cy, front + 0.022, 0.026, 0.032, 0.022, { seg: 9, rings: 5 });
  }
}

// Folded metal service cover over a real setback. A dark slot is visible below each pressed
// louvre. Four screw heads are flush; the screwdriver slots are engraved, not handles.
export function vent(r, x, cy, z, w, h) {
  const steel = dye('brushed', '#838a89'),
    dark = dye('rubber', '#2e3231');
  r.box(dark, x, cy - h / 2, z, w, h, 0.013, { r: 0.005 });
  r.box(steel, x, cy - h / 2 + 0.007, z + 0.009, w - 0.014, h - 0.014, 0.012, { r: 0.004 });
  const n = Math.max(3, Math.min(8, Math.floor(h / 0.034))),
    step = (h - 0.048) / n;
  for (let i = 0; i < n; i++) {
    const y = cy - h / 2 + 0.025 + step * (i + 0.5);
    r.panel(dark, x, y, w * 0.7, 0.012, z + 0.016);
    r.box(steel, x, y + 0.001, z + 0.018, w * 0.72, 0.009, 0.013, { rx: -0.35, r: 0 });
  }
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const xx = x + sx * (w / 2 - 0.022),
        yy = cy + sy * (h / 2 - 0.022);
      r.cyl(steel, xx, yy, z + 0.016, 0.008, 0.004, { rx: PI / 2, seg: 8, b: 0 });
      r.panel(dark, xx, yy, 0.008, 0.0018, z + 0.0205);
    }
}

// An arched leaf, wider towards its base. The central ridge and the cup of the lamina have
// separate normals. Back faces are rendered by the shared two-sided material.
export function blade(r, x, y, z, len, wide, up, out, turn, colour) {
  r.at(x, y, z, turn, () => {
    const P = [],
      N = [],
      C = [],
      I = [],
      lanes = [-1, -0.09, 0, 0.09, 1],
      stages = 6;
    const point = (t, u) => [
      u * wide * (0.012 + Math.pow(Math.sin(Math.PI * t), 0.82)) * (1.16 - 0.36 * t),
      len * (up * t + 0.22 * Math.sin(PI * t) - 0.035 * Math.abs(u) * Math.sin(PI * t)),
      len * (out * t * t + 0.043 * Math.abs(u) * Math.sin(PI * t)),
    ];
    for (let j = 0; j <= stages; j++)
      for (let i = 0; i < lanes.length; i++) {
        const t = j / stages,
          u = lanes[i],
          p = point(t, u),
          a = point(Math.min(1, t + 0.002), u),
          b = point(Math.max(0, t - 0.002), u),
          dy = a[1] - b[1],
          dz = a[2] - b[2],
          nx = u * 0.35 * Math.hypot(dy, dz),
          l = Math.hypot(nx, dy, dz) || 1,
          k = (u === 0 ? 1.14 : u < 0 ? 0.91 : 1) * (1 - 0.07 * t);
        P.push(...p);
        N.push(nx / l, -dz / l, dy / l);
        C.push(...lit(colour, k));
        if (i && j) {
          const q = j * 5 + i;
          I.push(q - 6, q - 5, q, q - 6, q, q - 1);
        }
      }
    r.put('matte', P, N, C, I, null, {
      stock: 'leaf',
      flow: [0, up, out],
      feature: Math.min(0.19, len * 0.45),
    });
  });
}
