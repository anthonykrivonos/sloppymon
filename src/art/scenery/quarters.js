import * as THREE from 'three';
import { stock } from './stock.js';
import { plaque, letters, titleOf } from './lettering.js';
import { placeName } from '../../locales/names/index.js';
import { copy } from '../../locales/ui/index.js';
import {
  PI,
  cache,
  group,
  mesh,
  box,
  cyl,
  spar,
  beam,
  faces,
  block,
  slab,
  posts,
  steps,
  pane,
  door,
  roof,
  vault,
  hip,
  disc,
  icon,
  emblem,
  lantern,
  lit,
  litFrom,
  tint,
  white,
  ink,
  timber,
} from './kit.js';
import { awning, ribs, chimney, louver, portico } from './architecture.js';
import { dormer, gableEnds } from './houses.js';
import { flowerBox } from './plants.js';

// The houses and shops of the canon town plans. Every kind has its door in the middle of the
// south side (+Z) and stays inside the footprint given in FOOTPRINT, eaves and steps included.
export const FOOTPRINT = {
  house1: [7, 6],
  house2: [7, 6],
  house3: [7, 6],
  house4: [7, 6],
  namerater: [7, 6],
  copycat: [7, 6],
  mrpsychic: [7, 6],
  daycare: [9, 7],
  warden: [9, 7],
  fishinghut: [6, 5],
  bikeshop: [9, 7],
  restaurant: [9, 7],
  prizecorner: [7, 6],
  gamecorner: [12, 9],
  celadonmansion: [10, 8],
  hotel: [10, 8],
  pokemonlab: [12, 8],
  gatehouse: [10, 8],
  underground: [6, 5],
};
const STONE = '#c9c6bd',
  STEP = '#d6ccba';

/** A round lit sign: a white board, a coloured field and one bold mark. */
function roundSign(f, x, y, z, r, color, id, mark = white) {
  const from = f.children.length;
  disc(f, white, x, y, z, r, 0.16, 20);
  disc(f, color, x, y, z + 0.09, r * 0.86, 0.05, 20);
  if (id) icon(f, id, mark, x, y, z + 0.125, r * 1.15);
  litFrom(f, from, 0.7);
}
/** A dwelling. s: w, d (footprint), floors, roof 'side' | 'front' | 'hip', and the trimmings. */
function dwelling(g, o, s) {
  const W = s.w - 0.62,
    D = s.d - 0.86,
    two = s.floors === 2,
    h = two ? 5.7 : 3.45,
    wall = s.wall ?? o.wall,
    color = s.color ?? o.roof,
    trim = s.trim ?? tint(timber, o.accent, 0.13),
    sash = s.sash ?? o.accent,
    rise = s.rise ?? 1.85,
    x = W / 2 - 1.35,
    win = { frame: trim, sash: white, shutters: s.shutters ? sash : null },
    plain = { frame: trim, sash: white };
  block(g, W, D, h, wall, trim, '#c4b6a2');
  if (s.timbered !== false) posts(g, W, D, 0.37, h - 0.37, trim, 0.19);
  const [f, r, b, l] = faces(g, W, D);
  door(f, 0, 1.14, 2.2, { wood: s.door ?? '#b5683a', frame: trim, sash: white });
  steps(f, 0, 1.7, STEP, 2, 0.3);
  for (const sx of [-1, 1]) pane(f, sx * x, 1.95, 1.2, 1.05, win);
  if (two) {
    for (const sx of [-1, 0, 1]) pane(f, sx * x, 4.4, 1.1, 1.0, win);
    for (const [i, ff] of [f, r, b, l].entries())
      box(ff, trim, 0, 3.12, 0.03, (i % 2 ? D : W) - 0.1, 0.12, 0.1);
    pane(b, 0, 4.4, 1.1, 1.0, plain);
  }
  for (const side of [r, l]) {
    pane(side, 0, 1.95, 1.1, 1.05, win);
    if (two) pane(side, 0, 4.4, 1.0, 1.0, win);
  }
  pane(b, -x, 1.95, 1.3, 1.0, plain);
  pane(b, x, 1.95, 1.0, 1.0, plain);
  if (s.roof === 'hip') {
    slab(g, trim, 0, h - 0.02, 0, W + 0.5, 0.14, D + 0.46, 0.2);
    hip(g, 0, h + 0.1, 0, W + 0.66, D + 0.62, rise * 0.92, color, false, 0.28);
  } else if (s.roof === 'front')
    roof(g, 0, h, 0, D + 0.62, W + 0.66, rise * 1.12, color, {
      yaw: PI / 2,
      wall,
      timberColor: trim,
      cols: 7,
      rows: 4,
    });
  else {
    roof(g, 0, h, 0, W + 0.66, D + 0.62, rise, color, {
      wall,
      timberColor: trim,
      cols: 8,
      rows: 4,
    });
    gableEnds(g, W, D, h, rise, sash, trim, s.timbered !== false);
  }
  if (s.canopy !== false) {
    roof(group(f, 0, 2.68, 0.32), 0, 0, 0, 1.11, 2.0, 0.39, color, {
      yaw: PI / 2,
      cols: 2,
      rows: 2,
      wall,
      timberColor: trim,
    });
    for (const sx of [-1, 1]) spar(f, trim, [sx * 0.7, 2.24, 0.08], [sx * 0.7, 2.64, 0.69], 0.105);
  }
  if (s.box) flowerBox(f, s.box * x, 1.17, 1.6, '#b98a62', o.v + 1);
  if (s.chimney && s.roof !== 'front')
    chimney(g, s.chimney * (W / 2 - 1.25), h + rise * (s.roof === 'hip' ? 0.92 : 1) + 0.45, -0.95, {
      brick: '#c8674a',
      cap: '#e6c9a0',
      h: 1.9,
    });
  if (s.dormer && !s.roof) dormer(g, s.dormer * 1.4, h + 0.34, D / 2 - 0.88, color, trim);
  lantern(f, 0.86, 2.05, 0.065, 0.84);
  return { f, r, b, l, W, D, h, trim, sash, color, wall, rise };
}
/** A shop: glass front under an awning, a band in its colour and a fascia; the sign is added
 * by the kind. s: w, d, h, color, roof 'flat' | 'hip' | 'vault', double (doors), awning. */
function store(g, o, s) {
  const W = s.w - 0.6,
    D = s.d - 0.7,
    h = s.h ?? 3.7,
    color = s.color,
    dark = tint(color, ink, 0.45),
    wall = s.wall ?? white,
    dw = s.double ? 1.9 : 1.4,
    ww = (W - dw - 1.7) / 2,
    wx = dw / 2 + 0.6 + ww / 2;
  block(g, W, D, h, wall, white, STONE);
  const [f, r, b, l] = faces(g, W, D);
  for (const [i, ff] of [f, r, b, l].entries())
    box(ff, color, 0, 0.84, 0.04, (i % 2 ? D : W) - 0.2, 0.2, 0.1);
  slab(g, white, 0, h - 0.08, 0, W + 0.46, 0.32, D + 0.42, 0.2);
  if (s.roof === 'hip') {
    slab(g, color, 0, h + 0.22, 0, W + 0.36, 0.22, D + 0.32, 0.2);
    hip(g, 0, h + 0.42, 0, W + 0.28, D + 0.24, s.rise ?? 0.8, color, false, s.top ?? 0.72);
  } else if (s.roof === 'vault')
    vault(
      g,
      0,
      h + 0.2,
      0,
      W + 0.38,
      D + 0.34,
      s.rise ?? 1.5,
      stock('paint', color, { finish: 0.31 }),
      15,
      tint(color, ink, 0.12),
    );
  else {
    slab(g, color, 0, h + 0.22, 0, W + 0.36, 0.3, D + 0.32, 0.2);
    box(g, tint(color, white, 0.5), 0, h + 0.53, 0, W - 0.5, 0.06, D - 0.5);
  }
  const front = (face) => {
    door(face, 0, dw, 2.5, {
      frame: color,
      wood: '#eef3f5',
      sash: white,
      glazed: true,
      double: s.double,
    });
    steps(face, 0, dw + 0.45, STONE, 2, 0.3);
    for (const sx of [-1, 1]) {
      ribs(face, sx * wx, 2.0, ww, 1.6, color, Math.max(2, Math.round(ww / 1.1)));
      box(face, white, sx * wx, 1.14, 0.12, ww + 0.2, 0.14, 0.25);
    }
  };
  front(f);
  if (s.awning !== false) awning(f, 0, 3.3, W - 0.2, 0.7, color, white, 2 * Math.round(W / 2) + 1);
  for (const ff of [r, l])
    for (const x of [-D / 4, D / 4]) pane(ff, x, 2.15, 1.3, 1.05, { frame: color, sash: white });
  // A building that is walked through has the same front on its north side.
  if (s.through) front(b);
  else {
    ribs(b, -W / 4, 2.1, W / 2.4, 1.05, color, 3);
    door(b, W / 2 - 1.3, 0.84, 1.9, { wood: '#d9dee2', frame: dark, sash: white });
    steps(b, W / 2 - 1.3, 1.1, STONE, 1, 0.25);
  }
  return { f, r, b, l, W, D, h, color, dark };
}
/** Floors of windows on every side of a tall block, from `y0` upward every `step` metres. */
function storeys(ff, W, D, floors, y0, step, trim, front = true) {
  for (let k = 0; k < floors; k++)
    for (const [i, f] of ff.entries()) {
      if (i === 0 && !front && k === 0) continue;
      const wid = i % 2 ? D : W;
      ribs(f, 0, y0 + k * step, wid - 1.3, 1.25, trim, Math.round((wid - 1.3) / 1.15));
      box(f, white, 0, y0 + k * step - 0.76, 0.1, wid - 0.9, 0.14, 0.22);
    }
}
// A wheel as a flat ring, for the Bike Shop's sign.
const wheel = () =>
  cache('wheel', () => {
    const s = new THREE.Shape(),
      hole = new THREE.Path();
    s.absarc(0, 0, 0.5, 0, PI * 2);
    hole.absarc(0, 0, 0.36, 0, PI * 2, true);
    s.holes.push(hole);
    return new THREE.ShapeGeometry(s, 8);
  });
function bicycle(f, x, y, z, s, c) {
  for (const sx of [-1, 1])
    mesh(f, wheel(), c, x + sx * 0.52 * s, y - 0.12 * s, z, 0.62 * s, 0.62 * s, 1);
  const p = (px, py) => [x + px * s, y + py * s, z];
  for (const [a, b] of [
    [p(-0.52, -0.12), p(-0.12, 0.2)],
    [p(-0.12, 0.2), p(0.34, 0.2)],
    [p(0.34, 0.2), p(0.02, -0.14)],
    [p(0.02, -0.14), p(-0.52, -0.12)],
    [p(0.34, 0.2), p(0.52, -0.12)],
    [p(0.3, 0.34), p(0.44, 0.34)],
    [p(-0.2, 0.26), p(-0.04, 0.26)],
  ])
    spar(f, c, a, b, 0.055 * s, 0.03);
}

const kinds = {
  // Four plain houses, in the colours of their town.
  house1: (g, o) => dwelling(g, o, { w: 7, d: 6, chimney: 1, dormer: -1, box: -1, shutters: true }),
  house2: (g, o) => {
    const k = dwelling(g, o, { w: 7, d: 6, roof: 'front', canopy: false, shutters: true });
    lit(disc(k.f, stock('glass', '#8fd6f2'), 0, k.h + 0.95, 0.12, 0.34, 0.06, 14));
    disc(k.f, k.trim, 0, k.h + 0.95, 0.07, 0.44, 0.1, 14);
    box(k.f, k.color, 0, 2.86, 0.42, 1.9, 0.12, 0.78);
  },
  house3: (g, o) => dwelling(g, o, { w: 7, d: 6, floors: 2, rise: 1.5, chimney: -1, box: 1 }),
  house4: (g, o) => {
    const k = dwelling(g, o, {
      w: 7,
      d: 6,
      roof: 'hip',
      canopy: false,
      timbered: false,
      chimney: 1,
    });
    portico(k.f, 0, 3.0, 2.9, 0.62, k.color, k.trim, false);
  },
  namerater: (g, o) => {
    const k = dwelling(g, o, { w: 7, d: 6, roof: 'front', box: 1 });
    emblem(k.f, 'feather', 0, k.h + 1.0, 0.36, k.sash, white);
  },
  copycat: (g, o) =>
    dwelling(g, o, {
      w: 7,
      d: 6,
      floors: 2,
      rise: 1.5,
      color: o.override ? o.roof : '#f08ab4',
      sash: '#d85f9a',
      shutters: true,
      box: -1,
      door: '#d85f9a',
    }),
  mrpsychic: (g, o) => {
    const k = dwelling(g, o, {
      w: 7,
      d: 6,
      roof: 'hip',
      color: o.override ? o.roof : '#8f6fe0',
      sash: '#7a4fb0',
      timbered: false,
      canopy: false,
      door: '#7a4fb0',
    });
    box(k.f, k.color, 0, 2.86, 0.42, 1.9, 0.12, 0.78);
    emblem(k.f, 'eye', 0, 3.2, 0.24, '#7a4fb0', '#ffd65a');
  },
  daycare: (g, o) => {
    const k = dwelling(g, o, {
      w: 9,
      d: 7,
      color: o.override ? o.roof : '#f2734f',
      sash: '#f2a52c',
      shutters: true,
      chimney: 1,
      dormer: 1.5,
      box: 1,
    });
    flowerBox(k.f, -(k.W / 2 - 1.35), 1.17, 1.6, '#b98a62', o.v + 2);
    roundSign(k.f, -1.75, 3.2, 0.1, 0.42, '#f2734f', 'egg');
  },
  warden: (g, o) => {
    const k = dwelling(g, o, {
      w: 9,
      d: 7,
      floors: 2,
      roof: 'hip',
      rise: 1.9,
      color: o.override ? o.roof : '#3f9c57',
      sash: '#3f9c57',
      canopy: false,
      chimney: -1,
      shutters: true,
    });
    portico(k.f, 0, 4.4, 2.95, 0.7, k.color, k.trim, false);
    emblem(k.f, 'leaf', 0, 3.28, 0.25, '#3f9c57', white);
  },
  fishinghut: (g, o) => {
    const W = 5.3,
      D = 4.1,
      h = 2.85,
      wood = '#dba463',
      trim = '#9a6a3c',
      color = o.override ? o.roof : '#2f8fb5';
    block(g, W, D, h, stock('wood', wood, { flow: 'siding', size: 0.16 }), trim, '#b9b3a6');
    posts(g, W, D, 0.3, h - 0.3, trim, 0.2);
    const [f, r, b, l] = faces(g, W, D);
    // Plank walls: a dark seam every half metre.
    for (const [i, ff] of [f, r, b, l].entries())
      for (let y = 0.85; y < h - 0.3; y += 0.5)
        box(ff, tint(wood, trim, 0.5), 0, y, 0.012, (i % 2 ? D : W) - 0.3, 0.035, 0.03);
    door(f, 0, 1.0, 2.0, { wood: '#b5683a', frame: trim, sash: white });
    steps(f, 0, 1.4, STEP, 1, 0.3);
    pane(f, -1.6, 1.8, 0.9, 0.85, { frame: trim, sash: white });
    pane(r, 0, 1.8, 1.0, 0.85, { frame: trim, sash: white });
    pane(l, 0, 1.8, 1.0, 0.85, { frame: trim, sash: white });
    pane(b, 0, 1.8, 1.2, 0.85, { frame: trim, sash: white });
    roof(g, 0, h, 0, W + 0.62, D + 0.6, 1.35, color, {
      wall: wood,
      timberColor: trim,
      cols: 6,
      rows: 3,
    });
    gableEnds(g, W, D, h, 1.35, color, trim, true);
    // A fish on a hanging board, a rod against the wall and a keg for the catch.
    box(f, trim, 1.6, 2.75, 0.3, 0.07, 0.07, 0.6);
    box(f, white, 1.6, 2.32, 0.52, 1.0, 0.62, 0.06);
    icon(f, 'fish', color, 1.6, 2.32, 0.556, 0.78);
    beam(f, trim, [2.1, 0.1, 0.2], [2.35, 3.3, 0.1], 0.03, 0.5, 5);
    cyl(f, wood, -2.25, 0.36, 0.45, 0.3, 0.72, 10, 0.86, 0.86);
    cyl(f, trim, -2.25, 0.36, 0.45, 0.335, 0.1, 10);
  },
  bikeshop: (g, o) => {
    const c = o.override ? o.roof : '#528d80',
      k = store(g, o, { w: 9, d: 7, color: c, roof: 'hip' });
    roundSign(k.f, 0, k.h + 0.62, 0.34, 0.86, c, null);
    plaque(k.f, titleOf(o) || placeName('Bike Shop'), 0, 2.97, 0.735, 2.75, 0.29, '#375b56', 0.4);
    const from = k.f.children.length;
    bicycle(k.f, 0, k.h + 0.66, 0.475, 0.92, white);
    litFrom(k.f, from, 0.7);
  },
  restaurant: (g, o) => {
    const c = o.override ? o.roof : '#b65743',
      k = store(g, o, { w: 9, d: 7, color: c, roof: 'hip', wall: '#fff6e0' });
    roundSign(k.f, 0, k.h + 0.6, 0.34, 0.8, c, null);
    plaque(k.f, titleOf(o) || copy('scenery.restaurant'), 0, 2.97, 0.735, 2.75, 0.29, '#67403b', 0.4);
    lit(icon(k.f, 'bowl', white, 0, k.h + 0.44, 0.47, 0.72), 0.7);
    // Three wisps of steam over the bowl.
    for (const [i, x] of [-0.24, 0, 0.24].entries())
      lit(
        box(
          k.f,
          white,
          x,
          k.h + 0.9 + (i === 1 ? 0.06 : 0),
          0.47,
          0.07,
          i === 1 ? 0.34 : 0.24,
          0.02,
        ),
        0.7,
      );
    for (const sx of [-1, 1]) lantern(k.f, sx * 1.25, 2.1, 0.075, 0.8);
  },
  prizecorner: (g, o) => {
    const c = o.override ? o.roof : '#bb9049',
      k = store(g, o, { w: 7, d: 6, h: 3.5, color: c });
    roundSign(k.f, 0, k.h + 0.5, 0.34, 0.7, '#a64b65', 'star', '#debf72');
    plaque(k.f, titleOf(o) || placeName('Prize Exchange'), 0, 2.96, 0.735, 2.77, 0.29, '#674d32', 0.4);
  },
  gamecorner: (g, o) => {
    const c = o.override ? o.roof : '#a64b65',
      gold = '#c3a35e',
      k = store(g, o, { w: 12, d: 9, h: 4.3, color: c, roof: 'vault', rise: 2.0, double: true });
    // The marquee: a long lit board with three stars between rows of lamps.
    const from = k.f.children.length;
    slab(group(k.f, 0, 0, 0.36), white, 0, k.h - 0.1, 0, 6.6, 1.5, 0.34, 0.16);
    box(k.f, '#57405f', 0, k.h + 0.65, 0.54, 6.2, 1.12, 0.04);
    for (const sx of [-1, 1]) icon(k.f, 'star', gold, sx * 2.7, k.h + 0.65, 0.57, 0.43);
    letters(k.f, titleOf(o) || placeName('Game Corner'), 0, k.h + 0.65, 0.572, 4.8, 0.52, '#ffe7b2');
    for (let i = 0; i < 12; i++)
      for (const y of [-0.66, 0.66])
        icon(k.f, 'diamond', gold, -3.02 + i * 0.55, k.h + 0.65 + y, 0.565, 0.17);
    litFrom(k.f, from, 0.9);
    for (const sx of [-1, 1]) {
      box(k.f, gold, sx * (k.W / 2 - 0.25), 2.2, 0.08, 0.2, 3.6, 0.14);
      lantern(k.f, sx * 1.45, 2.3, 0.075, 0.9);
    }
  },
  celadonmansion: (g, o) => {
    const W = 9.3,
      D = 7.2,
      h = 10.4,
      wall = '#dbd1b9',
      trim = '#9b7956',
      c = o.override ? o.roof : '#5c897a';
    block(g, W, D, h, wall, trim, '#c4b6a2');
    const ff = faces(g, W, D),
      f = ff[0];
    door(f, 0, 1.8, 2.5, { frame: trim, wood: '#b5683a', sash: white, glazed: true, double: true });
    steps(f, 0, 2.3, STEP, 2, 0.3);
    portico(f, 0, 3.2, 3.1, 0.6, c, trim, false);
    plaque(f, titleOf(o) || placeName('Celadon Mansion'), 0, 3.13, 0.75, 3.0, 0.28, '#4b5042');
    for (const sx of [-1, 1]) pane(f, sx * 3.1, 2.0, 1.5, 1.2, { frame: trim, sash: white });
    for (const i of [1, 2, 3]) {
      pane(ff[i], -2.0, 2.0, 1.4, 1.2, { frame: trim, sash: white });
      pane(ff[i], 2.0, 2.0, 1.4, 1.2, { frame: trim, sash: white });
    }
    storeys(ff, W, D, 3, 4.75, 2.45, trim);
    for (let k = 1; k < 4; k++)
      slab(g, trim, 0, 1.05 + k * 2.45, 0, W + 0.16, 0.14, D + 0.16, 0.16);
    // A flat roof with a parapet, and the little house on top that every visitor remembers.
    slab(g, c, 0, h - 0.02, 0, W + 0.4, 0.3, D + 0.36, 0.2);
    box(g, '#d9cbb4', 0, h + 0.29, 0, W - 0.3, 0.05, D - 0.3);
    const top = group(g, 1.6, h + 0.3, -0.6);
    box(top, wall, 0, 0.9, 0, 3.2, 1.8, 2.6);
    roof(top, 0, 1.8, 0, 3.6, 3.0, 0.75, c, { wall, cols: 4, rows: 2 });
    door(group(top, 0, 0, 1.3), -0.6, 0.8, 1.5, {
      frame: trim,
      wood: '#b5683a',
      sash: white,
      base: 0,
    });
    pane(group(top, 0, 0, 1.3), 0.75, 0.95, 0.7, 0.6, { frame: trim, sash: white, ledge: false });
    cyl(g, '#aeb7bf', -2.9, h + 0.85, -1.6, 0.6, 1.1, 12);
    cyl(g, '#8d98a3', -2.9, h + 1.45, -1.6, 0.64, 0.1, 12);
  },
  hotel: (g, o) => {
    const W = 9.3,
      D = 7.2,
      h = 8.1,
      c = o.override ? o.roof : '#3f78c4',
      trim = '#3f78c4',
      wall = '#fff6e0';
    block(g, W, D, h, wall, white, STONE);
    const ff = faces(g, W, D),
      f = ff[0],
      win = { frame: trim, sash: white, shutters: null };
    door(f, 0, 1.9, 2.5, { frame: trim, wood: '#eef3f5', sash: white, glazed: true, double: true });
    steps(f, 0, 2.4, STONE, 2, 0.3);
    portico(f, 0, 3.6, 3.15, 0.75, c, white, false);
    plaque(f, titleOf(o) || copy('scenery.hotel'), 0, 3.17, 0.867, 3.15, 0.28, '#334c65', 0.34);
    for (let k = 0; k < 3; k++) {
      const y = 2.05 + k * 2.5;
      for (const [i, face] of ff.entries())
        for (const x of i % 2 ? [-1.9, 1.9] : [-3.2, -1.2, 1.2, 3.2]) {
          if (i === 0 && k === 0 && Math.abs(x) < 2) continue;
          pane(face, i === 0 && k > 0 && Math.abs(x) < 2 ? x * 0.9 : x, y, 1.05, 1.15, win);
        }
      if (k) slab(g, white, 0, y - 1.05, 0, W + 0.14, 0.12, D + 0.14, 0.16);
    }
    slab(g, white, 0, h - 0.02, 0, W + 0.5, 0.2, D + 0.46, 0.2);
    hip(g, 0, h + 0.16, 0, W + 0.66, D + 0.62, 1.7, c, false, 0.34);
    // A blade sign with a crescent moon, lit at night.
    const from = f.children.length;
    box(f, c, W / 2 - 0.5, 5.3, 0.36, 0.14, 2.3, 0.72);
    for (const s of [-1, 1]) {
      const side = group(f, W / 2 - 0.5 + s * 0.075, 5.3, 0.36, (s * PI) / 2);
      icon(side, 'moon', '#ffe27a', 0, 0.45, 0.005, 0.5);
      icon(side, 'star', '#ffe27a', 0, -0.4, 0.005, 0.34);
    }
    litFrom(f, from, 0.7);
  },
  pokemonlab: (g, o) => {
    const c = o.override ? o.roof : '#517b9b',
      k = store(g, o, { w: 12, d: 8, h: 4.0, color: c, double: true, awning: false });
    box(k.f, c, 0, 3.16, 0.46, 3.4, 0.16, 0.95);
    box(k.f, white, 0, 3.06, 0.48, 3.52, 0.08, 1.0);
    roundSign(k.f, 0, k.h + 0.7, 0.3, 0.8, c, 'flask');
    plaque(k.f, titleOf(o) || placeName('SloppyMon Lab'), 0, 3.11, 0.968, 3.32, 0.26, '#354d60', 0.34);
    // Skylights and a dish on the roof.
    for (const x of [-3.4, -1.7, 1.7, 3.4])
      lit(box(g, stock('glass', '#8fd6f2'), x, k.h + 0.62, -0.6, 1.2, 0.1, 2.6), 0.6);
    cyl(g, '#aeb7bf', 4.4, k.h + 0.95, 2.2, 0.07, 0.8, 6);
    const dish = cyl(g, '#e6ebef', 4.4, k.h + 1.45, 2.2, 0.55, 0.14, 14, 1, 0.35);
    dish.rotation.set(0.9, 0.6, 0);
    louver(group(g, -4.3, k.h + 0.75, 2.3), 0, 0, 0.9, 0.4, k.dark, 3);
  },
  gatehouse: (g, o) => {
    const c = o.override ? o.roof : '#637f66',
      k = store(g, o, {
        w: 10,
        d: 8,
        h: 3.9,
        color: c,
        double: true,
        awning: false,
        wall: '#f4f1e8',
        through: true,
      });
    // A gate is walked through: the same doors on the north side, and a striped bar over each.
    for (const face of [k.f, k.b]) {
      box(face, white, 0, 3.2, 0.14, 3.0, 0.34, 0.2);
      for (let i = 0; i < 6; i++)
        box(face, i % 2 ? '#2e3848' : '#ffd23f', -1.25 + i * 0.5, 3.2, 0.25, 0.5, 0.26, 0.04);
    }
    cyl(g, '#aeb7bf', 3.2, k.h + 0.75, -2.2, 0.5, 0.5, 12);
  },
  underground: (g, o) => {
    const c = o.override ? o.roof : '#aa845c',
      k = store(g, o, {
        w: 6,
        d: 5,
        h: 3.2,
        color: c,
        double: true,
        awning: false,
        wall: '#f4ecd8',
      });
    roundSign(k.f, 0, k.h + 0.5, 0.3, 0.62, ink, 'arrow', '#ffd23f');
  },
};
export const quarterKinds = new Set(Object.keys(kinds));
export function quarter(g, kind, o) {
  kinds[kind](g, o);
}
