// Route 5's small boarding house and the two pedestrian subways underneath Saffron.
import { Room } from './kit.js';
import { done, house } from './cottages.js';
import { stairwell, cushion } from './homes.js';
import { doormat, plant, rug, sconce, sofa, table, windowN } from './props.js';
import { shell, tiles, dye } from './shell.js';
import { etch } from './inscription.js';
import { copy } from '../locales/world/index.js';
import { placeName, term } from '../locales/names/index.js';

const routes = [
  [5, 6],
  [7, 8],
];
export const passageFor = (id) =>
  routes.find((pair) => pair.some((n) => id === `underground-${n}`));
const paint = { 5: '#315b78', 6: '#376880', 7: '#39664e', 8: '#726181' };
// What a route is called on a sign and in a prompt: its name from the names catalog.
const routeName = (n) => placeName(`Route ${n}`);
function plate(r, text, x, y, z, width, colour) {
  r.box(dye('enamel', colour), x, y, z, width, 0.49, 0.045, { r: 0.016 });
  etch(r, text, x, y + 0.12, z + 0.024, 0.24, dye('enamel', '#fff6de'));
}
export function dayCareRoom() {
  const r = new Room(),
    m = house(r, { upper: '#efe5cf', dado: '#a5b7a1', rail: '#687d70', base: '#5c6656' });
  doormat(r, '#668776');
  windowN(r, -2.5, 1.9, 2.6, 1.45, { z: m.north, curtain: '#a1a885' });
  rug(r, -2.4, -1.55, 3.1, 2.75, ['#899886', '#eff0d9', '#b7c1a5']);
  cushion(r, -2.6, -1.65, '#9d715c');
  r.lathe(
    dye('brushed', '#bfc1b5'),
    -1.7,
    0.065,
    -1.0,
    [
      [0.2, 0],
      [0.24, 0.12],
      [0.2, 0.13],
      [0.15, 0.03],
      [0, 0.03],
    ],
    { seg: 20 },
  );
  r.solid(-2.6, -1.65, 1.15, 0.75);
  r.solid(-1.7, -1, 0.48, 0.48);
  table(r, 1.5, -0.75, 2.55, 0.86, 0.9, { top: '#947254', leg: '#695644' });
  // Open check-in book; the keeper works on the far side of the desk.
  r.slab(dye('hide', '#755346'), 1.52, 0.9, -0.75, 0.65, 0.035, 0.42, { cr: 0.02 });
  for (const x of [1.37, 1.67])
    r.box(dye('paper', '#efe8d9'), x, 0.936, -0.75, 0.285, 0.025, 0.39, { r: 0.008 });
  plate(r, term('dayCare').toUpperCase(), 1.5, 2.0, m.north + 0.04, 2.1, '#476451');
  plant(r, 4, m.north + 0.5, { s: 0.8, kind: 'broad' });
  return done(r, { x: 1.5, z: -1.62 }, m);
}

export function undergroundRoom(b, floor, pair) {
  const r = new Room(),
    here = pair.find((n) => b.id === `underground-${n}`),
    there = pair.find((n) => n !== here),
    below = floor === 2,
    hw = below ? 6.6 : 5.5,
    north = below ? -3.1 : -4,
    south = below ? 3.7 : 6.6,
    h = 3.35,
    wall = { upper: '#dfdfd5', dado: '#afb9b4', base: '#6a746f', rail: paint[pair[0]] },
    // a place ID (names catalog: places.undergroundPathRoutes56 and …78), shown by placeName
    pathLabel = `Underground Path · Routes ${pair[0]}–${pair[1]}`;
  shell(r, { w: hw * 2, h, north, south, wall, dadoStock: 'tile', trimStock: 'enamel' });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: south,
    sx: 0.75,
    sz: 0.55,
    cols: ['#c1bfb2', '#c8c6ba'],
    grout: '#858981',
  });
  const mouth = (x, end, down) => {
    stairwell(r, x - 1.1, x + 1.1, north, -0.92, h, wall, Math.sign(x), { down });
    const route = routeName(end).toUpperCase(),
      lettering = down ? copy('routeServices.plateTo', { route }) : route;
    plate(r, lettering, x, 2.56, -0.87, 2.16, paint[end]);
  };
  const edge = (n) => (n === pair[0] ? -4.83 : 4.83);
  if (below) {
    // The tunnel is the same way round from either entrance. The nearer stair goes back;
    // the far one changes buildings, so its own mat and saved outdoor position are correct.
    for (const n of pair) {
      const x = edge(n);
      mouth(x, n, false);
      r.rect(dye('tile', paint[n]), x / 2, 0.28, Math.abs(x), 0.18, 0.046);
      r.stairs(copy('routeServices.climbPrompt', { route: routeName(n) }), x, -0.7, 1, [3.85, 0.15], {
        ...(n !== here && { destination: `underground-${n}` }),
        announce: true,
        facing: 0,
      });
    }
    for (const x of [-2.5, 0, 2.5]) sconce(r, x, 2.24, north + 0.04);
    const room = done(r, null, { hw, north });
    room.label = pathLabel;
    room.bounds.maxZ = 3.25;
    return room;
  }
  doormat(r, paint[here]);
  mouth(3.85, there, true);
  r.stairs(
    copy('routeServices.descendPrompt', { route: routeName(there) }),
    3.85,
    -0.7,
    2,
    [edge(here), 0.15],
    { announce: true, facing: here === pair[0] ? Math.PI / 2 : -Math.PI / 2 },
  );
  plate(r, routeName(here).toUpperCase(), -2.25, 1.9, north + 0.06, 2.65, paint[here]);
  sconce(r, -0.3, 2.45, north + 0.05);
  sofa(r, -2.4, north + 0.64, 2.55, {
    seats: 2,
    body: '#7d796c',
    cushion: '#93968c',
    foot: '#595e59',
  });
  return done(r, { x: -2.3, z: -0.5 }, { hw, north });
}
