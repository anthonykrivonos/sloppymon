// Kanto is one continuous metric space: north is -Z, east is +X.
import * as townPlans from './towns.js';
import { sleepers } from './core/lavender-sites.js';
import { ROAD_HABITATS } from './core/content.js';
import { copy } from './locales/world/index.js';
const { plans } = townPlans,
  wayfarers = townPlans.wayfarers || [];
export const bounds = { minX: -128, maxX: 251, minZ: -134, maxZ: 248 };
export const towns = [
  ['pallet', 'Pallet Town', 0, 96, '#e9b87a', copy('atlas.palletSubtitle'), 2.8],
  ['viridian', 'Viridian City', -4, 33, '#82ab70', copy('atlas.viridianSubtitle'), 3.8],
  ['pewter', 'Pewter City', -6, -64, '#a4a9a0', copy('atlas.pewterSubtitle'), 8.6],
  ['cerulean', 'Cerulean City', 132, -73, '#74bfce', copy('atlas.ceruleanSubtitle'), 5.1],
  ['vermilion', 'Vermilion City', 142, 62, '#f0a071', copy('atlas.vermilionSubtitle'), 3.2],
  ['celadon', 'Celadon City', 66, -6, '#95bf8e', copy('atlas.celadonSubtitle'), 5.3],
  ['fuchsia', 'Fuchsia City', 69, 124, '#d798a8', copy('atlas.fuchsiaSubtitle'), 3.4],
  ['saffron', 'Saffron City', 140, -6, '#e9ba58', copy('atlas.saffronSubtitle'), 5.7],
  ['lavender', 'Lavender Town', 216, -15, '#b49ac7', copy('atlas.lavenderSubtitle'), 6.9],
  ['cinnabar', 'Cinnabar Island', -5, 206, '#dc896d', copy('atlas.cinnabarSubtitle'), 3.4],
  ['indigo', 'Indigo Plateau', -91, -61, '#9894c4', copy('atlas.indigoSubtitle'), 14.5],
].map(([id, name, x, z, color, subtitle, elevation]) => ({
  id,
  name,
  x,
  z,
  color,
  subtitle,
  elevation,
  // The radius of the town's level ground; a plan may set its own.
  r: plans[id]?.r ?? (id === 'pallet' ? 19 : id === 'indigo' ? 18 : 21),
}));
export const townById = Object.fromEntries(towns.map((t) => [t.id, t]));
// A road: its name, the country it runs through (`biome`: how the ground and a fight's
// backdrop look) and who lives beside it (`habitat`: the rules' habitat, with the levels of
// the road's own stage where it has them, src/core/content.js).
const roadHabitat = Object.fromEntries(ROAD_HABITATS.map(([id, name]) => [name, id]));
const R = (name, biome, points, water = false) => ({
  name,
  biome,
  habitat: roadHabitat[name.split(' · ')[0]] ?? biome,
  points,
  water,
});
export const routes = [
  R('Route 1', 'route1', [
    [0, 96],
    [0, 84],
    [-2, 76],
    [4, 67],
    [5, 60],
    [-5, 52],
    [-4, 33],
  ]),
  R('Route 2', 'route2', [
    [-4, 33],
    [-4, 17],
    [-9, 9],
    [-7, 0],
  ]),
  R('Viridian Forest', 'forest', [
    [-7, 0],
    [1, -7],
    [4, -18],
    [-4, -25],
    [-10, -36],
    [-5, -46],
    [-6, -64],
  ]),
  R('Route 3', 'mountain', [
    [-6, -64],
    [12, -61],
    [22, -57],
    [30, -64],
    [42, -70],
  ]),
  R('Mt. Moon', 'cave', [
    [42, -70],
    [47, -80],
    [57, -88],
    [66, -88],
    [73, -79],
    [80, -76],
  ]),
  R('Route 4', 'mountain', [
    [80, -76],
    [93, -83],
    [112, -76],
    [132, -73],
  ]),
  R('Route 24 · Nugget Bridge', 'meadow', [
    [132, -73],
    [132, -89],
    [132, -107],
    [140, -116],
  ]),
  R('Route 25 · Cerulean Cape', 'coast', [
    [140, -116],
    [163, -116],
    [176, -108],
  ]),
  R('Route 5', 'meadow', [
    [132, -73],
    [133, -55],
    [136, -44],
    [140, -31],
    [140, -6],
  ]),
  R('Route 6', 'coast', [
    [140, -6],
    [140, 15],
    [135, 27],
    [139, 43],
    [142, 62],
  ]),
  R('Route 7', 'meadow', [
    [66, -6],
    [91, -6],
    [111, -5],
    [140, -6],
  ]),
  R('Route 8', 'meadow', [
    [140, -6],
    [165, -7],
    [183, -13],
    [199, -15],
    [216, -15],
  ]),
  R('Route 9', 'power', [
    [132, -73],
    [153, -72],
    [164, -66],
    [178, -72],
    [192, -74],
  ]),
  R('Rock Tunnel', 'cave', [
    [192, -74],
    [200, -82],
    [211, -79],
    [220, -63],
    [215, -48],
  ]),
  R('Route 10', 'power', [
    [215, -48],
    [219, -37],
    [216, -15],
  ]),
  R('Power Plant', 'power', [
    [192, -74],
    [187, -59],
    [193, -46],
    [201, -43],
  ]),
  R('Route 11', 'meadow', [
    [142, 62],
    [162, 57],
    [178, 52],
    [197, 52],
  ]),
  R('Route 12 · Silence Bridge', 'coast', [
    [216, -15],
    [215, 7],
    [208, 25],
    [211, 39],
    [197, 52],
  ]),
  R('Route 13', 'coast', [
    [197, 52],
    [197, 71],
    [185, 83],
    [176, 92],
  ]),
  R('Route 14', 'marsh', [
    [176, 92],
    [160, 100],
    [145, 101],
    [128, 108],
  ]),
  R('Route 15', 'marsh', [
    [128, 108],
    [112, 115],
    [92, 115],
    [69, 124],
  ]),
  R('Route 16', 'meadow', [
    [66, -6],
    [46, -8],
    [36, 1],
    [36, 15],
  ]),
  R('Route 17 · Cycling Road', 'meadow', [
    [36, 15],
    [35, 35],
    [37, 56],
    [36, 77],
    [44, 91],
    [48, 109],
  ]),
  R('Route 18', 'marsh', [
    [48, 109],
    [54, 119],
    [69, 124],
  ]),
  R('Safari Zone', 'marsh', [
    [69, 124],
    [69, 108],
    [79, 96],
    [85, 83],
  ]),
  R(
    'Route 19',
    'coast',
    [
      [69, 124],
      [70, 144],
      [70, 157],
      [61, 170],
    ],
    true,
  ),
  R(
    'Route 20 · Seafoam',
    'island',
    [
      [61, 170],
      [43, 182],
      [31, 179],
      [17, 187],
      [-5, 206],
    ],
    true,
  ),
  R(
    'Route 21',
    'coast',
    [
      [0, 96],
      [0, 117],
      [-4, 138],
      [1, 168],
      [-5, 185],
      [-5, 206],
    ],
    true,
  ),
  R('Route 22', 'meadow', [
    [-4, 33],
    [-25, 34],
    [-42, 39],
    [-58, 31],
    [-72, 23],
  ]),
  R('Route 23', 'plateau', [
    [-72, 23],
    [-74, 8],
    [-76, -11],
    [-82, -24],
  ]),
  R('Victory Road', 'plateau', [
    [-82, -24],
    [-93, -32],
    [-96, -44],
    [-91, -61],
  ]),
];
export const atlas = { towns, routes, bounds };
export function rand32(seed = 1) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export function hash(x, z) {
  let a = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263);
  a = Math.imul(a ^ (a >>> 13), 1274126177);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
}
export function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = x - i,
    v = z - j,
    s = u * u * (3 - 2 * u),
    t = v * v * (3 - 2 * v),
    a = hash(i, j),
    b = hash(i + 1, j),
    c = hash(i, j + 1),
    d = hash(i + 1, j + 1);
  return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t;
}
const segmentBins = new Map(),
  allSegments = [];
for (const route of routes) {
  route.length = 0;
  route.segments = [];
  for (let i = 1; i < route.points.length; i++) {
    const [ax, az] = route.points[i - 1],
      [bx, bz] = route.points[i],
      dx = bx - ax,
      dz = bz - az,
      // `from` is how far along the route this stretch begins, in metres.
      seg = { ax, az, dx, dz, den: dx * dx + dz * dz, route, from: route.length };
    route.length += Math.sqrt(seg.den);
    route.segments.push(seg);
    allSegments.push(seg);
    for (
      let ix = Math.floor((Math.min(ax, bx) - 24) / 24);
      ix <= Math.floor((Math.max(ax, bx) + 24) / 24);
      ix++
    )
      for (
        let iz = Math.floor((Math.min(az, bz) - 24) / 24);
        iz <= Math.floor((Math.max(az, bz) + 24) / 24);
        iz++
      ) {
        let k = ix + ',' + iz;
        if (!segmentBins.has(k)) segmentBins.set(k, []);
        segmentBins.get(k).push(seg);
      }
  }
}
/** Nearest trail: `d` metres away, at `along` metres from the start of `route`. */
export function pathInfo(x, z, far = false) {
  let min = Infinity,
    route = null,
    along = 0;
  for (const s of segmentBins.get(Math.floor(x / 24) + ',' + Math.floor(z / 24)) ||
    (far ? allSegments : [])) {
    let t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.den),
      dx = x - (s.ax + t * s.dx),
      dz = z - (s.az + t * s.dz),
      d = dx * dx + dz * dz;
    if (d < min) {
      min = d;
      route = s.route;
      along = s.from + t * Math.sqrt(s.den);
    }
  }
  return { d: Math.sqrt(min), route, along };
}
export function townInfo(x, z) {
  let d = 1e9,
    town = null;
  for (const t of towns) {
    let dx = t.x - x,
      dz = t.z - z,
      k = dx * dx + dz * dz;
    if (k < d) {
      d = k;
      town = t;
    }
  }
  return { town, d: Math.sqrt(d) };
}
const bell = (v, s) => Math.exp(-(v * v) / (s * s));
export function coastZ(x) {
  return (
    119 +
    21 * bell(x - 75, 32) -
    45 * bell(x - 146, 31) +
    6 * Math.sin(x * 0.044) +
    7 * Math.sin(x * 0.089 + 0.6)
  );
}
export function shore(x, z) {
  const mainland = Math.min(
    coastZ(x) - z,
    x + 128 + 8 * Math.sin(z * 0.032),
    238 + 5 * Math.sin(z * 0.08) - x,
    z + 124 + 6 * Math.sin(x * 0.051),
  );
  const ci = 24 - Math.hypot((x + 5) * 0.89, (z - 205) * 1.06),
    sf = 13 - Math.hypot((x - 38) * 0.86, (z - 180) * 1.2),
    bird = 4 - Math.hypot(x - 9, z - 158);
  const northRiver =
    (Math.hypot((x - 134) / 46, (z + 98 + 2.1 * Math.sin(x * 0.083)) / 4.4) - 1) * 4.4;
  const eastLake = (Math.hypot((x - 211) / 10, (z - 29) / 17) - 1) * 10;
  const safariPond = (Math.hypot((x - 88) / 9, (z - 95) / 7) - 1) * 7;
  return Math.min(Math.max(mainland, ci, sf, bird), northRiver, eastLake, safariPond);
}
export const isWater = (x, z) => shore(x, z) < -0.8;
// Level ground for each building and its doorstep, by town. Filled in once the buildings are listed.
const pads = {};
// Level ground for a building and its doorstep: a hillside or beach is cut level under it, then
// eased back into the slope over 5 m, so no wall hangs in the air and no doorstep is under water.
function onPads(y, x, z, ti) {
  if (ti.d < ti.town.r + 20)
    for (const pad of pads[ti.town.id] || []) {
      const dx = Math.max(0, Math.abs(x - pad.x) - pad.hw),
        dz = Math.max(0, Math.abs(z - pad.z) - pad.hd);
      if (dx < 5 && dz < 5) y += (ti.town.elevation - y) * (1 - smooth(0, 5, Math.hypot(dx, dz)));
    }
  return y;
}
// The land as it lies, before any trail is graded through it or any building levels it.
// Elevation bands cut the trail gently through the mountains instead of laying roads on spikes.
function landHeight(x, z, sh, pi, ti) {
  const n = noise(x * 0.041, z * 0.041),
    n2 = noise(x * 0.113 + 16, z * 0.113 - 5);
  let h = 3.5 + 2.2 * Math.sin(z * 0.029 + x * 0.019) + 4.2 * (n - 0.5) + 1.4 * (n2 - 0.5);
  const peaks = (cx, cz, sx, sz, p) => p * bell(x - cx, sx) * bell(z - cz, sz);
  const ridges =
    peaks(48, -98, 41, 18, 37) +
    peaks(61, -48, 29, 16, 20) +
    peaks(-91, -43, 29, 46, 24) +
    peaks(202, -73, 28, 25, 27) +
    peaks(11, 199, 8, 15, 15) +
    peaks(85, -125, 44, 13, 18) +
    peaks(-38, 80, 18, 26, 10) +
    peaks(24, 32, 13, 28, 10);
  h += ridges * (0.57 + 0.54 * n) * (0.47 + 0.53 * smooth(3, 19, pi.d));
  h += 2.1 * bell(x - z * 0.27 - 3, 24) * bell(z + 16, 29);
  const flat = 1 - smooth(ti.town.r * 0.65, ti.town.r + 6, ti.d);
  h += (ti.town.elevation - h) * flat;
  return -3.4 + (Math.max(1.35, h) + 3.4) * smooth(-8, 8, sh);
}
// A trail is graded like a road. Its level never drops more than 1 m in 3.7 from the nearest
// high ground along it, so a town on a plateau, a building beside the path or a river bank is
// reached by a ramp of fill instead of a cliff. Over water the level is carried by a plank deck.
const gradient = Math.tan((15 * Math.PI) / 180),
  deckTop = 1.25;
let graded = false;
function pointAlong(route, along) {
  let seg = route.segments[0];
  for (const next of route.segments) {
    if (next.from > along) break;
    seg = next;
  }
  const t = clamp((along - seg.from) / Math.sqrt(seg.den));
  return [seg.ax + seg.dx * t, seg.az + seg.dz * t];
}
function besidePad(x, z, ti, margin) {
  for (const pad of pads[ti.town.id] || []) {
    const dx = Math.max(0, Math.abs(x - pad.x) - pad.hw),
      dz = Math.max(0, Math.abs(z - pad.z) - pad.hd);
    if (Math.hypot(dx, dz) < margin) return true;
  }
  return false;
}
// The lowest profile that stays above the land and is nowhere steeper than the gradient, then
// cut down wherever it must meet a fixed level (the ground beside a building) at that gradient.
function ramps(land, fixed, step) {
  const level = Float32Array.from(land),
    cap = new Float32Array(land.length).fill(Infinity),
    rise = gradient * step;
  for (let k = 1; k < level.length; k++) level[k] = Math.max(level[k], level[k - 1] - rise);
  for (let k = level.length - 2; k >= 0; k--) level[k] = Math.max(level[k], level[k + 1] - rise);
  for (let k = 0; k < cap.length; k++) {
    if (fixed[k]) cap[k] = land[k];
    else if (k) cap[k] = cap[k - 1] + rise;
  }
  for (let k = cap.length - 2; k >= 0; k--) cap[k] = Math.min(cap[k], cap[k + 1] + rise);
  for (let k = 0; k < level.length; k++) level[k] = Math.min(level[k], cap[k]);
  return level;
}
function grade() {
  graded = true; // the sampling below reads the land itself, never a half-built grade
  const land = new Map(),
    meets = new Map(); // "x,z" of a trail's corner or end -> [[route, sample], ...]
  for (const route of routes) {
    if (route.water) continue;
    const count = Math.ceil(route.length) + 1,
      heights = new Float32Array(count),
      fixed = new Uint8Array(count);
    for (let k = 0; k < count; k++) {
      const [x, z] = pointAlong(route, (k * route.length) / (count - 1)),
        ti = townInfo(x, z);
      // Beside a building the trail is held at the building's level, so neither undercuts the
      // other; everywhere else it starts from the land, or from deck height over water.
      fixed[k] = besidePad(x, z, ti, 7.5) ? 1 : 0;
      heights[k] = fixed[k]
        ? ti.town.elevation
        : Math.max(deckTop, onPads(landHeight(x, z, shore(x, z), { d: 0 }, ti), x, z, ti));
    }
    land.set(route, heights);
    route.fixed = fixed;
    route.segments.forEach((seg, i) => {
      const mark = (x, z, along) => {
        const key = x + ',' + z;
        if (!meets.has(key)) meets.set(key, []);
        meets.get(key).push([route, Math.round((along / route.length) * (count - 1))]);
      };
      if (i === 0) mark(seg.ax, seg.az, 0);
      mark(seg.ax + seg.dx, seg.az + seg.dz, seg.from + Math.sqrt(seg.den));
    });
  }
  // Trails that meet must agree on the level where they meet. Each pass can only raise a
  // level, so a few passes settle it.
  for (let pass = 0; pass < 4; pass++) {
    for (const [route, heights] of land)
      route.level = ramps(heights, route.fixed, route.length / (heights.length - 1));
    for (const joined of meets.values()) {
      if (joined.length < 2) continue;
      // ...and stay at it for 3 m either way, so the junction itself is a small level place.
      const top = Math.max(...joined.map(([route, k]) => route.level[k]));
      for (const [route, k] of joined) {
        const heights = land.get(route);
        for (let j = Math.max(0, k - 3); j <= Math.min(heights.length - 1, k + 3); j++)
          if (!route.fixed[j]) heights[j] = Math.max(heights[j], top);
      }
    }
  }
  for (const [route, heights] of land)
    route.level = ramps(heights, route.fixed, route.length / (heights.length - 1));
}
/** The graded level of a land trail, `along` metres from its start. */
export function trailLevel(route, along) {
  if (!graded) grade();
  const level = route.level,
    at = clamp((along / route.length) * (level.length - 1), 0, level.length - 1),
    k = Math.min(level.length - 2, Math.floor(at));
  return level[k] + (level[k + 1] - level[k]) * (at - k);
}
// The trail bed at a point: how firmly the ground is held to the trail's level (1 on the path,
// easing to 0 at 7.5 m), and that level. Every stretch of trail within reach has a say in the
// level, by nearness, so the ground has no step inside a bend or where trails meet. A stretch
// loses its say within 2 m beyond its own end, so it does not pin the next stretch to the level
// of the corner or junction between them.
function bedAt(x, z) {
  let weight = 0,
    sum = 0,
    shares = 0;
  for (const s of segmentBins.get(Math.floor(x / 24) + ',' + Math.floor(z / 24)) || []) {
    if (s.route.water) continue;
    const length = Math.sqrt(s.den),
      raw = ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.den,
      t = clamp(raw),
      d = Math.hypot(x - (s.ax + t * s.dx), z - (s.az + t * s.dz));
    if (d >= 7.5) continue;
    const hold = 1 - smooth(2.5, 7.5, d),
      beyond = (raw < 0 ? -raw : raw > 1 ? raw - 1 : 0) * length,
      share = hold * hold * (1 - smooth(0, 2, beyond)) + 1e-6;
    sum += share * trailLevel(s.route, s.from + t * length);
    shares += share;
    weight = Math.max(weight, hold);
  }
  return shares ? { weight, level: sum / shares } : null;
}
/** Where a trail runs beside or over water it is carried on planks. This is the height of their
 * top surface at a point within `halfWidth` metres of the trail; null away from a deck. */
export function deckHeight(x, z, halfWidth = 2) {
  if (shore(x, z) >= 4.2) return null;
  const pi = pathInfo(x, z);
  if (!pi.route || pi.route.water || pi.d > halfWidth) return null;
  return Math.max(deckTop, bedAt(x, z).level + 0.03);
}
export function height(x, z, pi = null, ti = null) {
  const sh = shore(x, z);
  if (sh < -9) return -3.4;
  pi ??= pathInfo(x, z);
  ti ??= townInfo(x, z);
  let y = landHeight(x, z, sh, pi, ti);
  // Cut and fill: the trail bed is level across and eases into the land over the next 5 m.
  // It stops short of the waterline, where the deck takes over.
  if (pi.route && pi.d < 7.5 && sh > 0.5) {
    const bed = bedAt(x, z);
    if (bed) y += (bed.level - y) * bed.weight * smooth(0.5, 4, sh);
  }
  // Buildings have the last word, so their floors stay level whatever passes beside them.
  return onPads(y, x, z, ti);
}
/** How much nearer a sea route must be than a road for dry land to be called by its name. */
const SEA_MARGIN = 8;
// The nearest trail that is walked, not surfed.
function landPath(x, z) {
  let min = Infinity,
    route = null;
  for (const s of allSegments) {
    if (s.route.water) continue;
    const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.den),
      dx = x - (s.ax + t * s.dx),
      dz = z - (s.az + t * s.dz),
      d = dx * dx + dz * dz;
    if (d < min) {
      min = d;
      route = s.route;
    }
  }
  return { d: Math.sqrt(min), route };
}
/**
 * Where a town ends on a road that leaves it, in metres along the road from the town's centre.
 * A town's level ground (`r`) is wide and the roads are short: without a gate, Route 5 read as
 * Cerulean for its north half and as Saffron for its south half, and was Route 5 for seven
 * metres between them. Past a gate the bed of the road (GATE_BED metres to each side of its
 * line) is the road: its name on the place board, its stage, its trainers' fights. Beside
 * the bed the ground is still the town's, and so is every building of the town. Each gate
 * stands between the last thing of the town on that road (a door, a guard, a townsperson)
 * and the first thing of the road (a trainer, the Day Care, an Underground Path house):
 * tests/atlas.test.js holds each one to that.
 */
export const GATES = Object.freeze({
  pewter: { 'Viridian Forest': 20 },
  cerulean: { 'Route 4': 25.5, 'Route 24 · Nugget Bridge': 13.5, 'Route 5': 20 },
  // The four gate houses of the original: the city is what is inside its guards.
  saffron: { 'Route 5': 22, 'Route 6': 19, 'Route 7': 25, 'Route 8': 26 },
  lavender: { 'Route 8': 23, 'Route 10': 15.5, 'Route 12 · Silence Bridge': 16 },
  fuchsia: { 'Route 15': 25.5, 'Route 18': 13, 'Route 19': 12.9 },
  cinnabar: { 'Route 20 · Seafoam': 14, 'Route 21': 14.6 },
  indigo: { 'Victory Road': 9.5 },
});
export const GATE_BED = 7,
  // A sea road has no bed: the swimmers off a town's beach are a little further out.
  GATE_BED_SEA = 12;
const gatesOf = Object.fromEntries(
  towns.map((t) => [
    t.id,
    Object.entries(GATES[t.id] || {}).map(([name, gate]) => {
      const route = routes.find((r) => r.name === name),
        from = route.points[0][0] === t.x && route.points[0][1] === t.z,
        points = from ? route.points : [...route.points].reverse();
      if (!from && !(points[0][0] === t.x && points[0][1] === t.z)) throw new Error(`${name} does not leave ${t.id}`);
      return { route, gate, points };
    }),
  ]),
);
// The road a point inside a town's level ground belongs to, when it is on the bed of one
// past that road's gate; null when it is the town's.
function pastGate(town, x, z) {
  let found = null,
    nearest = Infinity;
  for (const { route, gate, points } of gatesOf[town.id]) {
    // Where on the road the point is nearest to it: how far along, and how far to the side.
    let along = 0,
      near = Infinity,
      at = 0;
    for (let j = 1; j < points.length && along <= town.r + 12; j++) {
      const [ax, az] = points[j - 1],
        [bx, bz] = points[j],
        dx = bx - ax,
        dz = bz - az,
        l = Math.hypot(dx, dz),
        t = clamp(((x - ax) * dx + (z - az) * dz) / (l * l)),
        off = Math.hypot(x - ax - t * dx, z - az - t * dz);
      if (off < near) {
        near = off;
        at = along + t * l;
      }
      along += l;
    }
    // Of two roads that leave by the same shore, the nearer one.
    if (at > gate && near <= (route.water ? GATE_BED_SEA : GATE_BED) && near < nearest) {
      found = route;
      nearest = near;
    }
  }
  return found;
}
/** The doorstep of a town's own building is the town, whatever road passes it: the ground
 * within this many metres of its door. (The Day Care and the Underground Path houses are of
 * their roads.) */
export const DOORSTEP = 3;
const ofTheRoad = (b) => b.look === 'underground' || b.id === 'day-care';
function doorstep(town, x, z) {
  for (const b of buildings)
    if (b.town === town.id && !ofTheRoad(b) && Math.hypot(x - b.door.x, z - b.door.z) < DOORSTEP) return true;
  return false;
}
export function placeAt(x, z) {
  const { town, d } = townInfo(x, z),
    gated = d < town.r && !doorstep(town, x, z) ? pastGate(town, x, z) : null;
  if (d < town.r && !gated)
    return { id: town.id, name: town.name, subtitle: town.subtitle, biome: null, habitat: null, town };
  let { route, d: off } = gated ? { route: gated, d: 0 } : pathInfo(x, z, true);
  // A sea route begins in a town (Route 21 in Pallet). The dry ground beside that town is not
  // the sea: it belongs to the road that leaves the same town, when one is about as near.
  // (An island of a sea route has no road near it and keeps the sea route's name.)
  if (route?.water && shore(x, z) > 1.5) {
    const land = landPath(x, z);
    if (land.route && land.d <= off + SEA_MARGIN) route = land.route;
  }
  const r = route || routes[0];
  return {
    id: r.name,
    name: r.name,
    subtitle: r.water
      ? copy('atlas.seaSubtitle')
      : r.biome === 'cave'
        ? copy('atlas.caveSubtitle')
        : r.biome === 'forest'
          ? copy('atlas.forestSubtitle')
          : copy('atlas.trailSubtitle'),
    biome: r.biome,
    habitat: r.habitat,
    town: null,
  };
}
export const buildings = [],
  people = [],
  props = [],
  localStreets = [];
function build(
  id,
  kind,
  town,
  dx,
  dz,
  label,
  service = null,
  role = 'lass',
  w = 8,
  d = 6,
  rot = 0,
  text = null,
  lane,
  look,
) {
  const t = townById[town],
    x = t.x + dx,
    z = t.z + dz,
    door = { x: x + Math.sin(rot) * (d * 0.5 + 1.45), z: z + Math.cos(rot) * (d * 0.5 + 1.45) };
  // `kind` says what the building is (which room it has, what is done there); `look`, when the
  // plan gives one, is the model that stands for it outside.
  buildings.push({
    id,
    kind,
    town,
    x,
    z,
    label,
    service,
    role,
    w,
    d,
    rot,
    door,
    text,
    ...(look ? { look } : {}),
  });
  // A paved lane leads from the door to the main street, or to the point the plan names.
  if (lane !== false)
    localStreets.push({
      ax: door.x,
      az: door.z,
      bx: lane ? t.x + lane[0] : t.x,
      bz: lane ? t.z + lane[1] : door.z,
      width: 1.1,
    });
}
function npc(id, name, role, x, z, rot = 0, text = null, species, fight) {
  // With `species`, the townsperson is a SloppyMon: it stands at its canon size and keeps still.
  // With `fight` = { team, payout, after }, the person is a trainer who can be challenged once:
  // `text` is said before the fight and `after` once it is won.
  people.push({
    id,
    name,
    role,
    x,
    z,
    rot,
    text,
    ...(species ? { species } : {}),
    ...(fight?.team ? { team: fight.team, payout: fight.payout, after: fight.after } : {}),
    // The line of somebody whose team the rules keep (a story's roadside trainer): said when
    // they have walked up, and before the fight when they are spoken to. (`text` would be all
    // they ever said: a person with text and no team only talks.)
    ...(fight?.challenge ? { challenge: fight.challenge } : {}),
  });
}
function prop(kind, x, z, scale = 1, rot = 0, label, text) {
  // `label` is what a sign shows; `text` is what reading it says.
  props.push(text ? { kind, x, z, scale, rot, label, text } : { kind, x, z, scale, rot, label });
}
// Each town is built from its plan in src/towns.js.
for (const t of towns) {
  const plan = plans[t.id] || {};
  for (const b of plan.buildings || [])
    build(
      b.id,
      b.kind,
      t.id,
      b.dx,
      b.dz,
      b.label,
      b.service ?? null,
      b.role,
      b.w,
      b.d,
      0,
      b.text,
      b.lane,
      b.look,
    );
  for (const [ax, az, bx, bz, width] of plan.streets || [])
    localStreets.push({ ax: t.x + ax, az: t.z + az, bx: t.x + bx, bz: t.z + bz, width });
  for (const p of plan.props || [])
    prop(p.kind, t.x + p.dx, t.z + p.dz, p.scale, p.rot, p.label, p.text);
  for (const n of plan.people || [])
    npc(n.id, n.name, n.role, t.x + n.dx, t.z + n.dz, n.rot, n.text, n.species, n);
}
// People met on the trails between towns, in world metres.
for (const n of wayfarers) npc(n.id, n.name, n.role, n.x, n.z, n.rot, n.text, n.species, n);
npc('gift-charmander', 'Hillside trainer', 'hiker', 143, -115, 1.8);
npc('jessie', 'Jessie', 'jessie', 56, -85, 2.8);
npc(
  'james',
  'James',
  'james',
  59,
  -88,
  -1.8,
  copy('atlas.james'),
);
for (const { id, flag: sleepFlag, x, z } of sleepers)
  people.push({ id, sleepFlag, x, z, rot: 0.6, name: 'Sleeping Snorlax', role: 'snorlax', species: 'Snorlax', text: null });
npc(
  'forest-tip',
  'Bug catcher',
  'bugcatcher',
  -0.9,
  -8.3,
  2.2,
  copy('atlas.forestTip'),
);
npc(
  'mount-tip',
  'Trail warden',
  'hiker',
  24,
  -60,
  -1.2,
  copy('atlas.mountTip'),
);
npc(
  'cape',
  'Bill',
  'hiker',
  175,
  -107,
  -1,
  copy('atlas.cape'),
);
// Locals at the ways into places a journey reaches later (src/story/early.js): each has a
// word of warning for somebody who arrives early, and an ordinary line for everybody else.
npc('vermilion-north-sailor', 'Sailor', 'sailor', 140.9, 41.1, -1.3, copy('locals.vermilionSailor'));
npc('route22-youngster', 'Youngster', 'youngster', -32.5, 38.5, -2.84, copy('locals.route22Youngster'));
npc('moon-mouth-hiker', 'Hiker', 'hiker', 45.2, -71, -2, copy('locals.moonHiker'));
npc('route5-traveller', 'Traveller', 'gentleman', 134.4, -41.3, 1.84, copy('locals.route5Traveller'));
npc('route9-gardener', 'Gardener', 'scientist', 165, -64, -2.68, copy('locals.route9Gardener'));
npc('route16-sightseer', 'Sightseer', 'lass', 39, 4, 2.36, copy('locals.route16Sightseer'));
npc('route12-fisherman', 'Fisherman', 'fisher', 203.5, 49.5, -1.6, copy('locals.route12Fisherman'));
npc('plant-researcher', 'Researcher', 'scientist', 194, -69, -1.89, copy('locals.plantResearcher'));
npc('route23-guard', 'Gate guard', 'guard', -75, 18.8, 1.7, copy('locals.route23Guard'));
npc('blue-route22', 'Blue', 'blue', -41, 41.5, 0.8);
npc('trainer-bugcatcher', 'Bug Catcher', 'bugcatcher', -7.3, -30.8, 1.1, null, null, { challenge: copy('towns.roadsideBugcatcher') });
npc('trainer-hiker', 'Mountain trainer', 'hiker', 86, -79.4, -1.8, null, null, { challenge: copy('towns.roadsideHiker') });
npc('trainer-swimmer', 'Swimmer', 'lass', 72.5, 141, 2.7, null, null, { challenge: copy('towns.roadsideSwimmer') });
for (const b of buildings) {
  if (['home', 'rival', 'cottage'].includes(b.kind)) {
    // On Route 5 the station's lane approaches from the west. Put its mail drop on
    // the opposite corner, not in the paved path from the Day Care.
    prop('mailbox', b.door.x + (b.id === 'underground-5' ? 2.5 : -2.5), b.door.z + 0.7);
    prop('flowerbed', b.x + 2.4, b.door.z - 0.7, 0.8);
  }
}
prop('sign', -2.2, 80.5, 1, -0.24, 'ROUTE 1');
prop('sign', -5.8, 14.5, 1, 0.18, 'VIRIDIAN FOREST');
prop('sign', 39, -66.4, 1, -0.14, 'MT. MOON');
prop('flag', -95, -64, 1.5);
prop('flag', -86, -64, 1.5);
prop('boat', 5, 122, 1.2, -0.5);
prop('boat', 150, 78, 1.3, 0.24);
prop('crate', 145, 75);
prop('barrel', 147, 75.8);
for (const b of buildings)
  (pads[b.town] ??= []).push({ x: b.x, z: b.z + 0.9, hw: b.w / 2 + 1.7, hd: b.d / 2 + 2.3 });
export const townPavings = {};
for (const t of towns)
  townPavings[t.id] = localStreets.filter(
    (s) =>
      Math.abs(s.ax - t.x) < Math.max(24, t.r + 3) && Math.abs(s.az - t.z) < Math.max(25, t.r + 4),
  );
export function roadDistance(x, z, pi = pathInfo(x, z), ti = townInfo(x, z)) {
  let signed = pi.route && !pi.route.water ? pi.d - (pi.route.biome === 'cave' ? 2.5 : 2.0) : 1000;
  if (ti.d < Math.max(26, ti.town.r + 5))
    for (const s of townPavings[ti.town.id]) {
      const dx = s.bx - s.ax,
        dz = s.bz - s.az,
        t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / Math.max(0.001, dx * dx + dz * dz));
      signed = Math.min(signed, Math.hypot(x - s.ax - t * dx, z - s.az - t * dz) - s.width);
    }
  return signed;
}
/** True inside a town's built-up ground: within `inset` metres of its edge, and at least
 * `least` metres from its centre whatever the town's size. */
export function inTown(x, z, inset = 0, least = 0) {
  const t = townInfo(x, z);
  return t.d < Math.max(least, t.town.r - inset);
}
export function insideBuilding(x, z, pad = 0.3) {
  return buildings.some(
    (b) => Math.abs(x - b.x) < b.w * 0.5 + pad && Math.abs(z - b.z) < b.d * 0.5 + pad,
  );
}
export function grassHabitat(x, z) {
  const t = townInfo(x, z),
    p = pathInfo(x, z);
  if (t.d < t.town.r + 1.2 || !p.route || p.route.water || isWater(x, z) || p.d < 3.15 || p.d > 18)
    return false;
  return noise(x * 0.13 + 5, z * 0.13 + 16) > 0.34;
}
export const townLore = {
  pallet: copy('atlas.palletLore'),
  viridian: copy('atlas.viridianLore'),
  pewter: copy('atlas.pewterLore'),
  cerulean: copy('atlas.ceruleanLore'),
  vermilion: copy('atlas.vermilionLore'),
  celadon: copy('atlas.celadonLore'),
  fuchsia: copy('atlas.fuchsiaLore'),
  saffron: copy('atlas.saffronLore'),
  lavender: copy('atlas.lavenderLore'),
  cinnabar: copy('atlas.cinnabarLore'),
  indigo: copy('atlas.indigoLore'),
};
