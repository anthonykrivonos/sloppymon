// Kanto is one continuous metric space: north is -Z, east is +X.
export const bounds = { minX: -128, maxX: 251, minZ: -134, maxZ: 248 };
export const towns = [
  ['pallet', 'Pallet Town', 0, 96, '#e9b87a', 'A sea breeze and a beginning.', 2.8],
  ['viridian', 'Viridian City', -4, 33, '#82ab70', 'Evergreen crossroads', 3.8],
  ['pewter', 'Pewter City', -6, -64, '#a4a9a0', 'The stone-grey city', 8.6],
  ['cerulean', 'Cerulean City', 132, -73, '#74bfce', 'Waterways under an open sky', 5.1],
  ['vermilion', 'Vermilion City', 142, 62, '#f0a071', 'The sunset harbour', 3.2],
  ['celadon', 'Celadon City', 66, -6, '#95bf8e', 'A city in bloom', 5.3],
  ['fuchsia', 'Fuchsia City', 69, 124, '#d798a8', 'The safari marshes', 3.4],
  ['saffron', 'Saffron City', 140, -6, '#e9ba58', 'The golden heart of Kanto', 5.7],
  ['lavender', 'Lavender Town', 216, -15, '#b49ac7', 'Bells on the eastern wind', 6.9],
  ['cinnabar', 'Cinnabar Island', -5, 206, '#dc896d', 'An island of fire and fossils', 3.4],
  ['indigo', 'Indigo Plateau', -91, -61, '#9894c4', 'The last ascent', 14.5],
].map(([id, name, x, z, color, subtitle, elevation]) => ({
  id,
  name,
  x,
  z,
  color,
  subtitle,
  elevation,
  r: id === 'pallet' ? 19 : id === 'indigo' ? 18 : 21,
}));
export const townById = Object.fromEntries(towns.map((t) => [t.id, t]));
const R = (name, biome, points, water = false) => ({ name, biome, points, water });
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
for (const route of routes)
  for (let i = 1; i < route.points.length; i++) {
    const [ax, az] = route.points[i - 1],
      [bx, bz] = route.points[i],
      dx = bx - ax,
      dz = bz - az,
      seg = { ax, az, dx, dz, den: dx * dx + dz * dz, route };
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
export function pathInfo(x, z, far = false) {
  let min = Infinity,
    route = null;
  for (const s of segmentBins.get(Math.floor(x / 24) + ',' + Math.floor(z / 24)) ||
    (far ? allSegments : [])) {
    let t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.den),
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
// Elevation bands cut the trail gently through the mountains instead of laying roads on spikes.
export function height(x, z, pi = null, ti = null) {
  const sh = shore(x, z);
  if (sh < -9) return -3.4;
  pi ??= pathInfo(x, z);
  ti ??= townInfo(x, z);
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
export function placeAt(x, z) {
  const { town, d } = townInfo(x, z);
  if (d < town.r)
    return { id: town.id, name: town.name, subtitle: town.subtitle, biome: null, town };
  const { route } = pathInfo(x, z, true);
  const r = route || routes[0];
  return {
    id: r.name,
    name: r.name,
    subtitle: r.water
      ? 'The southern sea'
      : r.biome === 'cave'
        ? 'Through the mountain'
        : r.biome === 'forest'
          ? 'Under an ancient canopy'
          : 'Kanto trail network',
    biome: r.biome,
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
) {
  const t = townById[town],
    x = t.x + dx,
    z = t.z + dz,
    door = { x: x + Math.sin(rot) * (d * 0.5 + 1.45), z: z + Math.cos(rot) * (d * 0.5 + 1.45) };
  buildings.push({ id, kind, town, x, z, label, service, role, w, d, rot, door });
  localStreets.push({ ax: door.x, az: door.z, bx: t.x, bz: door.z, width: 1.1 });
}
function npc(id, name, role, x, z, rot = 0, text = null) {
  people.push({ id, name, role, x, z, rot, text });
}
function prop(kind, x, z, scale = 1, rot = 0, label) {
  props.push({ kind, x, z, scale, rot, label });
}
build('home', 'home', 'pallet', -9, -6, 'Red’s house', 'mom', 'mom', 7, 6);
build('rival-home', 'rival', 'pallet', 8.8, -9, 'Blue’s house', null, 'lass', 7, 6);
build('oak-lab', 'lab', 'pallet', 10, 6, 'Oak’s Laboratory', 'oak', 'oak', 12, 8);
npc('oak', 'Professor Oak', 'oak', 2.25, 98.7, -0.98);
npc('blue', 'Blue', 'blue', 6.6, 110.5, -1.3);
npc(
  'pallet-guide',
  'Town guide',
  'lass',
  -3.8,
  84.2,
  1.8,
  'Route 1 starts just beyond these houses. The broad trail is quiet; Pokémon favour the taller grass along its edges.',
);
for (const [id, leader] of [
  ['viridian', 'Giovanni'],
  ['pewter', 'Brock'],
  ['cerulean', 'Misty'],
  ['vermilion', 'Lt. Surge'],
  ['celadon', 'Erika'],
  ['fuchsia', 'Koga'],
  ['saffron', 'Sabrina'],
  ['cinnabar', 'Blaine'],
]) {
  const t = townById[id];
  build(
    'gym-' + id,
    'gym',
    id,
    10,
    -9,
    t.name.replace(' City', '').replace(' Island', '') + ' Gym',
    'gym-' + id,
    leader === 'Lt. Surge' ? 'surge' : leader.toLowerCase(),
    12,
    9,
  );
}
for (const t of towns.filter((t) => t.id !== 'pallet' && t.id !== 'indigo')) {
  build('center-' + t.id, 'center', t.id, -10, -8, 'Pokémon Center', 'center', 'nurse', 9.6, 7.2);
  build('mart-' + t.id, 'mart', t.id, -10, 7, 'Poké Mart', 'mart', 'clerk', 9.2, 7.1);
}
build('museum', 'museum', 'pewter', 9, 8, 'Pewter Museum of Science', 'museum', 'hiker', 11, 8);
build(
  'cerulean-home',
  'cottage',
  'cerulean',
  10,
  8,
  'The plant keeper’s house',
  'gift-bulbasaur',
  'lass',
  7,
  6,
);
build('fan-club', 'cottage', 'vermilion', 11, 7, 'Pokémon Fan Club', null, 'hiker', 8, 6);
build(
  'department',
  'department',
  'celadon',
  9,
  8,
  'Celadon Department Store',
  'mart',
  'clerk',
  10,
  8,
);
build('safari', 'gate', 'fuchsia', 10, 7, 'Safari Warden’s Lodge', null, 'hiker', 9, 7);
build('silph', 'silph', 'saffron', 11, 8, 'Silph Company', 'jessie', 'rocket', 11, 8);
build('tower', 'tower', 'lavender', 9, -8, 'Pokémon Tower', null, 'lass', 10, 8);
build('lavender-home', 'cottage', 'lavender', 10, 8, 'House of Memories', null, 'lass', 7, 6);
build('mansion', 'mansion', 'cinnabar', 10, 8, 'Pokémon Mansion', null, 'hiker', 10, 8);
build('viridian-school', 'cottage', 'viridian', 10, 8, 'Trainer School', null, 'lass', 7, 6);
build('league', 'league', 'indigo', 0, -9, 'Indigo League', 'league', 'lance', 13, 9);
build(
  'league-center',
  'center',
  'indigo',
  -12,
  5,
  'League Pokémon Center',
  'center',
  'nurse',
  9,
  7,
);
npc('gift-charmander', 'Hillside trainer', 'hiker', 143, -115, 1.8);
npc('gift-squirtle', 'Officer Jenny', 'lass', 138.3, 70, 1.7);
npc('jessie', 'Jessie', 'jessie', 56, -85, 2.8);
npc(
  'james',
  'James',
  'james',
  59,
  -88,
  -1.8,
  'The boss wanted fossils. I had rather hoped for a picnic.',
);
npc('snorlax', 'Sleeping Snorlax', 'snorlax', 42, 1, 0.6);
npc(
  'forest-tip',
  'Bug catcher',
  'bugcatcher',
  -0.9,
  -8.3,
  2.2,
  'Metapod barely moves, but look above you. Every Butterfree here once hung from one of these branches.',
);
npc(
  'mount-tip',
  'Trail warden',
  'hiker',
  24,
  -60,
  -1.2,
  'Brock studies Rock types. The Mankey west of Viridian make excellent sparring partners.',
);
npc(
  'cape',
  'Bill',
  'hiker',
  175,
  -107,
  -1,
  'You can see the whole cape from here. Somewhere past that blue horizon, there are still Pokémon nobody has named.',
);
npc('blue-route22', 'Blue', 'blue', -41, 41.5, 0.8);
npc('trainer-bugcatcher', 'Bug Catcher', 'bugcatcher', -7.3, -30.8, 1.1);
npc('trainer-hiker', 'Mountain trainer', 'hiker', 86, -79.4, -1.8);
npc('trainer-swimmer', 'Swimmer', 'lass', 72.5, 141, 2.7);
for (const t of towns) {
  localStreets.push({
    ax: t.x,
    az: t.z - 15,
    bx: t.x,
    bz: t.z + 16,
    width: t.id === 'pallet' ? 1.8 : 2.4,
  });
  if (t.id !== 'pallet')
    localStreets.push({ ax: t.x - 18, az: t.z + 0.9, bx: t.x + 18, bz: t.z + 0.9, width: 1.7 });
  if (t.id !== 'indigo') {
    prop('sign', t.x - 2.9, t.z + 12, 1, -0.15, t.name);
    prop('bench', t.x + 5, t.z + 0.2, 1, -0.2);
    prop('lamp', t.x + 3, t.z - 6.4, 0.95);
    prop('lamp', t.x - 3, t.z + 5.8, 0.95);
  }
}
for (const b of buildings) {
  if (['home', 'rival', 'cottage'].includes(b.kind)) {
    prop('mailbox', b.door.x - 2.5, b.door.z + 0.7);
    prop('flowerbed', b.x + 2.4, b.door.z - 0.7, 0.8);
  }
}
prop('well', -16, 100, 1.1, 0.2);
prop('bench', -5.8, 105, 1, 1.42);
prop('sign', -2.2, 80.5, 1, -0.24, 'ROUTE 1');
prop('sign', -5.8, 14.5, 1, 0.18, 'VIRIDIAN FOREST');
prop('sign', 39, -66.4, 1, -0.14, 'MT. MOON');
prop('flag', -95, -64, 1.5);
prop('flag', -86, -64, 1.5);
prop('boat', 5, 122, 1.2, -0.5);
prop('boat', 150, 78, 1.3, 0.24);
prop('crate', 145, 75);
prop('barrel', 147, 75.8);
export const townPavings = {};
for (const t of towns)
  townPavings[t.id] = localStreets.filter(
    (s) => Math.abs(s.ax - t.x) < 24 && Math.abs(s.az - t.z) < 25,
  );
export function roadDistance(x, z, pi = pathInfo(x, z), ti = townInfo(x, z)) {
  let signed = pi.route && !pi.route.water ? pi.d - (pi.route.biome === 'cave' ? 2.5 : 2.0) : 1000;
  if (ti.d < 26)
    for (const s of townPavings[ti.town.id]) {
      const dx = s.bx - s.ax,
        dz = s.bz - s.az,
        t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / Math.max(0.001, dx * dx + dz * dz));
      signed = Math.min(signed, Math.hypot(x - s.ax - t * dx, z - s.az - t * dz) - s.width);
    }
  return signed;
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
  pallet: 'Only a handful of roofs stand between the laboratory and the sea.',
  viridian: 'Green tiles and old cedars mark the gateway to the western forest.',
  pewter: 'Fossils from Mt. Moon fill the museum. Brock trains just across the square.',
  cerulean: 'North of the blue city, Nugget Bridge leads out to Bill’s cape.',
  vermilion: 'The harbour lights shine on the southern sea. Lt. Surge keeps his gym nearby.',
  celadon: 'Flower beds, a department store, and Erika’s garden sit west of Saffron.',
  fuchsia: 'Marsh grass gives way to the Safari Zone at the city’s north gate.',
  saffron: 'The towers of Silph Co. rise above the crossroads of Kanto.',
  lavender: 'Visitors leave flowers at Pokémon Tower, high above the quiet town.',
  cinnabar: 'A volcanic ridge shelters the old mansion and Blaine’s island gym.',
  indigo: 'At the summit, every road in Kanto seems to have led here.',
};
