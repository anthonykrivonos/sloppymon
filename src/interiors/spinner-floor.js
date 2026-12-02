// Original industrial floors. Every navigable arrow and brake is drawn from exactly the
// board the motion solver reads. Large silhouettes + steady contrast, no flashing or moving
// camera. Low, fused dividers leave the tracks legible from the existing near player camera.
import { Room, PI, arc } from './kit.js';
import { shell, tiles, ink, dye, FLOOR } from './shell.js';
import { etch } from './inscription.js';
import { SPINNER_EYE_HEIGHT } from '../spinners/view.js';
import {
  DIR,
  CELL,
  plans,
  center,
  cellAt,
  tile,
  landing,
  isArrow,
  B1_GATE_X,
} from '../spinners/board.js';
import { copy } from '../locales/world/index.js';
const floorH = FLOOR + 0.012,
  steel = '#42515d',
  lip = '#9bafb0',
  ivory = '#fff3cd',
  dark = '#202b33';
const pigment = (n) => (n === 3 ? '#ffcf61' : '#9fe7fa');
const coords = (p) => [p.x, p.z];
export function plate(r, x, z, d, n) {
  const color = pigment(n),
    L = CELL;
  r.slab(dye('brushed', steel), x, FLOOR, z, L * 0.93, 0.018, L * 0.93, { r: 0.008, cr: 0.053 });
  r.rect(ink(dark, 'up'), x, z, L * 0.84, L * 0.84, floorH + 0.012);
  if (isArrow(d)) {
    const [dx, dz] = DIR[d];
    // One broad arrowhead and a separated tail, readable without color or animation.
    const shape = (pts) =>
      pts.map(([side, ahead]) => [x - dz * side + dx * ahead, z + dx * side + dz * ahead]);
    r.floor(
      ink(color, 'up'),
      shape([
        [0, 0.405],
        [0.365, -0.035],
        [0.15, -0.035],
        [0.15, -0.212],
        [-0.15, -0.212],
        [-0.15, -0.035],
        [-0.365, -0.035],
      ]),
      floorH + 0.016,
      { concave: true },
    );
    r.floor(
      ink(ivory, 'up'),
      shape([
        [-0.15, -0.267],
        [0.15, -0.267],
        [0.15, -0.36],
        [-0.15, -0.36],
      ]),
      floorH + 0.017,
    );
  } else {
    r.floor(ink('#e5ffda', 'up'), arc(x, z, 0.393, PI / 8, PI / 8 + PI * 2, 8), floorH + 0.016);
    r.floor(ink('#33473f', 'up'), arc(x, z, 0.303, PI / 8, PI / 8 + PI * 2, 8), floorH + 0.018);
    for (const off of [-0.092, 0.092])
      r.rect(ink('#f0ffdd', 'up'), x + off, z, 0.097, 0.31, floorH + 0.02);
  }
}
function bumper(r, c0, c1, row, n) {
  const first = center(c0, row),
    last = center(c1, row),
    w = (c1 - c0 + 1) * CELL,
    x = (first.x + last.x) / 2,
    z = first.z;
  const height = (row === 0 ? 0.82 : row === 10 ? 0.22 : 0.41) + (row % 3) * 0.045;
  r.slab(
    dye('brushed', n === 3 ? '#69757b' : '#5f6c78'),
    x,
    0.008,
    z,
    w - 0.024,
    height,
    CELL - 0.024,
    { cr: 0.045, r: 0.018 },
  );
  r.rect(ink('#384751', 'up'), x, z, w - 0.12, CELL - 0.1, height + 0.01);
  for (const s of [-1, 1])
    r.rect(
      ink(n === 3 ? '#ba8d59' : '#729caf', 'up'),
      x,
      z + s * 0.424,
      w - 0.16,
      0.043,
      height + 0.014,
    );
  r.solid(x, z, w, CELL, true);
}
// The floor code lettered over a landing comes from where its stairs lead, not from the wording of
// the prompt: floors 2–5 of the building are B1F–B4F.
const FLOOR_CODE = { 2: 'B1F', 3: 'B2F', 4: 'B3F', 5: 'B4F' };
function port(r, p, title, to, arrive, kind = 'stairs', board = null) {
  const { x, z } = p;
  r.rect(ink('#33434c', 'up'), x, z, 0.92, 0.9, floorH);
  if (kind === 'lift') {
    for (const s of [-1, 1]) {
      r.rect(ink('#a2b4bc', 'up'), x + s * 0.207, z, 0.385, 0.68, floorH + 0.003);
      r.rect(ink('#384b54', 'up'), x + s * 0.207, z + 0.19, 0.23, 0.06, floorH + 0.008);
    }
  } else
    for (let j = 0; j < 5; j++) {
      const z0 = z - 0.27 + j * 0.139,
        rise = 0.028 + (4 - j) * 0.027;
      r.slab(dye('brushed', '#697c84'), x, FLOOR + 0.01, z0, 0.78, rise, 0.145, { r: 0.008 });
      r.rect(ink('#d7ceae', 'up'), x, z0 + 0.055, 0.72, 0.031, FLOOR + 0.012 + rise);
    }
  // Mount the landing labels/doors at a real bulkhead edge. No freestanding sign or
  // knee-high invisible obstacle on the walking lane.
  if (board) {
    const [c, row] = cellAt(p),
      [dc, dr] = [
        [0, -1],
        [1, 0],
        [-1, 0],
        [0, 1],
      ].find(([i, j]) => tile(board, c + i, row + j) === '#');
    const wx = x + dc * CELL * 0.51,
      wz = z + dr * CELL * 0.51,
      angle = Math.atan2(-dc, -dr);
    r.at(wx, 0, wz, angle, () => {
      const y = kind === 'lift' ? 1.79 : 1.02;
      if (kind === 'lift') {
        r.box(dye('brushed', '#303c46'), 0, 0, 0.015, 0.98, 1.78, 0.08, { r: 0.015 });
        for (const side of [-1, 1])
          r.box(dye('brushed', '#9ca8ab'), side * 0.221, 0.045, 0.07, 0.423, 1.63, 0.042, {
            r: 0.008,
          });
        r.panel(ink('#e0f0c8', 'south'), 0.31, 1.2, 0.11, 0.08, 0.096);
      }
      r.box(dye('brushed', dark), 0, y, 0.035, 0.98, 0.39, 0.068, { r: 0.012 });
      etch(
        r,
        kind === 'lift' ? copy('spinnerFloor.liftPlate') : FLOOR_CODE[to],
        0,
        y + 0.1,
        0.074,
        0.18,
        ink(ivory, 'south'),
      );
    });
  }
  r.stairs(title, x, z, to, coords(arrive), { reach: 0.92, h: 1.2, announce: true });
}
export function spinnerFloor(n) {
  const b = plans[n],
    r = new Room(),
    back = -6.14;
  shell(r, {
    w: 14.55,
    north: back,
    // These two machine halls use a high puzzle camera. Keep its eye below the ceiling,
    // joists and suspended lights without losing the ceiling when viewed from the room.
    h: SPINNER_EYE_HEIGHT + 0.8,
    dadoH: 1.16,
    wall: {
      upper: n === 3 ? '#abb3b3' : '#909fa7',
      dado: '#687782',
      rail: n === 3 ? '#b78c51' : '#657f91',
      base: '#353f48',
      cap: lip,
    },
  });
  tiles(r, {
    x0: -7.15,
    x1: 7.15,
    z0: back,
    z1: 6.37,
    size: CELL,
    cols: n === 3 ? ['#c1beb0', '#bcbbae'] : ['#b5bfc1', '#aeb8be'],
    grout: '#6b777a',
  });
  for (let row = 0; row < b.rows.length; row++)
    for (let col = 0; col < 13; col++) {
      const t = b.rows[row][col];
      if (t === '#') {
        const at = col;
        while (b.rows[row][col + 1] === '#') col++;
        bumper(r, at, col, row, n);
        continue;
      }
      if (t === 'o' || isArrow(t)) {
        const { x, z } = center(col, row);
        plate(r, x, z, t, n);
      }
    }
  // Repair bays / hardware: fragments above the collision envelope, fused into the room meshes.
  const legend = n === 3 ? copy('spinnerFloor.b2fLegend') : copy('spinnerFloor.b3fLegend');
  r.box(dye('brushed', '#394750'), -1.65, 2.05, back + 0.061, 4.75, 0.7, 0.08, { r: 0.02 });
  etch(r, legend, -1.65, 2.25, back + 0.109, 0.22, ink(ivory, 'south'));
  for (let i = 0; i < 4; i++)
    r.box(dye('brushed', '#839199'), -0.4 + i * 1.53, 1.45, back + 0.07, 0.88, 0.14, 0.13, {
      r: 0.025,
    });
  if (n === 3) {
    port(r, landing(3, 'entry'), copy('spinnerFloor.b2fUpMainHall'), 2, { x: 3.8, z: -3.45 }, 'stairs', b);
    port(r, landing(3, 'deep'), copy('spinnerFloor.b2fDownB3f'), 4, landing(4, 'entry'), 'stairs', b);
    port(r, landing(3, 'lift'), copy('spinnerFloor.b2fEnterLift'), 7, { x: 0, z: 1.2 }, 'lift', b);
    port(r, landing(3, 'west'), copy('spinnerFloor.b2fUpWestLanding'), 2, { x: -4.13, z: 3.85 }, 'stairs', b);
    const p = center(2, 9);
    r.use(
      copy('spinnerFloor.freightTagPrompt'),
      p.x,
      p.z,
      copy('spinnerFloor.freightTagName'),
      copy('spinnerFloor.freightTagText'),
      { reach: 0.72, h: 1.0 },
    );
    const q = center(4, 3);
    r.use(
      copy('spinnerFloor.routingChartPrompt'),
      q.x,
      q.z,
      copy('spinnerFloor.routingChartName'),
      copy('spinnerFloor.routingChartText'),
      { reach: 0.72, h: 1.0 },
    );
  } else {
    port(r, landing(4, 'entry'), copy('spinnerFloor.b3fUpB2f'), 3, landing(3, 'deep'), 'stairs', b);
    port(r, landing(4, 'key'), copy('spinnerFloor.b3fDownStoreroom'), 5, { x: -5.7, z: -1.7 }, 'stairs', b);
    const p = center(2, 2);
    r.use(
      copy('spinnerFloor.storesPlacardPrompt'),
      p.x,
      p.z,
      copy('spinnerFloor.storesPlacardName'),
      copy('spinnerFloor.storesPlacardText'),
      { reach: 0.72, h: 1.0 },
    );
  }
  return {
    obj: r.build(),
    solids: r.solids,
    bounds: { minX: -6.88, maxX: 6.88, minZ: -5.78, maxZ: 5.78 },
    label: n === 3 ? 'Rocket Hideout · B2F · Sorting works' : 'Rocket Hideout · B3F · Relay works',
    spinner: b,
  };
}
export function b1ReturnLanding(r) {
  const x = B1_GATE_X;
  for (const [a, b] of [
    [-5.3, 1.85],
    [3.83, 5.8],
  ]) {
    r.box(dye('brushed', '#657580'), x, 0, (a + b) / 2, 0.16, 0.81, b - a, { r: 0.024 });
    r.box(dye('brass', '#ae9571'), x, 0.8, (a + b) / 2, 0.19, 0.05, b - a, { r: 0.009 });
    r.solid(x, (a + b) / 2, 0.19, b - a, true);
  }
  // A narrow mechanical exit. Deliberately NOT a spinner or a teleport.
  for (const z of [2.45, 3.2]) r.rect(ink('#303a41', 'up'), x, z, 0.85, 0.24, floorH);
  r.floor(
    ink('#fff0bf', 'up'),
    [
      [x - 0.26, 2.55],
      [x + 0.34, 2.83],
      [x - 0.26, 3.11],
    ],
    floorH + 0.007,
  );
  r.box(dye('brushed', dark), x, 0.86, 1.71, 0.79, 0.32, 0.08, { r: 0.012 });
  etch(r, copy('spinnerFloor.exitPlate'), x, 0.935, 1.757, 0.14, ink(ivory, 'south'));
  r.use(
    copy('spinnerFloor.exitSignPrompt'),
    x + 0.48,
    2.83,
    copy('spinnerFloor.exitSignName'),
    copy('spinnerFloor.exitSignText'),
    { reach: 0.83, h: 1 },
  );
  port(r, { x: -4.13, z: 3.85 }, copy('spinnerFloor.b1DownLiftBank'), 3, landing(3, 'west'));
}
