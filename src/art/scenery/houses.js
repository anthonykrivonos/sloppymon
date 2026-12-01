import * as THREE from 'three';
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
import { flowerBox, blade, bloom } from './plants.js';

function gableEnds(g, w, d, h, rise, paint, trim, framed) {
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
function dormer(g, x, y, z, col, trim) {
  const a = group(g, x, y, z),
    w = 1.53,
    d = 1.44,
    h = 0.92;
  box(a, '#ead6b0', 0, h * 0.5, 0, w, h, d);
  const f = face(a, w, d, 0);
  pane(f, 0, 0.54, 0.58, 0.52, { frame: trim, sash: cream, paneColor: '#92b9b3', ledge: false });
  roof(a, 0, h + 0.02, 0, d + 0.23, w + 0.32, 0.67, col, {
    yaw: PI / 2,
    cols: 2,
    rows: 2,
    wall: '#ead6b0',
    timberColor: trim,
  });
  box(f, trim, 0, 0.07, 0.04, w + 0.13, 0.13, 0.17);
}
function planter(f, x, v, y = 0.27) {
  cyl(f, '#a87155', x, y, 0.38, 0.265, 0.49, 8, 1, 0.66);
  cyl(f, '#d19a6b', x, y + 0.21, 0.38, 0.29, 0.095, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.33 * v;
    blade(f, i % 2 ? '#749a67' : '#8cad62', x, y + 0.24, 0.38, 0.22, 0.42, 0.38, a, 0.54);
    if (i % 2 === 0)
      bloom(
        f,
        i === 0 ? '#f2cb73' : '#e39992',
        x + Math.sin(a) * 0.11,
        y + 0.55,
        0.38 + Math.cos(a) * 0.11,
        0.13,
        a,
        0.35,
      );
  }
}
export function cottage(g, kind, o) {
  const w = 6.38,
    d = 5.14,
    h = 3.49,
    rise = 1.91,
    col = kind === 'rival' && !o.override ? tint(o.roof, '#bb7355', 0.37) : o.roof;
  const blue = kind === 'rival',
    trim = tint(timber, o.accent, 0.13),
    sash = blue ? '#779c9d' : o.town === 'pallet' ? '#719784' : o.accent;
  block(g, w, d, h, o.wall, trim, '#a68d76');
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
  door(f, dx, 1.14, 2.23, { wood: blue ? '#557f85' : '#986748', frame: trim, sash: '#ebce99' });
  steps(f, dx, 1.72, '#bfaa8d', 2, 0.305);
  const canopy = group(f, dx, 2.7, 0.32);
  roof(canopy, 0, 0, 0, 1.11, 2.01, 0.39, col, {
    yaw: PI / 2,
    cols: 2,
    rows: 2,
    wall: '#ead5a5',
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
  steps(back, 1.72, 1.07, '#b6a58b', 1, 0.24);
  pane(back, -0.95, 1.96, 1.54, 1.0, { frame: trim, sash: cream, shutters: sash });
  const gutter = group(back, -2.7, 0, 0.08);
  cyl(gutter, '#77847d', 0, 1.78, 0, 0.065, 2.95, 6);
  beam(gutter, '#77847d', [0, 3.21, 0], [-0.13, 3.42, 0.04], 0.067, 1, 6);
  roof(g, 0, h, 0, 7.04, 5.76, rise, col, { wall: o.wall, timberColor: trim, cols: 8, rows: 4 });
  gableEnds(g, w, d, h, rise, sash, trim, true);
  dormer(g, blue ? 1.42 : -1.38, h + 0.34, 1.69, col, trim);
  chimney(g, blue ? -2.03 : 2.08, 6.17, -0.93, {
    brick: blue ? '#a66e60' : '#b06e51',
    cap: '#d8b98e',
    h: 1.92,
    pipes: kind === 'home',
  });
  // At night the two houses still read differently: a round medallion versus a trellis.
  if (blue) {
    disc(right, trim, 1.54, 2.49, 0.093, 0.34, 0.12);
    disc(right, '#a7c6c0', 1.54, 2.49, 0.177, 0.236, 0.055, 12);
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
  if (label.includes('school')) emblem(f, 'cap', dx, 3.15, 0.25, sash, white);
  else if (label.includes('fan club')) emblem(f, 'heart', dx, 3.16, 0.25, sash, white);
}
export function lab(g, o) {
  const main = group(g, -1.12, 0, 0.09),
    w = 8.5,
    d = 6.64,
    h = 4.07,
    constTrim = '#697e75',
    base = '#999789';
  block(main, w, d, h, '#eee0ba', constTrim, base);
  posts(main, w, d, 0.38, h - 0.38, '#a99777', 0.19);
  const [f, ri, ba, le] = faces(main, w, d);
  for (const [i, fa] of [f, ri, ba, le].entries()) {
    box(fa, '#a0ae99', 0, 0.82, 0.07, i % 2 ? d : w, 0.3, 0.13);
  }
  const roofC = o.override ? o.roof : '#7d9b91';
  roof(main, 0, h, 0, w + 0.63, d + 0.57, 2.2, roofC, {
    wall: '#e4d9b8',
    timberColor: '#596e64',
    cols: 10,
    rows: 4,
  });
  gableEnds(main, w, d, h, 2.2, '#6c8e84', '#738177', true);
  for (const x of [-2.8, 2.68]) {
    pane(f, x, 2.25, 1.63, 1.36, { frame: constTrim, sash: cream });
    box(f, '#c4b693', x, 1.42, 0.1, 1.99, 0.17, 0.29);
  }
  const entry = 0.73;
  door(f, entry, 1.79, 2.62, { wood: '#697f71', sash: cream, glazed: true, double: true });
  steps(f, entry, 2.14, '#b6b39d', 2, 0.31);
  portico(f, entry, 2.77, 3.15, 0.75, roofC, constTrim, true);
  for (const xx of [-2.71, 0, 2.71])
    pane(ba, xx, 2.15, 1.5, 1.28, { frame: constTrim, sash: cream });
  for (const fa of [le, ri])
    for (const xx of [-1.68, 1.59])
      pane(fa, xx, 2.22, 1.12, 1.17, { frame: constTrim, sash: cream });
  lantern(f, entry - 1.21, 2.3, 0.1, 0.85);
  chimney(main, -2.93, 6.78, -1.18, { w: 0.59, h: 1.75, brick: '#a08369' });
  // The observatory is a separate rotunda, with exterior window bays and a dark shutter slit.
  const a = group(g, 3.7, 0, -1.4),
    r = 2.03,
    n = 12,
    roofY = 4.64;
  cyl(a, base, 0, 0.21, 0, r + 0.09, 0.42, n);
  cyl(a, '#e8dbb8', 0, 2.44, 0, r, 4.14, n);
  cyl(a, constTrim, 0, 1.53, 0, r + 0.035, 0.12, n);
  cyl(a, '#c5b78f', 0, 3.71, 0, r + 0.045, 0.15, n);
  for (let j = 0; j < n; j++) {
    const ang = ((j + 0.5) * TAU) / n,
      rr = r * Math.cos(PI / n),
      ff = group(a, Math.sin(ang) * rr, 0, Math.cos(ang) * rr, ang);
    pane(ff, 0, 2.7, 0.69, 1.28, { frame: constTrim, sash: '#cfcaab', ledge: false });
  }
  cyl(a, '#687f7d', 0, 4.35, 0, r + 0.19, 0.26, n);
  cyl(a, '#bdab7d', 0, 4.57, 0, r + 0.12, 0.17, n);
  dome(a, 0, roofY, 0, r + 0.075, 1.9, r + 0.075, '#6d9d98', { slit: true, ribs: true });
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
  for (const s of [-1, 0, 1]) box(gl, '#a8c8bd', s * 0.72, 0.093, 0, 0.67, 0.06, 0.98);
}
export function service(g, kind, o) {
  const center = kind === 'center',
    w = center ? 8.38 : 8.35,
    d = 6.38,
    h = center ? 3.58 : 3.88;
  const color = o.override ? o.roof : center ? '#cd574a' : '#558ca4',
    dark = tint(color, ink, 0.42),
    med = ink,
    wall = tint(center ? '#f3dfbb' : '#eee2bf', o.wall, 0.25);
  block(g, w, d, h, wall, dark, '#a19784');
  posts(g, w, d, 0.36, h - 0.42, '#bea78a', 0.2);
  const [f, ri, b, le] = faces(g, w, d);
  for (const [i, ff] of [f, ri, b, le].entries()) {
    box(ff, tint(color, cream, 0.22), 0, 0.85, 0.052, i % 2 ? d : w, 0.19, 0.13);
    box(ff, '#ddcba7', 0, 0.67, 0.048, i % 2 ? d : w, 0.116, 0.13);
  }
  for (const ff of [ri, le]) {
    for (const x of [-1.53, 1.52])
      pane(ff, x, 2.16, 1.44, 1.05, { frame: dark, sash: '#eddfbe', paneColor: '#83aeac' });
  }
  ribs(b, -1.18, 2.11, 3.81, 1.09, med, 4);
  door(b, 2.69, 0.84, 1.91, { wood: '#9f9e84', frame: med, sash: cream });
  steps(b, 2.69, 1.12, '#abab99', 1, 0.25);
  louver(b, -3.23, 1.18, 0.54, 0.61, med, 4);
  if (center) {
    box(g, dark, 0, h + 0.02, 0, w + 0.63, 0.23, d + 0.52);
    vault(g, 0, h + 0.09, 0, w + 0.59, d + 0.6, 1.66, color, 5, tint(color, cream, 0.17));
    for (const x of [-2.68, 2.68]) {
      pane(f, x, 2.13, 1.75, 1.24, { frame: dark, sash: cream, paneColor: '#89b7b3' });
      box(f, '#dbb087', x, 1.38, 0.13, 2.05, 0.13, 0.31);
    }
    door(f, 0, 1.96, 2.56, {
      frame: dark,
      wood: '#779b98',
      sash: cream,
      glazed: true,
      double: true,
    });
    steps(f, 0, 2.4, '#b4ad94', 2, 0.32);
    const p = portico(f, 0, 3.37, 3.32, 0.78, color, dark);
    box(p, white, 0, 3.45, -0.21, 3.38, 0.16, 0.51);
    fieldBall(p, 0, 3.86, -0.031, 0.69);
    lantern(f, -1.43, 2.11, 0.075, 0.75);
    lantern(f, 1.43, 2.11, 0.075, 0.75);
    const back = group(g, 0, 0, -d * 0.5, PI);
    box(back, color, 0, 3.55, 0.14, 1.46, 0.58, 0.27);
    fieldBall(back, 0, 3.7, 0.28, 0.34);
    for (const xx of [-3.76, 3.76]) {
      const side = group(g, xx, 0, 0, xx < 0 ? -PI / 2 : PI / 2);
      disc(side, dark, 0, 4.13, 0.72, 0.43, 0.08);
      disc(side, cream, 0, 4.13, 0.78, 0.29, 0.05);
    }
  } else {
    box(g, dark, 0, h + 0.12, 0, w + 0.58, 0.34, d + 0.52);
    box(g, color, 0, h + 0.32, 0, w + 0.47, 0.2, d + 0.44);
    hip(g, 0, h + 0.4, 0, w + 0.37, d + 0.33, 0.72, color, false, 0.75);
    box(g, '#91b2aa', 0, h + 1.13, 0, w * 0.76, 0.11, d * 0.77);
    for (const xx of [-2.61, 2.55]) {
      ribs(f, xx, 2.03, 2.34, 1.66, dark, 2);
      box(f, '#c1a778', xx, 1.16, 0.12, 2.53, 0.14, 0.25);
    }
    door(f, 0, 1.48, 2.59, { frame: dark, wood: '#648f99', sash: cream, glazed: true });
    steps(f, 0, 1.89, '#b6b29d', 2, 0.31);
    awning(f, 0, 3.36, w - 0.22, 0.74, color, '#f3e1ae', 9);
    box(f, cream, 0, 3.71, 0.205, 3.18, 0.56, 0.29);
    box(f, dark, 0, 3.72, 0.365, 2.89, 0.37, 0.059);
    emblem(group(f, 0, 0, 0.35), 'bag', 0, 3.76, 0.46, color, white);
    // Two wrapped parcels are also legible from the street without a text texture.
    for (let i = 0; i < 2; i++) {
      const xx = 3.64 - i * 0.46;
      box(f, i ? '#d5af76' : '#bb915e', xx, 0.21, 0.38, 0.45, 0.42, 0.4);
      box(f, '#f0d69e', xx, 0.221, 0.388, 0.068, 0.44, 0.41);
    }
    box(g, '#a2b1a2', 2.51, h + 1.31, -1.63, 1.09, 0.42, 0.75);
    const vent = group(g, 2.51, h + 1.31, -1.24);
    louver(vent, 0, 0, 0.81, 0.28, med, 3);
  }
  if (o.town === 'celadon' || o.town === 'fuchsia')
    for (const x of [-1.53, 1.52]) flowerBox(ri, x, 1.43, 1.5, '#ad8264', o.v + 1);
  else if (o.town === 'vermilion' || o.town === 'cerulean') {
    for (const z of [-1.26, 1.28]) {
      const ff = group(le, z, 0, 0.14);
      ring(ff, '#ddd2a9', 0, 1.15, 0.18, 0.23, 0.17);
    }
  } else if (o.town === 'saffron' || o.town === 'indigo') {
    for (const xx of [-3.88, 3.88])
      for (let j = 0; j < 3; j++)
        box(
          f,
          '#c4a577',
          xx + (j - 1) * 0.067,
          2.05,
          0.098,
          0.041,
          1.73 - Math.abs(j - 1) * 0.31,
          0.06,
        );
  }
}
