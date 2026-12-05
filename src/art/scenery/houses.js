import * as THREE from 'three';
import { stock } from './stock.js';
import { plaque, letters, titleOf } from './lettering.js';
import { placeName } from '../../locales/names/index.js';
import { copy } from '../../locales/ui/index.js';
import {
  PI,
  TAU,
  group,
  mesh,
  box,
  cyl,
  ball,
  beam,
  spar,
  face,
  faces,
  block,
  slab,
  lit,
  litFrom,
  posts,
  steps,
  pane,
  door,
  roof,
  vault,
  hip,
  disc,
  ring,
  icon,
  fieldBall,
  emblem,
  lantern,
  cream,
  white,
  ink,
  timber,
  brass,
  tint,
} from './kit.js';
import {
  column,
  chimney,
  arch,
  dome,
  awning,
  portico,
  louver,
  ribs,
  clock,
} from './architecture.js';
import { flowerBox, posy } from './plants.js';

const CENTER_RED = '#b64337',
  MART_BLUE = '#3f76a1';

export function gableEnds(g, w, d, h, rise, paint, trim, framed) {
  for (const [x, yaw] of [
    [w * 0.5, PI * 0.5],
    [-w * 0.5, -PI * 0.5],
  ]) {
    const f = group(g, x, h, 0, yaw);
    box(f, trim, 0, 0.04, 0.03, d - 0.08, 0.13, 0.18);
    box(f, trim, 0, rise * 0.46, 0.06, 0.12, rise * 0.93, 0.15);
    if (framed) {
      for (const a of [-1, 1])
        spar(f, trim, [a * d * 0.36, 0.055, 0.05], [a * d * 0.08, rise * 0.62, 0.05], 0.083, 0.1);
    } else louver(f, 0, 0.36, 0.55, 0.36, paint, 3);
  }
}
export function dormer(g, x, y, z, col, trim) {
  const a = group(g, x, y, z),
    w = 1.53,
    d = 1.44,
    h = 0.92;
  box(a, stock('plaster', '#ddd4c2'), 0, h * 0.5, 0, w, h, d);
  const f = face(a, w, d, 0);
  pane(f, 0, 0.54, 0.58, 0.52, { frame: trim, sash: cream, ledge: false });
  roof(a, 0, h + 0.02, 0, d + 0.23, w + 0.32, 0.67, col, {
    yaw: PI / 2,
    cols: 2,
    rows: 2,
    wall: '#fff6e0',
    timberColor: trim,
  });
  box(f, trim, 0, 0.07, 0.04, w + 0.13, 0.13, 0.17);
}
function planter(f, x, v, y = 0.27) {
  cyl(f, '#c8674a', x, y, 0.38, 0.265, 0.49, 10, 1, 0.66);
  cyl(f, '#e59a70', x, y + 0.21, 0.38, 0.29, 0.095, 10);
  posy(f, x, y + 0.24, 0.38, 0.5, v, 1.6);
}
export function cottage(g, kind, o) {
  const w = 6.38,
    d = 5.14,
    h = 3.49,
    rise = 1.91,
    col = kind === 'rival' && !o.override ? tint(o.roof, '#bb7355', 0.37) : o.roof;
  const blue = kind === 'rival',
    trim = tint(timber, o.accent, 0.13),
    sash = blue ? '#3f8fd0' : o.accent;
  const boards = kind === 'rival' || (kind === 'cottage' && o.v % 3 === 1);
  block(
    g,
    w,
    d,
    h,
    boards ? stock('wood', o.wall, { flow: 'siding', size: 0.16 }) : o.wall,
    trim,
    '#c4b6a2',
  );
  posts(g, w, d, 0.37, h - 0.37, trim, 0.19);
  const [f, right, back, left] = faces(g, w, d);
  for (const [i, fa] of [f, right, back, left].entries()) {
    const wid = i % 2 ? d : w;
    box(fa, tint(o.wall, timber, 0.34), 0, 0.81, 0.022, wid, 0.088, 0.105);
    box(fa, tint(o.wall, white, 0.35), 0, 0.71, 0.021, wid, 0.065, 0.096);
    box(fa, cream, 0, h - 0.29, 0.057, wid, 0.13, 0.15);
  }
  const dx = blue ? -1.19 : 1.15,
    wx = blue ? 1.53 : -1.36;
  door(f, dx, 1.14, 2.23, { wood: blue ? '#2f7fc4' : '#b5683a', frame: trim, sash: white });
  steps(f, dx, 1.72, '#d6ccba', 2, 0.305);
  const canopy = group(f, dx, 2.7, 0.32);
  roof(canopy, 0, 0, 0, 1.11, 2.01, 0.39, col, {
    yaw: PI / 2,
    cols: 2,
    rows: 2,
    wall: '#fff6e0',
    timberColor: trim,
  });
  for (const s of [-1, 1])
    spar(f, trim, [dx + s * 0.7, 2.24, 0.08], [dx + s * 0.7, 2.66, 0.69], 0.105);
  pane(f, wx, 1.98, 1.42, 1.11, { frame: trim, sash: cream, shutters: sash });
  flowerBox(f, wx, 1.17, 1.75, '#ac7354', o.v);
  lantern(f, dx + (blue ? -0.84 : 0.83), 2.04, 0.065, 0.84);
  for (const fa of [right, left]) {
    pane(fa, 0, 1.92, 1.09, 1.09, { frame: trim, sash: cream, shutters: sash });
    box(fa, trim, -d * 0.3, 2.1, 0.041, 0.095, 2.24, 0.1);
  }
  door(back, 1.72, 0.85, 1.9, { wood: '#9d8264', frame: trim, sash: cream });
  steps(back, 1.72, 1.07, '#d6ccba', 1, 0.24);
  pane(back, -0.95, 1.96, 1.54, 1.0, { frame: trim, sash: cream, shutters: sash });
  const gutter = group(back, -2.7, 0, 0.08);
  cyl(gutter, '#77847d', 0, 1.78, 0, 0.065, 2.95, 6);
  beam(gutter, '#77847d', [0, 3.21, 0], [-0.13, 3.42, 0.04], 0.067, 1, 6);
  roof(g, 0, h, 0, 7.04, 5.76, rise, col, { wall: o.wall, timberColor: trim, cols: 8, rows: 4 });
  gableEnds(g, w, d, h, rise, sash, trim, true);
  if (kind !== 'cottage' || o.v % 3 !== 2)
    dormer(
      g,
      blue ? 1.42 : kind === 'cottage' && o.v % 2 ? 1.38 : -1.38,
      h + 0.34,
      1.69,
      col,
      trim,
    );
  chimney(g, blue ? -2.03 : 2.08, 6.17, -0.93, {
    brick: blue ? '#a66e60' : '#b06e51',
    cap: '#d8b98e',
    h: 1.92,
    pipes: kind === 'home',
  });
  // At night the two houses still read differently: a round medallion versus a trellis.
  if (blue) {
    disc(right, trim, 1.54, 2.49, 0.093, 0.34, 0.12);
    lit(disc(right, stock('glass', '#8fd6f2'), 1.54, 2.49, 0.177, 0.236, 0.055, 12));
  } else {
    for (const z of [-1.32, -0.74]) box(left, '#b1956d', z, 1.4, 0.095, 0.064, 1.81, 0.073);
    for (const y of [0.72, 1.23, 1.75, 2.21])
      box(left, '#b1956d', -1.03, y, 0.105, 0.8, 0.055, 0.075);
    for (let i = 0; i < 4; i++)
      icon(
        left,
        'leaf',
        i % 2 ? '#85a46b' : '#70916b',
        -1.16 + (i % 2) * 0.19,
        0.77 + i * 0.35,
        0.164,
        0.31,
      ).rotation.z = (i % 2 ? 1 : -1) * 0.54;
  }
  const label = o.label.toLowerCase();
  if (label.includes('school') || label.includes('fan club'))
    plaque(f, titleOf(o), wx, 2.91, 0.096, 2.32, 0.34);
  if (label.includes('school')) emblem(f, 'cap', dx, 3.15, 0.25, sash, white);
  else if (label.includes('fan club')) emblem(f, 'heart', dx, 3.16, 0.25, sash, white);
}
export function lab(g, o) {
  const main = group(g, -1.12, 0, 0.09),
    w = 8.5,
    d = 6.64,
    h = 4.07,
    constTrim = '#527f75',
    base = '#b5b3a8';
  block(main, w, d, h, '#dfd9c8', constTrim, base);
  posts(main, w, d, 0.38, h - 0.38, '#e0d4bb', 0.19);
  const [f, ri, ba, le] = faces(main, w, d);
  for (const [i, fa] of [f, ri, ba, le].entries()) {
    box(fa, '#83a699', 0, 0.82, 0.07, i % 2 ? d : w, 0.3, 0.13);
  }
  const roofC = o.override ? o.roof : '#57887f';
  roof(main, 0, h, 0, w + 0.63, d + 0.57, 2.2, roofC, {
    wall: '#fff7e6',
    timberColor: '#3f7f78',
    cols: 10,
    rows: 4,
  });
  gableEnds(main, w, d, h, 2.2, '#4aa6a0', '#3f8f86', true);
  for (const x of [-2.8, 2.68]) {
    pane(f, x, 2.25, 1.63, 1.36, { frame: constTrim, sash: cream });
    box(f, '#fffaf0', x, 1.42, 0.1, 1.99, 0.17, 0.29);
  }
  const entry = 0.73;
  door(f, entry, 1.79, 2.62, { wood: '#3f8f86', sash: cream, glazed: true, double: true });
  steps(f, entry, 2.14, '#d0cdc2', 2, 0.31);
  portico(f, entry, 2.77, 3.15, 0.75, roofC, constTrim, true);
  plaque(f, titleOf(o) || copy('scenery.laboratory'), entry, 3.08, 0.89, 2.63, 0.27, '#334842', 0.35);
  for (const xx of [-2.71, 0, 2.71])
    pane(ba, xx, 2.15, 1.5, 1.28, { frame: constTrim, sash: cream });
  for (const fa of [le, ri])
    for (const xx of [-1.68, 1.59])
      pane(fa, xx, 2.22, 1.12, 1.17, { frame: constTrim, sash: cream });
  lantern(f, entry - 1.21, 2.3, 0.1, 0.85);
  chimney(main, -2.93, 6.78, -1.18, { w: 0.59, h: 1.75, brick: '#c8674a' });
  // The observatory is a separate rotunda, with exterior window bays and a dark shutter slit.
  const a = group(g, 3.7, 0, -1.4),
    r = 2.03,
    n = 12,
    roofY = 4.64;
  cyl(a, base, 0, 0.21, 0, r + 0.09, 0.42, n);
  cyl(a, stock('plaster', '#dfd9c8'), 0, 2.44, 0, r, 4.14, n);
  cyl(a, constTrim, 0, 1.53, 0, r + 0.035, 0.12, n);
  cyl(a, '#e6dcc2', 0, 3.71, 0, r + 0.045, 0.15, n);
  for (let j = 0; j < n; j++) {
    const ang = ((j + 0.5) * TAU) / n,
      rr = r * Math.cos(PI / n),
      ff = group(a, Math.sin(ang) * rr, 0, Math.cos(ang) * rr, ang);
    pane(ff, 0, 2.7, 0.69, 1.28, { frame: constTrim, sash: '#fffaf0', ledge: false });
  }
  cyl(a, '#4f8f8a', 0, 4.35, 0, r + 0.19, 0.26, n);
  cyl(a, '#e6c36a', 0, 4.57, 0, r + 0.12, 0.17, n);
  dome(a, 0, roofY, 0, r + 0.075, 1.9, r + 0.075, '#6a9789', {
    slit: true,
    ribs: true,
    patina: true,
  });
  cyl(a, brass, 0, 6.58, 0, 0.105, 0.2, 8);
  // Oak's brass telescope, visible in profile over the eastern wall.
  const A = [0.96, 5.55, 0.81],
    B = [1.94, 6.33, 1.23];
  beam(a, '#607b75', A, B, 0.19, 1.25, 10);
  beam(a, '#c1a06b', [1.75, 6.18, 1.16], B, 0.25, 0.98, 10);
  beam(a, '#536d73', B, [1.98, 6.36, 1.25], 0.193, 1, 10);
  const gl = group(main, -0.54, h + 1.36, -1.04);
  gl.rotation.x = -0.58;
  box(gl, constTrim, 0, 0, 0, 2.3, 0.16, 1.18);
  for (const s of [-1, 0, 1])
    lit(box(gl, stock('glass', '#8fd6f2'), s * 0.72, 0.093, 0, 0.67, 0.06, 0.98));
}
export function service(g, kind, o) {
  const center = kind === 'center',
    w = center ? 8.38 : 8.35,
    d = 6.38,
    h = center ? 3.58 : 3.88;
  // The two signs every trainer knows: a red roof with a Sloppy Ball, and a blue roof with the
  // ball whose plate is blue.
  const color = o.override ? o.roof : center ? CENTER_RED : MART_BLUE,
    dark = tint(color, ink, 0.45),
    wall = white,
    stone = '#c9c6bd';
  block(g, w, d, h, wall, white, stone);
  const [f, ri, b, le] = faces(g, w, d);
  for (const [i, ff] of [f, ri, b, le].entries())
    box(ff, color, 0, 0.84, 0.04, (i % 2 ? d : w) - 0.2, 0.2, 0.1);
  for (const ff of [ri, le])
    for (const x of [-1.53, 1.52]) pane(ff, x, 2.16, 1.44, 1.05, { frame: color, sash: white });
  ribs(b, -1.18, 2.11, 3.81, 1.09, color, 4);
  door(b, 2.69, 0.84, 1.91, { wood: '#d9dee2', frame: dark, sash: white });
  steps(b, 2.69, 1.12, stone, 1, 0.25);
  louver(b, -3.23, 1.18, 0.54, 0.61, dark, 4);
  if (center) {
    slab(g, white, 0, h - 0.1, 0, w + 0.6, 0.3, d + 0.5, 0.2);
    vault(
      g,
      0,
      h + 0.18,
      0,
      w + 0.5,
      d + 0.42,
      1.7,
      stock('paint', color, { finish: 0.27 }),
      13,
      tint(color, ink, 0.12),
    );
    for (const x of [-2.68, 2.68]) pane(f, x, 2.13, 1.75, 1.24, { frame: color, sash: white });
    door(f, 0, 1.96, 2.56, {
      frame: color,
      wood: '#eef3f5',
      sash: white,
      glazed: true,
      double: true,
    });
    steps(f, 0, 2.4, stone, 2, 0.32);
    // A red canopy over the doors, and above it the half-round sign with the Sloppy Ball.
    box(f, color, 0, 3.12, 0.46, 3.3, 0.16, 0.95);
    box(f, white, 0, 3.02, 0.48, 3.42, 0.08, 1.0);
    plaque(f, titleOf(o) || placeName('SloppyMon Center'), 0, 3.09, 0.959, 3.16, 0.28, '#783a31', 0.65);
    const sign = f.children.length;
    vault(group(f, 0, h + 0.16, 0.3, PI / 2), 0, 0, 0, 0.3, 3.5, 1.72, color);
    vault(group(f, 0, h + 0.16, 0.34, PI / 2), 0, 0, 0, 0.3, 3.06, 1.5, white);
    fieldBall(f, 0, h + 0.8, 0.43, 0.62);
    litFrom(f, sign, 0.7);
    lantern(f, -1.43, 2.11, 0.075, 0.75);
    lantern(f, 1.43, 2.11, 0.075, 0.75);
    // The ball again on the back and on both ends of the roof, so the Center reads from anywhere.
    fieldBall(group(g, 0, 0, -d * 0.5, PI), 0, 3.0, 0.02, 0.36);
    for (const s of [-1, 1])
      fieldBall(group(g, (s * (w + 0.5)) / 2, 0, 0, (s * PI) / 2), 0, h + 0.8, -0.05, 0.46);
  } else {
    slab(g, white, 0, h - 0.08, 0, w + 0.56, 0.32, d + 0.5, 0.2);
    slab(g, color, 0, h + 0.22, 0, w + 0.44, 0.24, d + 0.4, 0.2);
    hip(g, 0, h + 0.44, 0, w + 0.34, d + 0.3, 0.72, color, false, 0.75);
    box(g, tint(color, white, 0.4), 0, h + 1.17, 0, w * 0.74, 0.1, d * 0.74);
    for (const xx of [-2.61, 2.55]) {
      ribs(f, xx, 2.03, 2.34, 1.66, color, 2);
      box(f, white, xx, 1.16, 0.12, 2.53, 0.14, 0.25);
    }
    door(f, 0, 1.48, 2.59, { frame: color, wood: '#eef3f5', sash: white, glazed: true });
    steps(f, 0, 1.89, stone, 2, 0.31);
    awning(f, 0, 3.36, w - 0.22, 0.74, color, white, 9);
    // A white sign board with the Sloppy Mart's own ball, the one with the blue plate. The
    // ball is a medallion taller than the blue panel, so its stripes show from the street.
    const sign = f.children.length;
    slab(group(f, 0, 0, 0.3), white, 0, h - 0.34, 0, 3.3, 1.02, 0.3, 0.14);
    box(f, color, 0.14, h + 0.17, 0.46, 2.72, 0.72, 0.04);
    fieldBall(f, -1.06, h + 0.17, 0.44, 0.44, undefined, MART_BLUE);
    letters(f, titleOf(o) || placeName('Sloppy Mart'), 0.45, h + 0.17, 0.5, 1.86, 0.32);
    litFrom(f, sign, 0.7);
    // Two wrapped parcels by the door.
    for (let i = 0; i < 2; i++) {
      const xx = 3.64 - i * 0.46;
      box(f, i ? '#e0b070' : '#c9955a', xx, 0.21, 0.38, 0.45, 0.42, 0.4);
      box(f, white, xx, 0.221, 0.388, 0.068, 0.44, 0.41);
    }
    box(g, '#c9d3d6', 2.51, h + 1.31, -1.63, 1.09, 0.42, 0.75);
    louver(group(g, 2.51, h + 1.31, -1.24), 0, 0, 0.81, 0.28, dark, 3);
  }
  if (o.town === 'celadon' || o.town === 'fuchsia')
    for (const x of [-1.53, 1.52]) flowerBox(ri, x, 1.43, 1.5, '#b98a62', o.v + 1);
  else if (o.town === 'vermilion' || o.town === 'cerulean')
    for (const z of [-1.26, 1.28]) ring(group(le, z, 0, 0.14), white, 0, 1.15, 0.18, 0.23, 0.17);
}
