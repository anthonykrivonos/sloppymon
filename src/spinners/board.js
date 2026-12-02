// New 3D decision boards, not cartridge tile maps or decoded movement tables. North is -Z.
// Neutral track can be walked both ways. Enter any cardinal arrow and follow its direction
// across ordinary cells; another arrow turns the rider, and an octagonal brake stops them.
import { copy } from '../locales/world/index.js';

export const CELL = 1.1;
export const SPIN_LAYOUT = 1;
export const DIR = Object.freeze({ N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] });
export const isArrow = (t) => typeof t === 'string' && Object.hasOwn(DIR, t);
export const center = (c, r) => ({ x: (c - 6) * CELL, z: (r - 5) * CELL });
export const cellAt = (p) => [Math.floor(p.x / CELL + 6.5), Math.floor(p.z / CELL + 5.5)];
export const tile = (b, c, r) => b.rows[r]?.[c] || '#';
export const sameCell = (a, b) => a[0] === b[0] && a[1] === b[1];
const board = (floor, rows, landings, brakes) =>
  Object.freeze({
    floor,
    rows: Object.freeze(rows),
    landings: Object.freeze(landings),
    brakes: Object.freeze(brakes),
  });
export const plans = Object.freeze({
  3: board(
    3,
    [
      '#############',
      '########....#',
      '##o.....W...#',
      '##.#o...Wo..#',
      '##.E.E...N###',
      '##S##.#######',
      '##.##N#######',
      '#EE..o...W..#',
      '#.S.WS###...#',
      '#NoE.E...o..#',
      '#############',
    ],
    { entry: [11, 1], deep: [8, 1], lift: [11, 9], west: [11, 7] },
    {
      '2,2': copy('spinnersBoard.b2fWestBrake'),
      '4,3': copy('spinnersBoard.b2fInspectionBrake'),
      '2,9': copy('spinnersBoard.b2fFreightBrake'),
      '9,3': copy('spinnersBoard.b2fReturnBrake'),
      '5,7': copy('spinnersBoard.b2fRelayBrake'),
      '9,9': copy('spinnersBoard.b2fLiftBrake'),
    },
  ),
  4: board(
    4,
    [
      '#############',
      '#########...#',
      '##oES...Wo..#',
      '##.#.##E.NS##',
      '##NWo##.##.##',
      '####S##N..W##',
      '####.#####.##',
      '####E..EoEN##',
      '####N###S####',
      '##..o...W####',
      '#############',
    ],
    { entry: [11, 1], key: [2, 9] },
    {
      '2,2': copy('spinnersBoard.b3fStoresAlcove'),
      '9,2': copy('spinnersBoard.b3fEntryBrake'),
      '4,4': copy('spinnersBoard.b3fTransferBrake'),
      '8,7': copy('spinnersBoard.b3fLoadingBrake'),
      '4,9': copy('spinnersBoard.b3fKeyStairBrake'),
    },
  ),
});
export const planFor = (id, n) =>
  id === 'game-corner' && Object.hasOwn(plans, n) ? plans[n] : null;
export const landing = (n, name) => center(...plans[n].landings[name]);
// The B1 return corridor is a deliberately one-way pedestrian exit, not an additional quest
// flag. Rail segments cover the other crossings; approaching from the main hall can't skip B2.
export const B1_GATE_X = -2.68;
export const b1Walk = (from, to) => !(from.x >= B1_GATE_X && to.x < B1_GATE_X);
// Validate all launches at construction time. Costs no per-frame graph search. The output
// contains neighboring cell centers, never endpoint warps. Bad edits fail tests/build imports.
export function traceRide(b, c, r) {
  let direction = tile(b, c, r);
  if (!isArrow(direction)) return null;
  const route = [[c, r]],
    seen = new Set();
  for (let i = 0; i < b.rows.length * b.rows[0].length * 4; i++) {
    const k = c + ',' + r + ':' + direction;
    if (seen.has(k)) throw Error('Spinner cycle at ' + k);
    seen.add(k);
    const [dc, dr] = DIR[direction];
    c += dc;
    r += dr;
    const next = tile(b, c, r);
    if (next === '#') throw Error('Spinner points into a bulkhead at ' + [b.floor, c, r]);
    route.push([c, r]);
    if (next === 'o') return route;
    if (isArrow(next)) direction = next;
  }
  throw Error('Missing spinner brake');
}
const routes = new WeakMap();
for (const b of Object.values(plans)) {
  const cache = new Map();
  for (let r = 0; r < b.rows.length; r++) {
    if (b.rows[r].length !== 13 || /[^#.oNEWS]/.test(b.rows[r]))
      throw Error('Invalid spinner board row ' + [b.floor, r]);
    for (let c = 0; c < 13; c++)
      if (isArrow(tile(b, c, r)))
        cache.set(
          c + ',' + r,
          Object.freeze(traceRide(b, c, r).map((v) => Object.freeze(center(...v)))),
        );
  }
  routes.set(b, cache);
}
export const routeFor = (b, c, r) => routes.get(b)?.get(c + ',' + r) || null;
