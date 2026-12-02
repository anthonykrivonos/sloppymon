import * as THREE from 'three';
import { stock } from './stock.js';
import { plaque, titleOf } from './lettering.js';
import { term } from '../../locales/names/index.js';
import {
  PI,
  TAU,
  random,
  cache,
  forge,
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
  emblem,
  lantern,
  pennant,
  cream,
  white,
  ink,
  timber,
  brass,
  tint,
} from './kit.js';
import { arch, awning, column, dome, portico, ribs, louver } from './architecture.js';
import { shrub, blade, bloom } from './plants.js';

// Each badge hall has its own structural language, not just a paint swap.
// wall, stone base, roof, trim and emblem of every hall: the colour of its badge and its type.
const halls = {
  pewter: ['#d9d5c9', '#85888b', '#778391', '#596370', 'stone'],
  cerulean: ['#dce6e7', '#56879b', '#5a9cb2', '#407890', 'drop'],
  vermilion: ['#ded6bd', '#6b7175', '#bd9441', '#535a5e', 'bolt'],
  celadon: ['#e1dfc9', '#668f6b', '#83aa8b', '#52785d', 'leaf'],
  fuchsia: ['#e6d9d7', '#886b7c', '#b27192', '#805e88', 'heart'],
  saffron: ['#e3d8bc', '#ad8e51', '#987eac', '#786387', 'eye'],
  cinnabar: ['#e3d2be', '#796155', '#be5848', '#954537', 'flame'],
  viridian: ['#dcd6c2', '#848268', '#628367', '#4e7057', 'feather'],
};
function pediment(f, w, lo, rise, reach, roofColor, stone, trim) {
  for (const s of [-1, 1])
    column(f, s * (w * 0.5 - 0.37), reach - 0.2, 0.19, lo - 0.19, 0.25, stone, trim);
  box(f, trim, 0, lo - 0.02, reach * 0.5, w, 0.2, reach + 0.2);
  roof(f, 0, lo + 0.13, reach * 0.46, reach + 0.56, w + 0.32, rise, roofColor, {
    yaw: PI / 2,
    cols: 2,
    rows: 2,
    tiles: false,
    wall: stone,
    timberColor: trim,
  });
  return group(f, 0, 0, reach * 0.46 + (reach + 0.56 - 0.53) * 0.5 + 0.03);
}
function rockCrack(f, x, y, s) {
  const c = '#8d9084';
  spar(f, c, [x, y, 0.105], [x + s * 0.38, y + s * 0.35, 0.105], 0.043, 0.026);
  spar(
    f,
    c,
    [x + s * 0.38, y + s * 0.35, 0.105],
    [x + s * 0.25, y + s * 0.57, 0.105],
    0.043,
    0.026,
  );
}
function rockHall(g, f, w, d, h, c, base, trim) {
  hip(g, 0, h + 0.04, 0, w + 0.71, d + 0.64, 1.1, c, false, 0.54);
  const a = group(g, -1.87, h + 0.7, -0.26);
  for (const [x, z, sz, hh] of [
    [-0.12, 0, 1.07, 1.82],
    [0.89, 0.29, 0.69, 1.06],
    [-0.82, -0.13, 0.64, 0.95],
  ]) {
    const m = cyl(a, tint(c, cream, 0.15), x, hh * 0.5, z, sz, hh, 5, 0.58, 1);
    m.rotation.y = x * 0.61;
    cyl(a, tint(c, '#dad9bb', 0.26), x, hh + 0.035, z, sz * 0.58, 0.07, 5).rotation.y = x * 0.61;
  }
  const back = face(g, w, d, 2);
  for (const ff of [f, back])
    for (const s of [-1, 1]) {
      const xx = s * (w / 2 - 0.62);
      const y = 2.79;
      box(ff, base, xx, y, 0.06, 0.78, 4.89, 0.27);
      for (let j = 0; j < 4; j++)
        box(
          ff,
          tint(base, cream, (j % 2) * 0.19 + 0.05),
          xx,
          y + (j - 1.5) * 0.94,
          0.205,
          0.81,
          0.83,
          0.12,
        );
    }
  for (const x of [-3.61, 3.61]) {
    arch(f, x, 1.32, 1.3, 2.15, { frame: trim, sash: '#cfc7a7' });
    rockCrack(f, x - 0.46, 0.71, 0.56);
  }
  const pf = pediment(f, 5.15, 3.63, 1.05, 0.8, c, '#cdc5ac', base);
  emblem(pf, 'stone', 0, 4.05, 0.53, trim, '#e6d5a1');
}
function wave(f, x, y, z, w, c) {
  const pts = [
    [-0.5, -0.1],
    [-0.31, -0.03],
    [-0.19, 0.12],
    [0.0, 0.29],
    [0.24, 0.24],
    [0.36, 0.12],
    [0.19, 0.13],
    [0.11, 0.06],
    [0.12, -0.02],
    [0.21, -0.06],
    [0.47, 0.03],
    [0.35, -0.13],
    [0.13, -0.18],
    [-0.1, -0.1],
    [-0.28, -0.14],
    [-0.5, -0.18],
  ];
  const geo = cache('curling-wave', () => {
    const s = new THREE.Shape();
    pts.forEach(([X, Y], i) => (i ? s.lineTo(X, Y) : s.moveTo(X, Y)));
    s.closePath();
    return new THREE.ShapeGeometry(s);
  });
  mesh(f, geo, c, x, y, z, w, w * 0.7, 1);
}
function waterHall(g, f, w, d, h, c, base, trim) {
  vault(g, 0, h + 0.07, -0.02, w + 0.54, d + 0.62, 2.06, c, 6, tint(c, cream, 0.22));
  box(g, trim, 0, h + 0.07, 0, w + 0.59, 0.22, d + 0.55);
  for (const x of [-3.65, 3.65]) {
    const bay = group(f, x, 0, -0.005);
    cyl(bay, base, 0, 0.29, 0, 1.02, 0.58, 12, 1, 1, 0.54);
    cyl(bay, '#84b5b4', 0, 1.99, 0, 1.0, 2.93, 12, 1, 1, 0.53);
    for (let j = 0; j < 5; j++) {
      const a = ((j - 2) * PI) / 5;
      box(
        bay,
        tint(base, cream, 0.47),
        Math.sin(a) * 0.999,
        2.02,
        Math.cos(a) * 0.53,
        0.068,
        2.91,
        0.066,
      );
    }
    cyl(bay, cream, 0, 3.5, 0, 1.06, 0.18, 12, 1, 1, 0.58);
    dome(bay, 0, 3.58, 0, 1.03, 0.44, 0.57, trim);
  }
  const canopy = group(f, 0, 0, 0.32);
  vault(canopy, 0, 3.15, 0, 3.65, 1.3, 0.49, trim, 3, cream);
  for (const s of [-1, 1]) column(f, s * 1.68, 0.67, 0.22, 2.97, 0.098, cream, base);
  const badge = group(f, 0, 0, 0.58);
  emblem(badge, 'drop', 0, 3.78, 0.61, trim, white);
  for (const s of [-1, 1]) wave(f, s * 2.13, 3.86, 0.082, 1.34, trim);
  const sky = group(g, 0.43, h + 1.98, -0.21);
  box(sky, '#81a9a4', 0, 0, 0, 3.35, 0.14, 1.07);
  vault(sky, 0, 0.06, 0, 3.24, 0.98, 0.41, '#c4d7c0', 3, trim);
}
function electricHall(g, f, w, d, h, c, base, trim) {
  for (const x of [-w * 0.25, w * 0.25])
    roof(g, x, h + 0.05, 0, d + 0.61, w * 0.51 + 0.12, 1.37, c, {
      yaw: PI / 2,
      wall: '#c9b18c',
      timberColor: trim,
      cols: 8,
      rows: 3,
      tiles: false,
    });
  for (const [x, s] of [
    [-3.19, -1],
    [3.19, 1],
  ]) {
    ribs(f, x, 2.31, 2.32, 1.31, trim, 3);
    box(f, base, x, 3.1, 0.092, 2.55, 0.2, 0.24);
    box(f, '#bba46c', s * (w * 0.5 - 0.18), 2.37, 0.066, 0.27, 4.12, 0.22);
  }
  box(f, trim, 0, 3.61, 0.32, 3.91, 0.31, 0.8);
  for (let i = 0; i < 9; i++) {
    const stripe = box(
      f,
      i % 2 === 0 ? '#efbf55' : trim,
      (i - 4) * 0.37,
      3.61,
      0.73,
      0.29,
      0.26,
      0.042,
    );
    stripe.rotation.z = -0.26;
  }
  const sign = group(f, 0, 0, 0.35);
  emblem(sign, 'bolt', 0, 4.48, 0.73, trim, '#ffce55');
  const A = [-w * 0.34, h + 1.06, -1.91],
    B = [w * 0.34, h + 1.06, -1.91];
  for (const [x, y, z] of [A, B]) {
    box(g, base, x, y - 0.12, z, 0.83, 0.37, 0.85);
    cyl(g, '#7d887c', x, y + 0.92, z, 0.15, 2.19, 8, 0.73, 1);
    for (let j = 0; j < 3; j++)
      cyl(g, j % 2 ? '#acc1ac' : '#8da99d', x, y + 1.5 + j * 0.15, z, 0.25 - j * 0.016, 0.095, 9);
    ball(g, brass, x, y + 2.04, z, 0.13);
  }
  for (const dz of [-0.12, 0.13]) {
    const mid = [0, h + 2.41, -1.91 + dz];
    beam(g, trim, [A[0], h + 2.93, -1.91 + dz], mid, 0.047, 1, 5);
    beam(g, trim, mid, [B[0], h + 2.93, -1.91 + dz], 0.047, 1, 5);
  }
  const back = face(g, w, d, 2);
  for (const xx of [-3.8, 3.75]) {
    disc(back, trim, xx, 2.07, 0.13, 0.55, 0.16, 12);
    disc(back, '#96a599', xx, 2.07, 0.228, 0.37, 0.06, 12);
    for (let i = 0; i < 3; i++) {
      const m = box(back, '#586d67', xx, 2.07, 0.268, 0.67, 0.062, 0.037);
      m.rotation.z = (i * PI) / 3;
    }
  }
}
function gardenHall(g, f, w, d, h, c, base, trim) {
  const roofG = group(g, 0, h + 0.06, 0);
  vault(roofG, 0, 0, 0, w + 0.52, d + 0.48, 2.06, c, 7, tint(trim, cream, 0.24));
  for (let j = 1; j < 5; j++) {
    const angle = (j * PI) / 5,
      yy = Math.sin(angle) * 2.06,
      zz = Math.cos(angle) * (d + 0.48) * 0.5;
    box(roofG, tint(trim, cream, 0.2), 0, yy + 0.038, zz, w + 0.56, 0.078, 0.084);
  }
  for (const s of [-1, 1]) {
    ribs(f, s * 3.53, 2.35, 2.4, 2.16, trim, 3);
    box(f, base, s * 3.52, 1.04, 0.15, 2.84, 0.33, 0.43);
    for (let i = 0; i < 4; i++) {
      const xx = s * 3.52 + (i - 1.5) * 0.52;
      shrub(f, xx, 1.22, 0.2, 0.42, 0.44, i, 'tuft');
      bloom(f, i % 2 ? '#dfa0a5' : '#f4c77d', xx + 0.06, 1.55, 0.33, 0.18, i, 0.62);
    }
    column(f, s * 1.56, 0.55, 0.17, 3.09, 0.105, trim, base);
  }
  const ent = group(f, 0, 0, 0.32);
  vault(ent, 0, 3.22, 0, 3.55, 1.36, 0.75, c, 3, trim);
  emblem(group(f, 0, 0, 0.51), 'leaf', 0, 4.07, 0.6, trim, '#eed8a0');
  const side = face(g, w, d, 1);
  for (let i = 0; i < 5; i++) {
    const xx = (i - 2) * 0.56;
    box(side, '#98a682', xx, 2.42, 0.218, 0.052, 2.28, 0.068);
    for (let j = 0; j < 3; j++)
      icon(
        side,
        'leaf',
        j % 2 ? '#779468' : '#9bab66',
        xx + 0.05 * (j - 1),
        1.59 + j * 0.59,
        0.264,
        0.3,
      ).rotation.z = (i % 2 ? 1 : -1) * 0.63;
  }
  for (const s of [-1, 1]) {
    const fin = group(g, s * (w * 0.5 - 0.26), h + 2.06, -0.17);
    cyl(fin, brass, 0, 0.18, 0, 0.07, 0.43, 7);
    ball(fin, brass, 0, 0.42, 0, 0.115);
  }
}
function pagodaHall(g, f, w, d, h, c, base, trim) {
  hip(g, 0, h - 0.07, 0, w + 0.81, d + 0.83, 1.68, c, true, 0.46);
  hip(g, 0, h - 0.12, 0, w + 0.84, d + 0.86, 0.27, trim, true, 0.83);
  box(g, '#dac49f', 0, h + 1.64, 0, 4.31, 0.68, 3.27);
  posts(g, 4.25, 3.25, h + 1.39, 0.53, trim, 0.19);
  hip(g, 0, h + 1.94, 0, 5.36, 4.25, 1.31, tint(c, ink, 0.1), true, 0.28);
  cyl(g, brass, 0, h + 3.43, 0, 0.13, 0.53, 8, 0, 1);
  for (const s of [-1, 1]) {
    const xx = s * 3.5;
    box(f, trim, xx, 2.18, 0.075, 2.16, 1.59, 0.14);
    box(f, '#d9caa7', xx, 2.18, 0.167, 1.92, 1.38, 0.06);
    for (let i = 0; i < 4; i++)
      box(f, '#8d7872', xx + (i - 1.5) * 0.48, 2.18, 0.212, 0.058, 1.4, 0.045);
    for (let i = 0; i < 2; i++) box(f, '#8d7872', xx, 1.94 + i * 0.49, 0.214, 1.98, 0.057, 0.045);
    pennant(f, s * 1.96, 2.58, 0.22, 0.43, 1.47, c, '#e4ce9c');
    cyl(f, timber, s * 1.46, 1.65, 0.61, 0.11, 2.94, 8);
  }
  box(f, timber, 0, 3.23, 0.4, 3.58, 0.17, 0.93);
  hip(f, 0, 3.27, 0.35, 4.07, 1.39, 0.64, c, true, 0.37);
  emblem(group(f, 0, 0, 0.34), 'heart', 0, 3.99, 0.54, trim, '#e5b1aa');
}
function psychicHall(g, f, w, d, h, c, base, trim) {
  box(g, base, 0, h + 0.11, 0, w + 0.55, 0.34, d + 0.56);
  hip(g, 0, h + 0.25, 0, w + 0.48, d + 0.44, 0.88, trim, false, 0.67);
  box(g, '#d9c49f', 0, h + 1.53, -0.11, w * 0.61, 0.92, d * 0.59);
  box(g, brass, 0, h + 1.99, -0.11, w * 0.63, 0.13, d * 0.62);
  hip(g, 0, h + 2.05, -0.11, w * 0.65, d * 0.66, 1.03, c, false, 0.37);
  const orb = group(g, 0, h + 3.11, -0.15);
  cyl(orb, brass, 0, 0.06, 0, 0.66, 0.13, 8);
  const jewel = mesh(
    orb,
    cache('psychic-jewel', () => new THREE.OctahedronGeometry(1, 0)),
    '#b99ec4',
    0,
    0.63,
    0,
    0.46,
    0.71,
    0.46,
  );
  jewel.rotation.y = PI * 0.25;
  ring(orb, brass, 0, 0.74, 0, 0.86, 0.054).rotation.y = 0.24;
  for (const s of [-1, 1]) {
    const xx = s * 3.73;
    for (let i = 0; i < 3; i++) {
      const X = xx + (i - 1) * 0.38;
      box(f, base, X, 2.29, 0.1, 0.24, 3.45 - ((i + 1) % 2) * 0.42, 0.18);
      box(f, '#826e89', X, 2.49, 0.219, 0.13, 2.67 - ((i + 1) % 2) * 0.42, 0.062);
    }
    pennant(f, s * 2.23, 2.44, 0.17, 0.54, 1.8, trim, '#decda1');
  }
  const port = portico(f, 0, 3.81, 3.38, 0.78, c, base);
  box(port, brass, 0, 3.65, -0.24, 2.87, 0.33, 0.58);
  box(port, c, 0, 3.91, -0.27, 2.28, 0.26, 0.5);
  emblem(port, 'eye', 0, 4.15, 0.68, trim, '#efc979');
}
function volcanoHall(g, f, w, d, h, c, base, trim) {
  hip(g, 0, h - 0.015, 0, w + 0.62, d + 0.61, 1.49, c, false, 0.47);
  const stack = group(g, 0.32, h + 0.95, -0.26),
    n = 8;
  cyl(stack, '#85776c', 0, 0.99, 0, 1.61, 2.19, n, 0.65, 1);
  cyl(stack, '#b18565', 0, 1.75, 0, 1.13, 0.22, n, 0.95, 1);
  cyl(stack, '#6b6964', 0, 2.11, 0, 1.13, 0.55, n, 0.97, 0.94);
  cyl(stack, '#e8aa64', 0, 2.33, 0, 1.18, 0.13, n);
  cyl(stack, '#6b655e', 0, 2.44, 0, 1.21, 0.13, n);
  cyl(stack, '#433f40', 0, 2.512, 0, 1.0, 0.023, n);
  for (const s of [-1, 1]) {
    const x = s * 3.45;
    arch(f, x, 1.21, 1.75, 2.35, { frame: base, sash: '#cba67a' });
    for (const X of [-0.36, 0.38]) box(f, trim, x + X, 2.22, 0.117, 0.073, 1.53, 0.058);
    const pump = group(g, s * 4.31, 0, -2.72);
    cyl(pump, '#987b62', 0, 3.19, 0, 0.26, 5.8, 8);
    for (const y of [1.25, 3.73, 5.72]) cyl(pump, '#c79d69', 0, y, 0, 0.31, 0.18, 8);
    cyl(pump, base, 0, 6.09, 0, 0.34, 0.17, 8);
  }
  const p = pediment(f, 4.52, 3.37, 0.85, 0.76, trim, '#bc9b7a', base);
  emblem(p, 'flame', 0, 3.78, 0.57, trim, '#f2b465');
}
function groundHall(g, f, w, d, h, c, base, trim) {
  hip(g, 0, h + 0.035, 0, w + 0.65, d + 0.63, 1.36, c, false, 0.63);
  cyl(g, '#c6be96', 0, h + 1.65, -0.51, 2.01, 0.69, 8, 1, 1, 1.53);
  cyl(g, brass, 0, h + 2, -0.51, 2.11, 0.13, 8, 1, 1, 1.59);
  cyl(g, c, 0, h + 2.57, -0.51, 2.33, 1.12, 8, 0.23, 1, 1.8);
  cyl(g, brass, 0, h + 3.21, -0.51, 0.115, 0.36, 8);
  for (const s of [-1, 1]) {
    const xx = s * 3.54;
    arch(f, xx, 1.08, 1.41, 2.55, { frame: base, sash: '#d6cdab' });
    column(f, s * 4.83, 0.19, 0.21, h - 0.19, 0.22, '#cabf9c', base, true);
  }
  const p = pediment(f, 4.46, 3.58, 1.08, 0.82, c, '#dacda4', trim);
  emblem(p, 'feather', 0, 4.03, 0.6, trim, '#ebd6a2');
}
export function gym(g, o) {
  const key = halls[o.town] ? o.town : 'viridian',
    [wall, base, def, trim] = halls[key],
    c = o.override ? o.roof : def,
    w = 10.98,
    d = 7.6,
    h = key === 'fuchsia' ? 3.82 : 4.19;
  const fabric =
    { pewter: 'stone', cinnabar: 'brick', vermilion: 'brick', fuchsia: 'wood', viridian: 'stone' }[
      key
    ] ?? 'plaster';
  block(g, w, d, h, stock(fabric, wall, fabric === 'wood' ? { flow: [1, 0, 0] } : {}), trim, base);
  posts(g, w, d, 0.31, h - 0.29, base, 0.25);
  const [f, r, b, l] = faces(g, w, d);
  for (const [i, ff] of [f, r, b, l].entries()) {
    box(ff, tint(base, cream, 0.21), 0, 0.69, 0.056, i % 2 ? d : w, 0.21, 0.14);
    box(ff, tint(base, cream, 0.32), 0, h - 0.26, 0.05, i % 2 ? d : w, 0.11, 0.13);
  }
  for (const ff of [r, l])
    for (const x of [-2.36, 0, 2.36]) {
      if (key === 'pewter' || key === 'viridian' || key === 'cinnabar')
        arch(ff, x, 1.42, 1.05, 1.82, { frame: base, sash: wall });
      else if (key === 'saffron') {
        ribs(ff, x, 2.32, 1.19, 1.61, trim, 2);
      } else
        pane(ff, x, 2.3, key === 'celadon' ? 2.0 : 1.49, key === 'celadon' ? 1.82 : 1.25, {
          frame: trim,
          sash: wall,
        });
    }
  pane(b, -2.87, 2.21, 1.72, 1.29, { frame: trim, sash: wall });
  pane(b, 0.74, 2.21, 1.5, 1.29, { frame: trim, sash: wall });
  door(b, 3.28, 0.98, 2.12, { frame: base, wood: '#8f8974', sash: wall });
  steps(b, 3.28, 1.17, '#acaa93', 1, 0.25);
  emblem(b, halls[key][4], -1.1, 3.31, 0.36, trim, cream);
  door(f, 0, 2.02, 2.67, {
    frame: trim,
    sash: wall,
    wood: key === 'fuchsia' ? timber : trim,
    glazed: key === 'celadon' || key === 'cerulean',
    double: true,
  });
  steps(f, 0, 2.53, tint(base, cream, 0.35), 3, 0.26);
  plaque(f, titleOf(o) || term('gym'), -2.04, 1.06, 0.234, 1.58, 0.26, '#394342'); // a hall without a label says only what it is
  ({
    pewter: rockHall,
    cerulean: waterHall,
    vermilion: electricHall,
    celadon: gardenHall,
    fuchsia: pagodaHall,
    saffron: psychicHall,
    cinnabar: volcanoHall,
    viridian: groundHall,
  })[key](g, f, w, d, h, c, base, trim);
}
