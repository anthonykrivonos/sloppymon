// Fuchsia Gym, Koga: a ninja's hall of straw mats and paper screens, crossed by walls of glass
// that are all but invisible. Only a thin line of light along the top gives each one away.
import { Room, TAU, arc, sheer } from './kit.js';
import { shell, tiles, ink } from './shell.js';
import { doormat, plant, pool } from './props.js';
import { statues, badge, mark } from './gymkit.js';

const PLUM = '#6f5488',
  DEEP = '#43324f',
  PAPER = '#fff6e4',
  PINK = '#ff7ad9';

// A wall of glass from (x0, z0) to (x1, z1), along x or along z.
export function glass(r, x0, z0, x1, z1) {
  const xc = (x0 + x1) / 2,
    zc = (z0 + z1) / 2,
    w = Math.max(0.06, Math.abs(x1 - x0)),
    d = Math.max(0.06, Math.abs(z1 - z0)),
    h = 1.5;
  r.box(sheer(ink('#e6d9ff'), 0.16), xc, 0.03, zc, w, h, d, { r: 0, m: 'glass' });
  r.box(ink(PINK, 'raw', 1.5), xc, h + 0.03, zc, w + 0.01, 0.03, d + 0.01, {
    r: 0,
    m: 'glow:edge',
  });
  r.box(ink('#5a4a70'), xc, 0, zc, w + 0.04, 0.045, d + 0.04, { r: 0 });
  for (const [px, pz] of [
    [x0, z0],
    [x1, z1],
  ])
    r.cyl(ink('#8e7fa8'), px, 0, pz, 0.045, h + 0.07, { seg: 6, b: 0, m: 'gloss' });
  // a glint or two on the pane
  const along = w > d;
  for (let i = 0; i < Math.max(1, Math.round((along ? w : d) / 2.2)); i++) {
    const t = (i + 0.5) / Math.max(1, Math.round((along ? w : d) / 2.2)) - 0.5,
      gx = xc + (along ? t * w : 0),
      gz = zc + (along ? 0 : t * d);
    r.glow(ink('#ffffff', 'raw'), gx, 1.05, gz + (along ? 0.04 : 0), 0.34, {
      k: 0.2,
      rz: 0.1,
      face: along ? 'south' : 'east',
    });
  }
  r.solid(xc, zc, w, d);
}
// A paper lantern on the far wall.
export function lantern(r, x, y, z) {
  r.ball(ink('#ffb86b', 'raw', 1.3), x, y, z + 0.24, 0.2, 0.27, 0.2, {
    seg: 12,
    rings: 7,
    m: 'glow',
  });
  for (const dy of [-0.27, 0.27])
    r.cyl(ink(DEEP), x, y + dy - 0.03, z + 0.24, 0.1, 0.06, { seg: 10, b: 0.01 });
  r.rod(ink(DEEP), [x, y + 0.3, z + 0.24], [x, y + 0.5, z + 0.02], 0.012, { seg: 4 });
  r.glow(ink('#ffb86b', 'raw'), x, y, z + 0.05, 1.0, { k: 0.22 });
}
// A candle on a tall stand.
export function candle(r, x, z) {
  r.puck(ink(DEEP), x, 0, z, 0.2, 0.05, { r: 0.02, seg: 12 });
  r.cyl(ink(DEEP), x, 0.04, z, 0.03, 1.15, { seg: 6, b: 0 });
  r.puck(ink(DEEP), x, 1.18, z, 0.12, 0.03, { r: 0.01, seg: 10, bottom: true });
  r.cyl(ink(PAPER), x, 1.21, z, 0.04, 0.16, { seg: 6, b: 0 });
  r.lathe(
    ink('#ffd98a', 'raw', 1.8),
    x,
    1.37,
    z,
    [
      [0, 0],
      [0.035, 0.03, 's'],
      [0.025, 0.08, 's'],
      [0, 0.14],
    ],
    { seg: 6, m: 'glow:flame' },
  );
  r.glow(ink('#ffc46b', 'raw'), x, 1.45, z + 0.06, 0.6, { k: 0.3, m: 'halo:flame' });
  r.blot(x, z, 0.22, { a: 0.26 });
  r.solid(x, z, 0.36, 0.36);
}
// A straw training post with a target.
export function dummy(r, x, z) {
  r.cyl(ink('#8a6a4c'), x, 0, z, 0.07, 1.5, { seg: 8, b: 0 });
  r.cyl(ink('#e0c887'), x, 0.55, z, 0.2, 0.8, { seg: 12, b: 0.03 });
  for (const y of [0.7, 0.95, 1.2])
    r.lathe(
      ink('#b98a4e'),
      x,
      y,
      z,
      [
        [0.2, 0],
        [0.215, 0.015, 's'],
        [0.2, 0.03],
      ],
      { seg: 12 },
    );
  r.wall(ink('#e8483f', 'south'), arc(x, 0.98, 0.1, 0, TAU, 12), z + 0.203);
  r.wall(ink(PAPER, 'south'), arc(x, 0.98, 0.05, 0, TAU, 10), z + 0.205);
  r.box(ink('#8a6a4c'), x, 1.3, z, 0.9, 0.07, 0.07, { r: 0.02 });
  r.blot(x, z, 0.3, { a: 0.28 });
  r.solid(x, z, 0.5, 0.5);
}

/** Fuchsia Gym. */
export function gymFuchsia() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.1,
    wall: { upper: '#f3eaf6', dado: PLUM, rail: DEEP, base: '#372a42', cap: DEEP },
  });
  // paper screens between dark posts, under a beam
  for (let i = 0; i <= 8; i++)
    r.box(ink(DEEP, 'south'), -hw + i * 1.75, 1.19, north + 0.04, 0.14, 3.81, 0.08, { r: 0.02 });
  r.box(ink(DEEP, 'south'), 0, 3.3, north + 0.05, hw * 2, 0.16, 0.1, { r: 0.02 });
  for (let i = 0; i < 8; i++) {
    const x = -hw + 0.875 + i * 1.75;
    r.panel(ink(PAPER, 'south'), x, 2.245, 1.61, 1.95, north + 0.004);
    for (let k = 1; k < 4; k++)
      r.panel(ink('#8e7fa8', 'south'), x - 0.805 + k * 0.4025, 2.245, 0.025, 1.95, north + 0.006);
    for (let k = 1; k < 4; k++)
      r.panel(ink('#8e7fa8', 'south'), x, 1.27 + k * 0.4875, 1.61, 0.025, north + 0.006);
  }
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    sx: 2,
    sz: 1,
    gap: 0.07,
    cols: ['#e3dea2', '#dad594'],
    grout: '#5f7d52',
  });
  doormat(r, PLUM, { edge: '#f3d9ff' });
  statues(r, {
    stone: '#d5c9e2',
    pale: '#ece4f3',
    base: '#8e7fa8',
    gym: 'Fuchsia Gym',
    plate:
      'Fuchsia City Pokémon Gym. Leader: Koga, the master of poison and of patience. Winners so far: Blue.',
  });

  // the walls of glass: east past the first, back west along the passage, then north
  glass(r, -6.95, 1.4, 2.7, 1.4);
  glass(r, -2.7, -1.0, 6.95, -1.0);
  glass(r, -1.0, 1.4, -1.0, 0.3);
  glass(r, 3.0, -1.0, 3.0, 0.1);
  glass(r, -2.0, -1.0, -2.0, -3.0);

  // Koga's place: his mark, a folding screen, candles, lanterns and the Soul Badge
  mark(r, 0, -3.5, 1.1, [DEEP, '#f3d9ff', PLUM]);
  for (let i = 0; i < 6; i++) {
    const x = -1.5 + i * 0.6,
      z = north + 0.5 + (i % 2 ? 0.12 : -0.02);
    r.box(ink(i % 2 ? '#7d6199' : PLUM), x, 0.04, z, 0.62, 1.85, 0.05, {
      r: 0.015,
      ry: i % 2 ? 0.26 : -0.26,
    });
    r.box(ink('#f2c14e'), x, 1.84, z, 0.62, 0.05, 0.06, {
      r: 0.015,
      ry: i % 2 ? 0.26 : -0.26,
      m: 'gloss',
    });
  }
  r.wall(ink('#f6e3a1', 'south'), arc(0.3, 1.25, 0.3, 0, TAU, 20), north + 0.66);
  r.shadow(0, north + 0.55, 3.7, 0.4, { a: 0.3 });
  r.solid(0, north + 0.5, 3.8, 0.5);
  candle(r, -1.9, -3.9);
  candle(r, 1.9, -3.9);
  for (const x of [-5.25, -1.75, 1.75, 5.25]) lantern(r, x, 3.95, north);
  badge(r, 'soul', 0, 4.1, north, 0.6, { rim: '#f2c14e', field: '#fff4fb', glow: '#ffd9f2' });
  // training posts, a rack of throwing stars, bonsai
  dummy(r, 4.4, -3.9);
  dummy(r, 5.6, -3.1);
  for (let i = 0; i < 5; i++) {
    const zc = -3.9 + i * 0.6,
      pts = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + i,
        q = k % 2 ? 0.07 : 0.2;
      pts.push([zc + Math.sin(a) * q, 2.0 + (i % 2) * 0.5 + Math.cos(a) * q]);
    }
    r.side(ink('#c9d1da', 'west'), pts, -hw + 0.012, 1, { concave: true, m: 'gloss' });
  }
  r.box(ink(DEEP, 'west'), -hw + 0.02, 1.6, -2.7, 0.04, 1.3, 3.1, { r: 0.012 });
  for (const [x, z] of [
    [-6.2, -4.5],
    [6.3, 3.9],
    [-6.3, 3.9],
  ]) {
    r.slab(ink(DEEP), x, 0, z, 0.7, 0.4, 0.7, { cr: 0.06, r: 0.025 });
    r.at(x, 0.4, z, 0, () =>
      plant(r, 0, 0, {
        kind: 'bush',
        s: 0.62,
        pot: '#8e7fa8',
        solid: false,
        leaf: ['#4fae5f', '#3f9a52'],
      }),
    );
    r.shadow(x, z, 0.7, 0.7, { a: 0.28 });
    r.solid(x, z, 0.7, 0.7);
  }
  pool(r, 0, -3.5, 2.4, '#ffe7c4', 0.1);

  const edge = r.own('glow:edge'),
    flame = r.own('halo:flame');
  r.own('glow:flame');
  r.tick((t) => {
    edge.color.setScalar(0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.4)));
    flame.opacity = 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 5.3);
  });
  // company and things to use
  r.company(
    'Juggler',
    'juggler',
    -4.5,
    3.0,
    0.7,
    'Walls you cannot see! Watch for the thin line of light along the top. I juggled into three of them this morning.',
  );
  r.company(
    'Tamer',
    'tamer',
    4.7,
    -2.3,
    -0.6,
    'Koga’s Venonat scatter powder that puts a whole team to sleep. Wings and strong minds get through.',
  );
  r.company(
    'Juggler',
    'juggler',
    -4.5,
    -3.7,
    0.8,
    'East, back west, then north: I tell everyone. Master Koga says the walls test patience, not eyesight.',
  );
  r.use(
    'Touch the glass',
    0,
    1.4,
    'Wall of glass',
    'Cold, and perfectly clean. Your breath clouds it, and for a moment you can see the whole wall.',
    { reach: 1.0, h: 1.8 },
  );
  r.use(
    'Look at the throwing stars',
    -hw,
    -2.7,
    'Rack',
    'Throwing stars, polished and counted. One peg is empty.',
    { reach: 1.9, h: 3.1 },
  );
  r.use(
    'Look at the training post',
    4.4,
    -3.9,
    'Training post',
    'Straw wound tight round a post. The target has been hit so often that the paint is gone from its middle.',
    { reach: 1.3, h: 1.8 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -3.5 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
