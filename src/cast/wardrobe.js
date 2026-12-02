import * as T from 'three';
import { actorMaterial, SURF, surface } from '../render/surfaces.js';
import { ticketFor } from './ledger.js';
import { groomPiece } from './groom.js';

const builds = [
  [0.9, 1.052, 0.94],
  [1.12, 0.954, 1.13],
  [0.95, 0.942, 0.94],
  [1.07, 1.064, 1.01],
  [1, 0.986, 1.03],
  [0.92, 1.082, 0.96],
  [1.105, 1.006, 1.09],
];
const grooms = [
  [0.95, 0.98, 1],
  [1.06, 0.91, 0.97],
  [1, 1.11, 1.04],
  [1.09, 0.96, 0.93],
  [0.96, 1.05, 1.09],
  [1.03, 1.02, 1.09],
  [0.94, 1.1, 0.95],
];
const neutral = ['#546f78', '#a45c47', '#738754', '#b18e57', '#786780', '#4e778e', '#9a7060'];
const banks = {
  nurse: ['#c58e9b', '#b7868f', '#e2aeb4', '#d09caa', '#bd8f9a', '#d9a497', '#c88f96'],
  rocket: ['#373641', '#4a444a', '#40474f', '#52474b', '#554e57', '#3b414b', '#48434f'],
  sailor: ['#c9c6b9', '#e4dcc9', '#d4d7d0', '#dae0dd', '#c4ccc8', '#e0dbcb', '#d9d1bf'],
  scientist: ['#e1dcca', '#d6d9ce', '#cbd2c5', '#e5dfd0', '#d1d9dc', '#d7cfc2', '#e0e0d8'],
  guard: ['#65778b', '#596e7c', '#486279', '#748894', '#566e83', '#687f8d', '#718496'],
  blackbelt: ['#d6d0ba', '#e6decb', '#d6d8c8', '#d8d3c3', '#e0d8bb', '#dadace', '#d1c7ad'],
};
banks.jenny = banks.guard;
banks.biker = banks.rocket;
banks.cueball = banks.rocket;
const pigments = ['#ac785d', '#47777a', '#a59260', '#805e71', '#526f88', '#75825d', '#9d5949'];
const seams = ['#69674f', '#394f5c', '#805c49', '#e3d8bc', '#665668', '#556157', '#9b794b'];
const seed = (s) =>
  [...s].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const mod = (n) => ((n % 7) + 7) % 7;
export function lookFor(card) {
  if (card.locked) return null;
  const t = ticketFor(card.id),
    slot = t?.role === card.role ? t.slot : seed(card.id) % 343;
  // A finite-field code: current role groups (<49 members) differ in at least four of
  // these five visible traits, not one barely different colour or a per-instance serial.
  const a = slot % 7,
    b = Math.floor(slot / 7) % 7,
    c = Math.floor(slot / 49),
    offset = seed(card.role),
    at = (k) => mod(a + k * b + k * k * c + ((offset >>> (k * 4)) & 7));
  return {
    slot,
    dye: at(0),
    cut: at(1),
    build: at(2),
    groom: at(3),
    accent: at(4),
    posture: at(5),
  };
}
const tintCache = new WeakMap(),
  gearCache = new Map(),
  linear = (hex) => new T.Color(hex);
const skinLight = [
  [1.09, 1.07, 1.03],
  [0.69, 0.6, 0.54],
  [0.92, 0.86, 0.81],
  [0.51, 0.42, 0.36],
  [1.02, 0.96, 0.91],
  [0.79, 0.71, 0.66],
  [0.94, 0.96, 0.94],
];
function tinted(src, key, role, ink, swatch, part) {
  const attr = src.attributes,
    col = attr.color,
    sf = attr.surf;
  if (!col || !sf) return src;
  let map = tintCache.get(src);
  if (!map) tintCache.set(src, (map = new Map()));
  if (map.has(key)) return map.get(key);
  const target = linear(ink),
    channels = [target.r, target.g, target.b],
    tissue = skinLight[(swatch * 3 + (seed(role) % 7)) % 7],
    luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b,
    lum = Math.max(0.025, luma(target.r, target.g, target.b));
  // The source is shared. A palette view shares all vertex streams, bounds, morphs and
  // indices except for the colour stream. Give fictional extras one coherent tissue
  // swatch (ears, face, neck, limbs); leave anatomy, iris, hair fibres, emblems and
  // cap/bib whites alone. No biographical value is derived from a name or complexion.
  const data = new Float32Array(col.array);
  let count = 0;
  for (let i = 0; i < col.count; i++) {
    const kind = Math.round(sf.getX(i)),
      j = i * 3,
      r = data[j],
      g = data[j + 1],
      b = data[j + 2],
      L = luma(r, g, b);
    if (kind === SURF.skin && (sf.getZ(i) < 0.57 || part === 'head')) {
      data[j] = r * tissue[0];
      data[j + 1] = g * tissue[1];
      data[j + 2] = b * tissue[2];
      count++;
      continue;
    }
    if (kind !== SURF.cloth || part === 'head' || part === 'hair' || L < 0.017) continue;
    if (
      (r > 1.7 * g && r > 1.6 * b && role === 'rocket') ||
      ((role === 'nurse' || role === 'scientist' || role === 'sailor' || role === 'blackbelt') &&
        Math.min(r, g, b) > 0.36) ||
      (Math.max(r, g, b) - Math.min(r, g, b) < 0.09 && L > 0.62)
    )
      continue;
    const amount = banks[role] ? 0.5 : 0.66;
    const ratio = Math.min(1.4, Math.max(0.5, L / lum));
    for (let k = 0; k < 3; k++)
      data[j + k] = Math.max(
        0.004,
        Math.min(1, data[j + k] * (1 - amount) + channels[k] * ratio * amount),
      );
    count++;
  }
  if (!count) {
    map.set(key, src);
    return src;
  }
  const view = new T.BufferGeometry();
  view.name = src.name;
  view.setIndex(src.index);
  for (const [k, v] of Object.entries(attr))
    view.setAttribute(k, k === 'color' ? new T.BufferAttribute(data, 3) : v);
  view.morphAttributes = src.morphAttributes;
  view.morphTargetsRelative = src.morphTargetsRelative;
  view.boundingBox = src.boundingBox;
  view.boundingSphere = src.boundingSphere;
  view.drawRange = { ...src.drawRange };
  view.groups = src.groups;
  view.userData = src.userData;
  map.set(key, view);
  return view;
}
const kitLabel = [
  'shoulder bag',
  'soft collar',
  'hip pouch',
  'double pockets',
  'long scarf',
  'tabbed vest',
  'waist satchel',
];
const uniformLabel = [
  'pleat and pen pocket',
  'piped collar',
  'side pocket',
  'paired patch pockets',
  'fob and narrow placket',
  'bound shoulder yoke',
  'low waist pocket',
];
export function cutLabel(role, look) {
  return role === 'swimmer'
    ? 'goggle cord and trunks trim ' + (look.cut + 1)
    : (banks[role] ? uniformLabel : kitLabel)[look.cut];
}
function accessory(role, look) {
  const uniform = !!banks[role],
    k = look.cut,
    accent = look.accent,
    key = `${role}/${k}/${accent}`;
  if (gearCache.has(key)) return gearCache.get(key);
  const pos = [],
    color = [],
    surf = [],
    flow = [],
    idx = [],
    canvas = surface('cloth', { size: 0.0009, finish: 0.37 }),
    hide = surface('leather', { size: 0.002, finish: 0.36 }),
    steel = surface('metal', { size: 0.002, finish: 0.6 });
  const dye = uniform
    ? {
        nurse: '#b37987',
        blackbelt: '#535156',
        rocket: '#5a515b',
        guard: '#465a67',
        jenny: '#617b82',
        scientist: '#6c858a',
        sailor: '#4f6678',
      }[role] || '#645655'
    : pigments[accent];
  const bright = linear(dye).lerp(
      linear(uniform ? seams[accent] : '#ddd3b6'),
      uniform ? 0.24 : 0.2,
    ),
    dark = linear(uniform ? seams[accent] : '#534c45'),
    edge = linear(uniform ? '#c6bbaa' : '#cdaa73');
  const front = (x, y) => {
    const sh = role === 'hiker' ? 0.195 : role === 'blackbelt' ? 0.184 : 0.169;
    // Adjacent panels curve towards the sides; shoulder ribbons pass up and over the back.
    const depth =
      (role === 'hiker' ? 0.159 : role === 'scientist' ? 0.148 : 0.14) +
      (y < 0.76 && role === 'hiker' ? 0.039 : 0);
    return depth * Math.sqrt(Math.max(0.1, 1 - (x / (sh * (y > 0.99 ? 0.77 : 1.09))) ** 2));
  };
  const vertex = (p, c, s) => {
    pos.push(...p);
    color.push(c.r, c.g, c.b);
    surf.push(...s);
    flow.push(0, -1, 0);
    return pos.length / 3 - 1;
  };
  const panel = (corners, c = bright, s = canvas) => {
    let ids = corners.map((p) => vertex(p, c, s));
    idx.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]);
  };
  function ribbon(path, width, c = bright, s = canvas) {
    let prior;
    for (let i = 0; i < path.length; i++) {
      const p = path[i],
        prev = path[Math.max(0, i - 1)],
        next = path[Math.min(path.length - 1, i + 1)],
        dx = next[0] - prev[0],
        dy = next[1] - prev[1],
        l = Math.hypot(dx, dy) || 1,
        wx = ((dy / l) * width) / 2,
        wy = ((-dx / l) * width) / 2;
      const lo = [p[0] - wx, p[1] - wy, p[2] ?? front(p[0] - wx, p[1] - wy) + 0.007],
        hi = [p[0] + wx, p[1] + wy, p[2] ?? front(p[0] + wx, p[1] + wy) + 0.007];
      if (prior) panel([prior[0], prior[1], hi, lo], c, s);
      prior = [lo, hi];
    }
  }
  function pocket(x, y, w, h, side = 1, volume = 0.016) {
    const z = front(x, y) + 0.009,
      cos = 0.94,
      slant = -Math.sign(x) * 0.29,
      p = (u, v, d) => [x + u * cos, y + v, z + u * slant + d];
    const rim = [
        p(-w / 2, h / 2, 0),
        p(w / 2, h / 2, 0),
        p(w / 2, -h / 2, 0),
        p(-w / 2, -h / 2, 0),
      ],
      face = [
        p(-w / 2, h / 2, volume),
        p(w / 2, h / 2, volume),
        p(w * 0.45, -h / 2, volume),
        p(-w * 0.45, -h / 2, volume),
      ];
    for (let i = 0; i < 4; i++)
      panel([rim[i], rim[(i + 1) % 4], face[(i + 1) % 4], face[i]], dark, hide);
    panel(face, bright, canvas);
    panel(
      [
        p(-w / 2, h / 2, volume + 0.002),
        p(w / 2, h / 2, volume + 0.002),
        p(w * 0.42, h * 0.12, volume + 0.005),
        p(-w * 0.4, h * 0.15, volume + 0.005),
      ],
      dark,
    );
    if (side)
      panel(
        [
          p(-0.006, h * 0.18, volume + 0.007),
          p(0.006, h * 0.18, volume + 0.007),
          p(0.006, h * 0.06, volume + 0.007),
          p(-0.006, h * 0.06, volume + 0.007),
        ],
        edge,
        steel,
      );
  }
  const side = accent % 2 ? 1 : -1;
  const collar = (size = 0.03) => {
    for (const d of [-1, 1])
      ribbon(
        [
          [d * 0.103, 1.021, 0.091],
          [d * 0.078, 0.995, 0.117],
          [d * 0.045, 0.968, 0.137],
          [d * 0.011, 0.948, 0.149],
        ],
        size,
      );
  };
  if (role === 'swimmer') {
    // Goggles hang on a cord; no cloth bag, coat or waistcoat on a swimmer. A broad trunk
    // panel supplies a second cue when the torso is seen from behind.
    ribbon(
      [
        [-0.054, 1.034, 0.088],
        [-0.041, 1.005, 0.123],
        [0, 0.97, 0.145],
        [0.046, 1.005, 0.123],
        [0.053, 1.032, 0.088],
      ],
      0.009,
      dark,
    );
    for (const s of [-1, 1]) {
      const x = s * 0.018,
        y = 0.969 - k * 0.002;
      panel(
        [
          [x - 0.017, y + 0.01, 0.15],
          [x + 0.017, y + 0.011, 0.15],
          [x + 0.014, y - 0.008, 0.151],
          [x - 0.013, y - 0.009, 0.151],
        ],
        bright,
        steel,
      );
    }
    const y = 0.698 + k * 0.003;
    panel(
      [
        [-0.133, y, 0.065],
        [-0.068, y + 0.015, 0.106],
        [-0.055, y - 0.035, 0.12],
        [-0.127, y - 0.044, 0.082],
      ],
      linear(pigments[accent]),
    );
  } else if (uniform) {
    // Preserve the white bib, Rocket R, belt colour and cap. Place differences to either
    // side or at the waist; no invented military rank or medical insignia.
    if ([1, 5].includes(k)) collar(k === 1 ? 0.023 : 0.041);
    const x = side * [0.075, 0.092, 0.136, 0.105, 0.087, 0.13, 0.1][k],
      y = [0.879, 0.799, 0.73, 0.854, 0.87, 0.786, 0.687][k];
    pocket(x, y, k === 2 ? 0.093 : 0.066, k === 6 ? 0.082 : 0.058, 1, 0.012);
    if (k === 3) pocket(-x, y, 0.066, 0.058, 0, 0.01);
    if ((role === 'rocket' || role === 'scientist') && (k === 2 || k === 6)) {
      // A field case changes the silhouette too; do not rely on an extra name tag on
      // otherwise similar uniforms. The central Rocket emblem stays uncovered.
      pocket(side * 0.178, 0.686, k === 2 ? 0.109 : 0.132, 0.113, 1, 0.04);
      ribbon(
        [
          [side * 0.121, 0.799],
          [side * 0.146, 0.754],
          [side * 0.166, 0.722],
        ],
        0.025,
        dark,
        hide,
      );
    }
    if (role === 'nurse' && (k === 0 || k === 3 || k === 6)) {
      for (const sign of [-1, 1])
        ribbon(
          [
            [sign * 0.092, 1.027, 0.078],
            [sign * 0.082, 1.0, 0.108],
            [sign * 0.044, 0.974, 0.131],
            [sign * 0.021, 0.966, 0.139],
          ],
          k === 3 ? 0.042 : 0.03,
          linear('#e8e0d1'),
        );
    }
    if (role === 'nurse' && k === 4) {
      // dark listening tube over the white bib, metal chestpiece
      for (const sign of [-1, 1])
        ribbon(
          [
            [sign * 0.071, 1.028, 0.088],
            [sign * 0.094, 0.971, 0.124],
            [sign * 0.082, 0.889, 0.139],
            [sign * 0.05, 0.861, 0.153],
            [sign * 0.016, 0.874, 0.157],
          ],
          0.009,
          linear('#47585b'),
          hide,
        );
      ribbon(
        [
          [0.019, 0.876, 0.157],
          [0.055, 0.831, 0.157],
          [0.07, 0.813, 0.158],
        ],
        0.009,
        linear('#47585b'),
        hide,
      );
      panel(
        [
          [0.057, 0.821, 0.162],
          [0.08, 0.824, 0.161],
          [0.085, 0.804, 0.16],
          [0.06, 0.8, 0.162],
        ],
        edge,
        steel,
      );
    }
    if (k === 0 || k === 4)
      ribbon(
        [
          [x - 0.006, y + 0.02],
          [x - 0.006, y + 0.068],
        ],
        0.006,
        edge,
        steel,
      );
    if (k === 5 || k === 6)
      ribbon(
        [
          [side * 0.14, 0.73],
          [side * 0.081, 0.726],
          [side * 0.025, 0.724],
        ],
        0.018,
        dark,
      );
  } else {
    if (k === 0 || k === 6) {
      if (k === 0)
        ribbon(
          [
            [-side * 0.1, 1.025, -0.08],
            [-side * 0.1, 1.044, 0.02],
            [-side * 0.091, 1.001, 0.105],
            [-side * 0.051, 0.936],
            [0.016 * side, 0.885],
            [0.078 * side, 0.817],
            [side * 0.129, 0.751],
          ],
          0.031,
          dark,
          hide,
        );
      pocket(side * 0.139, k === 6 ? 0.686 : 0.741, 0.115, 0.091, 1, 0.036);
    } else if (k === 1 || k === 4) {
      collar(k === 1 ? 0.034 : 0.045);
      if (k === 4)
        ribbon(
          [
            [side * 0.014, 0.953, 0.152],
            [side * 0.046, 0.886, 0.152],
            [side * 0.063, 0.821, 0.144],
            [side * 0.044, 0.766, 0.144],
          ],
          0.048,
        );
    } else if (k === 2 || k === 3) {
      pocket(side * 0.114, k === 2 ? 0.719 : 0.874, 0.086, 0.066);
      if (k === 3) pocket(-side * 0.112, 0.847, 0.072, 0.071, 0);
    } else {
      for (const s of [-1, 1])
        ribbon(
          [
            [s * 0.12, 1.015, 0.084],
            [s * 0.087, 0.944],
            [s * 0.06, 0.863],
            [s * 0.041, 0.759],
          ],
          0.034,
        );
      pocket(side * 0.121, 0.781, 0.067, 0.05);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setAttribute('surf', new T.Float32BufferAttribute(surf, 4));
  g.setAttribute('flow', new T.Float32BufferAttribute(flow, 3));
  g.setAttribute('glow', new T.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
  // Double-wind thin panels so both sides render without forcing a two-sided material/pass.
  const f = idx.slice();
  for (let i = 0; i < f.length; i += 3) idx.push(f[i], f[i + 2], f[i + 1]);
  g.setIndex(f);
  g.computeVertexNormals();
  g.setIndex(idx);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  gearCache.set(key, g);
  return g;
}
export function warmWardrobe(master, card) {
  const look = lookFor(card);
  if (!look) return;
  const role = card.role,
    ink = (banks[role] || neutral)[look.dye];
  master.traverse((m) => {
    if (m.isMesh && !m.userData.actorCoat)
      tinted(m.geometry, role + '/' + look.dye, role, ink, look.dye, m.parent?.name);
  });
  accessory(role, look);
}
export function dress(actor, card) {
  actor.userData.castId = card.id;
  if (card.locked || actor.userData.role === 'red') return actor; // no Red head, hair, clothing, scale or portrait work
  const look = lookFor(card),
    role = card.role;
  actor.userData.castLook = look;
  actor.scale.fromArray(builds[look.build]);
  actor.scale.y *= 1 + (look.cut - 3) * 0.009;
  actor.scale.x *= 1 + (look.dye - 3) * 0.013;
  const hair = actor.getObjectByName('hair'),
    head = actor.getObjectByName('head'),
    body = actor.getObjectByName('body');
  // A colleague can read by stance even in the same uniform. The stock rig still
  // controls palm release, foot planting, hands holding props and standing on a cane.
  const S = body.userData.stance,
    k = look.posture;
  S.arms = (S.arms ?? 3) + [-1, 4, 1, 6, 0, 2, 5][k];
  S.elbow = (S.elbow ?? 11) + [-5, 2, 11, -3, 7, 14, 0][k];
  S.reach = (S.reach ?? 2) + [0, 4, -2, 1, 6, 2, -1][k];
  S.wide = (S.wide ?? 1.6) + [0.7, 2.8, 1.9, 0.2, 3.5, 1.1, 2.2][k];
  S.lean = (S.lean ?? 1) + [-1, 0.7, 2, -0.3, 1, 1.7, -0.7][k];
  // Small variations in the complete head joint together with the neck and build, never a
  // new portrait. Eye, lip and lid rig relationships are unchanged.
  head.scale.x *= [0.95, 1.1, 0.92, 1.04, 0.96, 1.09, 0.98][look.groom];
  head.scale.z *= [1.02, 0.96, 1.04, 0.99, 1.05, 0.96, 1][look.groom];
  if (hair) {
    const [x, y, z] = grooms[look.groom];
    hair.scale.multiply(new T.Vector3(x, y, z));
    if (body?.userData.skeleton?.hair) body.userData.skeleton.hair[6] *= y;
  }
  const ink = (banks[role] || neutral)[look.dye];
  actor.traverse((m) => {
    if (m.isMesh && !m.userData.actorCoat)
      m.geometry = tinted(m.geometry, role + '/' + look.dye, role, ink, look.dye, m.parent?.name);
  });
  head.add(groomPiece(role, look));
  const mesh = new T.Mesh(accessory(role, look), actorMaterial());
  mesh.name = 'cast: personal workwear';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  actor.getObjectByName('torso').add(mesh);
  return actor;
}
