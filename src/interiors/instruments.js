// Field equipment as objects that could be used, opened and repaired. Canon shell colours and
// the six-ball layout are kept; reflections come from the real room probe, not a painted glint.
import * as T from 'three';
import { PI, TAU, arc, sheer, roundRect } from './kit.js';
import { dye } from './shell.js';
import { etch } from './inscription.js';
import { sockets } from '../center/treatment.js';
import { copy } from '../locales/world/index.js';
import { term } from '../locales/names/index.js';
import { STUD, BAR, BEAD, GOLD_STOCK, DISC_R, NUB_R, PROUD, ballTint, swell } from '../art/ball-look.js';
const graphite = () => dye('rubber', '#272c2b'),
  steel = () => dye('brushed', '#b3b6ad'),
  light = () => dye('enamel', '#e5e3d8');
const front = { rx: PI / 2, b: 0 };
/**
 * The Sloppy Ball: one plain off-white shell, a soft disc that swells a little out of the middle of
 * its front (+z) with no ring about it, and a small nub proud of the disc. `o.top` is the mark of
 * a kind of ball and picks the tone of its disc and nub (art/ball-look.js); `o.bottom` names the shell outright.
 */
export function captureBall(r, x, y, z, R = 0.12, o = {}) {
  const close = o.assembled || R >= 0.125,
    seg = close ? 26 : 16,
    rings = close ? 7 : 4,
    lip = close ? 0.02 : 0,
    tint = ballTint(o.top),
    stock = tint.metal ? GOLD_STOCK : 'skin',
    disc = dye(stock, tint.disc),
    nub = dye(stock, tint.nub),
    shell = dye(stock, o.bottom || tint.skin),
    metal = steel();
  r.at(x, y, z, o.turn || 0, () => {
    // One shell, pole to pole. Seen close, its two cups meet in a hairline groove of their own
    // colour, which only catches the light: no belt and no second colour.
    const profile = [];
    for (const s of [-1, 1]) {
      const cup = [];
      for (let j = close ? 0 : 1; j <= rings; j++) {
        const a = lip + (j * (PI / 2 - lip)) / rings;
        cup.push([j === rings ? 0 : Math.cos(a), s * Math.sin(a), 's']);
      }
      if (close) cup.unshift([0.984, s * 0.006]);
      profile.push(...(s < 0 ? cup.reverse() : cup));
    }
    if (!close) profile.splice(rings, 0, [1, 0, 's']);
    r.lathe(shell, 0, 0, 0, profile, { seg, sx: R, sy: R, sz: R });
    // The disc lies on the shell and swells towards its middle; its edge meets the shell with
    // no step. The nub is a rounded bump in the middle of it.
    const round = close ? 24 : 14,
      forward = { seg: round, rx: PI / 2, sx: R, sy: R, sz: R },
      edge = Math.asin(DISC_R),
      cap = [];
    for (let j = 3; j >= 0; j--) {
      const a = (edge * j) / 3,
        k = swell(a);
      cap.push([j ? Math.sin(a) * k : 0, Math.cos(a) * k, 's']);
    }
    r.lathe(disc, 0, 0, 0, cap, forward);
    const foot = swell(0) - 0.02,
      rise = PROUD + 0.02;
    r.lathe(
      nub,
      0,
      0,
      0,
      [
        [NUB_R, foot],
        [NUB_R * 0.97, foot + rise * 0.45, 's'],
        [NUB_R * 0.68, foot + rise * 0.85, 's'],
        [0, foot + rise],
      ],
      { ...forward, seg: close ? 14 : 8 },
    );
    if (tint.pierced) {
      // A bar through the nub: all that shows of it is the bead on each end.
      const stud = dye(GOLD_STOCK, STUD),
        at = foot + rise * 0.55;
      for (const s of [-1, 1])
        r.ball(stud, s * BAR * R, 0, at * R, BEAD * R, BEAD * R, BEAD * R, { seg: 6, rings: 3 });
    }
    if (close) {
      for (const s of [-1, 1])
        r.rod(metal, [s * 0.055 * R, 0, -0.992 * R], [s * 0.257 * R, 0, -0.977 * R], 0.064 * R, {
          seg: 10,
        });
      r.rod(metal, [-0.052 * R, 0, -1.005 * R], [0.052 * R, 0, -1.005 * R], 0.068 * R, { seg: 10 });
      for (const s of [-1, 1]) {
        const xx = s * R * 0.2;
        r.cyl(metal, xx, -R * 0.17, -R * 0.949, 0.034 * R, 0.013 * R, {
          rx: -PI / 2,
          seg: 8,
          b: 0,
        });
      }
    }
  });
}
function deck(r, c, x, y, z) {
  const shape = new T.Shape(),
    outer = roundRect(1.11, 0.58, 0.045, 5);
  outer.forEach(([xx, zz], i) => (i ? shape.lineTo(xx, -zz) : shape.moveTo(xx, -zz)));
  shape.closePath();
  for (const socket of sockets) {
    const hole = new T.Path();
    hole.absellipse(socket.x - 0.2, -socket.z, 0.077, 0.077, 0, TAU, false, 0);
    shape.holes.push(hole);
  }
  const g = new T.ExtrudeGeometry(shape, {
    depth: 0.013,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    curveSegments: 10,
  });
  g.rotateX(-PI / 2);
  r.geo(c, g, x, y, z);
  g.dispose();
}
function hood(r, x, y, z) {
  const hinge = y + 0.224,
    back = z - 0.268,
    w = 0.552,
    c = Math.cos(0.57),
    s = Math.sin(0.57),
    contour = [
      [0, 0.008],
      [0.007, 0.101],
      [0.028, 0.166],
      [0.084, 0.21],
      [0.16, 0.224],
      [0.373, 0.222],
      [0.451, 0.211],
      [0.503, 0.181],
      [0.536, 0.132],
      [0.548, 0.083],
    ],
    points = contour.map(([d, h]) => [hinge + h * c + d * s, back + d * c - h * s]),
    glass = sheer(dye('pane', '#bedaD3'), 0.25);
  const P = [],
    N = [],
    I = [];
  for (let j = 0; j < points.length; j++) {
    const [yy, zz] = points[j],
      a = points[Math.max(0, j - 1)],
      b = points[Math.min(points.length - 1, j + 1)],
      dy = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dy, dz);
    for (const hand of [-1, 1]) {
      P.push(x + hand * w, yy, zz);
      N.push(0, dz / l, -dy / l);
    }
    if (j) {
      let i = (j - 1) * 2;
      I.push(i, i + 2, i + 3, i, i + 3, i + 1);
    }
  }
  r.put('glass', P, N, glass, I, null, { stock: 'pane' });
  const metal = steel();
  for (const hand of [-1, 1]) {
    const xx = x + hand * w;
    r.side(
      sheer(dye('pane', '#b6d1c8'), 0.21),
      points.map(([yy, zz]) => [zz, yy]),
      xx,
      hand,
      { m: 'glass', concave: true },
    );
    r.pipe(
      dye('enamel', '#89a39a'),
      points.map(([yy, zz]) => [xx, yy, zz]),
      0.0065,
      { seg: 7, steps: 13 },
    );
    const base = [xx - hand * 0.045, y + 0.176, back + 0.091],
      end = [xx - hand * 0.054, points[5][0] - 0.024, points[5][1] - 0.018],
      mid = base.map((p, i) => p + (end[i] - p) * 0.48);
    r.rod(graphite(), base, mid, 0.014, { seg: 8 });
    r.rod(metal, mid, end, 0.008, { seg: 8 });
    r.ball(metal, ...end, 0.017, 0.016, 0.017, { seg: 8, rings: 4 });
    r.rod(metal, [xx - hand * 0.145, hinge, back], [xx + hand * 0.014, hinge, back], 0.027, {
      seg: 14,
    });
  }
  const [hy, hz] = points.at(-1);
  r.rod(metal, [x - w, hy, hz], [x + w, hy, hz], 0.009, { seg: 8 });
  r.rod(graphite(), [x - 0.083, hy, hz], [x + 0.083, hy, hz], 0.021, { seg: 10 });
}
export function recoveryUnit(r, x, y, z) {
  const body = dye('enamel', '#d6d9d3'),
    red = dye('lacquer', '#a43135'),
    black = graphite(),
    metal = steel(),
    tx = x + 0.2;
  for (const dx of [-0.62, 0.61])
    for (const dz of [-0.19, 0.21])
      r.puck(black, x + dx, y, z + dz, 0.049, 0.023, { seg: 10, r: 0.004 });
  r.slab(black, x, y + 0.02, z, 1.61, 0.039, 0.722, { cr: 0.067, r: 0.011 });
  r.slab(body, x, y + 0.051, z, 1.62, 0.126, 0.723, { cr: 0.069, r: 0.012, bottom: true });
  r.slab(red, x, y + 0.153, z, 1.627, 0.032, 0.729, { cr: 0.068, r: 0.005 });
  r.slab(body, x - 0.56, y + 0.18, z, 0.47, 0.037, 0.69, { cr: 0.038, r: 0.007 });
  r.slab(metal, tx, y + 0.175, z, 1.14, 0.029, 0.617, { cr: 0.044, r: 0.006 });
  deck(r, dye('enamel', '#414d50'), tx, y + 0.21, z);
  // The six empty cradles are laid out like the Yellow machine: two across, three deep.
  for (const socket of sockets) {
    r.at(x + socket.x, y + 0.216, z + socket.z, 0, () => {
      const sx = 0, sz = 0, y = -0.216;
      r.floor(graphite(), arc(0, 0, 0.106, 0, TAU, 22), -0.003); // dark empty well above the backing plate
      r.lathe(
        black,
        sx,
        y + 0.182,
        sz,
        [
          [0, 0.002],
          [0.054, 0.002],
          [0.077, 0.009, 's'],
          [0.094, 0.025],
          [0.107, 0.041],
          [0.115, 0.043],
        ],
        { seg: 22 },
      );
      r.lathe(
        metal,
        sx,
        y + 0.219,
        sz,
        [
          [0.115, 0],
          [0.117, 0.006],
          [0.112, 0.01],
          [0.106, 0.009],
          [0.103, 0.002],
        ],
        { seg: 24 },
      );
      for (let j = 0; j < 3; j++) {
        const a = (j * TAU) / 3 + 0.34;
        r.lathe(
          dye('brass', '#b89e6c'),
          sx,
          y + 0.22,
          sz,
          [
            [0.101, 0.001],
            [0.102, 0.009],
            [0.093, 0.016],
            [0.085, 0.009],
          ],
          { a0: a, a1: a + 0.41, seg: 5 },
        );
      }
      // Unlit until a real ball occupies this socket. Runtime lamps and balls are removable.
    }, 0.72);
  }
  hood(r, tx, y, z);
  // A recessed instrument face with a bonded ECG graticule, not a luminous green box.
  const mx = x - 0.557,
    mz = z - 0.185;
  r.puck(metal, mx, y + 0.215, mz, 0.085, 0.022, { seg: 16, r: 0.004 });
  r.cyl(metal, mx, y + 0.236, mz, 0.032, 0.16, { seg: 12, b: 0.004 });
  r.slab(body, mx, y + 0.374, mz, 0.474, 0.334, 0.177, { cr: 0.041, r: 0.016 });
  r.box(black, mx, y + 0.411, mz + 0.089, 0.397, 0.248, 0.015, { r: 0.006 });
  const face = mz + 0.099,
    cy = y + 0.534;
  r.panel(dye('litglass', '#203e38', 'raw', 0.93), mx, cy, 0.36, 0.207, face, { m: 'glow' });
  const grid = dye('litglass', '#35594c', 'raw', 0.89);
  for (let i = -3; i <= 3; i++)
    r.panel(grid, mx + i * 0.045, cy, 0.0013, 0.2, face + 0.0007, { m: 'glow' });
  for (let i = -2; i <= 2; i++)
    r.panel(grid, mx, cy + i * 0.041, 0.355, 0.0012, face + 0.0007, { m: 'glow' });
  const pts = [
      [-0.165, -0.001],
      [-0.135, -0.001],
      [-0.121, 0.008],
      [-0.105, -0.001],
      [-0.072, -0.001],
      [-0.065, -0.012],
      [-0.054, 0.047],
      [-0.044, -0.032],
      [-0.034, 0],
      [-0.005, 0.001],
      [0.009, 0.009],
      [0.022, 0.012],
      [0.044, 0.001],
      [0.08, 0],
      [0.107, 0],
      [0.128, 0.009],
      [0.141, 0],
      [0.167, 0],
    ],
    trace = dye('litglass', '#9adeac', 'raw', 1.35);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy),
      nx = (-dy / l) * 0.0026,
      ny = (dx / l) * 0.0026;
    r.wall(
      trace,
      [
        [mx + a[0] - nx, cy + a[1] - ny],
        [mx + b[0] - nx, cy + b[1] - ny],
        [mx + b[0] + nx, cy + b[1] + ny],
        [mx + a[0] + nx, cy + a[1] + ny],
      ],
      face + 0.0014,
      { m: 'glow:pulse' },
    );
  }
  etch(r, copy('instruments.recoveryVital'), mx, cy + 0.068, face + 0.002, 0.014, trace, { m: 'glow' });
  etch(r, copy('instruments.recoveryTitle'), mx, y + 0.388, face + 0.002, 0.015, graphite());
  for (let i = 0; i < 3; i++) {
    r.puck(black, mx - 0.108 + i * 0.095, y + 0.216, z + 0.124, 0.031, 0.013, {
      seg: 12,
      r: 0.002,
    });
    r.puck(
      dye('polymer', i === 2 ? '#9a4139' : '#7c847c'),
      mx - 0.108 + i * 0.095,
      y + 0.228,
      z + 0.124,
      0.024,
      0.01,
      { seg: 12, r: 0.002 },
    );
  }
  for (let i = 0; i < 9; i++)
    r.panel(black, x + 0.38 + i * 0.032, y + 0.106, 0.013, 0.048, z + 0.362);
  etch(
    r,
    copy('instruments.recoveryModel', { region: term('kanto').toUpperCase() }),
    x - 0.36,
    y + 0.085,
    z + 0.363,
    0.028,
    black,
  );
  for (const dx of [-0.74, 0.74])
    r.cyl(metal, x + dx, y + 0.109, z + 0.358, 0.012, 0.008, { ...front, seg: 8 });
  r.pipe(
    black,
    [
      [x - 0.694, y + 0.111, z - 0.312],
      [x - 0.817, y + 0.092, z - 0.335],
      [x - 0.89, y + 0.021, z - 0.432],
      [x - 1.02, y + 0.014, z - 0.53],
    ],
    0.015,
    { seg: 8, steps: 12 },
  );
}
