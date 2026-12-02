// Carvings, not live actors. Their silhouette, relief cuts and material should still identify
// them when moonlit, or when the camera sees the back instead of the inscription.
import { PI, TAU, lit, mix } from './kit.js';
import { dye } from './shell.js';
import { loft } from './sculpt.js';
import { etch } from './inscription.js';
import { placeName, speciesName, term } from '../locales/names/index.js';
import { copy } from '../locales/world/index.js';

const works = {
  pewter: ['BASALT', '#817d74', '#9c9788', '#575953', 'granite'],
  cerulean: ['LIMESTONE', '#b7c1b7', '#e2e1cb', '#7e938e', 'granite'],
  vermilion: ['FOUNDRY', '#797971', '#a39170', '#4c5756', 'cast'],
  celadon: ['VERDIGRIS', '#557769', '#9a997a', '#474f49', 'cast'],
  fuchsia: ['IRONWOOD', '#695b50', '#9b8163', '#49403c', 'endgrain'],
  saffron: ['BASALT', '#777386', '#ada5a9', '#474652', 'granite'],
  cinnabar: ['TUFF', '#986d58', '#bc9e80', '#614d45', 'granite'],
  viridian: ['SERPENTINE', '#747e6a', '#a6ac8e', '#495744', 'granite'],
};
// The town of a gym as its place ID in src/locales/names: the plate shows that name in capitals.
const PLACE = {
  pewter: 'Pewter',
  cerulean: 'Cerulean',
  vermilion: 'Vermilion',
  celadon: 'Celadon',
  fuchsia: 'Fuchsia',
  saffron: 'Saffron',
  cinnabar: 'Cinnabar',
  viridian: 'Viridian',
};
const caps = (text) => text.toUpperCase();
const ramp = (a, b, t) => {
  t = Math.min(1, Math.max(0, t));
  return mix(a, b, t * t * (3 - 2 * t));
};
const path = (r, col, pts, rad, side = 7) =>
  r.pipe(col, pts, rad, { seg: side, steps: Math.max(5, pts.length * 2) });
function drill(r, colour) {
  const root = [0, 0.81, 0.283],
    tip = [0, 0.981, 0.43];
  loft(
    r,
    colour,
    [
      [...root, 0.07, 0.062],
      [0, 0.833, 0.305, 0.064, 0.053],
      [0, 0.894, 0.357, 0.04, 0.034],
      [0, 0.947, 0.403, 0.019, 0.016],
      [...tip, 0.001, 0.001],
    ],
    { sides: 16 },
  );
  const pts = [];
  for (let i = 0; i <= 35; i++) {
    const t = i / 36,
      a = 0.2 + t * PI * 4.9,
      rad = 0.065 * (1 - t) ** 0.85;
    pts.push([
      Math.cos(a) * rad,
      0.81 + 0.171 * t + Math.sin(a) * rad * 0.65,
      0.283 + 0.147 * t - Math.sin(a) * rad * 0.77,
    ]);
  }
  path(r, lit(colour, 0.77), pts, 0.0046, 5);
}
function socket(r, x, y, z, side, edge, pale, dark) {
  r.at(x, y, z, side * 0.83, () => {
    // The lower lid and overhanging brow are relieved out of the head. No white sticker.
    loft(
      r,
      dark,
      [
        [-0.055, 0, 0, 0.003, 0.002],
        [-0.028, 0.012, 0.004, 0.022, 0.01],
        [0.007, 0.014, 0.01, 0.028, 0.014],
        [0.037, 0.007, 0.004, 0.016, 0.008],
        [0.052, 0, 0, 0.001, 0.001],
      ],
      { right: [0, 1, 0], sides: 10 },
    );
    r.ball(pale, 0, 0.009, 0.012, 0.032, 0.017, 0.012, { seg: 12, rings: 5 });
    r.ball(dark, 0.005, 0.009, 0.021, 0.012, 0.012, 0.006, { seg: 9, rings: 4 });
    loft(
      r,
      edge,
      [
        [-0.067, 0.018, 0, 0.006, 0.008],
        [-0.033, 0.039, 0.009, 0.023, 0.018],
        [0.016, 0.035, 0.017, 0.024, 0.022],
        [0.063, 0.019, 0.003, 0.008, 0.01],
      ],
      { sides: 10, right: [0, 1, 0] },
    );
    path(
      r,
      edge,
      [
        [-0.047, -0.005, 0.006],
        [-0.019, -0.012, 0.014],
        [0.024, -0.008, 0.016],
        [0.044, -0.001, 0.009],
      ],
      0.006,
    );
  });
}
export function ward(r, x, z, o = {}) {
  const town = o.works || r.address?.town || 'pewter',
    recipe = works[town] || works.pewter,
    museumSwitch = r.address?.kind === 'mansion',
    mat = museumSwitch || recipe[4] === 'granite' ? 'hewn' : recipe[4],
    body = dye(mat, museumSwitch ? '#746a60' : recipe[1]),
    light = dye(mat, museumSwitch ? '#9a8871' : recipe[2]),
    stone = dye('granite', museumSwitch ? '#534943' : recipe[3]),
    dark = dye('granite', '#3a3835'),
    brass = dye('brass', '#b39763'),
    label = museumSwitch
      ? copy('guardians.researchWing')
      : works[town]
        ? caps(placeName(PLACE[town]))
        : copy('guardians.kantoLeague', { kanto: caps(term('kanto')), league: caps(term('league')) });
  r.at(x, 0, z, o.ry || 0, () => {
    // Creased foot, chamfered die, and two projecting courses. The plate stands clear of the
    // die on four countersunk pins. Cast foundry pieces have an additional metal shoe.
    const pedestal = (w, h, y, c, bevel) =>
      r.slab(c, 0, y, 0, w, h, w, { cr: w * 0.078, r: bevel, seg: 3 });
    pedestal(0.8, 0.066, 0.006, stone, 0.009);
    pedestal(0.752, 0.066, 0.069, stone, 0.013);
    pedestal(0.665, 0.325, 0.132, stone, 0.015);
    pedestal(0.715, 0.039, 0.455, mat === 'cast' ? brass : body, 0.007);
    pedestal(0.761, 0.071, 0.491, body, 0.012);
    r.box(brass, 0, 0.21, 0.334, 0.48, 0.171, 0.018, { r: 0.007 });
    r.panel(dye('enamel', '#484643'), 0, 0.296, 0.445, 0.143, 0.344);
    etch(r, label, 0, 0.307, 0.345, 0.039, brass);
    etch(
      r,
      museumSwitch
        ? copy('guardians.property')
        : copy('guardians.leagueGym', { league: caps(term('league')), gym: caps(term('gym')) }),
      0,
      0.252,
      0.345,
      0.022,
      brass,
    );
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        r.cyl(brass, s * 0.22, 0.295 + t * 0.066, 0.345, 0.008, 0.003, {
          rx: PI / 2,
          seg: 8,
          b: 0,
        });
    r.at(0, 0.553, 0, x < 0 ? 0.22 : -0.22, () => {
      // Continuous mass from pelvis up over the shoulders, pale segmented armour on its ventral side.
      loft(
        r,
        body,
        [
          [0, 0.113, -0.044, 0.125, 0.119],
          [0, 0.203, -0.054, 0.184, 0.17],
          [0, 0.318, -0.057, 0.228, 0.196],
          [0, 0.443, -0.056, 0.213, 0.174],
          [0, 0.541, -0.049, 0.204, 0.157],
          [0, 0.616, -0.033, 0.175, 0.126],
          [0, 0.686, 0.002, 0.107, 0.099],
        ],
        {
          sides: 18,
          square: 2.35,
          right: [1, 0, 0],
          tint: (t, c, s) => ramp(body, light, (-s - 0.48) * 2.2 * (1 - 0.5 * t)),
        },
      );
      for (let i = 0; i < 4; i++) {
        const y = 0.22 + i * 0.078,
          rw = [0.15, 0.175, 0.168, 0.146][i],
          front = [0.119, 0.136, 0.132, 0.11][i];
        path(
          r,
          lit(light, 0.67),
          [
            [-rw, y + 0.015, front * 0.48],
            [-rw * 0.56, y - 0.002, front * 0.92],
            [0, y - 0.014, front + 0.008],
            [rw * 0.57, y - 0.002, front * 0.91],
            [rw, y + 0.015, front * 0.48],
          ],
          0.009,
          6,
        );
      }
      // Haunches, planted feet, hooked articulated forelimbs. The open space between fist
      // and belly carries the pose at the room camera's distance.
      for (const s of [-1, 1]) {
        loft(
          r,
          body,
          [
            [s * 0.141, 0.032, 0.025, 0.103, 0.119],
            [s * 0.17, 0.087, 0.016, 0.114, 0.12],
            [s * 0.192, 0.158, -0.041, 0.118, 0.128],
            [s * 0.181, 0.258, -0.092, 0.114, 0.139],
            [s * 0.139, 0.354, -0.088, 0.083, 0.103],
          ],
          { sides: 12, square: 2.35 },
        );
        loft(
          r,
          body,
          [
            [s * 0.172, 0.06, -0.11, 0.069, 0.051],
            [s * 0.178, 0.071, -0.033, 0.099, 0.062],
            [s * 0.18, 0.054, 0.072, 0.106, 0.047],
            [s * 0.18, 0.038, 0.125, 0.078, 0.026],
          ],
          { sides: 10 },
        );
        for (let j = -1; j <= 1; j++) {
          const xx = s * 0.18 + j * 0.047;
          loft(
            r,
            light,
            [
              [xx, 0.047, 0.096, 0.027, 0.028],
              [xx + j * 0.006, 0.038, 0.149, 0.026, 0.019],
              [xx + j * 0.011, 0.017, 0.199 - 0.012 * Math.abs(j), 0.003, 0.003],
            ],
            { sides: 8 },
          );
        }
        loft(
          r,
          body,
          [
            [s * 0.137, 0.544, -0.046, 0.081, 0.086],
            [s * 0.213, 0.539, -0.059, 0.103, 0.095],
            [s * 0.272, 0.467, -0.034, 0.084, 0.076],
            [s * 0.296, 0.4, 0.018, 0.062, 0.058],
            [s * 0.283, 0.385, 0.083, 0.074, 0.079],
            [s * 0.27, 0.352, 0.14, 0.071, 0.067],
            [s * 0.259, 0.316, 0.149, 0.05, 0.042],
          ],
          { right: [0, 0, 1], transport: true, sides: 12, square: 2.45 },
        );
        for (let j = 0; j < 3; j++) {
          const xx = s * (0.229 + j * 0.031);
          loft(
            r,
            light,
            [
              [xx, 0.351, 0.152, 0.017, 0.015],
              [xx, 0.313, 0.181, 0.016, 0.012],
              [xx - s * 0.003, 0.293, 0.188, 0.003, 0.003],
            ],
            { right: [1, 0, 0], sides: 7 },
          );
        }
        // Shoulder scutes with a shingled leading edge.
        loft(
          r,
          lit(body, 1.08),
          [
            [s * 0.127, 0.57, -0.083, 0.032, 0.04],
            [s * 0.177, 0.594, -0.1, 0.083, 0.065],
            [s * 0.251, 0.558, -0.084, 0.076, 0.045],
            [s * 0.289, 0.523, -0.09, 0.02, 0.019],
          ],
          { right: [0, 0, 1], sides: 10 },
        );
      }
      loft(
        r,
        body,
        [
          [0, 0.241, -0.119, 0.13, 0.117],
          [0.018, 0.205, -0.199, 0.111, 0.098],
          [0.035, 0.135, -0.294, 0.082, 0.071],
          [0.065, 0.103, -0.364, 0.06, 0.042],
          [0.117, 0.139, -0.411, 0.036, 0.026],
          [0.143, 0.175, -0.447, 0.004, 0.005],
        ],
        { sides: 12, transport: true },
      );
      for (const [y, zz, sz] of [
        [0.6, -0.135, 0.114],
        [0.489, -0.203, 0.101],
        [0.365, -0.244, 0.09],
        [0.253, -0.241, 0.065],
        [0.158, -0.304, 0.047],
      ])
        loft(
          r,
          lit(body, 0.84),
          [
            [0, y, zz, 0.04, 0.045],
            [0, y + 0.018, zz - 0.03, 0.051, 0.044],
            [0, y + sz, zz - sz * 0.76, 0.007, 0.005],
          ],
          { sides: 8 },
        );
      // A single broad wedge of skull, a separate lower jaw and two cheek flanges. The paired
      // ear pinnae stand behind the head instead of turning the forehead into a second nose.
      loft(
        r,
        body,
        [
          [0, 0.731, -0.14, 0.091, 0.087],
          [0, 0.76, -0.083, 0.155, 0.133],
          [0, 0.775, 0.005, 0.181, 0.145],
          [0, 0.773, 0.104, 0.174, 0.119],
          [0, 0.764, 0.196, 0.122, 0.082],
          [0, 0.755, 0.271, 0.105, 0.063],
          [0, 0.755, 0.314, 0.071, 0.049],
        ],
        { sides: 18, square: 2.36 },
      );
      loft(
        r,
        lit(body, 0.88),
        [
          [0, 0.67, 0.007, 0.091, 0.068],
          [0, 0.681, 0.099, 0.129, 0.067],
          [0, 0.682, 0.194, 0.097, 0.046],
          [0, 0.694, 0.278, 0.076, 0.029],
          [0, 0.71, 0.302, 0.045, 0.016],
        ],
        { sides: 12, square: 2.6 },
      );
      for (const s of [-1, 1]) {
        loft(
          r,
          body,
          [
            [s * 0.121, 0.817, -0.062, 0.071, 0.048],
            [s * 0.16, 0.874, -0.085, 0.054, 0.035],
            [s * 0.193, 0.938, -0.105, 0.035, 0.02],
            [s * 0.209, 0.99, -0.134, 0.003, 0.003],
          ],
          { sides: 9, right: [0, 0, 1] },
        );
        loft(
          r,
          lit(body, 0.76),
          [
            [s * 0.167, 0.734, 0.06, 0.061, 0.04],
            [s * 0.195, 0.718, 0.028, 0.063, 0.043],
            [s * 0.218, 0.687, -0.018, 0.041, 0.023],
            [s * 0.234, 0.649, -0.042, 0.003, 0.004],
          ],
          { sides: 8, right: [0, 1, 0] },
        );
        socket(r, s * 0.151, 0.793, 0.148, s, lit(body, 0.9), light, dark);
        // Inset nostrils sit on the flat end of the muzzle, never outside its silhouette.
        r.wall(
          lit(body, 0.48),
          Array.from({ length: 10 }, (_, i) => [
            s * 0.034 + 0.011 * Math.cos((i * TAU) / 10),
            0.765 + 0.0058 * Math.sin((i * TAU) / 10),
          ]),
          0.31435,
        );
        path(
          r,
          lit(body, 0.55),
          [
            [s * 0.112, 0.712, 0.163],
            [s * 0.105, 0.715, 0.223],
            [s * 0.081, 0.719, 0.274],
            [s * 0.045, 0.722, 0.31],
          ],
          0.0052,
          5,
        );
      }
      drill(r, light);
    });
    r.shadow(0, 0, 0.8, 0.8, { a: 0.32, soft: 0.18 });
    r.solid(0, 0, 0.78, 0.78);
  });
}

// A continuous carved spine from tail tip, through the coil, to a tapered muzzle; the pale
// vein is in the same stone geometry. Small wing feathers are lenticular, not round sticks.
export function serpent(r, x, z, yaw) {
  const blue = dye('lapis', '#426b82'),
    milk = dye('marble', '#d3d0bb'),
    gilt = dye('brass', '#a88d54'),
    onyx = dye('crystal', '#353c41'),
    jet = dye('granite', '#41484d');
  r.at(x, 0, z, yaw, () => {
    for (const [y, h, w, col] of [
      [0.008, 0.088, 1.2, jet],
      [0.095, 0.065, 1.12, milk],
      [0.158, 0.398, 0.98, jet],
      [0.553, 0.05, 1.04, gilt],
      [0.598, 0.109, 1.14, jet],
    ])
      r.slab(col, 0, y, 0, w, h, w, { cr: 0.065, r: 0.012 });
    r.box(gilt, 0, 0.255, 0.49, 0.575, 0.18, 0.024, { r: 0.006 });
    etch(r, caps(speciesName('Dragonair')), 0, 0.332, 0.504, 0.052, jet);
    etch(r, copy('guardians.dragonairPlate', { place: caps(placeName('Indigo')) }), 0, 0.28, 0.504, 0.028, jet);
    const rows = [
      [0.42, 0.765, -0.3, 0.012, 0.014],
      [0.43, 0.77, -0.19, 0.038, 0.035],
      [0.405, 0.774, -0.055, 0.052, 0.057],
      [0.36, 0.782, 0.104, 0.078, 0.082],
      [0.225, 0.786, 0.263, 0.108, 0.095],
      [0.025, 0.792, 0.33, 0.135, 0.105],
      [-0.194, 0.814, 0.291, 0.148, 0.108],
      [-0.335, 0.846, 0.15, 0.154, 0.126],
      [-0.39, 0.876, -0.043, 0.159, 0.132],
      [-0.32, 0.917, -0.225, 0.171, 0.143],
      [-0.131, 0.965, -0.3, 0.173, 0.145],
      [0.06, 1.032, -0.261, 0.177, 0.149],
      [0.208, 1.145, -0.139, 0.174, 0.142],
      [0.236, 1.31, 0.012, 0.164, 0.142],
      [0.184, 1.5, 0.096, 0.156, 0.133],
      [0.063, 1.69, 0.13, 0.146, 0.128],
      [-0.064, 1.88, 0.102, 0.13, 0.116],
      [-0.117, 2.04, 0.085, 0.114, 0.107],
      [-0.1, 2.19, 0.112, 0.103, 0.099],
      [-0.035, 2.34, 0.184, 0.102, 0.091],
      [0.022, 2.442, 0.277, 0.112, 0.1],
      [0.036, 2.508, 0.304, 0.126, 0.109],
      [0.04, 2.539, 0.359, 0.146, 0.126],
      [0.042, 2.541, 0.406, 0.153, 0.116],
      [0.039, 2.518, 0.467, 0.141, 0.101],
      [0.036, 2.491, 0.526, 0.111, 0.079],
      [0.032, 2.478, 0.579, 0.083, 0.055],
      [0.029, 2.475, 0.627, 0.054, 0.039],
      [0.029, 2.477, 0.642, 0.034, 0.027],
    ];
    // Keep the belly toward the aisle on the upright neck. For the coil use a darker lapis base.
    loft(r, blue, rows, {
      sides: 24,
      right: [1, 0, 0],
      transport: false,
      tint: (t, cs, sn, q, rad) => {
        const chin = q[1] > 2.3 ? Math.max(0, Math.min(1, (q[2] - 0.205) / 0.175)) : 0;
        const belly = (rad[2] * (1 - chin) - rad[1] * chin - 0.32) * 2.9;
        return ramp(blue, milk, q[1] > 1.13 ? belly : 0.12 * Math.max(0, rad[2]));
      },
    });
    const left = (s) => {
      r.at(s * 0.138 + 0.04, 2.558, 0.425, s * 1.2, () => {
        r.ball(dye('brass', '#92968a'), 0, 0, -0.003, 0.039, 0.054, 0.015, {
          seg: 14,
          rings: 7,
          rz: -s * 0.2,
        });
        r.ball(onyx, 0, 0, 0.006, 0.033, 0.047, 0.014, { seg: 14, rings: 7, rz: -s * 0.2 });
        path(
          r,
          blue,
          [
            [-0.034, 0.018, 0.01],
            [-0.012, 0.057, 0.009],
            [0.017, 0.057, 0.006],
            [0.036, 0.026, 0.003],
          ],
          0.007,
          6,
        );
      });
      r.ball(onyx, 0.029 + s * 0.043, 2.493, 0.623, 0.009, 0.006, 0.008, { seg: 8, rings: 5 });
      path(
        r,
        lit(blue, 0.48),
        [
          [0.033 + s * 0.113, 2.467, 0.5],
          [0.03 + s * 0.084, 2.451, 0.564],
          [0.029 + s * 0.047, 2.458, 0.621],
        ],
        0.0045,
        6,
      );
      const root = [0.04 + s * 0.105, 2.54, 0.337];
      for (let k = 0; k < 5; k++) {
        const tip = [0.04 + s * (0.29 + 0.034 * k), 2.83 - 0.073 * k, 0.255 - 0.044 * k];
        loft(
          r,
          milk,
          [
            [...root, 0.02, 0.018],
            [0.04 + s * (0.191 + k * 0.006), 2.615 - k * 0.016, 0.298 - k * 0.013, 0.061, 0.021],
            [
              (root[0] + tip[0] * 2) / 3,
              (root[1] + 2 * tip[1]) / 3,
              (root[2] + 2 * tip[2]) / 3,
              0.045,
              0.013,
            ],
            [...tip, 0.002, 0.002],
          ],
          { right: [0, 1, 0], sides: 10, transport: true },
        );
      }
    };
    left(-1);
    left(1);
    loft(
      r,
      milk,
      [
        [0.038, 2.609, 0.447, 0.043, 0.038],
        [0.036, 2.669, 0.44, 0.032, 0.028],
        [0.032, 2.797, 0.409, 0.003, 0.003],
      ],
      { sides: 14 },
    );
    for (const [xx, yy, zz, sz] of [
      [-0.075, 2.195, 0.209, 0.094],
      [0.425, 0.789, -0.126, 0.064],
      [0.423, 0.789, -0.247, 0.042],
    ]) {
      r.ball(dye('brass', '#7c796d'), xx, yy, zz - 0.01, sz * 1.11, sz * 1.06, sz * 0.77, {
        seg: 14,
        rings: 7,
      });
      r.ball(dye('crystal', '#4e9ca9'), xx, yy, zz + 0.012, sz, sz, sz * 0.81, {
        seg: 20,
        rings: 10,
      });
    }
    r.shadow(0, 0, 1.2, 1.2, { a: 0.32 });
    r.solid(0, 0, 1.2, 1.2);
  });
}
