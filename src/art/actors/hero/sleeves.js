// Red's short sleeve travels with his shoulder; the rounded bare elbow seats INSIDE the hem.
// The hand, wristband, grip shapes and throw socket are the original gameplay geometry.
import * as T from 'three';
import { panelGeometry, paint } from '../kit.js';
import { patternShape } from './cloth-load.js';
const sat = (t) => Math.max(0, Math.min(1, t)),
  gauss = (x, w) => Math.exp(-(x * x) / (w * w)),
  tau = Math.PI * 2;
function rings(frame, columns, rows, fn, brush, fold = null) {
  const p = [],
    n = [],
    c = [],
    ix = [],
    v = new T.Vector3(),
    tng = new T.Vector3();
  for (let j = 0; j < rows; j++)
    for (let i = 0; i <= columns; i++) {
      const a = (i * tau) / columns,
        [x, y, z, col] = fn(a, j),
        l = fn(a - 0.001, j),
        r = fn(a + 0.001, j),
        down = fn(a, Math.max(0, j - 1)),
        up = fn(a, Math.min(rows - 1, j + 1));
      v.set(r[0] - l[0], r[1] - l[1], r[2] - l[2])
        .cross(tng.set(up[0] - down[0], up[1] - down[1], up[2] - down[2]))
        .normalize();
      p.push(x, y, z);
      n.push(v.x, v.y, v.z);
      c.push(...col);
      if (i && j) {
        const h = j * (columns + 1) + i;
        ix.push(h - columns - 2, h - columns - 1, h, h - columns - 2, h, h - 1);
      }
    }
  const g = new T.BufferGeometry();
  for (const [name, arr] of [
    ['position', p],
    ['normal', n],
    ['color', c],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
  g.setIndex(ix);
  if (fold) patternShape(g, 'redCuffBias', (_x, _y, _z, i) =>
    fold(((i % (columns + 1)) * tau) / columns, Math.floor(i / (columns + 1))));
  panelGeometry(frame, g, brush);
}
const tee = paint('#ffffff', 'cloth', { size: 0.00069, finish: 0.25, flow: [0.06, -1, 0.12] }),
  skin = paint('#ffffff', 'skin', { size: 0.00096, finish: 0.36, thin: 0.07 });
// Cheek and neck midtones from the portrait atlas, with the lower chroma of the inner arm.
export const redArmPigment = '#c8a28b';
const swatch = (hex) => new T.Color(hex).toArray();
const outer = swatch('#dfd9c9'),
  edge = swatch('#cdc6b6'),
  inside = swatch('#a99b87'),
  flesh = swatch(redArmPigment);
export function redSleeve(U, W, side, ARM, d) {
  const count = Math.max(12, Math.round(26 * d));
  // Bottom -> cap. First two sections return INSIDE the sleeve and turn the thickness of
  // the cut hem. Folds bias toward the inside elbow; the outside panel hangs a little lower.
  const rows = [
    [-0.125, 0.055, 0.053],
    [-0.134, 0.059, 0.058],
    [-0.135, 0.065, 0.06],
    [-0.131, 0.067, 0.062],
    [-0.124, 0.067, 0.063],
    [-0.117, 0.066, 0.063],
    [-0.11, 0.066, 0.064],
    [-0.098, 0.069, 0.066],
    [-0.084, 0.069, 0.066],
    [-0.071, 0.068, 0.065],
    [-0.058, 0.07, 0.065],
    [-0.044, 0.071, 0.066],
    [-0.03, 0.072, 0.067],
    [-0.012, 0.072, 0.068],
  ];
  const shoulderRadius = (0.07 * ARM[0] + 0.069 * ARM[2]) * 0.5;
  for (const deg of [5, 25, 47, 67, 85, 89.7]) {
    const a = (deg * Math.PI) / 180;
    rows.push([(Math.sin(a) * shoulderRadius) / ARM[1], 0.071 * Math.cos(a), 0.068 * Math.cos(a)]);
  }
  // In the loose half the back is a bias-cut plane, not another ellipse. The long
  // break runs from the back of the set-in armhole to the outside of the turned hem.
  // The shorter opposing tuck ends in the elbow crease; neither circles the arm.
  const draft = (a, j, motion = false) => {
    const [h, rx, rz] = rows[j],
      sn = Math.sin(a), cs = Math.cos(a), out = side * sn,
      facing = 0.68 * out - 0.733 * cs, along = 0.733 * out + 0.68 * cs,
      hang = sat(-h / 0.125), loose = sat(-h / 0.037),
      panel = sat((facing - 0.03) / 0.78), inner = sat(0.81 * cs - 0.36 * out + 0.1),
      // The rolled edge shares a crease; only the cut-on underlap can slip below it.
      row = j < 5 ? -0.125 : h,
      q = row + 0.083 + 0.045 * along, t = row + 0.095 - 0.035 * out,
      valley = gauss(q - 0.022, 0.016),
      diagonal = panel * (gauss(q, 0.021) - 0.83 * valley),
      tuck = inner * (gauss(t, 0.019) - 0.75 * gauss(t - 0.022, 0.016)),
      rim = hang * hang,
      // A backed opening on the outside of the elbow: leave an overlap on the two
      // turned-in rows. The leading lip can still rise clear of the folding forearm
      // without the whole sleeve pulling away from its elbow on the throwing arm.
      underlap = (j === 0 ? 1 : j === 1 ? 0.57 : 0) *
        sat((0.64 * out + 0.768 * cs - 0.12) / 0.88) ** 1.45;
    if (motion) {
      // Closing the elbow stacks the short front tuck, pulls the long rear rail
      // straighter, and lifts the elbow-side lip. The cap never follows this shape.
      const roll = loose * (0.011 * tuck - 0.008 * diagonal), lift = j < 5 ? 1 : rim;
      return [roll * sn, lift * (0.0145 * cs - 0.0025 * out) * (1 - 0.75 * underlap),
        roll * cs - 0.0035 * lift];
    }
    // The rear gusset reserves space for the rounded elbow as it rolls behind
    // the hinge. In front the pattern is scooped up, clear of the folding forearm.
    const seat = sat((-row - 0.078) / 0.04) * sat((0.19 - cs) / 0.97),
      scoop = 0.031 * Math.max(0, cs) ** 1.45,
      plane = 0.021 * loose * sat((facing - 0.48) / 0.52) ** 2 * (1 - 0.9 * seat),
      relief = loose * (0.026 * diagonal + 0.014 * tuck) + 0.014 * seat,
      x = side * (0.022 * hang - 0.68 * plane) + (rx + relief) * sn,
      y = h + rim * (0.0135 * cs - 0.011 * out - 0.003 * panel + scoop) - 0.024 * underlap,
      z = -0.004 * hang + 0.733 * plane + (rz + relief) * cs,
      col = j <= 1 ? inside : j < 4 ? edge : outer,
      k = 0.99 - 0.16 * panel * valley * loose - 0.11 * inner * gauss(t - 0.022, 0.018) * loose -
        0.07 * (1 - out) * gauss(h + 0.021, 0.042);
    return [x, y, z, col.map((v) => v * k)];
  };
  rings(U, count, rows.length, draft, tee, (a, j) => draft(a, j, true));
  // One continuous forearm, from the wrist under the original wristband to a rounded
  // olecranon, with no doubled intersection line across the visible flesh in a three-quarter view.
  // (height, centre x and z, half-widths across and fore-and-aft) The palm faces the thigh, so
  // the wrist is a flat oval, broad fore and aft; the belly of the forearm lies in its upper
  // third and is round; the arm narrows again into the elbow.
  const cut = [
    [-0.272, 0.047, 0.016, 0.0265, 0.0345],
    [-0.251, 0.0455, 0.0115, 0.029, 0.036],
    [-0.228, 0.0438, 0.0062, 0.037, 0.041],
    [-0.209, 0.0418, 0.002, 0.0442, 0.0462],
    [-0.19, 0.039, -0.0022, 0.0495, 0.0507],
    [-0.173, 0.036, -0.006, 0.052, 0.054],
    [-0.152, 0.03, -0.008, 0.049, 0.052],
    [-0.131, 0.0245, -0.008, 0.048, 0.0515],
    [-0.112, 0.022, -0.006, 0.036, 0.039],
    [-0.105, 0.022, -0.006, 0.02, 0.023],
    [-0.102, 0.022, -0.006, 0.003, 0.003],
  ];
  rings(
    W,
    Math.max(10, Math.round(16 * d)),
    cut.length,
    (a, j) => {
      const [h, ax, az, rx, rz] = cut[j],
        sn = Math.sin(a),
        cs = Math.cos(a),
        out = side * sn, // away from the body
        // The mass that runs from the outside of the elbow down the thumb's side of the arm,
        // and the flexors behind and inside it: two bellies with a shallow furrow between
        // them down the outside, not one round sausage.
        radial = 0.0042 * gauss(h + 0.176, 0.034) * sat(0.55 * out + 0.75 * cs) ** 1.5,
        flexor = 0.0034 * gauss(h + 0.186, 0.04) * sat(-0.35 * out - 0.85 * cs) ** 1.5,
        furrow = 0.0016 * gauss(h + 0.19, 0.045) * gauss(out - 0.92, 0.3) * sat(1 - Math.abs(cs) * 2.2),
        // the two tendons of the wrist's inner face, with the hollow between them
        cords =
          sat((-0.208 - h) / 0.04) *
          sat(-out) *
          (0.0012 * gauss(cs - 0.22, 0.13) + 0.001 * gauss(cs + 0.2, 0.13) - 0.0009 * gauss(cs, 0.1)),
        // the knob of the ulna at the back of the wrist, on the little finger's side
        knob = 0.0036 * gauss(h + 0.251, 0.011) * gauss(cs + 0.82, 0.34) * sat(0.45 + out),
        // and the point of the elbow behind
        point = 0.004 * gauss(h + 0.127, 0.014) * sat(-cs) ** 2,
        swell = radial + flexor - furrow + cords + knob + point,
        back = (1 - cs) * 0.5,
        blush = gauss(h + 0.14, 0.037) * back,
        // The inside of a forearm sees less sun: paler and a little cooler. Knuckles of bone
        // under thin skin are paler too, and the elbow is redder.
        inner = sat(-out * 0.8 + 0.2),
        tone = 1 + 0.03 * out - 0.012 * inner,
        c = flesh.map(
          (v, k) =>
            v *
            (tone +
              [0.01, 0.022, 0.036][k] * inner +
              [0.02, 0.016, 0.01][k] * knob * 250 -
              [0.006, 0.042, 0.052][k] * blush -
              [0.0, 0.02, 0.03][k] * point * 200),
        );
      return [
        side * ax + (rx + swell) * sn,
        h,
        az + (rz + swell) * cs - 0.0034 * back * gauss(h + 0.137, 0.022),
        c,
      ];
    },
    skin,
  );
}
