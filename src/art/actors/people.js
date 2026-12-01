import {
  sides,
  PI,
  TAU,
  ink,
  cream,
  ivory,
  O,
  S,
  ease,
  ell,
  pear,
  rock,
  sculpt,
  skull,
  muzzle,
  tube,
  pipe,
  loft,
  stem,
  fang,
  leaf,
  line,
  trace,
  cut,
  patch,
  mark,
  hood,
  eye,
  eyes,
  keenEye,
  slitEye,
  nose,
  smile,
  foot,
  legs4,
  biped,
  arm,
  joint,
  frame,
  surf,
  torus,
  paintedSpine,
  fringe,
  blade,
  tuft,
  beak,
  perch,
  shell,
  whiskers,
  bolt,
  trunk,
  swirl,
  lumpy,
  warp,
} from './kit.js';
import { DEG, clamp, mix, smooth, rigOf, humanRig, poseHuman, standing } from './human.js';
const roles = {
  // hair, outerwear, undershirt, trousers, shoes, hairstyle
  red: ['#473d3e', '#be5044', '#33394b', '#627f9b', '#a9483d', 'cap'],
  blue: ['#a76b40', '#4a4357', '#414156', '#937e9c', '#755746', 'spikes'],
  oak: ['#a8a499', '#e9e5d6', '#987a62', '#857969', '#6d584b', 'prof'],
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
  pokemart: 'clerk',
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
  pokemaniac: 'psychic',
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
    head: 1.28,
    hands: 0.9,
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
    head: 1.26,
    hands: 0.82,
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
    red: young,
    blue: { ...young, h: 1.68 },
    misty: { ...young, taper: 0.03, hips: 0.03 },
    lass: { ...child, h: 1.45 },
    youngster: { ...child, legS: 1.135, torS: 1.065, h: 1.46 },
    bugcatcher: { ...child, legS: 1.09, torS: 1.024, h: 1.41 },
    oak: { tall: 1.06, h: 1.75, belly: 0.016, stance: { lean: 1.5 } },
    mom: { h: 1.65 },
    brock: { tall: 1.03, h: 1.75 },
    // a towering soldier: long in the leg and trunk, very broad, thick in the neck and arm
    surge: {
      tall: 1.2,
      h: 1.96,
      head: 1.04,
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
    blaine: { tall: 0.99, h: 1.64, stoop: 0.1, stance: { knees: 0.009, elbow: 15 } },
    giovanni: { tall: 1.1, h: 1.82, wide: 1.08, sh: 0.176, arms: 1.1, legs: 1.06, neck: 1.1 },
    lorelei: { tall: 1.04, h: 1.72 },
    // heavily muscled: the widest shoulders on a narrow waist, arms half as thick again
    bruno: {
      tall: 1.16,
      h: 1.92,
      head: 1.03,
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
    c,
    18,
  );
function emblemR(g, x, y, z, k, col) {
  const f = frame(g, x, y, z, 0, 0, -0.025, k, k, k);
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
    '#5b5157',
  );
}
function cap(h, type, c) {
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
  const o = [0, 0.081, -0.008],
    r = [0.216, 0.191, 0.19];
  hood(h, o, r, -0.06, color);
  ell(h, 0, 0.07, 0.024, 0.217, 0.034, 0.194, red ? '#a84b40' : color);
  if (type === 'sailor') {
    ell(h, 0, 0.125, -0.012, 0.228, 0.115, 0.199, color);
    return;
  }
  const f = frame(h, 0, 0.071, 0.154, -0.04);
  ell(f, 0, -0.006, 0.065, 0.183, 0.018, 0.123, red ? '#984a43' : '#504a50');
  ell(f, 0, 0.006, 0.063, 0.185, 0.019, 0.126, color);
  if (red) {
    patch(h, o, r, 0, 0.48, 0.96, 0.64, '#f3ead6', 0, null, 0.003);
    const e = surf(h, o, r, 0, 0.365, 0.007);
    cut(
      e,
      [
        [-0.041, -0.026],
        [-0.014, 0.038],
        [0.047, 0.041],
        [0.04, 0.019],
        [0.004, 0.016],
        [-0.018, -0.024],
      ],
      0,
      0.004,
      '#548876',
      0.0015,
    );
    for (const s of sides)
      line(
        h,
        [
          [s * 0.068, 0.247, 0.047],
          [s * 0.15, 0.2, 0.093],
          [s * 0.18, 0.145, 0.102],
        ],
        0.0029,
        '#aa5246',
      );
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
      '#e0c079',
    );
  }
  ell(h, 0, 0.274, -0.01, 0.023, 0.01, 0.023, color, 0, 0, 0, 0);
}
// Tufts of hair that stand out from the scalp all round the crown. They are cones, not a cut-out,
// so the hair reads from the side and from behind as well as from the front.
function tufts(
  h,
  r,
  hair,
  {
    len = 0.13,
    base = 0.055,
    rows = [
      [0.28, 8],
      [0.72, 8],
      [1.15, 5],
    ],
    sweep = 0,
    lift = 0.55,
    skip = 1.05,
  } = {},
) {
  const o = [0, 0.008, -0.007],
    R = [r[0] * 1.03, r[1] * 1.03, r[2] * 1.04];
  rows.forEach(([lat, n], k) => {
    for (let i = 0; i < n; i++) {
      const lon = -PI + (TAU * (i + (k % 2) * 0.5)) / n;
      // the face stays clear
      if (lat < 0.62 && Math.abs(lon) < skip) continue;
      const d = [Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)],
        a = d.map((v, e) => o[e] + R[e] * v * 0.9),
        L = len * (0.82 + ((i * 7 + k * 3) % 5) * 0.09);
      fang(
        h,
        a,
        [a[0] + d[0] * L * 0.8, a[1] + (d[1] * 0.8 + lift) * L, a[2] + (d[2] * 0.8 - sweep) * L],
        base,
        hair,
      );
    }
  });
  fang(
    h,
    [0, o[1] + R[1] * 0.85, o[2]],
    [0, o[1] + R[1] * 0.85 + len * 1.1, o[2] - sweep * len],
    base * 1.1,
    hair,
  );
}
function haircut(h, style, hair, r, role) {
  const bald = style === 'bald',
    thin = style === 'elder',
    capOn = [
      'cap',
      'yellowcap',
      'rocket',
      'officer',
      'safari',
      'straw',
      'sailor',
      'bowler',
    ].includes(style);
  const min = (a) => {
    const front = Math.cos(a);
    return bald
      ? -0.39 + 0.9 * Math.max(0, front) + 0.84 * Math.max(0, front + 0.05)
      : (capOn ? -0.13 : 0.01) +
          0.44 * Math.max(0, front) -
          0.91 * Math.max(0, -front) -
          0.22 * Math.sin(a) ** 2 +
          (style === 'bob' || style === 'long' || style === 'nurse' ? -0.11 : 0);
  };
  hood(h, [0, 0.008, -0.007], [r[0] * 1.055, r[1] * 1.052, r[2] * 1.064], min, hair);
  if (!bald) {
    for (const s of sides)
      leaf(
        h,
        [s * 0.158, 0.089, 0.018],
        [s * 0.183, -0.069 - (style === 'bob' ? 0.041 : 0), 0.04],
        0.041,
        0.039,
        hair,
      );
  }
  if (style === 'spikes') {
    // Blue's hair stands up all round, Lance's sweeps back, Brock's is short
    const blue = role === 'blue',
      lance = role === 'lance';
    tufts(h, r, hair, {
      len: blue ? 0.135 : lance ? 0.15 : 0.105,
      base: blue ? 0.062 : lance ? 0.056 : 0.052,
      sweep: lance ? 0.5 : blue ? 0.12 : 0,
      lift: lance ? 0.42 : blue ? 0.5 : 0.62,
    });
    const ff = frame(h, 0, 0, 0.074, -0.14);
    cut(
      ff,
      [
        [-0.147, 0.117],
        [-0.098, 0.187],
        [0.018, 0.201],
        [0.14, 0.15],
        [0.151, 0.075],
        [0.102, 0.092],
        [0.094, 0.05],
        [0.047, 0.113],
        [-0.011, 0.068],
        [-0.009, 0.111],
        [-0.095, 0.075],
        [-0.081, 0.108],
      ],
      0,
      0.041,
      hair,
      0.007,
    );
    for (const s of sides)
      leaf(h, [s * 0.119, 0.112, -0.071], [s * 0.193, 0.028, -0.131], 0.049, 0.034, hair);
  }
  if (style === 'prof') {
    tufts(h, r, hair, {
      len: 0.07,
      base: 0.06,
      rows: [
        [0.45, 7],
        [0.95, 6],
      ],
      sweep: 0.25,
      lift: 0.25,
      skip: 1.3,
    });
    for (const s of sides) {
      leaf(h, [s * 0.089, 0.16, 0.058], [s * 0.177, 0.077, 0.026], 0.041, 0.024, hair);
      const e = surf(h, O, r, s * 0.77, -0.11, 0.003);
      line(
        e,
        [
          [-s * 0.012, 0, 0],
          [s * 0.018, -0.009, 0.001],
          [s * 0.033, -0.018, 0],
        ],
        0.003,
        '#c49b82',
      );
    }
  }
  if (style === 'flat')
    tube(
      h,
      [
        [0, 0.099, -0.019, 0.158, 0.135],
        [0, 0.152, -0.031, 0.173, 0.143],
        [0, 0.204, -0.028, 0.153, 0.128],
        [0, 0.219, -0.026, 0.137, 0.118],
      ],
      hair,
      16,
    );
  if (
    style === 'part' ||
    style === 'bob' ||
    style === 'pony' ||
    style === 'long' ||
    style === 'sweep' ||
    style === 'nurse' ||
    thin
  ) {
    for (let i = -2; i <= 2; i++) {
      const s = i < 0 ? -1 : 1,
        x = i * 0.056;
      leaf(
        h,
        [x * 0.47 + 0.025, 0.167, 0.061],
        [x + 0.017 * s, 0.055 + 0.026 * (2 - Math.abs(i)), 0.162 - 0.012 * i * i],
        0.052,
        0.029,
        hair,
        [s * 0.014, 0.009, 0.022],
      );
    }
  }
  if (style === 'cap' || style === 'rocket' || style === 'yellowcap') {
    for (const s of sides) {
      for (let i = 0; i < 3; i++)
        leaf(
          h,
          [s * 0.144, 0.058 - i * 0.022, -0.062],
          [s * (0.202 + i * 0.01), -0.036 - i * 0.032, -0.09 + i * 0.018],
          0.042,
          0.032,
          hair,
        );
      const f = frame(h, s * 0.107, 0.054, 0.094, -0.12, s * 0.38, -s * 0.05);
      cut(
        f,
        [
          [-s * 0.051, 0.041],
          [s * 0.054, 0.051],
          [s * 0.07, -0.011],
          [s * 0.051, -0.001],
          [s * 0.046, -0.056],
          [s * 0.013, -0.007],
          [-s * 0.022, -0.031],
          [-s * 0.013, 0.004],
        ],
        0,
        0.032,
        hair,
        0.003,
      );
    }
  }
  if (role === 'james') {
    ell(h, 0, -0.027, -0.103, 0.169, 0.172, 0.09, hair, -0.08);
    for (const s of sides) {
      tube(
        h,
        [
          [s * 0.032, 0.179, 0.061, 0.028, 0.021],
          [s * 0.091, 0.15, 0.109, 0.046, 0.032],
          [s * 0.148, 0.102, 0.104, 0.051, 0.037],
          [s * 0.175, 0.018, 0.07, 0.046, 0.034],
          [s * 0.178, -0.074, 0.061, 0.038, 0.026],
          [s * 0.207, -0.133, 0.046, 0.004],
        ],
        hair,
        12,
      );
      leaf(h, [s * 0.156, 0.048, -0.07], [s * 0.201, -0.146, -0.083], 0.049, 0.031, hair);
    }
  }
  if (style === 'long' || style === 'bob' || style === 'elder') {
    const len = style === 'long' ? 0.36 : thin ? 0.135 : 0.167;
    for (const s of sides) {
      leaf(h, [s * 0.151, 0.101, -0.042], [s * 0.208, -len, -0.053], 0.067, 0.059, hair, [
        -s * 0.004,
        0,
        -0.007,
      ]);
    }
    ell(h, 0, -len * 0.33, -0.105, 0.18, len * 0.98, 0.078, hair, -0.12);
  }
  if (style === 'pony' || style === 'bun' || style === 'top') {
    const s = style === 'pony' ? -1 : 0,
      x = s * 0.141,
      y = style === 'top' ? 0.16 : 0.123;
    if (style === 'bun') ell(h, 0, 0.143, -0.176, 0.116, 0.095, 0.094, hair);
    else {
      const p = joint(h, 'crest', x, y, -0.123);
      ell(p, 0, 0, 0, 0.057, 0.051, 0.043, style === 'pony' ? '#6c9090' : '#705c60');
      tube(
        p,
        [
          [0, 0, 0, 0.043],
          [s * 0.089, 0.053, -0.037, 0.072],
          [s * 0.165, 0.054, -0.055, 0.063],
          [s * 0.21, -0.018, -0.068, 0.044],
          [s * 0.224, -0.091, -0.066, 0.004],
        ].map((q) =>
          style === 'top' ? [q[0], q[1] - 0.03, q[2] - Math.abs(q[1]) * 0.8, q[3]] : q,
        ),
        hair,
        12,
      );
    }
  }
  if (style === 'sweep') {
    const p = joint(h, 'crest', 0, 0.06, -0.118);
    tube(
      p,
      [
        [0, 0.07, 0, 0.133, 0.083],
        [0.083, 0.113, -0.087, 0.132, 0.09],
        [0.222, 0.081, -0.191, 0.107, 0.081],
        [0.332, -0.02, -0.23, 0.082, 0.059],
        [0.392, -0.167, -0.241, 0.062, 0.048],
        [0.41, -0.284, -0.211, 0.035, 0.028],
        [0.375, -0.389, -0.174, 0.002],
      ],
      hair,
      14,
    );
  }
  if (style === 'slick') {
    // combed-back strands that lie on the hair
    const on = (x, z) => [
      x,
      0.011 +
        r[1] *
          1.052 *
          Math.sqrt(
            Math.max(0.05, 1 - (x / (r[0] * 1.055)) ** 2 - ((z + 0.007) / (r[2] * 1.064)) ** 2),
          ),
      z,
    ];
    for (let i = -2; i <= 2; i++)
      line(
        h,
        [0.12, 0.08, 0.04, -0.005, -0.051].map((z, k) =>
          on(i * (0.043 + 0.006 * Math.min(k, 2)), z),
        ),
        0.004,
        '#756354',
      );
  }
  if (['cap', 'rocket', 'yellowcap', 'officer', 'sailor'].includes(style)) cap(h, style, hair);
  if (style === 'safari' || style === 'straw' || style === 'bowler') {
    const c = style === 'bowler' ? '#85715e' : style === 'safari' ? '#b3a071' : '#dac38b';
    ell(h, 0, 0.081, 0, 0.261, 0.023, 0.241, c, -0.02);
    hood(h, [0, 0.081, -0.01], [0.192, 0.126, 0.179], -0.03, c);
    ell(h, 0, 0.104, -0.007, 0.193, 0.022, 0.18, style === 'bowler' ? '#665a53' : '#96825c');
  }
  if (style === 'nurse') {
    for (const s of sides) {
      ell(h, s * 0.173, -0.076, -0.139, 0.064, 0.063, 0.062, hair);
      torus(h, s * 0.197, -0.07, -0.091, 0.028, 0.009, '#c28691');
    }
    const f = frame(h, 0, 0.174, 0.055, -0.21);
    cut(
      f,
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
      f,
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
    const f = frame(h, 0, 0.077, 0, -0.01);
    ell(f, 0, 0, 0, 0.207, 0.029, 0.184, '#955a55');
    for (const s of sides)
      leaf(f, [s * 0.035, 0, -0.164], [s * 0.097, -0.156, -0.245], 0.035, 0.015, '#955a55');
  }
}
function straps(g, bag, red) {
  for (const s of sides) {
    tube(
      g,
      [
        [s * 0.112, 1.041, -0.098, 0.026, 0.014],
        [s * 0.149, 1.055, -0.042, 0.029, 0.022],
        [s * 0.151, 1.04, 0.041, 0.03, 0.019],
        [s * 0.13, 0.983, 0.106, 0.031, 0.019],
        [s * 0.138, 0.857, 0.117, 0.026, 0.015],
        [s * 0.153, 0.746, 0.07, 0.026, 0.015],
      ],
      bag,
      9,
    );
  }
  const f = frame(g, 0, 0.87, -0.136, -0.04);
  ell(f, 0, -0.019, -0.042, 0.164, 0.188, 0.089, bag);
  ell(f, 0, -0.061, -0.107, 0.131, 0.092, 0.042, red ? '#c49457' : '#97835d');
  ell(f, 0, 0.044, -0.101, 0.159, 0.098, 0.048, red ? '#dbb577' : '#b0a172');
  line(
    f,
    [
      [-0.119, 0.005, -0.132],
      [-0.061, -0.012, -0.149],
      [0, -0.018, -0.154],
      [0.067, -0.011, -0.147],
      [0.121, 0.005, -0.13],
    ],
    0.007,
    '#866c50',
  );
  for (const s of sides) {
    ell(f, s * 0.087, -0.016, -0.148, 0.016, 0.035, 0.009, '#94724e');
    ell(f, s * 0.087, -0.014, -0.158, 0.012, 0.014, 0.006, '#dac19a', 0, 0, 0, 0);
  }
}
export function buildPerson(g, key) {
  const rkey = personKey(key),
    [hair, outer, shirt, pants, shoe, style] = roles[rkey],
    is = (...ss) => ss.includes(rkey),
    red = rkey === 'red',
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
      'mom',
    ),
    kid = is('red', 'youngster', 'bugcatcher', 'lass', 'misty', 'blue'),
    B = buildOf(rkey, female),
    brown = is('brock', 'surge', 'bruno', 'hiker', 'fisher', 'sailor', 'swimmer', 'blackbelt'),
    skin = brown
      ? '#c69570'
      : is('agatha', 'fuji', 'blaine')
        ? '#d9b69b'
        : female
          ? '#ebc2a4'
          : '#e6bd9c',
    sh = B.sh,
    wa = B.wa,
    rr = [kid ? 0.176 : 0.166, kid ? 0.194 : 0.184, kid ? 0.157 : 0.148],
    short = is('misty', 'bugcatcher', 'youngster', 'swimmer'),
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
      'channeler',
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
    const front = clamp((z + 0.03) / 0.12, 0, 1);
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
      legC = short || skirt ? skin : pants,
      slim = coat || skirt ? 0.72 : 1,
      ankleC = boot ? shoe : short || skirt ? ivory : legC,
      // a round joint fills the bend; it is drawn in both parts that meet there, and coarsely,
      // because only a sliver of it ever shows
      ball = (f, bx, y, z, r, c) =>
        ell(f, bx, y, z, r / 0.9, (r * B.legs) / legS, r / 0.95, c, 0, 0, 0, 0);
    tube(
      T,
      [
        // (under a coat or a skirt the top of the thigh is drawn slim, so that it stays inside)
        [0, 0.032, 0, 0.088 * slim, 0.093 * slim],
        [s * 0.009, -0.075, 0, 0.091 * slim, 0.09 * slim],
        [s * 0.012, -0.22, 0.003, 0.073, 0.068],
        [s * 0.012, kneeY, 0.002, 0.071, 0.068],
      ],
      legC,
      12,
    );
    ball(T, s * 0.012, kneeY, 0.002, 0.063, legC);
    ball(K, s * 0.012, kneeY, 0.002, 0.063, legC);
    tube(
      K,
      [
        [s * 0.012, kneeY, 0.002, 0.07, 0.067],
        [s * 0.01, -0.305, 0.001, 0.071, 0.069],
        [s * 0.014, -0.45, -0.007, 0.061, 0.062],
        [s * 0.013, -0.514, 0, 0.055, 0.052],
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
    if (short || skirt || boot)
      tube(
        K,
        [
          [s * 0.013, -(boot ? 0.285 : 0.399), -0.003, 0.078, 0.076],
          [s * 0.013, -0.435, -0.006, 0.067, 0.069],
          [s * 0.013, -0.526, 0.003, 0.059, 0.058],
        ],
        boot ? shoe : ivory,
        12,
      );
    ball(K, x, ankleY, -0.002, 0.05, ankleC);
    ball(F, x, ankleY, -0.002, 0.05, ankleC);
    ell(
      F,
      x,
      -0.557,
      0.05,
      0.078,
      0.011,
      0.152,
      is('giovanni', 'gentleman') ? '#504a47' : '#d9d1bd',
    );
    ell(F, x, -0.54, 0.045, 0.076, 0.03, 0.148, shoe, -0.04);
    ell(F, x, -0.529, 0.118, 0.062, 0.019, 0.062, red ? '#f0e5ce' : shoe);
    if (red || kid)
      for (let i = 0; i < 2; i++)
        line(
          F,
          [
            [x - 0.038, -0.521, 0.085 + i * 0.022],
            [x, -0.511, 0.088 + i * 0.02],
            [x + 0.035, -0.52, 0.087 + i * 0.02],
          ],
          0.0055,
          ivory,
        );
    // where the sole meets the ground, seen from the ankle: its drop, and the heel and toe along Z
    foot.userData.sole = [
      (-0.568 - ankleY) * legS,
      (0.05 - 0.152) * LEG[2] - ankle[2],
      (0.05 + 0.152) * LEG[2] - ankle[2],
    ];
  }
  garment(tor, pants, [
    [0.584, wa * 0.91, 0.09],
    [0.644, wa * 1.1, 0.112],
    [0.715, wa * 1.03, 0.108],
  ]);
  garment(tor, shirt, [
    [0.669, wa * 1.02, 0.106],
    [0.765, wa * 1.04, 0.113],
    [0.886, sh * 1.03, 0.13],
    [0.979, sh * 1.1, 0.121],
    [1.024, sh * 0.87, 0.098],
    [1.052, 0.073, 0.071],
  ]);
  stem(tor, [0, 0.993, 0.003], [0, 1.133, 0.008], 0.047 * B.neck, 0.044 * B.neck, skin, 12);
  if (skirt) {
    const long = is('erika', 'agatha', 'channeler', 'mom'),
      len = long ? 0.335 : 0.533;
    garment(tor, is('erika', 'nurse', 'agatha', 'channeler', 'beauty') ? outer : pants, [
      [len, wa * (long ? 1.61 : 1.45), 0.147],
      [len + 0.024, wa * (long ? 1.59 : 1.44), 0.147],
      [0.671, wa * 1.3, 0.126],
      [0.725, wa * 1.18, 0.118],
    ]);
  }
  if (
    coat ||
    red ||
    is('brock', 'giovanni', 'hiker', 'ace', 'gentleman', 'lorelei', 'lance', 'blue')
  ) {
    const length = coat ? 0.49 : is('giovanni', 'gentleman') ? 0.61 : 0.702;
    garment(tor, outer, [
      [length, wa * (coat ? 1.46 : 1.3), 0.126 + (coat ? 0.006 : 0)],
      [0.735, wa * 1.24, 0.126],
      [0.881, sh * 1.055, 0.134],
      [0.979, sh * 1.13, 0.124],
      [1.028, sh * 0.89, 0.102],
      [1.048, 0.079, 0.077],
    ]);
    const f = frame(tor, 0, 0, 0.133);
    cut(
      f,
      [
        [-0.061, 1.037],
        [0.058, 1.037],
        [0.034, 0.944],
        [0.027, 0.764],
        [-0.027, 0.764],
        [-0.039, 0.944],
      ],
      0,
      0.005,
      shirt,
      0.002,
    );
    for (const s of sides) {
      const f2 = frame(tor, 0, 0, 0.122);
      cut(
        f2,
        [
          [s * 0.062, 1.045],
          [s * 0.128, 1.009],
          [s * 0.093, 0.951],
          [s * 0.107, 0.925],
          [s * 0.044, 0.838],
          [s * 0.03, 0.94],
        ],
        0.009,
        0.009,
        coat ? '#f7f0de' : red ? '#e5d6b4' : outer,
        0.003,
      );
      if (coat || red)
        line(
          tor,
          [
            [s * 0.069, 0.769, 0.125],
            [s * 0.124, 0.772, 0.099],
            [s * 0.151, 0.78, 0.082],
          ],
          0.007,
          coat ? '#c3beb3' : '#975141',
        );
    }
  }
  if (!red && !is('giovanni') && !skirt && !coat) {
    garment(tor, is('bruno', 'blackbelt', 'koga') ? '#59535a' : '#736351', [
      [0.694, wa * 1.1, 0.119],
      [0.73, wa * 1.1, 0.121],
    ]);
    ell(tor, 0, 0.712, 0.123, 0.027, 0.018, 0.007, '#c4a773', 0, 0, 0, 0);
  }
  if (uniform) {
    garment(tor, outer, [
      [0.714, wa * 1.06, 0.114],
      [0.775, wa * 1.06, 0.12],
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
      is('erika') ? '#e7cfa3' : '#b9aaa2',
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
          '#e8c6a6',
          0,
          0,
          0,
          0,
        );
      }
    }
  }
  if (is('nurse')) {
    const f = frame(tor, 0, 0, 0.129);
    cut(
      f,
      [
        [-0.069, 0.996],
        [0.069, 0.996],
        [0.052, 0.784],
        [0.095, 0.675],
        [-0.095, 0.675],
        [-0.051, 0.785],
      ],
      0,
      0.008,
      '#f1e7d9',
      0.003,
    );
  }
  if (is('misty'))
    for (const s of sides)
      tube(
        tor,
        [
          [s * 0.083, 0.692, 0.089, 0.013, 0.009],
          [s * 0.108, 0.805, 0.094, 0.014, 0.01],
          [s * 0.1, 0.929, 0.115, 0.013, 0.009],
          [s * 0.113, 1.014, 0.068, 0.013, 0.009],
        ],
        '#ad6552',
        7,
      );
  if (is('bruno')) {
    // a bare chest: the lines of the breast, the ribs' arch and the belly, drawn where the
    // plain trunk's surface is and carried out with it as the chest is swelled
    const dark = '#aa7a5b',
      rows = [
        [0.669, wa * 1.02, 0.106],
        [0.765, wa * 1.04, 0.113],
        [0.886, sh * 1.03, 0.13],
        [0.979, sh * 1.1, 0.121],
        [1.024, sh * 0.87, 0.098],
      ],
      on = (x, y) => {
        let i = 1;
        while (i < rows.length - 1 && y > rows[i][0]) i++;
        const [y0, w0, d0] = rows[i - 1],
          [y1, w1, d1] = rows[i],
          t = clamp((y - y0) / (y1 - y0), 0, 1),
          w = mix(w0, w1, t),
          d = mix(d0, d1, t);
        return [x, y, d * Math.sqrt(Math.max(0.04, 1 - (x / w) ** 2)) + 0.001];
      },
      stroke = (pts, r = 0.0038) =>
        line(
          tor,
          pts.map(([x, y]) => on(x, y)),
          r,
          dark,
        );
    stroke([
      [0, 0.985],
      [0, 0.93],
      [0, 0.872],
    ]);
    for (const s of sides) {
      stroke([
        [s * 0.012, 0.868],
        [s * 0.06, 0.857],
        [s * 0.112, 0.868],
        [s * 0.15, 0.9],
      ]);
      for (const y of [0.822, 0.778, 0.736])
        stroke(
          [
            [s * 0.008, y],
            [s * 0.035, y - 0.004],
            [s * 0.062, y + 0.003],
          ],
          0.003,
        );
    }
    stroke(
      [
        [0, 0.852],
        [0, 0.78],
        [0, 0.71],
      ],
      0.003,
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
        i % 2 ? '#697b5b' : '#a4a079',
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
      '#cbbfaf',
    );
    ell(tor, 0.015, 0.917, 0.14, 0.012, 0.024, 0.006, '#c9cac0');
  }
  if (is('koga', 'lance')) {
    const c = is('koga') ? '#ab6468' : '#9f5363';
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
  if (is('oak', 'blaine', 'giovanni', 'gentleman', 'clerk', 'scientist')) {
    const tie = is('blaine') ? '#a65e55' : is('clerk') ? '#719299' : '#806652';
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
  if (red || is('hiker', 'ace', 'bugcatcher')) straps(tor, red ? '#bd955d' : '#a2946a', red);
  // The head is sculpted with a jaw that narrows to the chin, a nose, lips and ears.
  const hk = B.head,
    hr = [0.09 * hk, 0.113 * hk, 0.1 * hk],
    // it sits on the neck wherever a bent back has carried that, and hangs a little with it
    [headY, headZ, headA] = along(1.133 + ((kid ? 0.07 : 0.045) * hk) / torS, 0.022 / B.deep),
    h = joint(g, 'head', 0, headY * torS + torY, headZ * B.deep),
    lip = female ? '#d9838a' : '#b98274';
  skull(
    h,
    female ? 'face soft' : 'face',
    hr,
    (x, y, z) => {
      const low = ease(-y / 0.95),
        jaw = 1 - (female ? 0.36 : 0.27) * low;
      return [
        x * jaw,
        y,
        z * (1 - 0.1 * low) + (z > 0 ? 0.04 * low * Math.max(0, 1 - Math.abs(x) * 2) : 0),
      ];
    },
    skin,
  );
  for (const s of sides) {
    ell(h, s * hr[0] * 0.98, -0.008, -0.012, 0.012, 0.03, 0.02, skin, 0, 0, s * 0.12);
    ell(h, s * hr[0] * 1.045, -0.008, -0.006, 0.006, 0.018, 0.011, '#c9957d');
    eye(h, O, hr, s, {
      lon: 0.42,
      lat: 0.02,
      w: hr[0] * 0.27,
      h: hr[1] * (female ? 0.17 : rkey === 'brock' ? 0.1 : 0.14),
      style: rkey === 'brock' ? 'slit' : is('giovanni', 'koga') ? 'angry' : 'anime',
      iris: is('misty', 'nurse') ? '#5b958b' : is('james', 'sabrina') ? '#736c90' : '#7a5845',
      angle: is('blue', 'surge', 'koga') ? 0.16 : 0.02,
    });
    const f = surf(h, O, hr, s * 0.44, 0.3, 0.003);
    line(
      f,
      [
        [-s * 0.022, -0.003, 0.001],
        [-s * 0.006, 0.004, 0.004],
        [s * 0.012, 0.004, 0.003],
        [s * 0.026, -0.002, 0],
      ],
      is('brock', 'surge') ? 0.006 : 0.0042,
      hair,
    );
  }
  tube(
    h,
    [
      [0, 0.012, hr[2] * 0.985, 0.006, 0.004],
      [0, -0.014, hr[2] * 1.05, 0.009, 0.008],
      [0, -0.03, hr[2] * 1.075, 0.011, 0.009],
      [0, -0.038, hr[2] * 1.03, 0.012, 0.006],
    ],
    skin,
    8,
  );
  trace(
    h,
    O,
    hr,
    [
      [-0.24, -0.5],
      [-0.1, -0.535],
      [0.1, -0.535],
      [0.24, -0.5],
    ],
    0.0034,
    lip,
  );
  // Hair and hats were cut for a rounder head; they are fitted to this one as a whole.
  const hairRoot = limb(
    joint(h, 'hair', 0, 0, 0),
    (hr[0] / rr[0]) * 1.03,
    (hr[1] / rr[1]) * 1.02,
    (hr[2] / rr[2]) * 1.04,
  );
  haircut(hairRoot, style, hair, rr, rkey);
  if (is('lorelei', 'blaine', 'scientist', 'gentleman', 'agatha')) {
    for (const s of sides) {
      const f = surf(h, O, hr, s * 0.42, 0.02, 0.012);
      torus(f, 0, 0, 0.002, 0.03, 0.0035, '#5f5553', 0, 0, 0, 1, 0.85, 1);
      if (is('blaine')) ell(f, 0, 0, 0, 0.029, 0.024, 0.006, '#4a474c');
    }
    line(
      h,
      [
        [-0.012, 0.004, hr[2] * 1.06],
        [0, 0.01, hr[2] * 1.08],
        [0.012, 0.004, hr[2] * 1.06],
      ],
      0.003,
      '#5f5553',
    );
  }
  if (is('blaine', 'hiker', 'fisher', 'fuji', 'gentleman'))
    for (const s of sides)
      leaf(
        h,
        [s * 0.003, -0.045, hr[2] * 1.02],
        [s * 0.04, -0.058, hr[2] * 0.94],
        0.014,
        0.008,
        is('hiker', 'fisher') ? hair : '#b4aa98',
      );
  if (is('erika')) {
    const f = frame(hairRoot, -0.104, 0.148, 0.098, -0.42, -0.21);
    for (const s of sides) leaf(f, [0, 0, 0], [s * 0.061, 0.032, 0.006], 0.023, 0.013, '#a85c66');
    ell(f, 0, 0.006, 0.009, 0.017, 0.016, 0.012, '#d0aa75');
  }
  // Each arm has a shoulder and an elbow. As with the legs, the joints carry no stretch; the
  // frames do. The top of the arm closes over the joint as half a ball of the arm's own girth,
  // in one surface with the arm: so the arm may turn any way and its top never stands up from
  // the shoulder line.
  const hs = B.hands,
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
      long =
        coat ||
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
        ),
      sc =
        coat ||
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
    tube(
      U,
      [
        ...crown(0.058 + 0.01 * brawny, 0.065 + 0.012 * brawny),
        [0, -0.016, 0, 0.0595 + 0.01 * brawny, 0.064 + 0.012 * brawny],
        // the upper arm of a strong man swells in front
        [s * 0.008, -0.061, -0.002 + 0.008 * brawny, 0.061 + 0.006 * brawny, 0.062 + 0.02 * brawny],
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
    bend(U, 0.046, skin);
    bend(W, 0.046, skin);
    tube(
      W,
      [
        [s * 0.025, elbowY, -0.006, 0.051, 0.052],
        [s * 0.038, -0.206, -0.002, 0.045, 0.047],
        [s * 0.046, -0.269, 0.015, 0.038, 0.04],
      ],
      skin,
      12,
    );
    if (!tank) {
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
    const gl = uniform || is('koga', 'lance'),
      hc = gl ? '#5f5665' : skin;
    if (gl || red)
      stem(
        W,
        [s * 0.045, -0.243, 0.014],
        [s * 0.047, -0.283, 0.021],
        0.046,
        0.042,
        gl ? hc : '#596575',
        10,
      );
    // The hand is built against the arm's stretch, so it keeps a hand's proportions: a flat palm
    // that faces the thigh, four fingers that curl a little, and a thumb to the front. A hand
    // that leans on a cane is closed round its handle.
    const grip = s < 0 && is('agatha', 'gentleman'),
      H = frame(W, s * 0.046, -0.268, 0.017, 0, 0, 0, hs / ARM[0], hs / ARM[1], hs / ARM[2]);
    ell(H, 0, -0.05, 0.004, 0.018, 0.052, 0.041, hc);
    for (let k = 0; k < 4; k++) {
      const z = (k - 1.5) * 0.0185,
        l = k === 0 ? 0.062 : k === 3 ? 0.052 : 0.07;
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
          : [
              [0, -0.082, z + 0.004, 0.0118],
              [-s * 0.003, -0.094 - l * 0.38, z * 1.02 + 0.004, 0.0112],
              [-s * 0.014, -0.094 - l * 0.8, z * 1.02 + 0.004, 0.0102],
              [-s * 0.022, -0.094 - l, z * 1.0 + 0.004, 0.006],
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
            [0, -0.028, 0.034, 0.0145],
            [-s * 0.006, -0.058, 0.054, 0.0135],
            [-s * 0.014, -0.086, 0.06, 0.011],
            [-s * 0.018, -0.1, 0.06, 0.006],
          ],
      hc,
      8,
    );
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
        wood = is('agatha') ? '#8a6a4e' : '#4f4640';
      tube(
        H,
        [
          [top[0], top[1] + 0.004, -0.062, 0.011],
          [top[0], top[1] + 0.006, -0.03, 0.0135],
          [top[0], top[1] + 0.004, 0.03, 0.0135],
          [top[0], top[1] - 0.004, 0.066, 0.0125],
          [top[0], top[1] - 0.024, 0.082, 0.008],
        ],
        is('agatha') ? wood : '#c9c2b4',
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
        '#3f3a38',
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
      stem(W, [s * 0.04, -0.367, 0.041], [s * 0.112, 0.2, -0.072], 0.011, 0.011, '#a48b65');
      const f = frame(
        frame(W, s * 0.127, 0.257, -0.076, 0, 0, 0, 1 / ARM[0], 1 / ARM[1], 1 / ARM[2]),
        0,
        0,
        0,
        0.23,
        0,
        -0.28,
      );
      torus(f, 0, 0, 0, 0.117, 0.009, '#ad926d');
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
          '#d6cfb6',
        );
        line(
          f,
          [
            [-hh, x, 0],
            [0, x * 0.85, -0.048],
            [hh, x, 0],
          ],
          0.0028,
          '#d6cfb6',
        );
      }
    }
    if (s < 0 && is('james')) {
      stem(W, [s * 0.04, -0.356, 0.07], [s * 0.037, -0.203, 0.075], 0.006, 0.006, '#758d71');
      ell(W, s * 0.037, -0.187, 0.078, 0.027, 0.033, 0.024, '#bd6c77');
    }
  }
  // What the walk needs to know: a long skirt allows only short steps, a short one a little less
  // than trousers; and the hand that holds a cane or a net does not swing with the stride.
  g.userData.stride = is('erika', 'agatha', 'channeler', 'mom') ? 0.42 : skirt ? 0.8 : 1;
  g.userData.carry = is('agatha', 'gentleman') ? -1 : is('bugcatcher') ? 1 : 0;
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
