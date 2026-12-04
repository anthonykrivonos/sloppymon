import {
  sides,
  PI,
  TAU,
  ivory,
  S,
  ell,
  sculpt,
  tube,
  pipe,
  loft,
  stem,
  leaf,
  line,
  cut,
  mark,
  hood,
  joint,
  frame,
  surf,
  torus,
  warp,
  paint,
  marking,
  withSurface,
} from './kit.js';
import { BufferAttribute, CatmullRomCurve3, Color, SRGBColorSpace, Vector3 } from 'three';
import { DEG, clamp, mix, smooth, rigOf, humanRig, poseHuman, standing } from './human.js';
import { redPortrait } from './hero/red.js';
import { redGroom } from './hero/groom.js';
import { redCap, redDenim, redVest } from './hero/cloth.js';
import { redArmPigment, redSleeve } from './hero/sleeves.js';
import { redRucksack } from './hero/rucksack.js';
import { extraRoles, extraBuilds } from '../../cast/cuts.js';
import { classCoat, classHat } from './class-workwear.js';
// Wardrobe stock and living tissues. Size is physical (metres), not a texture repeat per joint.
// Pigments can be shared; a red leather upper, canvas cap and rubber adjuster never share a finish.
const stock = Object.fromEntries(
  Object.entries({
    // The size of a skin is that of its pores and of the lines between them. A person's are a
    // fraction of a millimetre: at the sizes of a hide a face cracked like drying mud.
    dermis: ['skin', 0.0004, 0.35, 0.055],
    youngSkin: ['skin', 0.0003, 0.39, 0.075],
    elderSkin: ['skin', 0.0006, 0.27, 0.065],
    margin: ['skin', 0.0006, 0.69, 0.22],
    lip: ['skin', 0.0008, 0.67, 0.18],
    pinna: ['skin', 0.00112, 0.42, 0.6],
    gum: ['skin', 0.00074, 0.83, 0.24],
    saliva: ['slime', 0.0006, 0.72, 0.14],
    enamel: ['horn', 0.00058, 0.85],
    cornea: ['eye', 0.00046, 0.97],
    nail: ['horn', 0.00048, 0.56],
    brow: ['hair', 0.0032, 0.35],
    moustache: ['hair', 0.0062, 0.37],
    jersey: ['cloth', 0.00082, 0.29],
    poplin: ['cloth', 0.00049, 0.37],
    twill: ['cloth', 0.00086, 0.36, 0, [0.2, -1, 0.03]],
    canvas: ['cloth', 0.00116, 0.23],
    denim: ['cloth', 0.00103, 0.29, 0, [0.39, -1, 0]],
    wool: ['cloth', 0.00122, 0.22],
    satin: ['cloth', 0.0004, 0.73],
    webbing: ['cloth', 0.00132, 0.32],
    knit: ['cloth', 0.00104, 0.28],
    stitch: ['cloth', 0.00037, 0.46],
    embroidery: ['cloth', 0.00055, 0.48],
    straw: ['cloth', 0.0026, 0.34],
    hide: ['leather', 0.0036, 0.4],
    glove: ['leather', 0.0021, 0.48],
    polished: ['leather', 0.0026, 0.73],
    rubber: ['plastic', 0.0021, 0.14],
    plastic: ['plastic', 0.00155, 0.52],
    glass: ['glass', 0.001, 0.94],
    brass: ['metal', 0.0032, 0.71],
    steel: ['metal', 0.0021, 0.8],
    wood: ['wood', 0.009, 0.43, 0, [0, -1, 0]],
    petal: ['leaf', 0.018, 0.42, 0.62],
  }).map(([name, [kind, size, finish, thin = 0, flow]]) => [
    name,
    paint('#ffffff', kind, { size, finish, thin, ...(flow ? { flow } : {}) }),
  ]),
);
const inkOf = (c) => c?.color ?? c,
  wear = (c, name) => {
    const s = stock[name];
    if (!s) throw Error(`Unknown wardrobe stock: ${name}`);
    return { ...s, color: inkOf(c) };
  },
  asCloth = (c, name = 'poplin') => (c?.surf ? c : wear(c, name));
// Complexion swatches, rather than a second warm light painted onto the neck. The portrait
// and the kit both write these swatches as they are, so the neck, shoulders and hands are of
// the very pigment the face is.
const complexions = {
  blue: '#d5ab8e',
  oak: '#ccb099',
  mom: '#d6b299',
  nurse: '#e0bcab',
  clerk: '#c9a88e',
  brock: '#ac805f',
  misty: '#e4baa0',
  surge: '#be9678',
  erika: '#d7b8a2',
  koga: '#b99880',
  sabrina: '#d2b0a2',
  blaine: '#cda98c',
  giovanni: '#bd9b83',
  lorelei: '#d6ae9b',
  bruno: '#aa7d60',
  agatha: '#ceb59f',
  lance: '#cf9f88',
  jessie: '#debaab',
  james: '#d9b7a4',
};
function complexion(dye, type) {
  return { ...wear(dye, type), portraitDye: dye };
}
const roles = {
  ...extraRoles,
  // hair, outerwear, undershirt, trousers, shoes, hairstyle
  red: ['#473d3e', '#a64537', '#323d46', '#435363', '#984c40', 'cap'],
  blue: ['#92603e', '#635268', '#53465f', '#9b896d', '#715744', 'spikes'],
  oak: ['#a29e94', '#e5e2d6', '#955d57', '#827762', '#574a40', 'prof'],
  brock: ['#664638', '#789262', '#ba8051', '#9b8464', '#75634b', 'spikes'],
  misty: ['#d98345', '#f1ca66', '#f1ca66', '#71a5af', '#b96854', 'pony'],
  surge: ['#d4b476', '#82906a', '#82906a', '#758263', '#625e50', 'flat'],
  erika: ['#454954', '#d4b66c', '#e6cf91', '#8c985d', '#94755b', 'bob'],
  koga: ['#4d4d62', '#666a83', '#585d73', '#5a6177', '#534f62', 'top'],
  sabrina: ['#696480', '#a65364', '#ad5b6b', '#555771', '#5e4d5f', 'long'],
  blaine: ['#b9b4a9', '#e1decf', '#bea17d', '#867c71', '#665952', 'bald'],
  giovanni: ['#51483f', '#56525a', '#9c7657', '#504c55', '#4b4444', 'slick'],
  nurse: ['#d6969e', '#dc9ba6', '#f0e9dc', '#e5b1b4', '#e4d8ca', 'nurse'],
  hiker: ['#765b45', '#9c905c', '#d1b075', '#7a7463', '#695846', 'safari'],
  lass: ['#835648', '#7196a4', '#f1e1cb', '#76869b', '#805e51', 'bob'],
  bugcatcher: ['#876a47', '#e0cc92', '#d9be85', '#92a275', '#8a7654', 'straw'],
  rocket: ['#555164', '#454552', '#484754', '#4c4b59', '#646374', 'rocket'],
  jessie: ['#ad5077', '#ece4d8', '#494456', '#e9dbd3', '#5a5163', 'sweep'],
  james: ['#8483af', '#e6dfd5', '#4c495b', '#e7e2d8', '#585260', 'part'],
  lance: ['#a45751', '#4f5266', '#52546c', '#515469', '#625467', 'spikes'],
  lorelei: ['#95545d', '#985865', '#59546b', '#63617c', '#6b4e5d', 'bun'],
  bruno: ['#50423f', '#c69570', '#c69570', '#e1d6b9', '#9b7657', 'top'],
  agatha: ['#b2afa7', '#9e89a2', '#b5a4b4', '#a991aa', '#776574', 'elder'],
  youngster: ['#735844', '#8aa7bd', '#99b6be', '#9a9171', '#917254', 'yellowcap'],
  fisher: ['#797466', '#a39a72', '#c4b48c', '#8b927d', '#6c715d', 'safari'],
  sailor: ['#615044', '#e4dccc', '#e4dccc', '#708697', '#596776', 'sailor'],
  swimmer: ['#7a5b46', '#d5a485', '#d5a485', '#739eae', '#a78367', 'part'],
  beauty: ['#a87756', '#b56974', '#d98b95', '#bc7480', '#9b6465', 'long'],
  gentleman: ['#a19c90', '#8f806c', '#e0d7c3', '#756d63', '#66594c', 'bowler'],
  scientist: ['#756c66', '#e8e5d9', '#96a8af', '#879398', '#5e6162', 'part'],
  blackbelt: ['#544745', '#e6ddc5', '#e7dcc8', '#e4d9c0', '#a18a71', 'band'],
  psychic: ['#77687e', '#9e96b2', '#a395b6', '#7e799b', '#71647b', 'part'],
  channeler: ['#78716c', '#d2c7b1', '#d9c9b1', '#b39aa8', '#8b736b', 'elder'],
  ace: ['#886e58', '#70949a', '#e7d5b8', '#7d8b9e', '#6a7280', 'part'],
  guard: ['#595052', '#6e8294', '#718599', '#697d8e', '#585c62', 'officer'],
  clerk: ['#88694f', '#8ca3a5', '#e6dac9', '#7b8d91', '#746758', 'part'],
  mom: ['#916858', '#d8a3a0', '#eedbc5', '#93a0ac', '#a67f6e', 'bob'],
  fuji: ['#a99c8e', '#998695', '#d1c6b4', '#ac9ca1', '#7e706a', 'bald'],
};
const alias = {
  player: 'red',
  ash: 'red',
  trainer: 'red',
  rival: 'blue',
  gary: 'blue',
  champion: 'blue',
  professor: 'oak',
  professoroak: 'oak',
  lutenant: 'surge',
  ltsurge: 'surge',
  lieutenantsurge: 'surge',
  nursejoy: 'nurse',
  joy: 'nurse',
  bugtrainer: 'bugcatcher',
  grunt: 'rocket',
  rocketgrunt: 'rocket',
  teamrocket: 'rocket',
  jessica: 'jessie',
  cooltrainer: 'ace',
  cooltrainerm: 'ace',
  cooltrainerf: 'ace',
  supernerd: 'scientist',
  scientistmale: 'scientist',
  fisherman: 'fisher',
  policeman: 'guard',
  officer: 'guard',
  salesman: 'clerk',
  shopkeeper: 'clerk',
  mart: 'clerk',
  mother: 'mom',
  oldman: 'fuji',
  mrfuji: 'fuji',
  oldwoman: 'agatha',
  elite1: 'lorelei',
  elite2: 'bruno',
  elite3: 'agatha',
  elite4: 'lance',
  boy: 'youngster',
  girl: 'lass',
  townsfolk: 'clerk',
  npc: 'clerk',
  woman: 'mom',
  man: 'clerk',
  biker: 'hiker',
  jrtrainer: 'ace',
  leader: 'giovanni',
  rivalblue: 'blue',
  engineer: 'scientist',
  birdkeeper: 'bugcatcher',
  cueball: 'hiker',
  tamer: 'ace',
  juggler: 'psychic',
  fightingdojo: 'blackbelt',
};
// Builds. `tall` grows the legs and trunk of the plain adult, who stands 1.65 (the head stays as
// it is, so a tall man is not a scaled-up one); `h` is the height with hair and hat. `wide` and
// `deep` scale the trunk, `sh` and `wa` are half the shoulders and the waist, `legs` and `arms`
// the thickness of the limbs. `belly`, `chest`, `lats`, `taper`, `hips` and `stoop` reshape the
// trunk. `stance` is how the body is held (see STANCE in human.js).
const plain = {
    tall: 1,
    head: 1,
    wide: 1,
    deep: 1.04,
    sh: 0.166,
    wa: 0.138,
    hip: 0.08,
    legs: 1,
    arms: 1,
    neck: 1,
    hands: 1,
    belly: 0,
    chest: 0,
    lats: 0,
    taper: 0,
    hips: 0,
    stoop: 0,
  },
  womanly = {
    wide: 0.93,
    legs: 0.95,
    arms: 0.9,
    neck: 0.88,
    hands: 0.92,
    chest: 0.008,
    taper: 0.05,
    hips: 0.07,
    stance: { arms: 1.5, toe: 6, wide: 1 },
  },
  // Red's age: a big head on a short trunk
  young = {
    legS: 1.3,
    torS: 1.22,
    head: 1.165,
    wide: 0.93,
    deep: 0.95,
    wa: 0.147,
    hip: 0.086,
    legs: 0.96,
    arms: 0.94,
    neck: 0.89,
    hands: 0.87,
    chest: 0,
    hips: 0,
    taper: 0,
    h: 1.61,
    stance: { toe: 6, elbow: 10 },
  },
  // a few years younger: smaller all over, the head larger still, narrow in the shoulder
  child = {
    legS: 1.18,
    torS: 1.107,
    head: 1.225,
    wide: 0.96,
    deep: 0.91,
    legs: 0.9,
    hands: 0.76,
    sh: 0.146,
    wa: 0.133,
    neck: 0.9,
    chest: 0,
    hips: 0,
    taper: 0,
    stance: { toe: 5, elbow: 9, wide: 1.5, arms: 2 },
  },
  brawn = { arms: 9, elbow: 17, wide: 3.2, toe: 12, reach: 3 },
  builds = {
    ...extraBuilds,
    red: young,
    blue: { ...young, h: 1.68 },
    misty: { ...young, taper: 0.03, hips: 0.03 },
    lass: { ...child, h: 1.45 },
    youngster: { ...child, legS: 1.135, torS: 1.065, h: 1.46 },
    bugcatcher: { ...child, legS: 1.09, torS: 1.024, head: 1.11, h: 1.41 },
    oak: { tall: 1.06, h: 1.75, wa: 0.149, belly: 0.021, stoop: 0.07, stance: { lean: 1.5 } },
    mom: { h: 1.65, hips: 0.12, belly: 0.014 },
    brock: {
      tall: 1.03,
      h: 1.75,
      sh: 0.178,
      wide: 1.035,
      wa: 0.148,
      legs: 1.1,
      arms: 1.15,
      muscle: 0.38,
      neck: 1.06,
      lats: 0.032,
      stance: { wide: 2.4, arms: 4 },
    },
    // a towering soldier: long in the leg and trunk, very broad, thick in the neck and arm
    surge: {
      tall: 1.2,
      h: 1.96,
      head: 1.012,
      wide: 1.14,
      deep: 1.2,
      sh: 0.188,
      wa: 0.152,
      hip: 0.088,
      legs: 1.26,
      arms: 1.5,
      neck: 1.35,
      hands: 1.15,
      chest: 0.022,
      lats: 0.045,
      taper: 0.04,
      muscle: 0.8,
      stance: brawn,
    },
    erika: { tall: 0.985, h: 1.62 },
    koga: { tall: 1.03, h: 1.72, taper: 0.03 },
    sabrina: { tall: 1.03, h: 1.7 },
    blaine: {
      tall: 0.99,
      h: 1.64,
      stoop: 0.13,
      wide: 0.93,
      deep: 0.93,
      legs: 0.93,
      arms: 0.92,
      neck: 0.91,
      stance: { knees: 0.009, elbow: 15 },
    },
    giovanni: { tall: 1.1, h: 1.82, wide: 1.08, sh: 0.176, arms: 1.1, legs: 1.06, neck: 1.1 },
    lorelei: { tall: 1.04, h: 1.72 },
    // heavily muscled: the widest shoulders on a narrow waist, arms half as thick again
    bruno: {
      tall: 1.16,
      h: 1.92,
      head: 1.003,
      wide: 1.13,
      deep: 1.17,
      sh: 0.192,
      wa: 0.14,
      hip: 0.086,
      legs: 1.26,
      arms: 1.62,
      neck: 1.42,
      hands: 1.15,
      chest: 0.046,
      lats: 0.07,
      taper: 0.09,
      muscle: 1,
      stance: { ...brawn, arms: 10, elbow: 19 },
    },
    // old and bent over her cane
    agatha: {
      tall: 0.93,
      h: 1.42,
      wide: 1.04,
      deep: 1.1,
      wa: 0.15,
      belly: 0.02,
      stoop: 0.62,
      chest: 0,
      taper: 0,
      stance: { lean: 4, knees: 0.009, elbow: 20, toe: 9, wide: 1.5, side: 1 },
    },
    lance: { tall: 1.1, h: 1.86, sh: 0.172, lats: 0.03, taper: 0.04 },
    jessie: { tall: 1.04, h: 1.74 },
    james: { tall: 1.06, h: 1.75 },
    nurse: { tall: 0.99, h: 1.63 },
    clerk: { tall: 1.04, h: 1.72 },
    // stout: a round belly, a thick neck and thick limbs
    hiker: {
      tall: 1.05,
      h: 1.75,
      wide: 1.18,
      deep: 1.2,
      sh: 0.184,
      wa: 0.176,
      hip: 0.09,
      legs: 1.25,
      arms: 1.28,
      neck: 1.3,
      hands: 1.1,
      belly: 0.085,
      stance: { arms: 8, wide: 3, toe: 12, elbow: 15 },
    },
    rocket: { tall: 1.05, h: 1.74 },
    fisher: { tall: 1.04, h: 1.73, wide: 1.06, wa: 0.15, belly: 0.034, legs: 1.06, arms: 1.06 },
    sailor: {
      tall: 1.08,
      h: 1.8,
      wide: 1.1,
      sh: 0.176,
      legs: 1.1,
      arms: 1.26,
      neck: 1.2,
      chest: 0.012,
      lats: 0.03,
      muscle: 0.4,
      stance: { arms: 6, wide: 2.6, elbow: 15 },
    },
    swimmer: { tall: 1.06, h: 1.75, sh: 0.174, arms: 1.1, chest: 0.01, lats: 0.05, taper: 0.07 },
    beauty: { tall: 1.02, h: 1.69 },
    gentleman: { tall: 1.03, h: 1.71, wa: 0.15, belly: 0.03, stance: { lean: 0, side: 1 } },
    scientist: { tall: 1.04, h: 1.72, wide: 0.96, legs: 0.95, arms: 0.92 },
    blackbelt: {
      tall: 1.07,
      h: 1.78,
      wide: 1.1,
      sh: 0.182,
      legs: 1.12,
      arms: 1.3,
      neck: 1.22,
      chest: 0.018,
      lats: 0.05,
      taper: 0.06,
      muscle: 0.6,
      stance: { arms: 7, elbow: 16, wide: 3, toe: 11 },
    },
    psychic: { tall: 1.03, h: 1.7, wide: 0.97, arms: 0.94 },
    channeler: { tall: 0.97, h: 1.6 },
    ace: { tall: 1.05, h: 1.74, lats: 0.02, taper: 0.03 },
    guard: { tall: 1.07, h: 1.78, wide: 1.06, arms: 1.1, legs: 1.06, neck: 1.1 },
    fuji: { tall: 0.93, h: 1.5, stoop: 0.24, stance: { lean: 2, knees: 0.012, elbow: 16 } },
  };
function buildOf(key, female) {
  const own = builds[key] || {},
    b = { ...plain, ...(female ? womanly : null), ...own },
    // the legs and the trunk grow; the head does not
    grow = (1.702 * b.tall - 0.158) / 1.544;
  b.legS ??= 1.42 * grow;
  b.torS ??= 1.35 * grow;
  b.h ??= 1.65;
  if (own.legS == null) b.head *= 1.012 * b.tall ** 0.72;
  // the weight rests on one leg or the other, by the name
  b.stance = { side: key.length % 2 ? 1 : -1, ...(female ? womanly.stance : null), ...own.stance };
  return b;
}
// The line of a back that rounds forward above the waist and a neck that comes up again: where
// the spine is at each height of the upright trunk, and which way it points.
function spineOf(bend, from = 0.74, to = 1.0) {
  if (!bend) return null;
  const n = 96,
    lo = 0.3,
    hi = 1.5,
    step = (hi - lo) / n,
    angle = (y) => bend * smooth((y - from) / (to - from)) - 0.45 * bend * smooth((y - to) / 0.14),
    Y = [lo],
    Z = [0],
    A = [0];
  for (let i = 1; i <= n; i++) {
    const y = lo + i * step,
      a = angle(y - step / 2);
    Y.push(Y[i - 1] + Math.cos(a) * step);
    Z.push(Z[i - 1] + Math.sin(a) * step);
    A.push(angle(y));
  }
  return (y) => {
    const t = clamp((y - lo) / step, 0, n - 1e-6),
      i = Math.floor(t),
      f = t - i;
    return [mix(Y[i], Y[i + 1], f), mix(Z[i], Z[i + 1], f), mix(A[i], A[i + 1], f)];
  };
}
const swell = (y, at, half) => {
  const d = Math.abs(y - at);
  return d < half ? 0.5 + 0.5 * Math.cos((PI * d) / half) : 0;
};
export function personKey(n) {
  return Object.hasOwn(roles, n)
    ? n
    : Object.hasOwn(alias, n)
      ? alias[n]
      : n === 'championblue'
        ? 'blue'
        : n === 'officerjenny'
          ? 'guard'
          : 'clerk';
}
const garment = (g, c, rows) =>
  tube(
    g,
    rows.map(([y, w, d, z = 0]) => [0, y, z, w, d]),
    asCloth(c),
    18,
  );
// A cutting pattern laid around a body: two faces and an edge with physical thickness.
// `at(across, up)` gives the finished piece in its drawing frame, not a decal in a flat plane.
function fabric(g, id, at, col, th = [0, 0, 0.0013], n = 20) {
  const origin = at(0.5, 0.5);
  sculpt(
    g,
    'woven ' + id,
    (x, y, z) => {
      const r = Math.sqrt(Math.max(0, 1 - y * y)),
        u = r > 0.000001 ? 0.5 + (0.5 * x) / r : 0.5,
        t = Math.asin(clamp(y, -1, 1)) / PI + 0.5,
        p = at(u, clamp((t - 0.09) / 0.82, 0, 1)),
        d = r > 0.000001 ? z / r : 0;
      return p.map((v, i) => v - origin[i] + d * th[i]);
    },
    ...origin,
    1,
    1,
    1,
    asCloth(col),
    0,
    0,
    0,
    n,
  );
}
const shirtRows = (sh, wa) => [
  [0.669, wa * 1.02, 0.106],
  [0.765, wa * 1.04, 0.113],
  [0.886, sh * 1.03, 0.13],
  [0.979, sh * 1.1, 0.121],
  [1.024, sh * 0.87, 0.098],
  [1.052, 0.073, 0.071],
];
function dimensions(rows, y) {
  let i = 1;
  while (i < rows.length - 1 && y > rows[i][0]) i++;
  const a = rows[i - 1],
    b = rows[i],
    t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
  return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
}
function onCloth(rows, x, y, lift = 0) {
  const [w, d] = dimensions(rows, y);
  return [x, y, d * Math.sqrt(Math.max(0.012, 1 - (x / w) ** 2)) + lift];
}
const thread = (g, P, rad, col) =>
  pipe(
    g,
    P.map((v) => [...v, rad]),
    asCloth(col, 'stitch'),
    5,
  );
function tailored(g, key, sh, wa, outer, coat) {
  const red = key === 'red',
    suit = ['giovanni', 'gentleman', 'lorelei'].includes(key),
    len = coat ? 0.455 : suit ? 0.603 : 0.698,
    rows = [
      [len, wa * (coat ? 1.43 : 1.22), coat ? 0.144 : 0.132],
      [0.737, wa * 1.19, 0.127],
      [0.88, sh * 1.08, 0.139],
      [0.975, sh * 1.13, 0.128],
      [1.018, sh * 0.93, 0.103],
      [1.052, 0.065, 0.067],
    ],
    gap = (y) =>
      0.18 +
      (red ? 0.19 : suit ? 0.24 : 0.16) * smooth((y - 0.81) / 0.23) +
      (coat ? 0.13 : 0) * smooth((0.74 - y) / 0.25),
    at = (a, y, off = 0) => {
      const [w, d] = dimensions(rows, y),
        sn = Math.sin(a),
        cs = Math.cos(a),
        pleat =
          (0.004 + 0.003 * smooth((0.85 - y) / 0.3)) *
            (Math.sin(6 * a + 0.45) + 0.46 * Math.sin(11 * a + y * 5)) *
            swell(y, len + 0.09, 0.24) +
          0.004 * Math.sin((y - 0.69) * 87 + 3 * sn) * swell(y, 0.756, 0.085) * Math.abs(sn);
      return [
        (w + pleat + off) * sn,
        y + (y === len ? 0.004 * Math.cos(4 * a) : 0),
        (d + pleat + off) * cs,
      ];
    };
  // The plackets are separated by air; behind them the same shirt continues to the throat.
  const coatOrigin = at(PI, mix(len, 1.052, 0.5));
  fabric(
    g,
    'coatwrap ' + key,
    (u, v) => {
      const y = mix(len, 1.052, v),
        slit = gap(y),
        a = mix(slit, TAU - slit, u);
      return at(a, y);
    },
    marking(outer, blendInk(outer, coat ? '#bfbaa8' : '#bda78d', coat ? 0.21 : 0.24), (x, y, z) => {
      const Y = y + coatOrigin[1],
        X = x + coatOrigin[0],
        Z = z + coatOrigin[2];
      return coat
        ? 0.49 * smooth((0.83 - Y) / 0.38) * (0.45 + 0.55 * smooth(Math.abs(X) / 0.19))
        : 0.52 * smooth((Y - 0.88) / 0.15) * smooth(Math.abs(X) / 0.12) +
            0.41 * smooth((0.775 - Y) / 0.075) * smooth((-Z + 0.12) / 0.22);
    }),
    [0, 0, 0.0015],
    38,
  );
  const seam = blendInk(outer, '#453d35', 0.28);
  for (const s of sides) {
    const edge = [];
    for (let j = 0; j <= 12; j++) {
      const y = mix(len + 0.004, 1.039, j / 12);
      edge.push(at(s * gap(y), y, 0.0025));
    }
    thread(g, edge, red ? 0.0021 : 0.00155, red ? wear('#bda986', 'brass') : seam);
    // Turned-down collar, sprung away from the throat. A work coat has a deep lapel; Red's
    // canvas vest instead has a small ivory facing and a zip, not a suit lapel.
    fabric(
      g,
      `collar ${key}/${s}`,
      (u, v) => {
        const y = mix(red ? 0.976 : suit || coat ? 0.86 : 0.965, 1.049, v),
          start = gap(y) + 0.012,
          span =
            (red ? 0.55 : 0.58) *
            (0.08 + 0.92 * smooth(v / 0.81)) *
            (1 - 0.42 * smooth((v - 0.68) / 0.32)),
          a = s * (start + span * (s < 0 ? 1 - u : u));
        const p = at(a, y, 0.004 + 0.002 * (1 - v));
        p[1] += 0.009 * v * (1 - v) * Math.sin(u * PI);
        return p;
      },
      red ? '#d9d4be' : coat ? '#eee9dc' : outer,
      [0, 0, 0.0018],
      18,
    );
    const pocketY = coat ? 0.65 : 0.778,
      pocket = [];
    for (let k = 0; k < 7; k++)
      pocket.push(at(s * (0.39 + (0.54 * k) / 6), pocketY + (0.023 * k) / 6, 0.0028));
    thread(g, pocket, red ? 0.0032 : 0.0026, seam);
    if (coat || key === 'hiker')
      fabric(
        g,
        `patch pocket ${key}/${s}`,
        (u, v) => {
          const uu = s < 0 ? 1 - u : u,
            y = pocketY - 0.058 + 0.059 * v + 0.012 * uu;
          return at(s * (0.39 + 0.52 * uu), y, 0.0026 + 0.002 * smooth((1 - v) * 3));
        },
        outer,
        [0, 0, 0.0012],
        14,
      );
  }
  const edge = [];
  for (let k = 0; k <= 30; k++)
    edge.push(at(mix(gap(len), TAU - gap(len), k / 30), len + 0.004, 0.0018));
  thread(g, edge, 0.0018, seam);
}
function emblemR(g, x, y, z, k, col) {
  const f = frame(
    withSurface(g, 'cloth', { size: 0.00053, finish: 0.48, flow: [1, 0.18, 0] }),
    x,
    y,
    z,
    0,
    0,
    -0.025,
    k,
    k,
    k,
  );
  cut(
    f,
    [
      [-0.067, -0.089],
      [-0.067, 0.087],
      [0.012, 0.087],
      [0.061, 0.068],
      [0.072, 0.024],
      [0.046, -0.008],
      [0.023, -0.017],
      [0.082, -0.089],
      [0.03, -0.089],
      [-0.016, -0.029],
      [-0.022, -0.029],
      [-0.022, -0.089],
    ],
    0,
    0.009,
    col,
    0.002,
  );
  cut(
    f,
    [
      [-0.022, 0.055],
      [0.012, 0.055],
      [0.027, 0.046],
      [0.026, 0.024],
      [0.011, 0.015],
      [-0.022, 0.015],
    ],
    0.006,
    0.005,
    k < 0.5 ? '#494448' : k < 0.9 ? '#44424c' : '#e6dfd2',
  );
}
// The emblem on Rick's cap: a schoolbook doodle, one outline. A round-topped upright on two circles.
function capDoodle() {
  const R = 0.0122, // each circle
    cx = 0.0112, // their centres, either side of the middle
    cy = -0.019,
    w = 0.0092, // half the upright
    top = 0.034, // centre of its round end
    out = [],
    arc = (x, y, rad, from, to, n) => {
      for (let i = 0; i <= n; i++) {
        const t = from + ((to - from) * i) / n;
        out.push([x + rad * Math.cos(t), y + rad * Math.sin(t)]);
      }
    },
    side = Math.acos((w - cx) / R), // where the upright meets a circle
    cleft = Math.acos(cx / R); // where the circles meet below
  arc(0, top, w, 0, PI, 6);
  arc(-cx, cy, R, PI - side, TAU - cleft, 9);
  arc(cx, cy, R, PI + cleft, TAU + side, 9);
  return out;
}
function cap(h, type) {
  h = withSurface(h, 'cloth', { size: 0.00083, finish: 0.34, flow: [0.19, -1, 0] });
  const red = type === 'cap',
    color = red
      ? '#c65446'
      : type === 'yellowcap'
        ? '#d9bd63'
        : type === 'rocket'
          ? '#4e4d59'
          : type === 'officer'
            ? '#657d90'
            : '#e3ddc8';
  const o = [0, 0.074, -0.012],
    r = [0.192, 0.157, 0.177],
    hem = (a) => -0.055 + 0.265 * smooth((-Math.cos(a) - 0.88) / 0.12),
    on = (a, b, k = 0) => [
      (r[0] + k) * Math.cos(b) * Math.sin(a),
      o[1] + (r[1] + k) * Math.sin(b),
      o[2] + (r[2] + k) * Math.cos(b) * Math.cos(a),
    ];
  hood(h, o, r, hem, color);
  const band = [];
  for (let k = 0; k <= 36; k++) {
    const a = (k * TAU) / 36;
    band.push(on(a, hem(a) + 0.008, 0.0006));
  }
  thread(h, band, 0.003, red ? '#964437' : color);
  if (type === 'sailor') {
    ell(h, 0, 0.125, -0.012, 0.228, 0.115, 0.199, color);
    return;
  }
  const peak = (u, v) => {
    const a = 1 - 2 * u;
    return [
      a * (0.152 - 0.014 * v ** 3),
      0.078 - 0.021 * a * a - 0.01 * v - 0.003 * v * v,
      0.089 + 0.185 * v - 0.06 * a * a * (0.35 + 0.65 * v),
    ];
  };
  fabric(
    h,
    'cap peak ' + type,
    peak,
    { ...wear(color, 'twill'), flow: [0, 0, 1] },
    [0, 0.0032, 0],
    26,
  );
  for (const v of [0.8, 0.91]) {
    const stitches = [];
    for (let i = 0; i <= 18; i++) {
      const p = peak(i / 18, v);
      p[1] += 0.0034;
      stitches.push(p);
    }
    thread(h, stitches, 0.0013, red ? '#aa5241' : color);
  }
  for (let i = 0; i < 6; i++) {
    const a = (TAU * (i + 0.5)) / 6,
      seam = [];
    for (let n = 0; n <= 10; n++) seam.push(on(a, mix(hem(a) + 0.015, 1.49, n / 10), 0.0008));
    thread(h, seam, 0.00165, red ? '#ab5041' : color);
  }
  if (red) {
    mark(
      h,
      o,
      r,
      [
        [-0.85, -0.027],
        [0.85, -0.027],
        [0.85, 0.54],
        [0.64, 1.01],
        [0.29, 1.36],
        [-0.28, 1.36],
        [-0.63, 1.01],
        [-0.85, 0.54],
      ],
      '#e7e1cc',
      0.0015,
    );
    const e = surf(h, o, r, 0, 0.43, 0.0037);
    cut(e, capDoodle(), 0, 0.004, '#548876', 0.0015);
    // Adjuster spans the scooped nape; a real strip of hair is visible through the opening.
    const strap = [];
    for (let j = 0; j < 11; j++) {
      const a = PI + mix(-0.55, 0.55, j / 10);
      strap.push([...on(a, -0.039, 0.0018), 0.0063, 0.0026]);
    }
    pipe(h, strap, wear('#963f35', 'plastic'), 6);
    for (let j = 0; j < 3; j++) {
      const p = on(PI + 0.1 + j * 0.102, -0.04, 0.004);
      ell(h, ...p, 0.0024, 0.0024, 0.0011, wear('#603a31', 'plastic'), 0, 0, 0, 0);
    }
  }
  if (type === 'officer') {
    const e = surf(h, o, r, 0, 0.28, 0.006);
    cut(
      e,
      [
        [0, -0.026],
        [-0.025, 0.002],
        [-0.02, 0.034],
        [0.02, 0.034],
        [0.025, 0.002],
      ],
      0,
      0.006,
      wear('#e0c079', 'brass'),
    );
  }
  ell(h, 0, 0.232, -0.012, 0.012, 0.005, 0.012, color, 0, 0, 0, 0);
}
const blendInk = (a, b, t) => {
  const color = '#' + new Color(inkOf(a)).lerp(new Color(inkOf(b)), t).getHexString();
  return a?.surf ? { ...a, color } : color;
};
const wiggle = (n) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
// Orthogonalise the measured comb to the shaded surface, including narrow/degenerate tips.
function tangent(v, n) {
  const n2 = n.lengthSq() || 1;
  v.addScaledVector(n, -v.dot(n) / n2);
  if (v.lengthSq() < 1e-10) {
    v.set(Math.abs(n.x) < 0.8 ? 1 : 0, 0, Math.abs(n.x) < 0.8 ? 0 : 1);
    v.addScaledVector(n, -v.dot(n) / n2);
  }
  return v.normalize();
}
// The same guides that shape a haircut also comb its physical surface. Store guide stations in
// the joint's own space, then transfer their local tangents once, before the kit builds shells.
// A nearest-neighbour tree avoids testing every guide against every vertex of a long fall.
function groomOn(joint, length, finish) {
  const stations = [];
  function trace(f, points, span = length) {
    const pts = points.map((p) => new Vector3(p[0], p[1], p[2]).applyMatrix4(f.m));
    for (let i = 0; i < pts.length; i++) {
      const d = pts[Math.min(i + 1, pts.length - 1)]
        .clone()
        .sub(pts[Math.max(0, i - 1)])
        .normalize();
      if (d.lengthSq() > 0.5)
        stations.push([
          ...pts[i].toArray(),
          ...d.toArray(),
          span(i / (pts.length - 1), points[i]),
          i / (pts.length - 1),
        ]);
    }
  }
  function tree(a, k = 0) {
    if (!a.length) return null;
    a.sort((a, b) => a[k] - b[k]);
    const h = a.length >> 1,
      n = (k + 1) % 3;
    return [a[h], k, tree(a.slice(0, h), n), tree(a.slice(h + 1), n)];
  }
  function bake({ child: mesh }) {
    if (!mesh.isMesh) return;
    joint.removeEventListener('childadded', bake);
    const root = tree(stations),
      { position, normal, flow, surf, color } = mesh.geometry.attributes,
      n = new Vector3(),
      v = new Vector3(),
      q = [0, 0, 0];
    let p0, p1, d0, d1;
    function near(node) {
      if (!node) return;
      const [p, k, l, r] = node,
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        dz = q[2] - p[2],
        d = dx * dx + dy * dy + dz * dz;
      if (d < d0) {
        p1 = p0;
        d1 = d0;
        p0 = p;
        d0 = d;
      } else if (d < d1) {
        p1 = p;
        d1 = d;
      }
      const axis = q[k] - p[k];
      near(axis < 0 ? l : r);
      if (axis * axis < d1) near(axis < 0 ? r : l);
    }
    for (let i = 0; i < surf.count; i++) {
      if (surf.getX(i) !== stock.brow.surf[0]) continue;
      q[0] = position.getX(i);
      q[1] = position.getY(i);
      q[2] = position.getZ(i);
      p0 = p1 = null;
      d0 = d1 = Infinity;
      near(root);
      if (!p0) continue;
      const b = p1 || p0,
        t = p0[3] * b[3] + p0[4] * b[4] + p0[5] * b[5] > 0.15 ? d0 / Math.max(1e-12, d0 + d1) : 0;
      tangent(
        v.set(mix(p0[3], b[3], t), mix(p0[4], b[4], t), mix(p0[5], b[5], t)),
        n.fromBufferAttribute(normal, i),
      );
      flow.setXYZ(i, v.x, v.y, v.z);
      surf.setY(i, mix(p0[6], b[6], t));
      surf.setZ(i, finish);
      surf.setW(i, 0.87);
      const fade = 0.88 + 0.15 * smooth(mix(p0[7], b[7], t));
      color.setXYZ(i, color.getX(i) * fade, color.getY(i) * fade, color.getZ(i) * fade);
    }
  }
  joint.addEventListener('childadded', bake);
  return {
    trace,
    stroke(f, p, c, n, span = length) {
      // A lock thins to its end, and so does the loose fibre over it. With the full pile
      // on a tip no wider than a hair, every shell layer drew the tip again beside itself,
      // and a hairline was a comb of quills.
      trace(f, p, (u, q) => span(u, q) * (1 - 0.94 * smooth((u - 0.5) / 0.45)));
      pipe(f, p, c, n);
    },
  };
}
// Root-to-tip comb paths run over the actual skull sections. A whole haircut has a continuous
// dark bed, reflected ridges, uneven ends and a few hairs that clear its outline. A part is a
// valley in the hair, not a painted white line. All measurements here are in head radii.
function haircut(h, style, hair, r, role) {
  const f = frame(
      withSurface(h, 'hair', { size: 0.017, finish: 0.42 }),
      0,
      0,
      0,
      0,
      0,
      0,
      r[0] / 1.03,
      r[1] / 1.02,
      r[2] / 1.04,
    ),
    hat = ['cap', 'rocket', 'yellowcap', 'officer', 'safari', 'straw', 'sailor', 'bowler'].includes(
      style,
    ),
    spikes = style === 'spikes',
    blue = role === 'blue',
    bob = style === 'bob' || role === 'james',
    long = style === 'long',
    loose = bob || long || style === 'elder',
    bald = style === 'bald',
    parting = role === 'james' ? 0.035 : role === 'mom' ? -0.35 : style === 'prof' ? -0.42 : -0.24,
    shadow = blendInk(hair, '#302a29', 0.28),
    highlight = blendInk(hair, '#b39c83', 0.13),
    seed = Array.from(role).reduce((n, c) => n * 1.13 + c.charCodeAt(0), 0),
    strand = (i) =>
      blendInk(shadow, i % 7 === 0 ? highlight : hair, 0.13 + 0.82 * wiggle(i + seed)),
    hem = (a) => {
      const c = Math.cos(a),
        s = Math.sin(a),
        aa = Math.abs(Math.atan2(s, c));
      return (
        -0.65 +
        1.21 * smooth((c + 0.24) / 1.18) +
        0.4 * swell(aa, 1.56, 0.22) -
        0.34 * swell(aa, 1.22, 0.24) +
        (style === 'prof' || style === 'elder' ? 0.19 : 0.0) * smooth(c + 0.36) -
        (role === 'erika' ? 0.18 : 0) * Math.max(0, c) +
        (loose ? -0.11 * smooth(c + 0.1) : 0) +
        0.034 * Math.sin(7 * a + 0.5) +
        0.018 * Math.sin(19 * a)
      );
    },
    comb = (a, t, free = 0) => {
      const radial = Math.sin(a),
        ahead = Math.cos(a),
        turn =
          (style === 'slick' ? 0.76 : hat ? 0.28 : role === 'james' ? 0.55 : 0.72) *
          Math.sin(PI * t) *
          (0.27 + 0.73 * Math.sin(a + 0.55)),
        angle = a + turn,
        cs = Math.cos(angle),
        sn = Math.sin(angle),
        baseY = mix(hem(a), 1, clamp(t, 0, 1)),
        [w, zc, front, occ] = faceSection(baseY, 1),
        curl = 1 - t,
        back = smooth((0.83 - ahead) / 0.6),
        fall = loose ? (long ? 1.7 : bob ? 0.63 : 0.35) * back : 0,
        wave = (0.022 * Math.cos(11 * a + 2 * t) + 0.01 * Math.cos(23 * a - t)) * (1 - t * t),
        height = spikes
          ? blue
            ? 0.29
            : role === 'brock'
              ? 0.14
              : 0.25
          : style === 'prof'
            ? 0.12
            : hat
              ? 0.023
              : 0.077,
        puff = 0.007 + ((hat ? 0.018 : loose ? 0.067 : 0.042) + wave) * smooth(t / 0.16) + free,
        faceWave = loose ? 0.06 * Math.sin(a * 4 + 1) * back : 0,
        forward = curl * curl;
      let x =
          w * sn * (1 + puff) +
          0.42 * parting * t ** 3 +
          radial * (fall * 0.13 + faceWave) * forward,
        y =
          baseY +
          height * (0.095 + 0.905 * t) * (1 - 0.23 * Math.sin(a) * Math.sin(PI * t)) -
          fall * forward,
        z =
          zc +
          (cs >= 0 ? (front - zc) * cs ** 0.84 : (zc - occ) * cs) * (1 + puff) -
          fall * 0.24 * forward -
          0.08 * t * t;
      if (style === 'flat') y = Math.min(1.07, y + 0.13 * t);
      if (spikes) {
        x += (blue ? 0.15 : 0.05) * t;
        z -= (role === 'lance' ? 0.24 : 0.1) * t;
      }
      return [x, y, z];
    };
  // The base forms already carry the length of a bob or a tied fall. Measure the loose fibre
  // above them, not the whole lock: a 4 mm pile need not redraw every hair at field distance.
  const length = (u, p) =>
      hat
        ? 0.0017 + 0.0083 * smooth((0.48 - p[1]) / 0.79)
        : (bald
            ? 0.006
            : style === 'flat'
              ? 0.007
              : long
                ? 0.034
                : spikes
                  ? role === 'brock'
                    ? 0.011
                    : 0.021
                  : bob
                    ? 0.0155
                    : loose
                      ? 0.0135
                      : 0.015) *
          (0.5 + 0.5 * smooth(u / 0.62)),
    book = groomOn(
      h,
      length,
      style === 'slick' ? 0.64 : style === 'prof' || bald ? 0.32 : hat ? 0.39 : 0.47,
    );
  if (!bald) {
    for (let j = 0; j < 38; j++) {
      const a = ((j + 0.21) * TAU) / 38;
      book.trace(
        f,
        Array.from({ length: 12 }, (_, i) => comb(a, 0.996 - i * 0.0903)),
      );
    }
    sculpt(
      f,
      'groom ' + role,
      (x, y, z) => {
        const a = Math.atan2(x, z),
          u = Math.asin(clamp(y, -1, 1)) / PI + 0.5;
        const t = clamp((u - 0.075) / 0.925, 0, 1),
          p = comb(a, t);
        if (u < 0.075) {
          const w = u / 0.075;
          return [p[0] * w, mix(0.04, p[1], w), mix(-0.1, p[2], w)];
        }
        return p;
      },
      0,
      0,
      0,
      1,
      1,
      1,
      shadow,
      0,
      0,
      0,
      40,
    );
    // Each ribbon follows the scalp tangent into a light, split end. Irregular clumps under a cap
    // sweep down the occiput; those of a brushed-up cut leave the crown obliquely, not as cones.
    const count = hat ? 38 : 48;
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.42 * wiggle(i + seed)) * TAU) / count - PI,
        ran = wiggle(i * 3 + seed),
        a0 = hat ? 0.48 + 0.2 * ran : 0.87 + 0.11 * ran,
        tail = (hat ? 0.08 : loose ? 0.14 : 0.018) * (0.4 + ran),
        stroke = [];
      for (let j = 0; j <= 9; j++) {
        const u = j / 9,
          // (it ends in the hair, a little short of the hairline, which is the scalp's own)
          t = mix(a0, 0.075, u),
          v = comb(a + 0.025 * Math.sin(PI * u + i), t, 0.008 + 0.01 * Math.sin(PI * u)),
          k = smooth((u - 0.81) / 0.19);
        // The end of a lock lies down on the skin it grows from. (It stood off the head by
        // its own thickness and more, and a hairline was a row of quills.)
        v[0] += k * 0.011 * Math.sin(a) * (ran + 0.35);
        v[1] -= k * tail * 0.7;
        v[2] += k * 0.01 * Math.cos(a);
        const thick =
          (hat ? 0.011 : loose ? 0.014 : 0.013) * (0.48 + 0.63 * Math.sin(PI * u)) * (1 - 0.4 * k);
        // (a lock ends in many hairs together, not in one needle)
        stroke.push([...v, j === 9 ? thick * 0.5 : thick, j === 9 ? thick * 0.2 : thick * 0.58]);
      }
      book.stroke(f, stroke, strand(i), 5);
    }
    // Forelocks actually sweep across the forehead. Their flattened sections break into fine
    // tapered ends, rather than a straight edge where a uniform cap of hair stops.
    if (!['slick', 'flat', 'band', 'bowler'].includes(style)) {
      const count = role === 'brock' ? 4 : hat ? 7 : 10;
      for (let i = 0; i < count; i++) {
        const r0 = wiggle(seed + i),
          end = -1.27 + (2.53 * (i + 0.32 * r0)) / (count - 1),
          drop =
            (blue
              ? 0.33
              : role === 'james'
                ? 0.44
                : role === 'erika'
                  ? 0.26
                  : hat
                    ? 0.22
                    : style === 'prof'
                      ? 0.05
                      : 0.21) *
            (0.72 + 0.48 * r0),
          pts = [];
        for (let j = 0; j < 10; j++) {
          const t = j / 9,
            a = mix(parting + end * 0.33, end, smooth(t)),
            p = comb(a, mix(0.73, 0.005, t), 0.02 + 0.034 * Math.sin(PI * t)),
            k = smooth((t - 0.67) / 0.33);
          p[1] -= drop * k;
          // (a lock that falls on a brow lies on it: stood off by its own width it was a tusk)
          p[2] += (0.014 + 0.012 * r0) * k * Math.max(0, Math.cos(a));
          p[0] += (hat ? -0.032 : 0.048) * k;
          // A forelock is a flat lock that lies on the brow and ends in a soft, blunt
          // edge of many hairs: not a quill drawn out to one point.
          const width =
            (loose ? 0.075 : hat ? 0.046 : 0.066) *
            (0.48 + 0.62 * Math.sin(PI * t)) *
            (1 - 0.5 * k);
          pts.push([...p, width, width * (0.3 - 0.17 * k)]);
        }
        book.stroke(
          f,
          pts,
          strand(i + 123),
          7,
          (u, p) => Math.min(0.017, length(u, p)) * (1 - 0.28 * u),
        );
      }
    }
    if (!hat) {
      const seam = [];
      for (let k = 0; k < 11; k++) {
        const t = 0.3 + k * 0.066,
          p = comb(-0.38, t, 0.003);
        seam.push([...p, 0.004 * Math.sin((PI * (k + 0.4)) / 11.5) + 0.001]);
      }
      pipe(f, seam, blendInk(shadow, '#bc9784', 0.23), 5);
    }
    if (spikes) {
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996,
          t = 0.38 + 0.58 * wiggle(i + seed),
          from = comb(a, t, -0.055),
          height = role === 'brock' ? 0.081 : blue ? 0.235 : 0.208,
          end = [
            from[0] + 0.19 * Math.sin(a) + (blue ? 0.26 : 0.04),
            from[1] + height * (0.45 + wiggle(i)) + 0.028,
            from[2] - (role === 'brock' ? 0.095 : 0.25) - 0.11 * wiggle(7 * i) + 0.12 * Math.cos(a),
          ],
          wide = (role === 'brock' ? 0.11 : 0.157) * (0.67 + 0.57 * wiggle(i));
        from[1] -= 0.048;
        book.stroke(
          f,
          [
            [...from, wide * 0.8, wide * 0.4],
            [
              mix(from[0], end[0], 0.26),
              mix(from[1], end[1], 0.42),
              mix(from[2], end[2], 0.18),
              wide,
              wide * 0.51,
            ],
            [
              mix(from[0], end[0], 0.65),
              mix(from[1], end[1], 0.88),
              mix(from[2], end[2], 0.54),
              wide * 0.61,
              wide * 0.27,
            ],
            [...end, 0.003, 0.002],
          ],
          strand(i + 56),
          7,
        );
      }
    }
  } else {
    // Receded horseshoe: bare cranium above the two swathes of short temple hair.
    for (const s of sides)
      for (let i = 0; i < 25; i++) {
        const t = i / 24,
          pts = [];
        for (let j = 0; j < 9; j++) {
          const u = j / 8,
            a = s * (1.01 + 1.73 * u + 0.25 * t),
            y = 0.49 - 0.66 * t - 0.48 * u + 0.068 * Math.sin(u * PI),
            [w, zc, front, occ] = faceSection(y, 1),
            cs = Math.cos(a);
          const thick = 0.028 + 0.013 * Math.sin(PI * u);
          pts.push([
            1.025 * w * Math.sin(a),
            y,
            zc + 1.03 * (cs > 0 ? front - zc : zc - occ) * cs,
            thick * (j === 0 || j === 8 ? 0.3 : 1),
            thick * 0.64,
          ]);
        }
        book.stroke(f, pts, strand(i), 6);
      }
  }
  if (['pony', 'top', 'sweep', 'bun'].includes(style)) {
    const pony = style === 'pony',
      sweep = style === 'sweep',
      bun = style === 'bun',
      base = pony ? [-0.82, 0.61, -0.35] : sweep ? [0.16, 0.46, -0.87] : [0, 0.59, -0.77],
      carrier = joint(h, 'crest', ...base.map((v, i) => v * r[i])),
      g = frame(
        withSurface(carrier, 'hair', { size: sweep ? 0.04 : pony ? 0.025 : 0.016, finish: 0.48 }),
        0,
        0,
        0,
        0,
        0,
        0,
        ...r,
      ),
      path = pony
        ? [
            [0, 0, 0, 0.13],
            [-0.25, 0.16, -0.12, 0.24],
            [-0.49, 0.2, -0.2, 0.21],
            [-0.72, 0.03, -0.25, 0.16],
            [-0.78, -0.24, -0.26, 0.09],
            [-0.73, -0.46, -0.29, 0.008],
          ]
        : sweep
          ? [
              [0, 0, 0, 0.31],
              [0.23, 0.2, -0.39, 0.46],
              [0.57, 0.13, -0.72, 0.47],
              [0.86, -0.24, -0.91, 0.42],
              [1.02, -0.88, -0.99, 0.34],
              [1.02, -1.6, -0.97, 0.26],
              [0.82, -2.22, -0.88, 0.17],
              [0.49, -2.57, -0.78, 0.077],
              [0.33, -2.48, -0.78, 0.008],
            ]
          : bun
            ? [
                [0, 0, 0, 0.16],
                [0.18, 0.16, -0.2, 0.32],
                [0.15, 0.27, -0.39, 0.32],
                [-0.1, 0.26, -0.42, 0.26],
                [-0.23, 0.1, -0.28, 0.16],
                [-0.11, 0.01, -0.11, 0.06],
              ]
            : [
                [0, 0, 0, 0.12],
                [0.02, 0.25, -0.14, 0.21],
                [0.08, 0.28, -0.34, 0.18],
                [0.13, 0.08, -0.49, 0.1],
                [0.12, -0.17, -0.5, 0.02],
              ];
    if (pony || sweep)
      for (const p of path) {
        p[0] *= pony ? 1.46 : 1.5;
        p[1] *= sweep ? 1.2 : 1.1;
      }
    const tied = groomOn(
      carrier,
      (u) =>
        (sweep ? 0.042 : pony ? 0.029 : 0.018) *
        (0.44 + 0.56 * smooth(u / 0.32)) *
        (1 - 0.22 * smooth((u - 0.78) / 0.22)),
      sweep ? 0.56 : 0.48,
    );
    tied.trace(g, path);
    loft(g, path, hair, { n: sweep ? 18 : 14, detail: 3 });
    // Parallel-transport a comb around the bend. An XZ offset alone buries the guides as a tied
    // lock turns horizontal; these fine ridges stay on the *outside* all the way to the curl.
    const curve = new CatmullRomCurve3(
        path.map((p) => new Vector3(...p.slice(0, 3))),
        false,
        'catmullrom',
        0.5,
      ),
      stations = [],
      N = sweep ? 22 : 14,
      ref = new Vector3(1, 0, 0),
      tangent = new Vector3();
    for (let j = 0; j <= N; j++) {
      const t = j / N,
        seg = t * (path.length - 1),
        i = Math.min(path.length - 2, Math.floor(seg));
      curve.getTangent(t, tangent);
      ref.addScaledVector(tangent, -ref.dot(tangent)).normalize();
      const cross = new Vector3().crossVectors(tangent, ref).normalize();
      stations.push([
        curve.getPoint(t),
        ref.clone(),
        cross,
        mix(path[i][3], path[i + 1][3], seg - i),
      ]);
    }
    for (let i = 0; i < (sweep ? 22 : 13); i++) {
      const pts = stations.map(([p, a, b, r0], j) => {
        const t = j / N,
          angle = i * 2.39996 + t * (bun ? 3.3 : 2.15) + 0.09 * Math.sin(t * TAU + i),
          r = r0 * (1.02 + 0.048 * Math.sin(angle + 2 * t)),
          v = p
            .clone()
            .addScaledVector(a, r * Math.cos(angle))
            .addScaledVector(b, r * Math.sin(angle)),
          w = j === N ? 0.002 : i % 3 ? 0.009 : 0.017;
        return [...v.toArray(), w, w * 0.7];
      });
      tied.stroke(g, pts, strand(i + 36), 5);
    }
    if (pony || style === 'top')
      ell(g, 0, 0, 0, 0.156, 0.114, 0.162, wear(pony ? '#4f7275' : '#5e5147', 'knit'), 0, 0, 0, 0);
  }
  if (['cap', 'rocket', 'yellowcap', 'officer', 'sailor'].includes(style)) cap(h, style);
  if (style === 'safari' || style === 'straw' || style === 'bowler') {
    const c = wear(
      style === 'bowler' ? '#85715e' : style === 'safari' ? '#b3a071' : '#dac38b',
      style === 'bowler' ? 'wool' : style === 'safari' ? 'canvas' : 'straw',
    );
    ell(h, 0, 0.081, 0, 0.261, 0.023, 0.241, c, -0.02);
    hood(h, [0, 0.081, -0.01], [0.192, 0.126, 0.179], -0.03, c);
    ell(
      h,
      0,
      0.104,
      -0.007,
      0.193,
      0.022,
      0.18,
      wear(style === 'bowler' ? '#665a53' : '#96825c', style === 'bowler' ? 'satin' : 'hide'),
    );
  }
  if (style === 'nurse') {
    for (const s of sides)
      for (let k = 0; k < 3; k++) {
        const p = [];
        for (let j = 0; j <= 26; j++) {
          const t = j / 26,
            a = PI * t,
            tw = TAU * 3.1 * t + (TAU * k) / 3;
          p.push([
            s * (0.8 + 0.3 * Math.sin(a) + 0.052 * Math.cos(tw)),
            0.1 - 0.72 * Math.sin(a) + 0.047 * Math.sin(tw),
            -0.34 - 0.47 * t - 0.13 * Math.sin(a) + 0.047 * Math.cos(tw),
            0.069,
            0.063,
          ]);
        }
        book.stroke(f, p, strand(k + 17), 7, (u) => 0.006 + 0.007 * Math.sin(PI * u));
      }
    const badge = frame(
      withSurface(h, 'cloth', { size: 0.00049, finish: 0.44 }),
      0,
      0.174,
      0.055,
      -0.21,
    );
    cut(
      badge,
      [
        [-0.111, -0.019],
        [-0.124, 0.045],
        [-0.067, 0.081],
        [0.072, 0.081],
        [0.124, 0.041],
        [0.107, -0.019],
      ],
      0,
      0.041,
      ivory,
      0.007,
    );
    cut(
      badge,
      [
        [-0.012, -0.001],
        [-0.012, 0.016],
        [-0.03, 0.016],
        [-0.03, 0.036],
        [-0.012, 0.036],
        [-0.012, 0.052],
        [0.01, 0.052],
        [0.01, 0.036],
        [0.03, 0.036],
        [0.03, 0.016],
        [0.01, 0.016],
        [0.01, -0.001],
      ],
      0.025,
      0.004,
      '#c77c87',
    );
  }
  if (style === 'band') {
    const f = frame(withSurface(h, 'cloth', { size: 0.00081, finish: 0.29 }), 0, 0.077, 0, -0.01);
    ell(f, 0, 0, 0, 0.207, 0.029, 0.184, '#955a55');
    for (const s of sides)
      leaf(f, [s * 0.035, 0, -0.164], [s * 0.097, -0.156, -0.245], 0.035, 0.015, '#955a55');
  }
}
// A portrait is laid out in half-head-width, half-height and half-depth. The upper vault,
// jaw angles, cheek pads and brow are one surface; the moving tissues follow it, not a sphere.
// Jaw width, cheek fullness, bridge, alar width, lid opening, brow inclination, mouth width, age.
const casting = {
  red: [0.95, 1.15, 0.72, 0.87, 1, 0.06, 0.91, 0],
  blue: [0.92, 0.9, 0.95, 0.84, 0.9, 0.47, 0.95, 0.02],
  oak: [1.08, 0.79, 1.2, 1.1, 0.77, -0.16, 1.05, 0.79],
  mom: [0.95, 1.11, 0.9, 0.94, 0.96, 0.12, 1.02, 0.25],
  nurse: [0.91, 1.06, 0.86, 0.91, 1.02, 0.16, 0.98, 0.16],
  clerk: [1.03, 0.94, 1.02, 1.02, 0.91, 0.08, 1, 0.28],
  brock: [1.07, 1.05, 0.91, 1.17, 0.57, 0.1, 1.07, 0.09],
  misty: [0.93, 1.09, 0.78, 0.88, 1.07, 0.31, 0.99, 0.02],
  youngster: [0.9, 1.2, 0.7, 0.91, 1.08, 0.05, 0.91, 0],
  bugcatcher: [0.94, 1.16, 0.72, 0.99, 0.99, -0.14, 0.88, 0],
  lass: [0.89, 1.17, 0.73, 0.83, 1.07, 0.16, 0.94, 0],
  hiker: [1.18, 1.25, 1.14, 1.21, 0.8, -0.05, 1.09, 0.54],
  surge: [1.19, 0.9, 1.11, 1.15, 0.8, 0.38, 1.1, 0.39],
  erika: [0.92, 1.08, 0.81, 0.93, 0.77, 0.04, 0.92, 0.14],
  koga: [1.03, 0.71, 1.22, 1.04, 0.7, 0.41, 0.92, 0.54],
  sabrina: [0.85, 0.78, 1.07, 0.83, 0.88, 0.23, 0.92, 0.22],
  blaine: [0.94, 0.62, 1.4, 1.18, 0.76, -0.1, 0.94, 0.97],
  giovanni: [1.17, 0.79, 1.26, 1.06, 0.72, 0.4, 0.99, 0.56],
  lorelei: [0.97, 0.85, 1.11, 0.92, 0.81, 0.26, 1.08, 0.3],
  bruno: [1.22, 0.87, 1.04, 1.29, 0.76, 0.25, 1.07, 0.31],
  agatha: [0.91, 0.58, 1.37, 0.99, 0.68, -0.27, 0.89, 1],
  lance: [1.07, 0.82, 1.14, 0.92, 0.86, 0.38, 1.03, 0.27],
  jessie: [0.85, 0.83, 1.12, 0.85, 0.82, 0.55, 1.11, 0.22],
  james: [0.94, 0.89, 1.06, 0.87, 1.02, -0.06, 0.94, 0.2],
  fuji: [1.0, 0.69, 1.2, 1.1, 0.72, -0.25, 0.99, 0.94],
  gentleman: [1.06, 0.78, 1.23, 1.06, 0.75, -0.07, 1.04, 0.82],
};
const section = [
  // Y, semicoronal width, side at Z, anterior Z, posterior Z
  [-1, 0, 0.48, 0.48, 0.48],
  [-0.94, 0.33, 0.31, 0.69, -0.06],
  [-0.8, 0.57, 0.12, 0.77, -0.29],
  [-0.64, 0.72, -0.01, 0.76, -0.46],
  [-0.46, 0.82, -0.09, 0.78, -0.69],
  [-0.27, 0.9, -0.1, 0.82, -0.86],
  [-0.08, 0.97, -0.105, 0.84, -1],
  [0.15, 0.985, -0.1, 0.88, -1.02],
  [0.36, 0.98, -0.09, 0.925, -1.01],
  [0.58, 0.91, -0.11, 0.86, -0.96],
  [0.76, 0.76, -0.13, 0.68, -0.84],
  [0.9, 0.53, -0.14, 0.43, -0.66],
  [0.98, 0.26, -0.15, 0.15, -0.4],
  [1, 0, -0.15, -0.15, -0.15],
];
const G2 = (x, y, rx, ry) => Math.exp(-((x / rx) ** 2 + (y / ry) ** 2));
const pigments = new Map(),
  pigment = (hex) => {
    hex = inkOf(hex);
    if (!pigments.has(hex)) pigments.set(hex, new Color(hex).toArray());
    return pigments.get(hex);
  },
  dye = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)],
  value = (a, v) => a.map((c) => c * v);
function faceSection(y, jaw) {
  let i = 1;
  while (i < section.length - 1 && y > section[i][0]) i++;
  const a = section[i - 1],
    b = section[i],
    t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1),
    out = [];
  const last = section[Math.max(0, i - 2)],
    next = section[Math.min(section.length - 1, i + 1)],
    dt = b[0] - a[0];
  for (let k = 1; k <= 4; k++) {
    const m0 = (dt * (b[k] - last[k])) / (b[0] - last[0]),
      m1 = (dt * (next[k] - a[k])) / (next[0] - a[0]);
    out.push(mix(a[k], b[k], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * m0 - t * m1));
  }
  out[0] *= 1 + (jaw - 1) * swell(y, -0.66, 0.51);
  return out;
}
// Extend the kit's fused portrait in the public Three child-added event (once, before fitting or
// cloning). The first ring of the scalp supplies its actual tessellation, including at lowest LOD.
// This adds no meshes, skeleton joints, textures, per-frame vertex writes or draw calls.
function portrait(head, key, hr, skin, hair, female, kid) {
  const [jaw, cheek, bridge, alar, opening, tilt, mWidth, age] =
    casting[key] ||
    (female
      ? [0.94, 1, 0.98, 0.93, 0.93, 0.12, 0.98, 0.32]
      : [1.03, 0.94, 1.03, 1.04, 0.89, 0.09, 1, 0.35]);
  const cx = 0.355 + (kid ? 0.014 : 0),
    cy = 0.02 + (kid ? -0.016 : 0),
    noseY = kid ? -0.262 : -0.307,
    my = kid ? -0.474 : -0.505,
    half = 0.258 * mWidth,
    smile0 = ['mom', 'nurse', 'erika', 'youngster'].includes(key)
      ? 0.023
      : key === 'giovanni'
        ? -0.012
        : 0.002,
    mouthY = (u) =>
      my + smile0 * u * u + 0.005 * Math.sin(PI * u) + (key === 'blue' ? 0.02 * u : 0),
    relief = (x, y, carve = true) => {
      const a = Math.abs(x),
        ny = y - noseY;
      return (
        0.115 * G2(a - 0.37, y - (cy + 0.165 + tilt * 0.044 * (a - 0.35)), 0.27, 0.104) -
        0.102 * G2(a - cx, y - cy, 0.235, 0.14) +
        (0.035 + cheek * 0.038) * G2(a - 0.58, y + 0.185, 0.31, 0.19) +
        cheek * 0.042 * G2(a - 0.49, y + 0.39, 0.28, 0.24) +
        age *
          (0.061 * G2(a - 0.43, y + 0.105, 0.22, 0.046) -
            0.065 * G2(a - 0.64, y + 0.4, 0.17, 0.15) +
            0.059 * G2(a - 0.49, y + 0.58, 0.16, 0.11)) +
        bridge * 0.151 * G2(x, y + 0.104, 0.104 * alar, 0.252) +
        0.203 * bridge * G2(x, ny, 0.142 * alar, 0.096) +
        0.102 * G2(a - 0.134 * alar, ny + 0.04, 0.067 * alar, 0.052) -
        0.056 * G2(a - 0.086 * alar, ny + 0.063, 0.039, 0.023) +
        0.042 * G2(x, ny + 0.064, 0.041, 0.048) +
        0.082 * G2(x, y - my, 0.34, 0.134) +
        0.012 * G2(a - 0.05, y - (my + 0.079), 0.037, 0.059) -
        0.009 * G2(x, y - (my + 0.075), 0.041, 0.05) +
        (0.068 + 0.04 * jaw) * G2(x, y + 0.785, 0.3, 0.105) -
        0.036 * G2(x, y + 0.657, 0.25, 0.049) -
        (carve ? 0.032 * G2(x, y - my, half * 0.88, 0.042) : 0) -
        age * 0.04 * G2(a - (0.187 + Math.max(0, noseY - y) * 0.44), y + 0.45, 0.041, 0.153)
      );
    },
    front = (x, y, carve = true) => {
      const [w, z, f] = faceSection(y, jaw),
        c = Math.sqrt(Math.max(0, 1 - (x / Math.max(0.0001, w)) ** 2));
      return z + (f - z) * c ** 0.84 + relief(x, y, carve) * smooth(c / 0.62);
    },
    shape = (x, y, z) => {
      // Spend more latitude rings across the orbits, nose and mouth than on the smooth vault.
      const t = Math.asin(clamp(y, -1, 1)) / PI + 0.5,
        ys = [-1, -0.78, -0.61, -0.5, -0.39, -0.277, -0.108, 0.054, 0.245, 0.61, 1],
        i = Math.min(9, Math.floor(t * 10));
      y = mix(ys[i], ys[i + 1], t * 10 - i);
      const [w, zc, , occ] = faceSection(y, jaw),
        longitude = Math.atan2(x, z),
        l = longitude - 0.48 * Math.sin(longitude),
        c = Math.cos(l),
        X = w * Math.sin(l);
      return [X, y, c >= 0 ? front(X, y) : zc + (occ - zc) * (-c) ** 0.98];
    };
  const density = 64;
  sculpt(head, 'cast skull ' + key, shape, 0, 0, 0, ...hr, skin, 0, 0, 0, density);
  function finish({ child: mesh }) {
    if (!mesh.isMesh) return;
    head.removeEventListener('childadded', finish);
    const geo = mesh.geometry,
      src = geo.attributes.position,
      norm = geo.attributes.normal,
      clr = geo.attributes.color,
      skinData = geo.attributes.surf;
    let ring = 1;
    while (ring + 1 < src.count && Math.abs(src.getY(1) - src.getY(ring + 1)) < 1e-7) ring++;
    const lod = clamp(ring / density, 0.3, 1),
      n = (v, min = 2) => Math.max(min, Math.round(v * lod));
    const p = Array.from(src.array),
      c = Array.from(clr.array),
      nor = Array.from(norm.array),
      ix = Array.from(geo.index.array),
      morph = Object.fromEntries(
        ['blink', 'blinkArc', 'speech', 'smile'].map((k) => [k, Array(src.count * 3).fill(0)]),
      ),
      base = pigment(skin.portraitDye),
      flush = pigment(kid ? '#bc7970' : '#ae746a'),
      softLips = dye(base, pigment(female ? '#a75960' : '#a06358'), female ? 0.72 : 0.59),
      brow = dye(pigment(hair), pigment('#3e3432'), 0.3),
      ash = pigment('#533734'),
      sclera = pigment('#d8d3bd'),
      iris = pigment(
        ['misty', 'nurse', 'surge'].includes(key)
          ? '#507368'
          : ['james', 'sabrina', 'lorelei'].includes(key)
            ? '#555671'
            : key === 'blue'
              ? '#536762'
              : '#68492d',
      ),
      skinAt = (x, y, z) => {
        const a = Math.abs(x),
          ff = smooth((z - 0.04) / 0.42),
          blush =
            ff * (0.24 * G2(a - 0.6, y + 0.24, 0.25, 0.177) + 0.24 * G2(x, y - noseY, 0.21, 0.11));
        // (a shaven jaw is a little cooler than a cheek; at three times this it was a smear of ash)
        const jawShadow = (!kid && !female ? 0.026 : 0.012) * G2(x, y + 0.69, 0.61, 0.19) * ff,
          temple = age * 0.065 * G2(a - 0.72, y - 0.22, 0.24, 0.21) * ff;
        let tint = dye(
            dye(dye(base, flush, blush), pigment('#827c77'), jawShadow),
            pigment('#966a4c'),
            temple,
          ),
          shade =
            1 -
            ff *
              (0.14 * G2(a - cx, y - (cy + 0.037), 0.23, 0.09) +
                0.105 * G2(a - 0.13, y - noseY + 0.08, 0.1, 0.039));
        if (age > 0.32) {
          shade -=
            age *
            ff *
            (0.09 * G2(a - (0.16 + Math.max(0, noseY - y) * 0.64), y + 0.46, 0.032, 0.13) +
              0.09 * G2(a - 0.43, y + 0.1, 0.24, 0.052));
          shade -=
            0.075 *
            age *
            ff *
            (swell(y, 0.33 + 0.033 * x * x, 0.02) + swell(y, 0.46 + 0.029 * x * x, 0.019)) *
            Math.max(0, 1 - a * a * 1.5);
        }
        return value(
          tint,
          shade * (0.979 + 0.021 * Math.sin(x * 17 + y * 29) * Math.sin(y * 14 - z * 11)),
        );
      },
      jawMove = (x, y, z) => {
        const a = smooth((my + 0.012 - y) / 0.12) * smooth((z + 0.24) / 0.86);
        return [
          0,
          -0.096 * a,
          -0.027 * a -
            0.112 * G2(x, y - (my - 0.032), half * 0.9, 0.098) * smooth((z - 0.46) / 0.3),
        ];
      },
      smileMove = (x, y, z) => {
        const s = G2(Math.abs(x) - half, y - my, 0.17, 0.15) * smooth((z - 0.26) / 0.39);
        return [Math.sign(x) * 0.018 * s, 0.039 * s, -0.008 * s];
      };
    // Only the cranium precedes its south pole. Spectacles and whiskers, if present, keep their pigment.
    for (let i = 0; i < src.count; i++) {
      const x = src.getX(i) / hr[0],
        y = src.getY(i) / hr[1],
        z = src.getZ(i) / hr[2];
      if (z > 0.37 && y < 0.79 && y > -0.94) {
        const e = 0.007,
          fx = ((front(x + e, y) - front(x - e, y)) * hr[2]) / (hr[0] * 2 * e),
          fy = ((front(x, y + e) - front(x, y - e)) * hr[2]) / (hr[1] * 2 * e),
          len = Math.hypot(fx, fy, 1);
        nor[3 * i] = -fx / len;
        nor[3 * i + 1] = -fy / len;
        nor[3 * i + 2] = 1 / len;
      }
      const oil =
        smooth((z - 0.18) / 0.5) *
        Math.min(
          1,
          0.75 * G2(x, y - 0.3, 0.43, 0.31) +
            G2(x, y - noseY, 0.21, 0.14) +
            0.42 * G2(x, y + 0.76, 0.27, 0.13),
        );
      skinData.setZ(
        i,
        clamp(
          skin.surf[2] + 0.2 * oil - 0.045 * G2(Math.abs(x) - 0.58, y + 0.22, 0.2, 0.16),
          0.18,
          0.72,
        ),
      );
      const f = skinAt(x, y, z),
        d = jawMove(x, y, z),
        sm = smileMove(x, y, z);
      for (let a = 0; a < 3; a++) {
        c[3 * i + a] = f[a];
        morph.speech[3 * i + a] = d[a] * hr[a];
        morph.smile[3 * i + a] = sm[a] * hr[a];
      }
      if (y < -0.999) break;
    }
    // A parametric tissue patch. Neighbour derivatives give normals in physical space, including
    // at the join around a globe. Quantities in `moves` are relative offsets, never extra joints.
    const grid = (U, V, fn, flip = false, round = false, kind = 'skin') => {
        const W = n(U, 4),
          H = n(V, 2),
          start = p.length / 3,
          at = (a, b) => start + b * (W + 1) + a;
        for (let j = 0; j <= H; j++)
          for (let i = 0; i <= W; i++) {
            const [P, C, moves] = fn(i / W, j / H);
            p.push(...P.map((v, a) => v * hr[a]));
            c.push(...C);
            nor.push(0, 0, 0);
            for (const k in morph) {
              const delta = moves?.[k];
              morph[k].push(...(delta ? delta.map((v, a) => v * hr[a]) : [0, 0, 0]));
            }
            if (i && j) {
              const e = at(i, j),
                b = e - 1,
                d = e - W - 1,
                a = d - 1;
              if (flip) ix.push(a, e, d, a, b, e);
              else ix.push(a, d, e, a, e, b);
            }
          }
        const A = new Vector3(),
          B = new Vector3(),
          C = new Vector3(),
          D = new Vector3();
        for (let j = 0; j <= H; j++)
          for (let i = 0; i <= W; i++) {
            A.fromArray(p, 3 * at(round && i === 0 ? W - 1 : Math.max(0, i - 1), j));
            B.fromArray(p, 3 * at(round && i === W ? 1 : Math.min(W, i + 1), j));
            C.fromArray(p, 3 * at(i, Math.max(0, j - 1)));
            D.fromArray(p, 3 * at(i, Math.min(H, j + 1)));
            B.sub(A).cross(D.sub(C)).normalize();
            if (B.lengthSq() < 0.1) B.set(0, 0, 1);
            else if (flip) B.negate();
            if (['skin', 'brow', 'moustache', 'lid', 'lip'].includes(kind)) {
              const k = 3 * at(i, j),
                x = p[k] / hr[0],
                y = p[k + 1] / hr[1],
                d = 0.007;
              const boundary =
                kind === 'brow' || kind === 'moustache'
                  ? 0.94
                  : Math.max(
                      smooth((j / H - 0.4) / 0.6),
                      smooth((Math.abs((2 * i) / W - 1) - 0.78) / 0.22),
                    );
              if (boundary) {
                A.set(
                  (-(front(x + d, y) - front(x - d, y)) * hr[2]) / (2 * d * hr[0]),
                  (-(front(x, y + d) - front(x, y - d)) * hr[2]) / (2 * d * hr[1]),
                  1,
                ).normalize();
                B.lerp(A, boundary).normalize();
              }
            }
            B.toArray(nor, 3 * at(i, j));
          }
        zones.push([start, W, H, kind]);
      },
      zones = [];
    for (const s of sides) {
      const ex = cx * s,
        ey = cy + (key === 'blue' ? s * 0.014 : 0),
        // (an eye a fifth of the face across, as eyes are: at a sixth these were buttons)
        w = (kid ? 0.208 : 0.198) * (key === 'brock' ? 1.02 : 1),
        // the lids part in proportion to the eye they cover
        open = (opening * w) / 0.167,
        rz = 0.098,
        ry = (w * hr[0]) / hr[1],
        cz = front(ex, ey) + 0.06 - rz,
        eyeZ = (x, y) =>
          cz -
          s * 0.115 * (x - ex) +
          rz * Math.sqrt(Math.max(0, 1 - ((x - ex) / w) ** 2 - ((y - ey) / ry) ** 2)),
        // Concentric pigment follows the curvature of one eyeball. Dark limbus, radial iris,
        // translucent-looking off-white sclera; never a white highlight glued to a pupil.
        lens = (a, r) => {
          if (r < 0.175) return pigmentDark;
          if (r < 0.405) {
            let k =
              0.69 +
              0.29 * Math.sin(a * 31 + Math.sin(a * 7) * 1.6) +
              0.13 * Math.sin(a * 17 - r * 19);
            if (r > 0.35) k *= 1 - 0.63 * smooth((r - 0.35) / 0.055);
            return value(iris, k);
          }
          return dye(sclera, flush, 0.12 * smooth((r - 0.68) / 0.32));
        },
        pigmentDark = pigment('#211c1b');
      grid(
        44,
        13,
        (u, v) => {
          const t = u * 2 - 1,
            a = Math.max(0, 1 - t * t) ** 0.66,
            x = ex + w * t,
            y = ey + 0.012 * s * t + mix(-0.04, 0.058, v) * open * a * (1 - 0.13 * s * t),
            dx = (x - ex) / w,
            dy = (y - ey - 0.007) / ry,
            r = Math.hypot(dx, dy);
          return [[x, y, eyeZ(x, y)], lens(Math.atan2(dy, dx), r * 0.94)];
        },
        false,
        false,
        'eye',
      );
      for (const upper of [false, true])
        grid(
          36,
          11,
          (u, v) => {
            const t = 2 * u - 1,
              arc = Math.max(0, 1 - t * t) ** 0.66,
              x = ex + t * w,
              corner = ey + 0.012 * s * t,
              ap = (upper ? 0.054 : -0.037) * open * arc * (1 - 0.13 * s * t),
              lineY = corner + ap,
              edgeY = corner + (upper ? 0.178 : -0.155) * arc,
              y = mix(lineY, edgeY, v),
              contact = front(x, y) + 0.0028,
              depth = (yy) =>
                Math.max(front(x, yy) + 0.0015, eyeZ(x, yy) + 0.0065 * (1 - v)) +
                0.006 * arc * Math.sin(PI * v) -
                (upper ? 0.006 * swell(v, 0.66, 0.14) : 0),
              z = mix(depth(y), contact, smooth((v - 0.57) / 0.43)),
              dy = (corner - 0.011 * arc - lineY) * (1 - v) ** 1.4,
              closedZ = mix(depth(y + dy), contact, smooth((v - 0.57) / 0.43)),
              midZ = mix(depth(y + dy * 0.5), contact, smooth((v - 0.57) / 0.43));
            let col = skinAt(x, y, z),
              rim = (1 - smooth(v / (upper ? 0.12 : 0.1))) * arc;
            col = dye(
              col,
              upper ? value(brow, 0.68) : dye(flush, ash, 0.22),
              rim * (upper ? 0.79 : 0.56),
            );
            if (upper) col = value(col, 1 - (0.08 + age * 0.11) * swell(v, 0.67, 0.12) * arc);
            else col = dye(col, flush, 0.16 * swell(v, 0.28, 0.26) * arc);
            return [
              [x, y, z],
              col,
              { blink: [0, dy, closedZ - z], blinkArc: [0, 0, midZ - (z + closedZ) / 2] },
            ];
          },
          !upper,
          false,
          'lid',
        );
      grid(
        32,
        6,
        (u, v) => {
          const t = u * 2 - 1,
            span = Math.max(0.04, Math.sin(PI * u) ** 0.45),
            x = s * (cx + 0.244 * t),
            y =
              cy +
              0.145 +
              0.039 * (1 - t * t) +
              tilt * 0.06 * t +
              (key === 'blue' ? s * 0.025 : 0) +
              (v - 0.5) *
                span *
                (key === 'brock' || key === 'surge' || key === 'oak' ? 0.083 : 0.052) *
                (1 - 0.35 * t),
            z = front(x, y) + 0.004 + 0.004 * span * Math.sin(PI * v);
          return [
            [x, y, z],
            dye(
              skinAt(x, y, z),
              value(brow, 0.83 + 0.2 * Math.sin(u * 107 + v * 14)),
              span * (0.65 + 0.35 * Math.sin(PI * v)),
            ),
          ];
        },
        s < 0,
        false,
        'brow',
      );
      if (age > 0.48) {
        for (let fold = 0; fold < 3; fold++)
          grid(
            14,
            4,
            (u, v) => {
              const x = s * (cx + 0.135 + 0.18 * u),
                y =
                  cy -
                  0.014 +
                  u * (fold - 1.2) * 0.046 -
                  0.018 * Math.sin(u * PI) +
                  (v - 0.5) * 0.013,
                z = front(x, y) + 0.003,
                col = skinAt(x, y, z);
              return [[x, y, z], value(col, 1 - 0.24 * age * Math.sin(PI * v) * Math.sin(PI * u))];
            },
            s < 0,
          );
      }
      if (['blaine', 'fuji', 'hiker', 'fisher', 'gentleman'].includes(key))
        grid(
          30,
          8,
          (u, v) => {
            const x = s * (0.012 + 0.31 * u),
              thickness = 0.05 * Math.sin(PI * u) ** 0.53 + 0.014 * (1 - u),
              y =
                my +
                0.068 -
                0.087 * u * u +
                (v - 0.5) * thickness +
                (key === 'blaine' ? 0.019 * Math.sin(PI * u) : 0),
              z = front(x, y) + 0.004 + 0.026 * Math.sin(PI * v) * Math.sin(PI * u),
              tips = Math.min(1, Math.sin(PI * u) ** 0.4 * 1.23),
              f = dye(
                skinAt(x, y, z),
                value(pigment(hair), 0.76 + 0.25 * Math.sin(u * 117 + v * 15)),
                tips * (0.45 + 0.55 * Math.sin(PI * v) ** 0.35),
              );
            return [[x, y, z], f, { smile: smileMove(x, y, z) }];
          },
          s < 0,
          false,
          'moustache',
        );
      // The nostril is a recessed, downward-facing oval between the ala and columella.
      grid(
        22,
        6,
        (u, v) => {
          const a = u * TAU,
            x = s * (0.093 * alar + 0.043 * alar * v * Math.cos(a)),
            y = noseY - 0.058 + 0.019 * v * Math.sin(a) + 0.009 * v * Math.cos(a),
            z = front(x, y) + 0.005;
          return [[x, y, z], dye(value(ash, 0.69), skinAt(x, y, z), smooth((v - 0.42) / 0.57))];
        },
        s > 0,
        true,
      );
      // Pinna: cupped concha, antihelix, a rolled helix and separate fleshy lobe in one piece.
      grid(
        46,
        12,
        (u, v) => {
          const a = u * TAU,
            r = v,
            cc = Math.cos(a),
            sn = Math.sin(a),
            y = -0.067 + 0.249 * r * sn,
            z = -0.093 + 0.156 * r * cc - 0.042 * r * sn,
            helix = 0.14 * swell(r, 0.79, 0.23),
            anti = 0.076 * swell(r, 0.46 + 0.1 * cc, 0.14),
            trag = 0.1 * G2(r * cc - 0.43, r * sn + 0.22, 0.25, 0.35),
            x =
              s *
              (0.957 +
                0.034 * r -
                0.054 * r ** 6 +
                helix +
                anti +
                trag -
                0.049 * (1 - r) +
                0.066 * r * Math.max(0, -sn));
          return [
            [x, y, z],
            dye(
              value(base, 0.9 + 0.14 * swell(r, 0.8, 0.21)),
              flush,
              0.44 * (1 - r) + 0.22 * G2(cc * r - 0.08, sn * r, 0.35, 0.5),
            ),
          ];
        },
        s < 0,
        true,
        'ear',
      );
    }
    // Wet mouth interior sits behind the lips, not over the skin: a brief flash of incisor and
    // tongue is revealed by the lower lip. Both commissures stay pinned as the jaw turns.
    grid(
      36,
      12,
      (u, v) => {
        const t = u * 2 - 1,
          x = t * half,
          amp = Math.max(0, 1 - t * t) ** 0.72,
          y = mouthY(t) + (0.002 - 0.004 * v) * amp,
          z = front(x, y) - 0.009,
          openZ = front(x, mouthY(t), false) - 0.03 - 0.017 * Math.sin(PI * v) * amp;
        let col = pigment('#492d30');
        if (v < 0.29 && Math.abs(t) < 0.84)
          col = dye(col, pigment('#d5c6a9'), 0.7 * smooth((0.85 - Math.abs(t)) / 0.15));
        if (v > 0.65) col = dye(col, softLips, 0.58 * smooth((v - 0.65) / 0.32));
        return [
          [x, y, z],
          col,
          { speech: [0, -0.108 * amp * v, openZ - z], smile: smileMove(x, y, z) },
        ];
      },
      true,
      false,
      'mouth',
    );
    for (const upper of [false, true])
      grid(
        44,
        14,
        (u, v) => {
          const t = 2 * u - 1,
            x = t * half * 1.12,
            amp = Math.max(0, 1 - t * t) ** 0.72,
            y0 = mouthY(t),
            lip = upper ? 0.029 + 0.029 * Math.exp(-((Math.abs(t) - 0.28) ** 2) / 0.027) : 0.061,
            y = y0 + (upper ? 1 : -1) * v * (lip + 0.095) * amp,
            z =
              front(x, y) +
              0.003 +
              (0.007 + 0.02 * Math.sin(PI * Math.min(v / 0.4, 1))) *
                amp *
                (1 - smooth((v - 0.25) / 0.6)),
            mucosa = (1 - smooth((v - 0.24) / 0.19)) * amp,
            col = dye(skinAt(x, y, z), value(softLips, upper ? 0.87 : 1.05), mucosa),
            dy = upper ? 0 : -0.108 * amp * (1 - 0.23 * v);
          return [
            [x, y, z],
            dye(col, ash, 0.48 * (1 - smooth(v / 0.12)) * amp),
            { speech: [0, dy, dy * 0.22], smile: smileMove(x, y, z) },
          ];
        },
        !upper,
        false,
        'lip',
      );
    const f32 = (a, k) => new BufferAttribute(new Float32Array(a), k);
    geo.setAttribute('position', f32(p, 3));
    geo.setAttribute('normal', f32(nor, 3));
    geo.setAttribute('color', f32(c, 3));
    geo.setIndex(ix);
    // The cornea, brow, wet lid margin, thin pinna and enamel are distinct authored sheets inside
    // one deforming mesh. Never promote an entire face to eye, hair or moist skin by its colour.
    const count = p.length / 3,
      sf = new Float32Array(count * 4),
      lay = new Float32Array(count * 3),
      glo = new Float32Array(count),
      n0 = new Vector3(),
      v0 = new Vector3(),
      v1 = new Vector3();
    sf.set(skinData.array);
    lay.set(geo.attributes.flow.array);
    glo.set(geo.attributes.glow.array);
    for (const [start, W, H, zone] of zones)
      for (let j = 0; j <= H; j++)
        for (let i = 0; i <= W; i++) {
          const ix = start + j * (W + 1) + i,
            u = i / W,
            v = j / H,
            arc = Math.sin(PI * u);
          let stock0 = skin;
          if (zone === 'eye') stock0 = stock.cornea;
          else if (zone === 'ear') stock0 = stock.pinna;
          else if (zone === 'lid') stock0 = stock.margin;
          else if (zone === 'lip') stock0 = stock.lip;
          else if (zone === 'mouth')
            stock0 =
              v < 0.29 && Math.abs(2 * u - 1) < 0.84
                ? stock.enamel
                : v > 0.65
                  ? stock.saliva
                  : stock.gum;
          else if (zone === 'brow' || zone === 'moustache') stock0 = stock[zone];
          sf.set(stock0.surf, 4 * ix);
          if (zone === 'ear') sf[4 * ix + 3] = 1 - (0.19 + 0.56 * smooth((v - 0.23) / 0.62));
          if (zone === 'lid' || zone === 'lip') {
            const wet = arc * (1 - smooth(v / (zone === 'lip' ? 0.43 : 0.26)));
            for (let k = 1; k <= 3; k++) sf[4 * ix + k] = mix(skin.surf[k], stock0.surf[k], wet);
          }
          if (zone === 'brow' || zone === 'moustache') {
            const a = start + j * (W + 1) + Math.max(0, i - 1),
              b = start + j * (W + 1) + Math.min(W, i + 1);
            v0.fromArray(p, b * 3)
              .sub(v1.fromArray(p, a * 3))
              .normalize();
            v0.y += (zone === 'brow' ? 0.56 : -0.42) * (1 - u);
            tangent(v0, n0.fromArray(nor, ix * 3)).toArray(lay, ix * 3);
            sf[ix * 4 + 1] *= 0.38 + 0.62 * Math.max(0, arc) ** 0.45;
          }
        }
    geo.setAttribute('surf', new BufferAttribute(sf, 4));
    geo.setAttribute('flow', new BufferAttribute(lay, 3));
    geo.setAttribute('glow', new BufferAttribute(glo, 1));
    geo.morphTargetsRelative = true;
    geo.morphAttributes.position = Object.entries(morph).map(([k, a]) => {
      const b = f32(a, 3);
      b.name = k;
      return b;
    });
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    mesh.updateMorphTargets();
  }
  head.addEventListener('childadded', finish);
}
// Finger flexion is a pair of small shared shape targets on the existing forearm mesh. Keep the
// index extended for a command; flex all four interphalangeal chains to hold an imaginary ball.
function handShapes(joint, H, s) {
  function finish({ child: mesh }) {
    if (!mesh.isMesh) return;
    joint.removeEventListener('childadded', finish);
    const geo = mesh.geometry,
      p = geo.attributes.position,
      inv = H.m.clone().invert(),
      v = new Vector3(),
      at = new Vector3(),
      dest = new Vector3(),
      moves = (geo.morphAttributes.position ||= []);
    for (const name of ['point', 'grasp']) {
      const a = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        at.fromBufferAttribute(p, i);
        v.copy(at).applyMatrix4(inv);
        const L = -v.y - 0.08;
        if (L <= 0 || L > 0.098 || Math.abs(v.x) > 0.042 || v.z < -0.043 || v.z > 0.071) continue;
        const thumb = v.z > 0.046,
          index = !thumb && v.z > 0.022,
          blend = smooth(L / 0.018);
        if (thumb) {
          dest.set(v.x - s * 0.017 * blend, v.y + 0.008 * blend, v.z - 0.01 * blend);
        } else if (name === 'point' && index) {
          dest.set(v.x + s * 0.02 * smooth(L / 0.07), v.y - 0.006 * blend, v.z + 0.002 * blend);
        } else {
          const a0 = name === 'point' ? 1.02 : 0.65,
            a1 = name === 'point' ? 2.36 : 1.53,
            prox = Math.min(L, 0.032),
            dist = Math.max(0, L - 0.032),
            dx = -s * (prox * Math.sin(a0) + dist * Math.sin(a1) - 0.018 * smooth(L / 0.077));
          dest.set(v.x + dx * blend, -0.08 - prox * Math.cos(a0) - dist * Math.cos(a1), v.z);
        }
        dest
          .applyMatrix4(H.m)
          .sub(at)
          .toArray(a, 3 * i);
      }
      const b = new BufferAttribute(a, 3);
      b.name = name;
      moves.push(b);
    }
    geo.morphTargetsRelative = true;
    mesh.updateMorphTargets();
  }
  joint.addEventListener('childadded', finish);
}
// A left and right cobbler's last. The toe box turns in towards the big toe; the arch and
// counter narrow behind the ball of the foot. The tread rolls up at both ends for the gait.
function bareFoot(F, s, x, skin) {
  sculpt(
    F,
    'bare human arch ' + s,
    (u, v, w) => [
      u * (0.82 + 0.16 * w) - s * 0.065 * w,
      v < 0 ? v * 0.55 : v * (0.83 - 0.3 * w),
      w,
    ],
    x,
    -0.5485,
    0.034,
    0.072,
    0.0355,
    0.13,
    skin,
    0,
    0,
    0,
    20,
  );
  for (let i = 0; i < 5; i++) {
    const xx = x + s * (-0.041 + i * 0.019),
      r = 0.017 - i * 0.0016,
      z = 0.163 - i * 0.005;
    ell(
      F,
      xx,
      -0.549 + i * 0.0007,
      z,
      r,
      0.0135 - i * 0.001,
      0.038 - i * 0.003,
      skin,
      -0.035,
      0,
      s * 0.09,
      0,
    );
    ell(
      F,
      xx,
      -0.539 + i * 0.0003,
      z + 0.017,
      r * 0.56,
      0.0024,
      0.01 - i * 0.0007,
      wear('#c49a86', 'nail'),
      0,
      0,
      0,
      0,
    );
  }
}
function shoeLast(F, side, x, shoe, red, dress) {
  const power = (x, e) => Math.sign(x) * Math.abs(x) ** e;
  for (const sole of [true, false]) {
    sculpt(
      F,
      `person last ${side}/${sole}/${dress}`,
      (u, v, w) => {
        const z = power(w, 0.86),
          heel = smooth((-z - 0.05) / 0.83),
          arch = swell(z, -0.2, 0.56),
          toe = smooth((z - 0.37) / 0.61),
          span = 1 - 0.21 * heel - 0.17 * arch + 0.045 * toe;
        return [
          power(u, 0.83) * span - side * 0.085 * toe,
          sole
            ? power(v, 0.47) + 0.53 * toe + 0.24 * heel
            : v < 0
              ? v * 0.5
              : power(v, 0.79) * (1.05 + 0.44 * arch - 0.51 * toe),
          z,
        ];
      },
      x,
      sole ? -0.558 : -0.546,
      0.05,
      sole ? 0.07 : 0.067,
      sole ? 0.01 : 0.043,
      sole ? 0.152 : 0.148,
      sole ? wear(dress ? '#493e37' : '#c8c0ab', 'rubber') : shoe,
      0,
      0,
      0,
      24,
    );
  }
  if (red || !dress) {
    const f = frame(F, x, 0, 0);
    for (let i = 0; i < 3; i++) {
      const z = 0.032 + i * 0.028,
        upper = (x, z) => {
          const w = (z - 0.05) / 0.148,
            t = Math.sign(w) * Math.abs(w) ** (1 / 0.86),
            heel = smooth((-w - 0.05) / 0.83),
            arch = swell(w, -0.2, 0.56),
            toe = smooth((w - 0.37) / 0.61),
            u =
              Math.abs(
                (x / 0.067 + side * 0.085 * toe) / (1 - 0.21 * heel - 0.17 * arch + 0.045 * toe),
              ) **
              (1 / 0.83),
            v = Math.sqrt(Math.max(0.02, 1 - t * t - u * u));
          return -0.5445 + 0.043 * v ** 0.79 * (1.05 + 0.44 * arch - 0.51 * toe);
        };
      for (const s of sides)
        line(
          f,
          [
            [s * 0.033, upper(s * 0.033, z), z],
            [0, upper(0, z + 0.009), z + 0.009],
            [-s * 0.032, upper(-s * 0.032, z + 0.018), z + 0.018],
          ],
          0.0026,
          wear(red ? '#dfd6c5' : '#968b76', 'stitch'),
          5,
        );
    }
  }
}
function straps(g, bag, red) {
  bag = wear(bag, 'canvas');
  const web = wear(red ? '#926c48' : '#786f52', 'webbing'),
    gusset = wear(red ? '#99724d' : '#827655', 'canvas'),
    zip = wear('#5e5146', 'webbing'),
    brass = wear('#b49b71', 'brass');
  if (!red) for (const s of sides) {
    const p = [
      [0.114, 0.95, -0.143, 0.017],
      [0.125, 1.007, -0.089, 0.02],
      [0.122, 1.031, -0.043, 0.022],
      [0.119, 1.037, 0.013, 0.022],
      [0.114, 1.02, 0.067, 0.022],
      [0.11, 0.978, 0.106, 0.021],
      [0.105, 0.894, 0.118, 0.019],
      [0.117, 0.813, 0.105, 0.016],
      [0.143, 0.749, 0.079, 0.012],
      [0.154, 0.72, 0.008, 0.01],
      [0.126, 0.736, -0.122, 0.012],
    ];
    const strap = p.map(([x, y, z, w]) => [s * x, y, z, w, 0.0044]);
    pipe(g, strap, web, 9);
    for (const d of [-1, 1])
      thread(
        g,
        strap
          .slice(1, 9)
          .map(([x, y, z, w]) => [x + d * w * 0.68, y + 0.0017, z + Math.max(0, z) * 0.018]),
        0.001,
        bag,
      );
    thread(
      g,
      [
        [s * 0.104 - 0.016, 0.849, 0.118],
        [s * 0.104 + 0.016, 0.849, 0.118],
        [s * 0.104 + 0.016, 0.835, 0.119],
        [s * 0.104 - 0.016, 0.835, 0.119],
        [s * 0.104 - 0.016, 0.849, 0.118],
      ],
      0.0024,
      wear(zip, 'plastic'),
    );
  }
  const f = frame(g, 0, 0.863, -0.163, -0.046),
    power = (x, e) => Math.sign(x) * Math.abs(x) ** e;
  const box = (id, x, y, z, w, h, d, c) =>
    sculpt(
      f,
      'pack ' + id,
      (u, v, t) => [
        power(u, 0.67) * (1 - 0.05 * v),
        power(v, 0.73),
        power(t, 0.64) * (1 - 0.05 * v + 0.02 * Math.sin(v * 9 + u * 6)),
      ],
      x,
      y,
      z,
      w,
      h,
      d,
      marking(
        c,
        blendInk(c, '#c6b297', 0.38),
        (u, v, z) =>
          0.65 * smooth((Math.abs(u) - 0.6) / 0.36) * smooth((Math.abs(v) - 0.27) / 0.63) +
          0.2 * smooth((v - 0.54) / 0.43) * smooth((-z - 0.2) / 0.61),
      ),
      0,
      0,
      0,
      24,
    );
  box('gusset', 0, -0.008, -0.015, 0.146, 0.159, 0.071, gusset);
  box('face', 0, -0.001, -0.046, 0.142, 0.154, 0.055, bag);
  box('pocket', 0, -0.071, -0.09, 0.114, 0.068, 0.043, red ? wear('#ba8c56', 'canvas') : bag);
  const seam = (w, y0, y1, z, c, rad) => {
    const p = [];
    for (let j = 0; j <= 26; j++) {
      const a = (j * TAU) / 26;
      p.push([
        w * power(Math.sin(a), 0.7),
        mix(y0, y1, 0.5 + 0.5 * power(Math.cos(a), 0.7)),
        z + 0.009 * Math.abs(Math.sin(a)) ** 5,
      ]);
    }
    thread(f, p, rad, c);
  };
  seam(0.125, -0.138, 0.139, -0.078, gusset, 0.0028);
  seam(0.104, -0.127, -0.016, -0.116, web, 0.0021);
  const zipper = [
    [-0.112, -0.054, -0.105],
    [-0.106, -0.032, -0.116],
    [-0.077, -0.025, -0.127],
    [0, -0.025, -0.132],
    [0.08, -0.025, -0.127],
    [0.106, -0.033, -0.116],
    [0.113, -0.054, -0.105],
  ];
  thread(f, zipper, 0.0034, zip);
  thread(
    f,
    zipper.map(([x, y, z]) => [x, y + 0.0012, z - 0.0013]),
    0.0013,
    brass,
  );
  for (const [x, y, z] of [
    [0.074, -0.025, -0.132],
    [-0.116, 0.094, -0.081],
  ]) {
    ell(f, x, y, z, 0.007, 0.004, 0.004, brass, 0, 0, 0, 0);
    thread(
      f,
      [
        [x, y, z],
        [x + 0.001, y - 0.014, z - 0.006],
        [x + 0.008, y - 0.027, z - 0.004],
        [x + 0.011, y - 0.025, z - 0.002],
        [x + 0.005, y - 0.009, z],
      ],
      0.0022,
      brass,
    );
  }
  thread(
    f,
    [
      [-0.039, 0.134, -0.018],
      [-0.034, 0.171, -0.018],
      [-0.014, 0.178, -0.021],
      [0.025, 0.177, -0.021],
      [0.038, 0.164, -0.02],
      [0.041, 0.135, -0.017],
    ],
    0.0055,
    web,
  );
  fabric(
    f,
    'pack label',
    (u, v) => [(0.5 - u) * 0.054, 0.038 + 0.021 * v, -0.103],
    wear(red ? '#7c654c' : '#776e56', 'hide'),
    [0, 0, -0.001],
    12,
  );
}
export function buildPerson(g, key, detail = 1) {
  const rkey = personKey(key),
    [hair, outerDye, shirtDye, pantsDye, shoeDye, style] = roles[rkey],
    is = (...ss) => ss.includes(rkey),
    red = rkey === 'red',
    outer = wear(
      outerDye,
      is('oak', 'blaine', 'scientist', 'nurse')
        ? 'poplin'
        : is('giovanni', 'gentleman', 'lorelei', 'agatha')
          ? 'wool'
          : is('sabrina', 'erika', 'jessie', 'james')
            ? 'satin'
            : is('red', 'hiker', 'brock', 'ace', 'guard')
              ? 'canvas'
              : 'twill',
    ),
    shirt = wear(
      shirtDye,
      is('oak', 'red', 'brock', 'misty', 'youngster', 'blue', 'surge') ? 'jersey' : 'poplin',
    ),
    pants = wear(
      pantsDye,
      is('red', 'misty', 'youngster', 'ace')
        ? 'denim'
        : is('giovanni', 'gentleman', 'agatha', 'lorelei')
          ? 'wool'
          : 'twill',
    ),
    shoe = wear(
      shoeDye,
      is('fisher')
        ? 'rubber'
        : is('giovanni', 'gentleman', 'blaine', 'oak', 'clerk', 'jessie', 'james', 'lance')
          ? 'polished'
          : 'hide',
    ),
    female = is(
      'misty',
      'erika',
      'sabrina',
      'nurse',
      'lass',
      'jessie',
      'lorelei',
      'agatha',
      'beauty',
      'channeler',
      'mom', 'daisy','melanie','copycat','jenny','picnicker','householder',
    ),
    kid = is('red', 'youngster', 'bugcatcher', 'lass', 'misty', 'blue'),
    B = buildOf(rkey, female),
    brown = is('brock', 'surge', 'bruno', 'hiker', 'fisher', 'sailor', 'swimmer', 'blackbelt'),
    skin = red ? wear(redArmPigment, 'youngSkin') : complexion(
      complexions[rkey] ??
        (brown ? '#bb9372' : is('fuji') ? '#caac93' : female ? '#daba9f' : '#d5b39a'),
      kid
        ? 'youngSkin'
        : is('agatha', 'fuji', 'oak', 'blaine', 'gentleman')
          ? 'elderSkin'
          : 'dermis',
    ),
    sh = B.sh,
    wa = B.wa,
    rr = [kid ? 0.176 : 0.166, kid ? 0.194 : 0.184, kid ? 0.157 : 0.148],
    short = is('misty', 'bugcatcher', 'youngster', 'swimmer','camper','picnicker'),
    skirt = is(
      'lass',
      'nurse',
      'jessie',
      'sabrina',
      'erika',
      'agatha',
      'beauty',
      'mom',
      'lorelei',
      'channeler', 'jenny','daisy','copycat','householder',
    ),
    coat = is('oak', 'blaine', 'scientist'),
    tank = is('misty', 'surge', 'bruno', 'swimmer', 'blackbelt'),
    uniform = is('jessie', 'james', 'rocket');
  // A realistic build: legs half the height, arms that reach mid-thigh, and a head an eighth of it.
  const limb = (j, x, y, z) => (j.scale.set(x, y, z), j),
    legS = B.legS,
    torS = B.torS,
    hipY = 0.093 + 0.568 * legS,
    torY = hipY - 0.656 * torS,
    wide = B.wide,
    tor = limb(joint(g, 'torso', 0, torY, 0), wide, torS, B.deep),
    spine = spineOf(B.stoop),
    // where a point of the upright trunk is once the back is bent: [y, z, the slope of the spine]
    along = (y, z) => {
      if (!spine) return [y, z, 0];
      const [Y, Z, a] = spine(y);
      return [Y - z * Math.sin(a), Z + z * Math.cos(a), a];
    };
  // The trunk is drawn as the plain adult's and then reshaped as a whole, so that what is painted
  // on it (a belt, a tie, an emblem) rides with the belly or the bent back.
  warp(tor, (x, y, z) => {
    const front = clamp((z + 0.03) / 0.12, 0, 1),
      side = Math.abs(x),
      back = Math.max(0, -z / 0.13);
    // Iliac crest, lumbar hollow and the two scapulae. Clothes inherit the same landmarks.
    z +=
      back *
      (0.014 * swell(y, 0.783, 0.104) -
        0.015 * swell(y, 0.65, 0.095) -
        0.011 * swell(y, 0.95, 0.093) * swell(side, 0.09, 0.073));
    if (!is('bruno', 'swimmer')) {
      const a = Math.atan2(x, z),
        wrinkle =
          (0.0035 * Math.sin(y * 134 + 2 * Math.sin(a)) * swell(y, 0.746, 0.07) +
            0.0026 * Math.sin(y * 115 - 3 * Math.cos(a)) * swell(y, 0.939, 0.067)) *
          Math.abs(Math.sin(a));
      x += wrinkle * Math.sin(a);
      z += wrinkle * Math.cos(a);
    }
    z +=
      front * (0.005 + 0.005 * (B.muscle || 0)) * swell(y, 0.87, 0.11) * swell(side, 0.085, 0.085);
    if (B.belly) {
      const k = swell(y, 0.75, 0.21);
      z += B.belly * k * front * Math.max(0, 1 - (x / 0.24) ** 2);
      x *= 1 + B.belly * 1.1 * k;
    }
    // the chest: two low mounds
    if (B.chest)
      z +=
        B.chest *
        swell(y, 0.925, 0.085) *
        front *
        Math.max(0, 1 - ((Math.abs(x) - 0.072) / 0.09) ** 2);
    x *=
      (1 + B.lats * swell(y, 0.9, 0.17)) *
      (1 - B.taper * swell(y, 0.73, 0.15)) *
      (1 + B.hips * swell(y, 0.62, 0.11));
    if (spine) [y, z] = along(y, z);
    return [x, y, z];
  });
  // Each leg has a hip, a knee and an ankle. The joints carry no stretch (a stretched joint would
  // shear what turns under it); the proportions are set by the frames the parts are built in.
  const LEG = [0.9 * B.legs, legS, 0.95 * B.legs],
    kneeY = -0.272,
    ankleY = -0.52;
  for (const s of sides) {
    const x = s * 0.013,
      knee = [s * 0.012 * 0.9, kneeY * legS, 0.002 * 0.95],
      ankle = [x * 0.9, ankleY * legS, -0.002 * 0.95],
      hip = joint(g, 'leg' + S(s), s * B.hip * wide, hipY, -0.003),
      shin = joint(hip, 'shin' + S(s), ...knee),
      foot = joint(shin, 'foot' + S(s), ankle[0] - knee[0], ankle[1] - knee[1], ankle[2] - knee[2]),
      T = frame(hip, 0, 0, 0, 0, 0, 0, ...LEG),
      K = frame(shin, -knee[0], -knee[1], -knee[2], 0, 0, 0, ...LEG),
      F = frame(foot, -ankle[0], -ankle[1], -ankle[2], 0, 0, 0, ...LEG),
      boot = is('jessie', 'james', 'rocket', 'koga', 'sabrina', 'lance'),
      legC =
        short || skirt
          ? skin
          : is('red', 'hiker', 'fisher', 'ace')
            ? marking(
                pants,
                blendInk(pants, '#a7967f', 0.33),
                (x, y, z) =>
                  0.67 * swell(y, -0.254, 0.081) * smooth((z + 0.028) / 0.094) +
                  0.26 * swell(y, -0.493, 0.033),
              )
            : pants,
      slim = coat || skirt || short ? 0.72 : 1,
      barefoot = is('bruno', 'swimmer', 'blackbelt'),
      ankleC = barefoot ? skin : boot ? shoe : short || skirt ? wear(ivory, 'knit') : legC,
      // a round joint fills the bend; it is drawn in both parts that meet there, and coarsely,
      // because only a sliver of it ever shows
      ball = (f, bx, y, z, r, c) =>
        ell(f, bx, y, z, r / 0.9, (r * B.legs) / legS, r / 0.95, c, 0, 0, 0, 0);
    if (red) redDenim(hip, s, LEG, knee, detail);
    else {
    tube(
      T,
      [
        // (under a coat or a skirt the top of the thigh is drawn slim, so that it stays inside)
        [0, 0.035, -0.007, 0.092 * slim, 0.095 * slim],
        [s * 0.004, -0.027, -0.009, 0.1 * slim, 0.105 * slim],
        [s * 0.012, -0.098, -0.004, 0.097 * slim, 0.102 * slim],
        [s * 0.016, -0.17, 0.005, 0.085 * (0.55 + slim * 0.45), 0.083],
        [s * 0.009, -0.224, 0.007, 0.073, 0.069],
        [s * 0.01, -0.254, 0.01, 0.064, 0.065],
        [s * 0.012, kneeY, 0.005, 0.063, 0.062],
      ],
      legC,
      12,
    );
    ball(T, s * 0.012, kneeY, 0.002, 0.063, legC);
    ball(K, s * 0.012, kneeY, 0.002, 0.063, legC);
    tube(
      K,
      [
        [s * 0.012, kneeY, 0.004, 0.064, 0.064],
        [s * 0.012, -0.3, 0.004, 0.061, 0.059],
        [s * 0.009, -0.342, -0.011, 0.071, 0.072],
        [s * 0.012, -0.377, -0.017, 0.073, 0.074],
        [s * 0.014, -0.424, -0.013, 0.059, 0.062],
        [s * 0.014, -0.472, -0.007, short || skirt ? 0.041 : 0.055, 0.048],
        [s * 0.013, -0.516, -0.003, short || skirt ? 0.039 : 0.054, 0.046],
      ],
      legC,
      12,
    );
    if (short)
      tube(
        T,
        [
          [0, 0.031, 0, 0.093, 0.096],
          [s * 0.008, -0.075, 0, 0.095, 0.096],
          [s * 0.012, -(is('misty', 'swimmer') ? 0.121 : 0.197), 0.005, 0.094, 0.094],
        ],
        pants,
        14,
      );
    if (!barefoot && (short || skirt || boot))
      tube(
        K,
        [
          [
            s * 0.013,
            -(boot ? 0.29 : 0.411),
            boot ? 0.002 : -0.012,
            boot ? 0.073 : 0.067,
            boot ? 0.07 : 0.069,
          ],
          ...(boot ? [[s * 0.012, -0.374, -0.012, 0.08, 0.082]] : []),
          [s * 0.013, -0.452, -0.008, boot ? 0.058 : 0.051, 0.056],
          [s * 0.013, -0.522, 0, boot ? 0.052 : 0.042, 0.046],
        ],
        boot ? shoe : wear(ivory, 'knit'),
        12,
      );
    if (!short && !skirt) {
      // Seam allowance and diagonal compression wrinkles stop at the kneecap.
      const fold = (J, offset) =>
        warp(J, (X, Y, Z) => {
          const y = Y / legS + offset,
            a = Math.atan2(X, Z),
            back = smooth((1 - Math.cos(a)) * 0.57),
            ripple =
              0.053 *
                Math.sin(185 * y + 2.8 * Math.sin(a)) *
                swell(y, -0.246, 0.053) *
                (0.35 + 0.65 * back) +
              0.065 * Math.sin(217 * y + 2.5 * Math.cos(a + 0.4)) * swell(y, -0.472, 0.065);
          return [X * (1 + ripple), Y, Z * (1 + ripple)];
        });
      fold(hip, 0);
      if (!boot) fold(shin, kneeY);
      const shade = blendInk(pants, '#544b43', 0.32);
      thread(
        T,
        [
          [s * 0.095, -0.048, -0.012],
          [s * 0.105, -0.101, -0.008],
          [s * 0.096, -0.163, 0.002],
          [s * 0.08, -0.222, 0.007],
          [s * 0.069, -0.26, 0.006],
        ],
        0.0016,
        shade,
      );
      if (!boot)
        pipe(
          K,
          [
            [s * 0.014, -0.486, -0.005, 0.056, 0.049],
            [s * 0.014, -0.5, -0.003, 0.058, 0.052],
            [s * 0.014, -0.508, -0.002, 0.056, 0.049],
          ],
          pants,
          14,
        );
    }
    ball(K, x, ankleY, -0.002, 0.05, ankleC);
    ball(F, x, ankleY, -0.002, 0.05, ankleC);
    }
    if (barefoot) bareFoot(F, s, x, skin);
    else shoeLast(F, s, x, shoe, red, is('giovanni', 'gentleman', 'blaine', 'oak', 'clerk'));
    // where the sole meets the ground, seen from the ankle: its drop, and the heel and toe along Z
    foot.userData.sole = [
      (-0.568 - ankleY) * legS,
      (0.05 - 0.152) * LEG[2] - ankle[2],
      (0.05 + 0.152) * LEG[2] - ankle[2],
    ];
  }
  // The seat of the trousers. Rick's is the denim his legs are cut from: in the slate of the
  // wardrobe table it read as a dark bib hanging from under his vest.
  garment(tor, red ? wear('#445a6e', 'denim') : pants, [
    [0.584, wa * 0.91, 0.09],
    [0.644, wa * 1.1, 0.112],
    [0.715, wa * 1.03, 0.108],
  ]);
  const bodyCut = shirtRows(sh, wa),
    bodice = is('nurse', 'mom', 'beauty', 'agatha', 'sabrina', 'blue')
      ? outer
      : is('bruno', 'swimmer')
        ? skin
        : shirt;
  const layered =
    uniform ||
    coat ||
    red ||
    is('brock', 'giovanni', 'hiker', 'ace', 'gentleman', 'lorelei', 'lance');
  if (is('bruno', 'swimmer')) {
    // Pectoral margins, linea alba and oblique origins are volumes in a single bare torso.
    const at = (u, v) => {
      const a = u * TAU,
        y = mix(0.667, 1.051, v),
        [w, d] = dimensions(bodyCut, y),
        x = w * Math.sin(a),
        relief =
          0.01 * G2(Math.abs(x) - 0.075, y - 0.936, 0.064, 0.062) -
          0.005 * G2(x, y - 0.885, 0.012, 0.11) +
          (is('bruno') ? 0.009 : 0.004) *
            (0.35 + 0.65 * Math.cos((y - 0.8) * 118)) *
            G2(Math.abs(x) - 0.038, y - 0.79, 0.04, 0.087);
      return [x, y, d * Math.cos(a) + Math.max(0, Math.cos(a)) * relief];
    };
    fabric(tor, 'bare trunk ' + rkey, at, skin, [0, 0, 0.0013], 38);
  } else if (!red)
    garment(tor, bodice, layered ? bodyCut.map(([y, w, d]) => [y, w * 0.88, d * 0.91]) : bodyCut);
  if (!red) loft(
    tor,
    [
      [0, 1.015, -0.01, 0.121 * B.neck, 0.077],
      [0, 1.041, -0.012, 0.091 * B.neck, 0.068],
      [0, 1.061, -0.011, 0.063 * B.neck, 0.055],
      [0, 1.085, -0.008, 0.048 * B.neck, 0.049],
      [0, 1.121, 0.002, 0.045 * B.neck, 0.047],
      [0, 1.153, 0.008, 0.049 * B.neck, 0.048],
    ],
    skin,
    { n: 20, detail: 2 },
  );
  for (const s of sides) {
    if (!red) tube(
      tor,
      [
        [s * 0.037 * B.neck, 1.128, 0.017, 0.0015],
        [s * 0.033 * B.neck, 1.1, 0.02, 0.0034],
        [s * 0.024 * B.neck, 1.067, 0.033, 0.003],
        [s * 0.014, 1.052, 0.043, 0.001],
      ],
      skin,
      6,
    );
    if (tank)
      tube(
        tor,
        [
          [s * 0.009, 1.036, 0.079, 0.002],
          [s * 0.054, 1.037, 0.072, 0.0045],
          [s * 0.104, 1.025, 0.06, 0.004],
          [s * 0.137, 1.012, 0.041, 0.002],
        ],
        skin,
        7,
      );
  }
  if (skirt) {
    const long = is('erika', 'agatha', 'channeler', 'mom'),
      len = long ? 0.335 : 0.533;
    const sc = is('erika', 'nurse', 'agatha', 'channeler', 'beauty') ? outer : pants,
      hem = (a, t) => {
        const pleat =
            (is('lass') ? 0.013 : 0.0075) *
            (1 - t) ** 1.4 *
            (Math.cos((is('lass') ? 14 : 9) * a + 0.55 * t) + 0.34 * Math.sin(5 * a + 0.4)),
          radius = mix(wa * (long ? 1.61 : 1.45), wa * 1.14, t) + pleat;
        return [
          Math.sin(a) * radius,
          mix(len, 0.732, t) + 0.005 * (1 - t) ** 2 * Math.cos(a * 5 + 0.4),
          Math.cos(a) *
            (mix(0.147, 0.116, t) +
              pleat * 0.73 +
              (long ? 0.052 : 0) * (1 - t) ** 1.4 * smooth(Math.cos(a))),
        ];
      };
    fabric(tor, 'gored hem ' + rkey, (u, v) => hem(u * TAU, v), sc, [0, 0, 0.0015], 36);
    const edge = [];
    for (let j = 0; j <= 44; j++) edge.push(hem((TAU * j) / 44, 0.012));
    thread(tor, edge, 0.0021, blendInk(sc, '#675e51', 0.21));
  }
  if (red) redRucksack(tor, detail, redVest(tor, detail, sh, wa));
  else if (coat || is('brock', 'giovanni', 'hiker', 'ace', 'gentleman', 'lorelei', 'lance'))
    tailored(tor, rkey, sh, wa, outer, coat);
  if (!red && !is('giovanni') && !skirt && !coat) {
    garment(
      tor,
      is('bruno', 'blackbelt', 'koga') ? wear('#59535a', 'twill') : wear('#736351', 'hide'),
      [
        [0.694, wa * 1.1, 0.119],
        [0.73, wa * 1.1, 0.121],
      ],
    );
    ell(tor, 0, 0.712, 0.123, 0.027, 0.018, 0.007, wear('#c4a773', 'brass'), 0, 0, 0, 0);
  }
  if (uniform) {
    garment(tor, outer, [
      [is('jessie') ? 0.778 : 0.714, wa * 1.08, 0.118],
      [is('jessie') ? 0.799 : 0.775, wa * 1.09, 0.124],
      [0.903, sh * 1.04, 0.134],
      [0.999, sh * 1.09, 0.123],
      [1.031, 0.09, 0.084],
    ]);
    emblemR(tor, 0, 0.895, 0.134, is('rocket') ? 0.82 : 1, '#bf515b');
  }
  if (is('giovanni')) emblemR(tor, -0.081, 0.916, 0.127, 0.34, '#c67861');
  if (is('erika', 'channeler', 'blackbelt')) {
    const f = frame(tor, 0, 0, 0.128);
    cut(
      f,
      [
        [-0.095, 1.026],
        [-0.061, 1.046],
        [0.101, 0.827],
        [0.067, 0.812],
      ],
      0,
      0.009,
      wear(is('erika') ? '#e7cfa3' : '#b9aaa2', is('erika') ? 'satin' : 'twill'),
      0.003,
    );
  }
  if (is('erika', 'agatha')) {
    garment(tor, is('erika') ? '#957a8e' : '#7e7086', [
      [0.699, wa * 1.115, 0.119],
      [0.787, wa * 1.11, 0.121],
    ]);
    for (let i = 0; i < 3; i++) {
      const y = 0.814 + i * 0.054;
      for (let j = 0; j < 5; j++) {
        const a = (j * TAU) / 5;
        ell(
          tor,
          -0.086 + Math.sin(a) * 0.014,
          y + Math.cos(a) * 0.014,
          0.116,
          0.011,
          0.012,
          0.006,
          wear('#e8c6a6', 'embroidery'),
          0,
          0,
          0,
          0,
        );
      }
    }
  }
  if (is('nurse', 'clerk', 'mom')) {
    const apron = wear(
        is('clerk') ? '#668486' : is('mom') ? '#d5c4a9' : '#e8e1d3',
        is('clerk') ? 'canvas' : 'poplin',
      ),
      lo = is('clerk') ? 0.613 : 0.57;
    fabric(
      tor,
      'apron ' + rkey,
      (u, v) => {
        const y = mix(lo, 0.996, v),
          w = mix(0.105, 0.067, smooth((y - 0.69) / 0.1)) + 0.01 * smooth((y - 0.88) / 0.09),
          x = (2 * u - 1) * w;
        const p = onCloth(bodyCut, x, Math.max(0.674, y), 0.0035);
        if (y < 0.749) {
          const sk = skirt ? 0.147 : 0.129,
            ratio = smooth((0.749 - y) / 0.135),
            outside =
              (mix(0.12, sk, ratio) + 0.01) *
              Math.sqrt(Math.max(0.035, 1 - (x / mix(wa * 1.17, wa * 1.46, ratio)) ** 2));
          p[2] = Math.max(p[2], outside);
        }
        p[1] = y + 0.003 * Math.cos(u * 5);
        return p;
      },
      apron,
      [0, 0, 0.0013],
      20,
    );
    for (const s of sides)
      pipe(
        tor,
        [
          [s * 0.062, 0.973, 0.11, 0.01, 0.003],
          [s * 0.079, 1.006, 0.089, 0.01, 0.003],
          [s * 0.088, 1.032, 0.06, 0.01, 0.003],
          [s * 0.087, 1.044, 0.01, 0.01, 0.003],
          [s * 0.088, 1.027, -0.054, 0.01, 0.003],
          [s * 0.114, 0.785, -0.083, 0.007, 0.003],
        ],
        apron,
        6,
      );
    const w = wa * 1.1;
    garment(tor, apron, [
      [0.72, w, 0.116],
      [0.737, w, 0.117],
    ]);
    if (is('clerk')) {
      fabric(
        tor,
        'clerk badge',
        (u, v) => onCloth(bodyCut, 0.034 + 0.049 * u, 0.914 + 0.019 * v, 0.0055),
        wear('#ded8c7', 'plastic'),
        [0, 0, 0.001],
        12,
      );
    }
  }
  if (is('blue', 'lass', 'sailor', 'oak')) {
    const trim = is('blue') ? '#453c4b' : is('oak') ? shirt : '#606a83';
    for (const s of sides)
      fabric(
        tor,
        'shirt collar ' + rkey + s,
        (u, v) => {
          const across = s < 0 ? 1 - u : u,
            w = s * mix(0.056 + 0.047 * across, 0.018 + 0.043 * across, v),
            y = mix(0.983 + 0.031 * Math.abs(across - 0.65), 1.045, v),
            p = onCloth(bodyCut, w, y, 0.0017);
          if (is('oak')) {
            p[0] *= 0.89;
            p[2] *= 0.92;
          }
          return p;
        },
        trim,
        [0, 0, 0.0015],
        14,
      );
    if (is('blue')) {
      thread(
        tor,
        [
          [-0.044, 1.031, 0.071],
          [-0.03, 0.988, 0.118],
          [0, 0.954, 0.127],
          [0.031, 0.992, 0.113],
          [0.046, 1.031, 0.07],
        ],
        0.0023,
        wear('#51443b', 'hide'),
      );
      ell(tor, 0, 0.944, 0.127, 0.012, 0.017, 0.0035, wear('#c0a05c', 'brass'), 0, 0, 0, 0);
    }
  }
  if (is('misty'))
    for (const s of sides) {
      const tape = [
        [0.081, 0.711],
        [0.096, 0.789],
        [0.099, 0.889],
        [0.105, 0.966],
        [0.102, 1.016],
        [0.089, 1.031],
      ].map(([x, y]) => [...onCloth(bodyCut, s * x, y, 0.004), 0.01, 0.003]);
      tape.push(
        [s * 0.094, 1.038, 0.033, 0.01, 0.003],
        [s * 0.093, 1.04, -0.015, 0.01, 0.003],
        [s * 0.089, 1.022, -0.068, 0.01, 0.003],
        [s * 0.062, 0.955, -0.115, 0.01, 0.003],
        [-s * 0.037, 0.799, -0.113, 0.01, 0.003],
        [-s * 0.073, 0.712, -0.1, 0.009, 0.003],
      );
      pipe(tor, tape, wear('#a35f4d', 'webbing'), 8);
      const [x, y, z] = tape[0];
      thread(
        tor,
        [
          [x - 0.01, y + 0.014, z + 0.002],
          [x + 0.01, y + 0.014, z + 0.002],
          [x + 0.01, y, z + 0.002],
          [x - 0.01, y, z + 0.002],
          [x - 0.01, y + 0.014, z + 0.002],
        ],
        0.0018,
        wear('#ab956f', 'brass'),
      );
    }
  if (is('surge')) {
    for (let i = 0; i < 8; i++) {
      const x = ((i % 3) - 1) * 0.073,
        y = 0.781 + (i % 4) * 0.051;
      ell(
        tor,
        x,
        y,
        0.112 - (0.028 * Math.abs(x)) / 0.1,
        0.031,
        0.013,
        0.011,
        wear(i % 2 ? '#697b5b' : '#a4a079', 'jersey'),
        0,
        0,
        i * 0.57,
        0,
      );
    }
    line(
      tor,
      [
        [-0.056, 1.021, 0.084],
        [-0.035, 0.964, 0.131],
        [0.012, 0.929, 0.137],
        [0.047, 0.98, 0.121],
        [0.057, 1.018, 0.084],
      ],
      0.004,
      wear('#cbbfaf', 'steel'),
    );
    ell(tor, 0.015, 0.917, 0.14, 0.012, 0.024, 0.006, wear('#c9cac0', 'steel'));
  }
  if (is('koga', 'lance')) {
    const c = wear(is('koga') ? '#ab6468' : '#9f5363', is('koga') ? 'satin' : 'wool');
    ell(tor, 0, 1.041, -0.01, 0.126, 0.056, 0.105, c);
    const j = joint(tor, 'cape', 0, 1.013, -0.084, 0.07);
    if (is('lance')) {
      const f = frame(j, 0, 0, -0.042);
      cut(
        f,
        [
          [-0.189, 0.008],
          [-0.23, -0.143],
          [-0.259, -0.456],
          [-0.202, -0.612],
          [0.005, -0.571],
          [0.215, -0.635],
          [0.259, -0.471],
          [0.215, -0.103],
          [0.167, 0.008],
        ],
        0,
        0.052,
        c,
        0.012,
      );
    } else
      for (const s of sides)
        leaf(j, [s * 0.061, 0, 0], [s * 0.131, -0.286, -0.247], 0.044, 0.019, c);
  }
  if (is('blaine', 'giovanni', 'gentleman', 'scientist')) {
    const tie = wear(is('blaine') ? '#a65e55' : '#806652', 'satin');
    const f = frame(tor, 0, 0, 0.138);
    cut(
      f,
      [
        [0, 1.014],
        [-0.018, 0.994],
        [-0.009, 0.97],
        [-0.018, 0.912],
        [0, 0.891],
        [0.016, 0.916],
        [0.009, 0.97],
        [0.018, 0.991],
      ],
      0,
      0.005,
      tie,
    );
  }
  if (is('hiker', 'ace', 'bugcatcher')) straps(tor, '#a2946a', false);
  if(!red)classCoat(tor,rkey);
  // The head is sculpted with a jaw that narrows to the chin, a nose, lips and ears.
  const hk = B.head,
    hr = [0.09 * hk, 0.113 * hk, 0.1 * hk],
    // it sits on the neck wherever a bent back has carried that, and hangs a little with it
    [headY, headZ, headA] = along(1.133 + ((kid ? 0.07 : 0.045) * hk) / torS, 0.022 / B.deep),
    h = joint(g, 'head', 0, headY * torS + torY - (red ? 0.021 : 0), headZ * B.deep);
  if (red) redPortrait(h, hr, detail);
  else portrait(h, rkey, hr, skin, hair, female, kid);
  // Hair and hats were cut for a rounder head; they are fitted to this one as a whole.
  const hairRoot = limb(
    joint(h, 'hair', 0, 0, 0),
    (hr[0] / rr[0]) * 1.03,
    (hr[1] / rr[1]) * 1.02,
    (hr[2] / rr[2]) * 1.04,
  );
  if (red) {
    redGroom(hairRoot, hr, detail);
    redCap(hairRoot, detail);
  } else {haircut(hairRoot, style, hair, rr, rkey);classHat(hairRoot,rkey);}
  if (is('lorelei', 'blaine', 'scientist', 'gentleman', 'agatha','supernerd','curator','elder')) {
    for (const s of sides) {
      const f = frame(h, s * hr[0] * 0.366, hr[1] * 0.018, hr[2] * 0.99, 0, s * 0.13);
      torus(
        f,
        0,
        0,
        0,
        hr[0] * 0.284,
        0.00155,
        wear('#746b61', 'steel'),
        0,
        0,
        0,
        1,
        is('lorelei') ? 0.68 : 0.84,
        1,
      );
      if (is('blaine'))
        ell(f, 0, 0, 0, hr[0] * 0.28, hr[0] * 0.23, 0.003, wear('#403b38', 'glass'));
      line(
        h,
        [
          [s * 0.64 * hr[0], 0.021 * hr[1], 0.96 * hr[2]],
          [s * 0.89 * hr[0], 0.025 * hr[1], 0.62 * hr[2]],
          [s * hr[0], 0.055 * hr[1], -0.014],
        ],
        0.00145,
        wear('#746b61', 'steel'),
        5,
      );
    }
    line(
      h,
      [
        [-0.012, 0.004, hr[2] * 1.06],
        [0, 0.01, hr[2] * 1.08],
        [0.012, 0.004, hr[2] * 1.06],
      ],
      0.0016,
      wear('#746b61', 'steel'),
    );
  }
  if (is('erika')) {
    const f = frame(hairRoot, -0.104, 0.148, 0.098, -0.42, -0.21);
    for (const s of sides)
      leaf(f, [0, 0, 0], [s * 0.061, 0.032, 0.006], 0.023, 0.013, wear('#a85c66', 'satin'));
    ell(f, 0, 0.006, 0.009, 0.017, 0.016, 0.012, wear('#d0aa75', 'brass'));
  }
  // Each arm has a shoulder and an elbow. As with the legs, the joints carry no stretch; the
  // frames do. The top of the arm closes over the joint as half a ball of the arm's own girth,
  // in one surface with the arm: so the arm may turn any way and its top never stands up from
  // the shoulder line.
  const carry = is('agatha', 'gentleman') ? -1 : is('bugcatcher') ? 1 : 0,
    hs = B.hands,
    [shY, shZ] = along(0.975, 0.002 / B.deep),
    shoulderY = shY * torS + torY,
    // the arms are as long as it takes for the fingertips to reach the middle of the thigh
    armS = ((shoulderY - (hipY - 0.136 * legS) + 0.056 - 0.164 * hs) / 0.268) * (kid ? 0.955 : 1),
    ARM = [0.86 * B.arms, armS, 0.9 * B.arms],
    elbowY = -0.134,
    brawny = B.muscle || 0,
    crown = (rx, rz) => {
      const r = (rx * ARM[0] + rz * ARM[2]) / 2;
      return [80, 62, 44, 26, 9].map((deg) => [
        0,
        (r * Math.sin(deg * DEG)) / armS,
        0,
        rx * Math.cos(deg * DEG),
        rz * Math.cos(deg * DEG),
      ]);
    };
  for (const s of sides) {
    const elbow = [s * 0.025 * ARM[0], elbowY * armS, -0.006 * ARM[2]],
      j = joint(
        g,
        'arm' + S(s),
        s * (sh * 0.97 * wide + 0.006),
        shoulderY,
        shZ * B.deep,
        0,
        0,
        s * 0.07,
      ),
      fore = joint(j, 'forearm' + S(s), ...elbow),
      U = frame(j, 0, 0, 0, 0, 0, 0, ...ARM),
      W = frame(fore, -elbow[0], -elbow[1], -elbow[2], 0, 0, 0, ...ARM),
      // the round of the elbow, drawn in both parts that meet there, coarsely: a ball of the
      // arm's own girth, whatever the stretch of the frame it is drawn in
      bend = (f, r, c) =>
        ell(f, s * 0.025, elbowY, -0.006, r / 0.86, (r * B.arms) / armS, r / 0.9, c, 0, 0, 0, 0),
      gauntlet = is('jessie', 'james'),
      long =
        coat ||
        is('rocket') ||
        is(
          'giovanni',
          'erika',
          'koga',
          'lance',
          'gentleman',
          'mom',
          'agatha',
          'channeler',
          'sabrina',
        ),
      sc = red
        ? wear('#e0ddcf', 'jersey')
        : is('blue', 'nurse', 'mom', 'beauty', 'agatha')
          ? outer
          : coat ||
              uniform ||
              is(
                'giovanni',
                'erika',
                'koga',
                'lance',
                'gentleman',
                'mom',
                'agatha',
                'channeler',
                'sabrina',
                'hiker',
                'ace',
              )
            ? outer
            : shirt;
    if (tank)
      tube(
        U,
        [
          ...crown(0.058 + 0.01 * brawny, 0.065 + 0.012 * brawny),
          [0, -0.016, 0, 0.0595 + 0.01 * brawny, 0.064 + 0.012 * brawny],
          // the upper arm of a strong man swells in front
          [
            s * 0.008,
            -0.061,
            -0.002 + 0.008 * brawny,
            0.061 + 0.006 * brawny,
            0.062 + 0.02 * brawny,
          ],
          [
            s * 0.018,
            -0.105,
            -0.004 + 0.004 * brawny,
            0.056 + 0.003 * brawny,
            0.0575 + 0.008 * brawny,
          ],
          [s * 0.025, elbowY, -0.006, 0.052, 0.053],
        ],
        skin,
        12,
      );
    else if (!long && !red)
      pipe(
        U,
        [
          [s * 0.021, -0.106, -0.004, 0.054, 0.055],
          [s * 0.025, elbowY, -0.006, 0.051, 0.053],
        ],
        skin,
        12,
      );
    if (!long && !red) {
      bend(U, 0.046, skin);
      bend(W, 0.046, gauntlet ? wear('#5f5665', 'glove') : skin);
    }
    if (red) redSleeve(U, W, s, ARM, detail);
    else tube(
      W,
      (long
        ? []
        : [
            [s * 0.025, elbowY, -0.009, 0.047, 0.052],
            [s * 0.03, -0.151, -0.009, 0.049, 0.053],
            [s * 0.036, -0.174, -0.005, 0.054, 0.055],
            [s * 0.04, -0.201, 0, 0.047, 0.048],
          ]
      ).concat([
        [s * 0.044, -0.241, 0.009, 0.033, 0.036],
        [s * 0.046, -0.269, 0.015, 0.029, 0.033],
      ]),
      gauntlet ? wear('#5f5665', 'glove') : skin,
      12,
    );
    if (gauntlet)
      pipe(
        W,
        [
          [s * 0.025, elbowY, -0.007, 0.051, 0.055],
          [s * 0.026, elbowY - 0.009, -0.008, 0.052, 0.055],
        ],
        wear('#494252', 'glove'),
        12,
      );
    if (!tank && !red) {
      tube(
        U,
        [
          ...crown(0.07 + 0.008 * brawny, 0.069 + 0.01 * brawny),
          [0, -0.018, -0.001, 0.0715 + 0.008 * brawny, 0.0685 + 0.01 * brawny],
          [
            s * 0.008,
            -0.06,
            -0.002 + 0.008 * brawny,
            0.07 + 0.006 * brawny,
            0.067 + 0.022 * brawny,
          ],
          long
            ? [s * 0.025, elbowY, -0.005, 0.063, 0.062]
            : [
                s * 0.021,
                -0.118,
                -0.003 + 0.003 * brawny,
                0.066 + 0.002 * brawny,
                0.062 + 0.008 * brawny,
              ],
        ],
        sc,
        12,
      );
      if (long) {
        bend(U, 0.056, sc);
        bend(W, 0.056, sc);
        tube(
          W,
          [
            [s * 0.025, elbowY, -0.005, 0.062, 0.061],
            [s * 0.037, -0.2, -0.002, 0.054, 0.055],
            [s * 0.043, -0.246, 0.01, 0.049, 0.05],
          ],
          sc,
          12,
        );
      }
    }
    if (!tank && !red) {
      const cuff = blendInk(sc, '#695d51', 0.16),
        band = long ? W : U,
        y = long ? -0.247 : -0.117,
        w = long ? 0.051 : 0.067,
        d = long ? 0.052 : 0.064,
        x = s * (long ? 0.043 : 0.021),
        z = long ? 0.01 : -0.003;
      pipe(
        band,
        [
          [x, y + 0.009, z, w * 0.98, d],
          [x, y + 0.006, z, w * 1.025, d * 1.02],
          [x, y, z, w, d],
        ],
        cuff,
        14,
      );
      if (long)
        warp(fore, (x, y, z) => {
          const u = y / armS + elbowY,
            a = Math.atan2(x, z),
            f =
              0.073 * Math.sin(u * 239 + 1.9 * Math.sin(a)) * swell(u, -0.156, 0.034) +
              0.05 * Math.sin(u * 270 + 2.2 * Math.cos(a)) * swell(u, -0.227, 0.029);
          return [x * (1 + f), y, z * (1 + f)];
        });
    }
    const gl = uniform || is('koga', 'lance'),
      hc = gl ? wear('#5f5665', 'glove') : skin;
    if (gl)
      stem(W, [s * 0.045, -0.243, 0.014], [s * 0.047, -0.283, 0.021], 0.046, 0.042, hc, 10);
    // Rick's wristband is knitted and elastic: round, a little fuller in its middle, and turned
    // in at both edges. (It was a ten-sided cup.)
    else if (red)
      tube(
        W,
        [
          [s * 0.0448, -0.239, 0.0133, 0.0405],
          [s * 0.0452, -0.246, 0.0146, 0.0456],
          [s * 0.0468, -0.28, 0.0204, 0.0432],
          [s * 0.0472, -0.287, 0.0217, 0.0378],
        ],
        wear('#596575', 'knit'),
        13,
      );
    // The hand is built against the arm's stretch, so it keeps a hand's proportions: a flat palm
    // that faces the thigh, four fingers that curl a little, and a thumb to the front. A hand
    // that leans on a cane is closed round its handle.
    const grip = s < 0 && s === carry,
      H = frame(W, s * 0.046, -0.268, 0.017, 0, 0, 0, hs / ARM[0], hs / ARM[1], hs / ARM[2]);
    sculpt(
      H,
      'human palm ' + s,
      // A hand, not a mitten: broad and nearly flat across the back, squared off where the
      // fingers leave it, with a knuckle over each of them, and narrowing to the wrist.
      (u, v, w) => {
        const r = Math.hypot(v, w) || 1e-6,
          k = 1 + 0.8 * (r / (Math.abs(v) ** 3.4 + Math.abs(w) ** 3.4) ** (1 / 3.4) - 1),
          V = v * k,
          W = w * k,
          flat = Math.sign(u) * Math.abs(u) ** 0.74,
          row = Math.max(0, Math.min(1, (-V - 0.5) / 0.28)),
          knuckle =
            Math.max(0, s * u) *
            row *
            row *
            (3 - 2 * row) *
            [-0.57, -0.125, 0.315, 0.756].reduce((sum, at) => sum + Math.exp(-((W - at) ** 2) / 0.018), 0);
        return [
          flat * (1 - 0.12 * V) + s * 0.11 * (1 - V * V) + s * 0.2 * knuckle,
          V * 0.93,
          W * (1 - 0.17 * V) + 0.075 * V,
        ];
      },
      0,
      -0.05,
      0.004,
      0.018,
      0.055,
      0.042,
      hc,
      0,
      0,
      0,
      18,
    );
    ell(H, -s * 0.008, -0.048, 0.025, 0.012, 0.033, 0.019, hc, 0.12, 0, -s * 0.13, 0);
    for (let k = 0; k < 4; k++) {
      const z = (k - 1.5) * 0.0185,
        l = [0.043, 0.061, 0.07, 0.062][k];
      if (!grip && !gl)
        ell(
          H,
          -s * 0.012,
          -0.091 - l,
          z + 0.004,
          0.0026,
          0.006,
          0.0058,
          wear('#cfa693', 'nail'),
          0,
          0,
          -s * 0.36,
          0,
        );
      tube(
        H,
        grip
          ? [
              [0, -0.082, z + 0.004, 0.0118],
              [-s * 0.01, -0.108, z + 0.004, 0.0115],
              [-s * 0.032, -0.113, z + 0.004, 0.0108],
              [-s * 0.043, -0.096, z + 0.004, 0.0098],
              [-s * 0.036, -0.082, z + 0.004, 0.006],
            ]
          : // A finger at rest: three bones a little bent at each knuckle, a pad at the tip, and
            // room between it and the next. (They were four sausages fused into one slab.)
            [
              [s * 0.001, -0.08, z + 0.004, 0.0101, 0.0097],
              [-s * 0.004, -0.094 - l * 0.4, z * 1.055 + 0.004, 0.0096, 0.009],
              [-s * 0.011, -0.094 - l * 0.62, z * 1.07 + 0.004, 0.0085, 0.0082],
              [-s * 0.017, -0.094 - l * 0.8, z * 1.07 + 0.004, 0.0087, 0.008],
              [-s * 0.0225, -0.094 - l * 0.95, z * 1.06 + 0.004, 0.0076, 0.0072],
              [-s * 0.0245, -0.094 - l * 1.02, z * 1.06 + 0.004, 0.0042, 0.004],
            ],
        hc,
        8,
      );
    }
    tube(
      H,
      grip
        ? [
            [0, -0.028, 0.034, 0.0145],
            [-s * 0.01, -0.056, 0.05, 0.0135],
            [-s * 0.03, -0.074, 0.046, 0.0115],
            [-s * 0.042, -0.084, 0.034, 0.006],
          ]
        : [
            [0, -0.028, 0.034, 0.0148, 0.014],
            [-s * 0.006, -0.052, 0.053, 0.0129, 0.0122],
            [-s * 0.014, -0.08, 0.061, 0.0109, 0.01],
            [-s * 0.019, -0.098, 0.061, 0.0088, 0.008],
            [-s * 0.0205, -0.104, 0.061, 0.0046, 0.0042],
          ],
      hc,
      8,
    );
    if (s !== carry && !(s < 0 && is('james'))) handShapes(fore, H, s);
    // Fit the ball against the palm, thumb, index and middle finger at full grasp. H takes
    // its centre into forearm-local space, with this person's wrist offset and hand size.
    if (s === (carry > 0 ? -1 : 1))
      fore.userData.ballSocket = new Vector3(-s * 0.054, -0.072, 0.0195)
        .applyMatrix4(H.m)
        .toArray();
    if (grip) {
      // The cane stands upright when the elbow is bent by `crook`, and is as long as the hand is
      // then high. Its tip, seen from the elbow, is what the stance sets on the ground.
      const crook = is('agatha') ? 0.62 : 0.4,
        top = [-s * 0.022, -0.097, 0.006],
        c = Math.cos(crook),
        sn = Math.sin(crook),
        // the grip, seen from the elbow, along the forearm and before it
        gy = -0.134 * armS + top[1] * hs,
        gz = 0.023 * ARM[2] + top[2] * hs,
        // the floor is where the soles are: 0.093 in the body's measure
        long = shoulderY - 0.134 * armS + gy * c + gz * sn - 0.093,
        wood = wear(is('agatha') ? '#8a6a4e' : '#4f4640', 'wood');
      tube(
        H,
        [
          [top[0], top[1] + 0.004, -0.062, 0.011],
          [top[0], top[1] + 0.006, -0.03, 0.0135],
          [top[0], top[1] + 0.004, 0.03, 0.0135],
          [top[0], top[1] - 0.004, 0.066, 0.0125],
          [top[0], top[1] - 0.024, 0.082, 0.008],
        ],
        is('agatha') ? wood : wear('#c9c2b4', 'steel'),
        8,
      );
      stem(
        H,
        top,
        [top[0], top[1] - (long * c) / hs, top[2] - (long * sn) / hs],
        0.0115,
        0.0085,
        wood,
        8,
      );
      ell(
        H,
        top[0],
        top[1] - (long * c) / hs,
        top[2] - (long * sn) / hs,
        0.011,
        0.011,
        0.011,
        wear('#3f3a38', 'rubber'),
        0,
        0,
        0,
        0,
      );
      g.userData.cane = {
        tip: [gy - long * c, gz - long * sn],
        // (its ferrule is a ball of this size)
        foot: 0.011 * hs,
        // set down ahead of the hips: under the hand, or further for one who leans on it
        at: shZ * B.deep - 0.006 * ARM[2] - gy * sn + gz * c + (is('agatha') ? 0.1 : 0.02),
      };
    }
    if (s > 0 && is('bugcatcher')) {
      stem(
        W,
        [s * 0.04, -0.367, 0.041],
        [s * 0.112, 0.2, -0.072],
        0.011,
        0.011,
        wear('#a48b65', 'wood'),
      );
      const f = frame(
        frame(W, s * 0.127, 0.257, -0.076, 0, 0, 0, 1 / ARM[0], 1 / ARM[1], 1 / ARM[2]),
        0,
        0,
        0,
        0.23,
        0,
        -0.28,
      );
      torus(f, 0, 0, 0, 0.117, 0.009, wear('#ad926d', 'brass'));
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.039,
          hh = Math.sqrt(0.117 * 0.117 - x * x);
        line(
          f,
          [
            [x, -hh, 0],
            [x * 0.85, 0, -0.048],
            [x, hh, 0],
          ],
          0.0028,
          wear('#d6cfb6', 'stitch'),
        );
        line(
          f,
          [
            [-hh, x, 0],
            [0, x * 0.85, -0.048],
            [hh, x, 0],
          ],
          0.0028,
          wear('#d6cfb6', 'stitch'),
        );
      }
    }
    if (s < 0 && is('james')) {
      stem(
        W,
        [s * 0.04, -0.356, 0.07],
        [s * 0.037, -0.203, 0.075],
        0.006,
        0.006,
        wear('#758d71', 'petal'),
      );
      ell(W, s * 0.037, -0.187, 0.078, 0.027, 0.033, 0.024, wear('#bd6c77', 'petal'));
    }
  }
  // What the walk needs to know: a long skirt allows only short steps, a short one a little less
  // than trousers; and the hand that holds a cane or a net does not swing with the stride.
  g.userData.manner = kid
    ? 'kid'
    : is('agatha', 'fuji', 'blaine', 'oak', 'gentleman')
      ? 'elder'
      : 'plain';
  if (red) g.userData.sewnFieldKit = true;
  g.userData.stride = is('erika', 'agatha', 'channeler', 'mom') ? 0.42 : skirt ? 0.8 : 1;
  g.userData.carry = carry;
  g.userData.drape = coat || is('erika', 'agatha', 'channeler', 'mom') ? 1 : skirt ? 0.7 : 0;
  g.userData.stance = { ...B.stance, head: (headA / DEG) * 0.35 };
  // The neutral skeleton, which the animation measures and turns, is kept. Then the person is
  // stood naturally: that is the pose the model rests in.
  const rig = rigOf(g);
  g.userData.skeleton = Object.fromEntries(rig.map((e) => [e[1], e.slice(2)]));
  rig.rig = humanRig(rig);
  poseHuman(rig, standing(rig.rig));
  return { h: B.h, gait: 'human' };
}
