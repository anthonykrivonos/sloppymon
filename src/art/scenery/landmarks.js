import * as THREE from 'three';
import { stock } from './stock.js';
import { plaque, titleOf } from './lettering.js';
import { placeName } from '../../locales/names/index.js';
import {
  PI,
  TAU,
  group,
  mesh,
  cache,
  tint,
  box,
  cyl,
  ball,
  beam,
  spar,
  face,
  faces,
  block,
  posts,
  steps,
  pane,
  door,
  roof,
  hip,
  vault,
  icon,
  disc,
  ring,
  fieldBall,
  lit,
  lights,
  emblem,
  lantern,
  pennant,
  cream,
  white,
  ink,
  timber,
  brass,
} from './kit.js';
import {
  arch,
  column,
  dome,
  louver,
  ribs,
  portico,
  awning,
  clock,
  chimney,
} from './architecture.js';
import { flowerBox, shrub, blade, bloom } from './plants.js';

function floor(g, w, d, y, c, lip = 0.18, h = 0.17) {
  box(g, c, 0, y, 0, w + lip, h, d + lip);
}
function stonePiers(g, w, d, h, c) {
  posts(g, w, d, 0.36, h - 0.38, c, 0.38);
  for (const s of [-1, 1])
    for (const k of [-1, 1])
      for (let j = 0; j < 3; j++)
        box(
          g,
          tint(c, cream, 0.12),
          s * (w * 0.5 - 0.046),
          0.69 + j * 0.64,
          k * (d * 0.5 - 0.046),
          0.52,
          0.26,
          0.51,
        );
}
function octFaces(g, n, rx, rz, offset = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    let a = ((i + 0.5) / n) * TAU + offset,
      X = Math.sin(a),
      Z = Math.cos(a),
      ang = Math.atan2(X / rx, Z / rz);
    out.push(group(g, X * rx * Math.cos(PI / n), 0, Z * rz * Math.cos(PI / n), ang));
  }
  return out;
}
function spire(g, x, z, y, r, h, stone, roofC, n = 8) {
  cyl(g, stone, x, y + 0.04, z, r * 1.1, 0.18, n);
  cyl(g, roofC, x, y + h * 0.5 + 0.12, z, r * 1.18, h, n, 0.035, 1);
  cyl(g, brass, x, y + h + 0.15, z, 0.064, 0.3, n);
  ball(g, brass, x, y + h + 0.32, z, 0.093);
}
function memorial(g, o) {
  const w = 8.87,
    d = 6.67,
    h = 3.91,
    col = o.override ? o.roof : '#8f7fd6',
    trim = '#7b72a8',
    base = '#b3adc4',
    stone = '#f1ecf5';
  block(g, w, d, h, stock('stone', stone), trim, base);
  stonePiers(g, w, d, h, base);
  const [f, r, b, l] = faces(g, w, d);
  for (const ff of [f, b]) {
    for (const x of [-3.02, 3.02]) arch(ff, x, 1.21, 1.12, 1.97, { frame: base, sash: stone });
  }
  for (const ff of [r, l])
    for (const x of [-1.68, 1.68]) arch(ff, x, 1.23, 1.05, 1.91, { frame: base, sash: stone });
  arch(f, 0, 0.26, 2.1, 2.81, { frame: trim, fill: '#837782', sash: '#d1bcad', door: true });
  steps(f, 0, 2.5, '#aba69c', 3, 0.28);
  box(f, trim, 0, 3.15, 0.27, 3.12, 0.2, 0.58);
  for (const s of [-1, 1]) {
    column(f, s * 1.25, 0.26, 0.22, 2.88, 0.13, base, stone);
    lantern(f, s * 1.86, 2.19, 0.11, 0.92);
    cyl(f, base, s * 2.61, 0.33, 0.44, 0.31, 0.63, 8, 0.81, 1);
    cyl(f, stone, s * 2.61, 0.65, 0.44, 0.3, 0.11, 8);
    bloom(f, '#d1acc5', s * 2.61, 0.81, 0.44, 0.21, 1, 0.28);
  }
  hip(g, 0, h - 0.02, 0, 9.47, 7.3, 1.13, col, true, 0.54);
  const t = group(g, 0, 0, -0.11),
    n = 8;
  // Seven floors of graves: the tower stands well above every roof in Lavender.
  t.scale.y = 1.28;
  t.position.y = -1.2;
  cyl(t, '#e6e1ee', 0, 6.2, 0, 2.7, 3.81, n, 1, 1, 2.33);
  cyl(t, trim, 0, 4.96, 0, 2.81, 0.24, n, 1, 1, 2.42);
  cyl(t, '#d9ccb7', 0, 5.2, 0, 2.77, 0.12, n, 1, 1, 2.4);
  const a = octFaces(t, n, 2.7, 2.33);
  for (let i = 0; i < n; i++) arch(a[i], 0, 5.84, 0.92, 1.9, { frame: trim, sash: '#c6bbaa' });
  cyl(t, trim, 0, 8.13, 0, 3.05, 0.24, n, 1, 1, 2.68);
  cyl(t, col, 0, 8.48, 0, 3.11, 0.54, n, 0.87, 1, 2.76);
  cyl(t, '#ada4ab', 0, 8.79, 0, 2.72, 0.13, n, 1, 1, 2.41);
  // Open bell lantern: one visible bell and a ring of posts, not an opaque block.
  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8;
    cyl(t, trim, Math.sin(a) * 1.51, 9.78, Math.cos(a) * 1.34, 0.117, 2.04, 6);
  }
  cyl(t, '#ad9666', 0, 9.82, 0, 0.54, 0.91, 12, 0.5, 1);
  cyl(t, '#ccb27c', 0, 9.35, 0, 0.61, 0.15, 12);
  ball(t, '#796e59', 0, 9.19, 0, 0.14);
  cyl(t, timber, 0, 10.43, 0, 0.08, 0.53, 8);
  cyl(t, trim, 0, 10.8, 0, 1.96, 0.21, 8, 1, 1, 1.72);
  spire(t, 0, 0, 10.86, 1.81, 2.02, trim, col);
  cyl(t, brass, 0, 13.13, 0, 0.075, 0.38, 8);
  ring(t, brass, 0, 13.36, 0, 0.215, 0.13);
}
function deco(g, o) {
  const w = 9.74,
    d = 7.22,
    wall = '#f4f6f8',
    trim = '#9aa6b4',
    jade = o.override ? o.roof : '#3f9fd0',
    dark = '#3a6f9c';
  block(g, w, d, 4.38, wall, trim, '#b5bcc4');
  let [f, r, b, l] = faces(g, w, d);
  for (const ff of [f, b]) for (const x of [-3.48, 3.48]) ribs(ff, x, 2.38, 2.22, 1.8, dark, 3);
  for (const ff of [r, l]) for (const x of [-1.78, 1.78]) ribs(ff, x, 2.36, 2.04, 1.72, dark, 3);
  door(f, 0, 2.03, 2.69, { frame: dark, wood: jade, sash: cream, glazed: true, double: true });
  steps(f, 0, 2.45, '#cfd4d9', 3, 0.25);
  portico(f, 0, 3.94, 3.27, 0.71, jade, trim);
  door(b, 0, 1.23, 2.12, { frame: trim, wood: '#929787' });
  steps(b, 0, 1.45, '#ada68d', 1, 0.27);
  floor(g, w, d, 3.8, brass, 0.19, 0.11);
  floor(g, w, d, 4.39, jade, 0.39, 0.28);
  floor(g, w, d, 4.61, '#b6b09a', 0.2, 0.19);
  const levels = [
    [7.87, 5.9, 4.55, 4.82],
    [5.56, 3.96, 9.35, 3.84],
    [3.17, 2.57, 13.15, 2.19],
  ];
  for (let j = 0; j < levels.length; j++) {
    const [W, D, y, H] = levels[j],
      a = group(g, 0, y, -0.18);
    box(a, stock('plaster', wall), 0, H * 0.5, 0, W, H, D);
    posts(a, W, D, 0.08, H - 0.1, '#bcad8c', 0.23);
    const ff = faces(a, W, D);
    for (let i = 0; i < 4; i++) {
      const wid = i % 2 ? D : W,
        n = j === 0 ? (i % 2 ? 4 : 6) : j === 1 ? (i % 2 ? 3 : 4) : i % 2 ? 2 : 3;
      for (let k = 0; k < n; k++) {
        const X = ((k - (n - 1) * 0.5) * wid) / (n + 0.35);
        box(ff[i], dark, X, H * 0.52, 0.056, (wid / (n + 1)) * 0.59, H * 0.82, 0.12);
        // Office windows: two in three are lit after dark.
        const pane = box(
          ff[i],
          stock('glass', (k + j) % 3 === 1 ? '#7cc8ea' : '#5fb6e2'),
          X,
          H * 0.52,
          0.126,
          (wid / (n + 1)) * 0.42,
          H * 0.78,
          0.047,
        );
        if ((k + j + i) % 3) lit(pane, 0.9);
        for (let m = 1; m <= (j === 2 ? 1 : 2); m++)
          box(
            ff[i],
            brass,
            X,
            H * (0.18 + m * (j === 2 ? 0.35 : 0.22)),
            0.159,
            (wid / (n + 1)) * 0.59,
            0.059,
            0.048,
          );
      }
    }
    floor(a, W, D, H - 0.14, brass, 0.14, 0.105);
    floor(a, W, D, H + 0.02, jade, 0.28, 0.2);
    floor(a, W, D, H + 0.16, '#c2b59a', 0.12, 0.1);
  }
  const badge = group(f, 0, 0, 0.35);
  disc(badge, jade, 0, 3.96, 0.14, 0.57, 0.14, 8);
  icon(badge, 'wing', cream, -0.04, 3.97, 0.23, 0.79);
  const mast = group(g, 0, 15.48, -0.18);
  cyl(mast, jade, 0, 0.25, 0, 0.87, 0.55, 8, 0.53, 1);
  cyl(mast, brass, 0, 1.01, 0, 0.074, 1.19, 8, 0.5, 1);
  ball(mast, cream, 0, 1.62, 0, 0.12);
}
function department(g, o) {
  const w = 9.55,
    d = 7.16,
    h = 9.05,
    wall = '#fff5de',
    base = '#c4b7a6',
    c = o.override ? o.roof : '#3d8fdc',
    trim = '#3f78b0';
  block(g, w, d, h, wall, trim, base);
  const [f, r, b, l] = faces(g, w, d);
  for (const [i, ff] of [f, r, b, l].entries()) {
    const W = i % 2 ? d : w;
    for (const y of [4.78, 7.29]) {
      ribs(ff, 0, y, W - 0.86, 1.27, trim, i % 2 ? 6 : 8);
      box(ff, '#c0a68e', 0, y - 0.8, 0.1, W - 0.41, 0.17, 0.24);
      box(ff, cream, 0, y + 0.81, 0.06, W - 0.45, 0.11, 0.16);
    }
    if (i % 2 === 1) for (const x of [-1.65, 1.65]) ribs(ff, x, 2.06, 2.24, 1.42, trim, 3);
  }
  floor(g, w, d, 3.59, base, 0.29, 0.22);
  floor(g, w, d, 6.1, '#caba95', 0.28, 0.19);
  floor(g, w, d, 8.75, c, 0.41, 0.22);
  floor(g, w, d, 9.02, cream, 0.51, 0.21);
  door(f, 0, 1.97, 2.59, { frame: trim, wood: c, glazed: true, double: true });
  steps(f, 0, 2.27, '#baac8f', 2, 0.27);
  for (const s of [-1, 1]) ribs(f, s * 3.24, 1.96, 2.27, 1.62, trim, 2);
  awning(f, 0, 3.18, w - 0.39, 0.79, c, '#f1d7a5', 11);
  const sign = group(f, 0, 0, 0.19);
  emblem(sign, 'bag', 0, 3.75, 0.47, '#ad7884', cream);
  door(b, 2.8, 1.36, 2.37, { frame: trim, wood: '#a39880' });
  louver(b, -1.52, 1.61, 2.35, 1.08, trim, 5);
  for (const x of [-3.22, 3.22]) {
    box(g, base, x, 9.26, -1.25, 1.85, 0.47, 0.97);
    shrub(g, x, 9.51, -1.24, 1.01, 0.85, 3);
  }
  // Rooftop café: a scalloped sunshade rises above the open terrace.
  const cafe = group(g, 1.39, 9.15, 1.47);
  cyl(cafe, timber, 0, 0.83, 0, 0.066, 1.66, 7);
  const shade = cyl(cafe, stock('cloth', '#c9878b'), 0, 1.83, 0, 1.34, 0.76, 8, 0.1, 1);
  shade.rotation.y = PI / 8;
  cyl(cafe, '#e7c599', 0, 1.47, 0, 1.35, 0.13, 8).rotation.y = PI / 8;
  ball(cafe, brass, 0, 2.22, 0, 0.086);
  cyl(cafe, '#d1b394', 0, 0.61, 0, 0.65, 0.1, 10);
  for (const X of [-1.31, 1.31]) {
    box(cafe, c, X, 0.47, 0, 0.54, 0.14, 0.61);
    box(cafe, base, X, 0.23, 0, 0.19, 0.45, 0.27);
  }
  for (const z of [-d * 0.5 + 0.12, d * 0.5 - 0.12]) {
    box(g, trim, 0, 9.66, z, w - 0.23, 0.093, 0.09);
    for (let i = 0; i < 6; i++)
      box(g, trim, ((i - 2.5) * (w - 0.5)) / 5, 9.4, z, 0.064, 0.6, 0.071);
  }
}
function museum(g, o) {
  const w = 9.87,
    d = 6.82,
    h = 4.75,
    c = o.override ? o.roof : '#7f8fae',
    stone = '#f5f1e6',
    trim = '#b3b3a6';
  block(g, w, d, h, stock('stone', stone), trim, '#c2beb0');
  const [f, r, b, l] = faces(g, w, d);
  stonePiers(g, w, d, h, trim);
  roof(g, 0, h, 0, w + 0.53, d + 0.5, 1.38, c, { tiles: false, wall: stone, timberColor: trim });
  for (const ff of [r, l])
    for (const x of [-1.73, 1.73]) arch(ff, x, 1.22, 1.41, 2.34, { frame: trim, sash: stone });
  for (const x of [-3.03, 0, 3.03]) arch(b, x, 1.33, 1.54, 2.25, { frame: trim, sash: stone });
  for (const s of [-1, 1]) arch(f, s * 3.73, 1.34, 1.3, 2.39, { frame: trim, sash: stone });
  arch(f, 0, 0.29, 2.17, 2.75, { door: true, frame: '#8a8874', fill: '#989577', sash: cream });
  steps(f, 0, 5.59, '#b6b09b', 3, 0.25);
  for (const x of [-2.62, -1.82, 1.82, 2.62])
    column(f, x, 0.61, 0.33, 3.94, 0.201, stone, '#c6bda1');
  box(f, trim, 0, 4.22, 0.36, 5.92, 0.24, 0.98);
  plaque(f, titleOf(o) || placeName('Museum of Science'), 0, 4.21, 0.864, 5.47, 0.31, '#4a4e46');
  const over = 1.71;
  roof(f, 0, 4.4, 0.11, over, 6.03, 1.2, c, {
    yaw: PI / 2,
    wall: stone,
    tiles: false,
    timberColor: '#a3a08a',
  });
  const fossil = group(f, 0, 0, 0.75);
  disc(fossil, trim, 0, 4.8, 0.08, 0.41, 0.08, 16);
  disc(fossil, '#d4b78b', 0, 4.8, 0.141, 0.34, 0.06, 16);
  let prev = null;
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * PI * 3.35,
      R = 0.292 * (1 - i / 19),
      p = [Math.cos(a) * R, 4.8 + Math.sin(a) * R, 0.186];
    if (prev) beam(fossil, '#8f775d', prev, p, 0.027, 1, 4);
    prev = p;
  }
  const sky = group(g, 0.84, h + 1.3, -0.19);
  box(sky, trim, 0, 0, 0, 3.66, 0.18, 1.32);
  vault(sky, 0, 0.08, 0, 3.58, 1.26, 0.54, '#a2bcb0', 4, trim);
}
function mansion(g, o) {
  const w = 8.7,
    d = 6.31,
    h = 5.03,
    col = o.override ? o.roof : '#a8524a',
    wall = '#ece3d6',
    trim = '#9a8a80',
    wood = '#6f5a52';
  block(g, w, d, h, stock('brick', wall), wood, '#b3a89c');
  stonePiers(g, w, d, h, trim);
  const [f, r, b, l] = faces(g, w, d);
  for (const ff of [r, l])
    for (const x of [-1.53, 1.53]) {
      pane(ff, x, 1.88, 0.87, 1.21, { frame: wood, sash: '#c8bba2', shutters: trim });
      arch(ff, x, 3.09, 1.02, 1.43, { frame: wood, sash: '#bfb6a2' });
    }
  for (const x of [-2.72, 0.14, 2.85]) {
    arch(b, x, 3.02, 1.09, 1.52, { frame: wood, sash: '#c6bba2' });
    pane(b, x, 1.57, 0.93, 1.05, { frame: wood, sash: '#c3b59d' });
  }
  hip(g, 0, h - 0.02, 0, 9.32, 6.98, 1.86, col, false, 0.68);
  box(g, tint(col, wood, 0.26), 0, h + 1.85, 0, 6.4, 0.15, 4.79);
  chimney(g, 2.87, 7.48, -2.01, { w: 0.69, d: 0.55, h: 1.94, brick: '#a17e69', pipes: true });
  arch(f, 0.5, 0.26, 1.66, 2.44, { frame: wood, fill: '#8c7a69', sash: '#c2ae92', door: true });
  steps(f, 0.5, 2.0, '#ac9e8a', 2, 0.3);
  arch(f, 2.75, 1.12, 1.0, 1.57, { frame: wood, sash: '#bcad97' });
  arch(f, 0.54, 3.32, 1.32, 1.38, { frame: trim, sash: '#c9baa2' });
  arch(f, 2.76, 3.32, 0.95, 1.38, { frame: trim, sash: '#c9baa2' });
  box(f, trim, 1.18, 2.95, 0.33, 4.6, 0.22, 0.88);
  for (const x of [-0.8, 3.12]) column(f, x, 0.58, 0.21, 2.65, 0.14, wood, trim);
  for (let i = 0; i < 8; i++) box(f, wood, 1.18 + (i - 3.5) * 0.5, 3.36, 0.7, 0.069, 0.66, 0.078);
  box(f, wood, 1.18, 3.75, 0.68, 4.47, 0.093, 0.12);
  const t = group(g, -3.23, 0, 2.09),
    n = 8,
    R = 1.36;
  cyl(t, trim, 0, 0.18, 0, R + 0.15, 0.36, n);
  cyl(t, wall, 0, 3.47, 0, R, 6.32, n);
  cyl(t, '#a49788', 0, 3.09, 0, R + 0.09, 0.19, n);
  cyl(t, trim, 0, 6.57, 0, R + 0.15, 0.22, n);
  const ff = octFaces(t, n, R, R);
  for (let i = 0; i < n; i++) {
    arch(ff[i], 0, 4.58, 0.64, 1.31, { frame: trim, sash: '#cabca3' });
    if (i % 2 === 0)
      pane(ff[i], 0, 1.89, 0.51, 1.09, {
        frame: trim,
        sash: '#c8baa1',
        divide: false,
        ledge: false,
      });
  }
  spire(t, 0, 0, 6.68, 1.52, 2.66, trim, col);
}
function lodge(g, o) {
  const w = 8.44,
    d = 6.44,
    h = 3.72,
    c = o.override ? o.roof : '#5aae4f',
    trim = '#8a5733';
  block(g, w, d, h, stock('wood', '#f6e3b8', { flow: [1, 0, 0] }), trim, '#c2ae94');
  posts(g, w, d, 0.29, h - 0.22, trim, 0.23);
  const [f, r, b, l] = faces(g, w, d);
  hip(g, 0, h, 0, w + 0.72, d + 0.67, 1.87, c, false, 0.27);
  for (const ff of [r, l])
    for (const x of [-1.55, 1.51])
      pane(ff, x, 2.14, 1.12, 1.14, { frame: trim, sash: cream, shutters: '#5aae4f' });
  for (const x of [-2.64, 0, 2.64]) pane(b, x, 2.23, 1.12, 1.1, { frame: trim, sash: cream });
  door(f, 0, 1.68, 2.41, { frame: trim, wood: '#859175', sash: cream, double: true });
  steps(f, 0, 2.2, '#ad9c7f', 2, 0.3);
  for (const s of [-1, 1]) {
    pane(f, s * 2.97, 1.95, 1.06, 1.1, { frame: trim, sash: cream });
    cyl(f, trim, s * 1.67, 1.75, 0.67, 0.15, 3.5, 8);
    spar(f, trim, [s * 1.68, 2.71, 0.66], [s * 1.1, 3.39, 0.66], 0.13);
  }
  box(f, trim, 0, 3.45, 0.43, 4.15, 0.23, 1.05);
  hip(f, 0, 3.54, 0.38, 4.52, 1.47, 0.66, c, true, 0.4);
  emblem(group(f, 0, 0, 0.4), 'leaf', 0, 4.11, 0.46, '#657d65', cream);
  const a = group(g, -2.42, h + 1.05, -1.22);
  box(a, '#b49c79', 0, 0.44, 0, 1.72, 0.92, 1.69);
  box(a, trim, 0, 0.94, 0, 1.96, 0.16, 1.9);
  for (const x of [-0.65, 0.65])
    for (const z of [-0.62, 0.62]) box(a, trim, x, 1.64, z, 0.11, 1.37, 0.11);
  hip(a, 0, 2.28, 0, 2.3, 2.22, 0.81, c, true, 0.18);
  cyl(a, brass, 0, 3.19, 0, 0.067, 0.28, 8);
}
function dojo(g, o) {
  const w = 9.18,
    d = 6.96,
    h = 3.43,
    c = o.override ? o.roof : '#4f6f96',
    wall = '#fff4d8',
    trim = '#8a5733';
  block(g, w, d, h, wall, trim, trim);
  posts(g, w, d, 0.27, h - 0.2, trim, 0.21);
  const ff = faces(g, w, d),
    f = ff[0];
  for (let i = 0; i < 4; i++) {
    const W = i % 2 ? d : w;
    for (const s of [-1, 1]) {
      const x = s * W * 0.318;
      box(ff[i], trim, x, 1.9, 0.064, 1.68, 1.63, 0.15);
      box(ff[i], stock('cloth', '#e2d9b9', { thin: 0.84 }), x, 1.9, 0.16, 1.52, 1.46, 0.065);
      for (let k = 0; k < 3; k++)
        box(ff[i], trim, x + (k - 1) * 0.44, 1.9, 0.209, 0.055, 1.47, 0.047);
      for (const y of [1.64, 2.14]) box(ff[i], trim, x, y, 0.21, 1.52, 0.055, 0.05);
    }
  }
  hip(g, 0, h, 0, w + 0.74, d + 0.76, 1.57, c, true, 0.31);
  box(g, trim, 0, h + 1.61, 0, 2.94, 0.19, 2.17);
  roof(g, 0, h + 1.7, 0, 3.4, 2.49, 0.63, c, { tiles: true, cols: 4, rows: 2, wall: wall });
  door(f, 0, 1.86, 2.35, { frame: trim, wood: '#ae9675', sash: cream, double: true });
  steps(f, 0, 2.31, '#b6a382', 2, 0.3);
  portico(f, 0, 3.34, 2.93, 0.71, c, trim, true);
  pennant(f, -1.98, 2.22, 0.19, 0.51, 1.45, '#b97262', cream);
  pennant(f, 1.98, 2.22, 0.19, 0.51, 1.45, '#b97262', cream);
}
function station(g, o) {
  const w = 9.4,
    d = 6.75,
    h = 4.1,
    c = o.override ? o.roof : '#3fa3bd',
    trim = '#4a7f8f',
    wall = '#fff3d6';
  block(g, w, d, h, wall, trim, '#c4b8a4');
  const ff = faces(g, w, d),
    f = ff[0];
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      arch(ff[i], s * (i % 2 ? 1.68 : 3.12), 1.13, 1.42, 2.1, {
        frame: trim,
        sash: cream,
      });
  roof(g, 0, h, 0, w + 0.63, d + 0.62, 1.71, c, { cols: 10, rows: 4, wall });
  door(f, 0, 1.92, 2.48, { frame: trim, wood: c, sash: cream, double: true, glazed: true });
  steps(f, 0, 2.38, '#b1a78e', 2, 0.28);
  portico(f, 0, 3.45, 2.98, 0.68, c, trim);
  const t = group(g, 2.84, 0, -0.9);
  box(t, wall, 0, 4.94, 0, 2.12, 3.02, 2.03);
  posts(t, 2.12, 2.03, 4.06, 2.39, trim, 0.15);
  for (const fa of faces(t, 2.12, 2.03)) clock(fa, 0, 5.78, 0.065, 0.48);
  floor(t, 2.12, 2.03, 6.49, trim, 0.21, 0.16);
  hip(t, 0, 6.55, 0, 2.55, 2.47, 1.16, c, true, 0.12);
  cyl(t, brass, 0, 7.85, 0, 0.085, 0.34, 7);
}
function victory(g, o) {
  const w = 10.67,
    d = 7.05,
    h = 4.72,
    c = o.override ? o.roof : '#d9463c',
    stone = '#f7f4ea',
    base = '#aab0bc',
    dark = '#4a5c96';
  block(g, w, d, h, stock('stone', stone), base, '#b9bcc0');
  const [f, r, b, l] = faces(g, w, d);
  floor(g, w, d, h + 0.04, base, 0.27, 0.22);
  hip(g, 0, h + 0.13, -0.09, w + 0.57, d + 0.53, 1.73, c, false, 0.47);
  for (const ff of [r, l, b])
    for (const x of [-1.85, 1.85]) arch(ff, x, 1.32, 1.12, 2.44, { frame: base, sash: stone });
  // Three-quarter-view composition: ramparts at front, higher keep and two spires behind.
  for (const s of [-1, 1]) {
    const t = group(g, s * 4.44, 0, 1.05),
      R = 1.49,
      H = 6.16,
      n = 8;
    cyl(t, base, 0, 0.25, 0, R + 0.14, 0.5, n);
    cyl(t, stone, 0, H * 0.5 + 0.13, 0, R, H - 0.25, n);
    for (const Y of [1.04, 4.12, H - 0.16]) cyl(t, base, 0, Y, 0, R + 0.09, 0.19, n);
    const faces = octFaces(t, n, R, R);
    for (let i = 0; i < n; i++)
      arch(faces[i], 0, 4.53, 0.47, 1.08, { frame: base, fill: dark, sash: '#b8baa9' });
    spire(t, 0, 0, H, R + 0.08, 2.25, base, c);
    const banner = group(g, s * 2.45, 0, d * 0.5 + 0.04);
    pennant(banner, 0, 3.19, 0.17, 0.81, 1.95, c, '#ebca79');
    column(f, s * 1.84, 0.48, 0.25, 3.54, 0.24, stone, base);
  }
  arch(f, 0, 0.28, 2.33, 3.16, { frame: dark, fill: '#7b8387', sash: '#d5c797', door: true });
  steps(f, 0, 3.25, '#aeafa0', 3, 0.31);
  box(f, base, 0, 3.92, 0.29, 4.56, 0.36, 0.78);
  plaque(f, titleOf(o) || placeName('Indigo League'), 0, 3.92, 0.699, 3.95, 0.33, '#344456');
  roof(f, 0, 4.12, 0.26, 1.61, 4.82, 1.04, c, {
    yaw: PI / 2,
    tiles: false,
    wall: stone,
    timberColor: base,
  });
  const badge = group(f, 0, 0, 0.84);
  fieldBall(badge, 0, 4.45, 0.08, 0.5);
  const keep = group(g, 0, 0, -1.88);
  box(keep, stone, 0, 5.85, 0, 5.23, 4.53, 3.12);
  floor(keep, 5.23, 3.12, 7.79, brass, 0.13, 0.1);
  floor(keep, 5.23, 3.12, 8.14, base, 0.32, 0.2);
  for (const ff of faces(keep, 5.23, 3.12))
    for (const x of [-0.83, 0.83])
      arch(ff, x, 6.16, 0.62, 1.27, { frame: base, fill: dark, sash: stone });
  hip(keep, 0, 8.25, 0, 5.69, 3.52, 1.95, c, false, 0.27);
  cyl(keep, brass, 0, 10.63, 0, 0.066, 1.17, 8);
  pennant(keep, 0.47, 10.84, 0, 0.91, 0.48, '#b39167', cream);
  for (const s of [-1, 1]) {
    const t = group(g, s * 3.95, 0, -2.35);
    cyl(t, stone, 0, 5.74, 0, 0.91, 2.82, 8);
    cyl(t, base, 0, 7.18, 0, 1.04, 0.22, 8);
    spire(t, 0, 0, 7.25, 0.99, 1.99, base, c);
  }
}
const landmarkBuilders = {
  tower: memorial,
  silph: deco,
  department,
  museum,
  mansion,
  gate: lodge,
  dojo,
  station,
  league: victory,
};
export function landmark(g, kind, o) {
  // Nobody has lit a lamp in the burned mansion for years.
  lights.on = kind !== 'mansion';
  try {
    landmarkBuilders[kind](g, o);
  } finally {
    lights.on = true;
  }
}
