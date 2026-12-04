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
  webbed,
  aim,
  rounded,
  aside,
  paint,
  cornea,
  mouthTrace,
  mouthStroke,
  marking,
  toned,
  slab,
  scoop,
} from './kit.js';
const side = S;
// Pikachu and Raichu.
function pika(g, n) {
  const rai = n === 'raichu',
    ground = rai ? '#eca443' : '#f8ce43',
    stripe = rai ? '#784d44' : '#875033',
    fur = (col, size, flow = [0, -0.55, -1], thin = 0) =>
      paint(col, 'fur', { size, flow, thin, finish: 0.39 }),
    gold = fur(ground, 0.012),
    brown = fur(stripe, 0.012),
    sleeve = fur(ground, 0.007, [0, -1, 0.25]),
    face = fur(ground, 0.0068),
    ear = fur(ground, 0.003, [0, 1, -0.1], 0.72),
    tip = fur('#383235', 0.004, [0, 1, -0.1], 0.72),
    paw = fur(rai ? stripe : ground, 0.0027, [0, -0.6, 1]),
    // the coat is thin over the fingers and the skin shows through it
    digit = fur(rai ? stripe : '#f4c95c', 0.0022, [0, -0.6, 1]),
    pad = paint('#bd8077', 'skin', { size: 0.00035, finish: 0.32 }),
    lip = paint('#604039', 'skin', { size: 0.0003, finish: 0.69 });
  // a pear of a body with no neck: the hips are its widest part
  const tummy = [0, rai ? 0.42 : 0.398, -0.033],
    B = frame(g, ...tummy),
    br = [rai ? 0.3 : 0.29, rai ? 0.385 : 0.365, rai ? 0.25 : 0.24];
  // Paired gluteal mass below the waist, shoulder blades and a continuous breast over the ribs.
  br.shape = (x, y, z) => {
    const hips = Math.exp(-((y + 0.44) ** 2) / 0.11),
      ribs = Math.exp(-((y - 0.24) ** 2) / 0.12),
      back = Math.max(0, -z);
    return [
      x * (1 - 0.22 * y + 0.085 * hips - 0.046 * Math.exp(-((y + 0.03) ** 2) / 0.07)),
      y,
      z * (1 - 0.18 * y + 0.055 * ribs) -
        0.03 * (1 - y * y) -
        0.043 * back * ribs * Math.exp(-((Math.abs(x) - 0.46) ** 2) / 0.075),
    ];
  };
  // The coat of the trunk runs down from the neck, a little out from the breastbone in front and
  // back over the haunches: one comb for the whole pelt left a whorl in the middle of the chest.
  br.shape.lay = (x, y, z) => [0.34 * x * Math.max(0, z), -1, -0.22 - 0.3 * Math.max(0, -z)];
  const saddle = marking(gold, brown, (x, y, z) => {
    if (z >= 0) return 0;
    const u = Math.atan2(x, -z),
      lat = Math.asin(Math.max(-1, Math.min(1, y)));
    return Math.max(
      ...[0, 1].map((k) =>
        ease(
          (1 -
            (u / (1.2 - 0.12 * k)) ** 2 -
            ((lat - 0.035 - 0.42 * k + 0.035 * Math.sin(3 * u)) / 0.113) ** 2) *
            4,
        ),
      ),
    );
  });
  // Countershading, as on any small animal that lives under the sky: the chest and belly are
  // paler than the back. Raichu's cream front is its own patch.
  const pelt = rai
    ? saddle
    : toned(saddle, (x, y, z) => {
        const front = ease((z + 0.1) / 0.75) * (1 - 0.5 * ease((y - 0.55) / 0.4)),
          back = ease((-z - 0.15) / 0.7);
        return [1 - 0.05 * back + 0.02 * front, 1 - 0.12 * back + 0.055 * front, 1 - 0.32 * back + 0.5 * front];
      });
  sculpt(B, rai ? 'raichu body' : 'pikachu body', br.shape, 0, 0, 0, ...br, pelt, 0, 0, 0, 64);
  if (rai) patch(B, O, br, 0, -0.14, 0.97, 1.08, fur('#fff1b8', 0.012));
  // The brown bands are pigment within the dorsal guard coat, not strips over it.
  for (const s of sides) {
    const j = joint(g, 'leg' + side(s), s * 0.16, 0.15, -0.03),
      fw = rai ? 0.122 : 0.106,
      fl = rai ? 0.2 : 0.165;
    loft(
      j,
      [
        [s * 0.012, 0.124, -0.038, 0.04, 0.044],
        [s * 0.018, 0.084, -0.033, 0.094, 0.109],
        [s * 0.025, 0.022, -0.006, 0.12, 0.13],
        [s * 0.033, -0.032, 0.017, 0.103, 0.098],
        [s * 0.025, -0.069, -0.038, 0.059, 0.081],
        [s * 0.02, -0.088, -0.054, 0.046, 0.051],
      ],
      gold,
      { n: 24 },
    );
    // a long foot with three toes
    ell(j, s * 0.02, -0.085, 0.05, fw, 0.062, fl, paw, -0.05);
    for (const i of [-1, 0, 1])
      ell(
        j,
        s * 0.02 + i * fw * 0.56,
        -0.09,
        0.05 + fl * 0.84 - Math.abs(i) * 0.022,
        fw * 0.37,
        0.05,
        fw * 0.52,
        paw,
      );
    for (const i of [-1, 0, 1]) {
      const x = s * 0.02 + i * fw * 0.56,
        z = 0.05 + fl * 1.28 - Math.abs(i) * 0.022;
      fang(
        j,
        [x, -0.091, z],
        [x, -0.104, z + 0.018],
        0.008,
        paint('#c0a58c', 'horn', { finish: 0.63 }),
      );
    }
    // Glabrous metatarsal and digital pads, flush with the sole rather than beads under it.
    ell(j, s * 0.02, -0.138, 0.045, 0.054, 0.01, 0.073, pad, -0.05);
    for (const i of [-1, 0, 1])
      ell(
        j,
        s * 0.02 + i * fw * 0.56,
        -0.135,
        0.05 + fl * 0.88 - Math.abs(i) * 0.022,
        fw * 0.21,
        0.007,
        fl * 0.23,
        pad,
      );
    const a = joint(g, 'arm' + side(s), s * 0.215, rai ? 0.585 : 0.56, 0.1, 0, 0, s * 0.3);
    tube(
      a,
      [
        [0, 0.01, -0.01, 0.06],
        [s * 0.004, -0.06, 0.012, 0.086, 0.072],
        [s * 0.002, -0.13, 0.045, 0.07, 0.064],
        [-s * 0.012, -0.185, 0.078, 0.06, 0.052],
      ],
      sleeve,
      14,
    );
    // the paw and its five short fingers, each ending in a small blunt claw
    ell(a, -s * 0.018, -0.2, 0.09, 0.056, 0.044, 0.05, paw, 0.5);
    ell(a, -s * 0.018, -0.236, 0.088, 0.032, 0.01, 0.028, pad, 0.36);
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) / 2,
        root = [-s * 0.018 + u * 0.036, -0.214 - 0.006 * u * u, 0.122 - 0.014 * u * u],
        end = [-s * 0.018 + u * 0.05, -0.24 + 0.007 * u * u, 0.154 - 0.028 * u * u];
      tube(
        a,
        [
          [...root, 0.0158],
          [(root[0] + end[0]) / 2, (root[1] + end[1]) / 2 + 0.004, (root[2] + end[2]) / 2 + 0.003, 0.0138],
          [...end, 0.0098],
        ],
        digit,
        7,
      );
      if (!rai)
        fang(
          a,
          [end[0], end[1] + 0.002, end[2] + 0.003],
          [end[0] + u * 0.003, end[1] - 0.008, end[2] + 0.011],
          0.0056,
          paint('#b89f86', 'horn', { finish: 0.6 }),
        );
    }
  }
  // the head sits straight on the body: a soft collar of the same fur fills the join
  ell(g, 0, rai ? 0.645 : 0.615, 0.005, rai ? 0.27 : 0.262, 0.17, 0.215, gold);
  const h = joint(g, 'head', 0, rai ? 0.8 : 0.762, 0.051),
    r = rai ? [0.36, 0.31, 0.29] : [0.357, 0.294, 0.302];
  // a head wider than tall, with full cheeks low on its sides
  // Under the coat there is a skull: a brow over each orbit, a bridge down to the nose, whisker
  // pads either side of a cleft lip that overhangs a small receding chin, and a pouch in each cheek.
  // The line of the mouth, as the latitude it lies at for a longitude: the lip seam below is
  // drawn along it, and the skull has its lips either side of it.
  const seam = [
      [0, -0.367],
      [0.09, -0.39],
      [0.25, -0.408],
      [0.43, -0.355],
    ],
    mouthAt = (lon) => {
      const a = Math.min(0.43, Math.abs(lon));
      let i = 0;
      while (i < seam.length - 2 && a > seam[i + 1][0]) i++;
      const t = (a - seam[i][0]) / (seam[i + 1][0] - seam[i][0]);
      return seam[i][1] + (seam[i + 1][1] - seam[i][1]) * t;
    },
    // how far above the seam a point of the ball is (in latitude), and how much it is mouth
    lips = (x, y, z) => {
      const lon = Math.atan2(x, z);
      return [
        Math.asin(Math.max(-1, Math.min(1, y))) - mouthAt(lon),
        z > 0 ? ease((0.5 - Math.abs(lon)) / 0.1) : 0,
      ];
    };
  r.shape = (x, y, z) => {
    const ax = Math.abs(x),
      [above, oral] = lips(x, y, z),
      // an upper lip that swells over the seam, the crease of the seam itself, and a lower
      // lip set back beneath it: a closed mouth is a shadow, not a line drawn on a ball
      lip =
        oral *
        (0.03 * Math.exp(-(((above - 0.075) / 0.055) ** 2)) -
          0.042 * Math.exp(-(((above + 0.006) / 0.024) ** 2)) -
          0.03 * Math.exp(-(((above + 0.1) / 0.07) ** 2))),
      cheek = Math.max(0, 1 - ((y + 0.38) / 0.6) ** 2),
      front = ease((z - 0.38) / 0.6),
      top = Math.exp(-((y + 0.24) ** 2) / 0.1),
      pads = Math.exp(-((ax - 0.23) ** 2) / 0.061),
      muzzle = front * top * (0.16 + 0.23 * pads),
      socket = Math.exp(-((ax - 0.48) ** 2) / 0.022 - (y - 0.15) ** 2 / 0.026) * front,
      brow = Math.exp(-((ax - 0.45) ** 2) / 0.05 - (y - 0.41) ** 2 / 0.014) * front,
      bridge = Math.exp(-(x * x) / 0.016 - (y - 0.03) ** 2 / 0.05) * front,
      // the stop: the dip between the forehead and the muzzle
      stop = Math.exp(-(x * x) / 0.09 - (y - 0.17) ** 2 / 0.018) * front,
      pouch = Math.exp(-((ax - 0.8) ** 2) / 0.06 - (y + 0.3) ** 2 / 0.08) * ease((z + 0.15) / 0.6),
      chin = ease((-0.43 - y) / 0.22) * front * Math.exp(-(x * x) / 0.2),
      // a braincase narrower than the jaws: the head is widest at the cheeks, not at its middle
      crown = Math.max(0, y) ** 1.3;
    return [
      x * (1 + 0.11 * cheek - 0.13 * Math.max(0, -y) + 0.075 * pouch - 0.13 * crown),
      (y + front * 0.024 * top + 0.016 * brow) * (1 - 0.035 * Math.max(0, y)),
      z * (1 + 0.025 * cheek - 0.05 * crown) +
        muzzle -
        0.1 * socket +
        0.055 * brow +
        0.03 * bridge -
        0.03 * stop -
        0.085 * chin +
        0.05 * pouch +
        lip,
    ];
  };
  // Half of the rings of the head lie across the face, between the brow and the chin, where
  // the eyes, the lips and the edge of a cheek need them; the crown and the throat have the rest.
  r.shape.rings = (t) => {
    const a = 0.39,
      b = 0.7;
    return t < 0.25 ? (t / 0.25) * a : t < 0.75 ? a + ((t - 0.25) / 0.5) * (b - a) : b + ((t - 0.75) / 0.25) * (1 - b);
  };
  // The face is combed away from the nose, as a face is; behind the ears the coat lies back and down.
  r.shape.lay = (x, y, z) => {
    const w = ease((0.25 - z) / 0.95),
      dx = x,
      dy = y + 0.164,
      dz = z - 0.986,
      k = 1 / Math.max(0.05, Math.hypot(dx, dy, dz));
    return [dx * k * (1 - w), dy * k * (1 - w) - 0.38 * w, dz * k * (1 - w) - w];
  };
  const pouch = marking(face, fur(rai ? '#ffdb56' : '#dc493e', 0.0018), (x, y, z) => {
    const lon = Math.atan2(Math.abs(x), z),
      lat = Math.asin(Math.max(-1, Math.min(1, y)));
    // (an edge a little wider than the mesh is fine: a sharper one is drawn in steps)
    return ease((1.06 - ((lon - 0.984) / 0.35) ** 2 - ((lat + 0.26) / 0.32) ** 2) * 1.5);
  }, { crisp: true });
  // One pigment, not one paint: paler round the muzzle and under the chin, deeper over the crown.
  const complexion = toned(pouch, (x, y, z) => {
    const pale =
        0.55 * Math.exp(-(x * x) / 0.14 - (y + 0.34) ** 2 / 0.07) * ease((z - 0.2) / 0.5) +
        0.4 * ease((-0.55 - y) / 0.3),
      deep = 0.5 * ease((y - 0.2) / 0.7) + 0.5 * ease((-0.1 - z) / 0.8),
      // deeper is not only darker: more pigment is more amber
      k = [1 - 0.045 * deep, 1 - 0.11 * deep, 1 - 0.3 * deep],
      // the hair in the crease of the lips is damp, flattened and in its own shade
      [above, oral] = lips(x, y, z),
      crease = 1 - 0.34 * oral * Math.exp(-(((above + 0.004) / 0.03) ** 2));
    return [
      k[0] * (1 + 0.04 * pale) * crease,
      k[1] * (1 + 0.075 * pale) * crease * crease,
      k[2] * (1 + 0.55 * pale) * crease * crease,
    ];
  },
  // Nor one length: cropped on the muzzle and round the eyes, a ruff on each cheek and jowl,
  // a little longer over the crown. The outline of the head is fur, not a ball.
  (x, y, z) => {
    const ax = Math.abs(x),
      front = ease((z - 0.25) / 0.5),
      muzzle = front * Math.exp(-(x * x) / 0.16 - (y + 0.22) ** 2 / 0.09),
      eye = front * Math.exp(-((ax - 0.5) ** 2) / 0.05 - (y - 0.15) ** 2 / 0.05),
      jowl = Math.exp(-((ax - 0.85) ** 2) / 0.12 - (y + 0.42) ** 2 / 0.16),
      crown = ease((y - 0.45) / 0.5),
      [above, oral] = lips(x, y, z),
      crease = oral * Math.exp(-(((above + 0.004) / 0.035) ** 2));
    // (never as short as the pouch's own nap, which is what the charge of a cheek looks for)
    return Math.max(0.72, 1 - 0.5 * muzzle - 0.45 * eye + 1.05 * jowl + 0.3 * crown) * (1 - 0.5 * crease);
  });
  sculpt(h, rai ? 'raichu head' : 'pikachu head', r.shape, 0, 0, 0, ...r, complexion, 0, 0, 0, 88);
  for (const s of sides) {
    const e = joint(
      h,
      'ear' + side(s),
      s * 0.199,
      0.184,
      -0.026,
      rai ? 0.05 : -0.085,
      0,
      -s * (rai ? 0.48 : s > 0 ? 0.48 : 0.3),
    );
    if (!rai) {
      // A cup of an ear: the bare pinna lies in a hollow between rolled, furred rims, and the
      // black of the tip is pigment in the same coat, its edge as ragged as the hairs are long.
      scoop(
        e,
        [
          [0, -0.03, 0, 0.04, 0.036],
          [0, 0.01, 0, 0.052, 0.046],
          [s * 0.007, 0.08, 0, 0.081, 0.036],
          [s * 0.018, 0.174, -0.007, 0.091, 0.034],
          [s * 0.025, 0.293, -0.023, 0.071, 0.027],
          [s * 0.025, 0.353, -0.032, 0.057, 0.02],
          [s * 0.019, 0.433, -0.052, 0.029, 0.012],
          [s * 0.005, 0.49, -0.072, 0.001],
        ],
        marking(ear, tip, (x, y, z) =>
          ease((y - 0.296 - 0.011 * Math.sin(61 * x + 5) - 0.008 * Math.sin(97 * z)) / 0.022),
        ),
        toned(paint('#d3a08f', 'skin', { finish: 0.3, thin: 0.9, size: 0.0011 }), (x, y) => {
          const deep = ease((0.2 - y) / 0.2);
          return [1 - 0.3 * deep, 1 - 0.4 * deep, 1 - 0.4 * deep];
        }),
        {
          n: 24,
          detail: 6,
          cup: (t) => (t < 0.66 ? 1.5 * Math.sin((PI * t) / 0.66) ** 0.7 : 0),
          rim: 0.78,
        },
      );
    } else {
      // Raichu's ears: brown outside, yellow inside, ending in a curl
      const f = frame(e, 0, 0, -0.015, -0.11, 0, 0, s, 1, 1);
      cut(
        f,
        rounded([
          [-0.042, -0.016],
          [-0.075, 0.093],
          [-0.06, 0.198],
          [0.001, 0.297],
          [0.085, 0.35],
          [0.167, 0.366],
          [0.218, 0.331],
          [0.232, 0.271],
          [0.209, 0.228],
          [0.19, 0.283],
          [0.157, 0.298],
          [0.136, 0.283],
          [0.148, 0.238],
          [0.137, 0.171],
          [0.084, 0.073],
          [0.036, 0.001],
        ]),
        0,
        0.04,
        fur(stripe, 0.004, [0.3, 1, 0], 0.7),
        0.012,
      );
      cut(
        f,
        rounded([
          [-0.031, 0.024],
          [-0.048, 0.104],
          [-0.028, 0.189],
          [0.014, 0.247],
          [0.077, 0.277],
          [0.112, 0.268],
          [0.105, 0.226],
          [0.117, 0.192],
          [0.089, 0.146],
          [0.06, 0.094],
          [0.02, 0.033],
        ]),
        0.03,
        0.008,
        paint('#f4c765', 'skin', { thin: 0.84, finish: 0.33 }),
        0.003,
      );
    }
  }
  for (const s of sides) {
    // The lids end in a bare, dark, wet margin, as a mouse's do, and the upper one has lashes:
    // without them a globe lies on the coat like a bead sewn to it.
    cornea(surf(h, O, r, s * 0.565, 0.155, rai ? 0.006 : -0.004), rai ? 0.054 : 0.059, rai ? 0.056 : 0.061, rai ? '#684731' : '#3d2a1f', ground, rai ? 0.034 : 0.037, {
      pupilRadius: 0.7,
      margin: '#1f1613',
      rim: 0.11,
      lashes: 34,
      lashLength: 0.14,
    });
    // Whiskers: each stout where it leaves its follicle and drawn out to nothing, of unequal
    // lengths, the longest low on the pad (they were three wires of one gauge).
    for (let i = 0; i < 5; i++) {
      const f = surf(h, O, r, s * (0.27 + (i % 3) * 0.07 + (i > 2 ? 0.035 : 0)), -0.33 + (i > 2 ? 0.075 : 0.035 * (i % 2)), 0.0005),
        reach = (i > 2 ? 0.62 : 1) * (0.9 + 0.14 * i),
        sag = 0.004 * i - (i > 2 ? 0.016 : 0);
      ell(f, 0, 0, 0, 0.0036, 0.0028, 0.0022, paint('#a67d4c', 'skin', { size: 0.0004 }));
      tube(
        f,
        [
          [0, 0, 0.0005, 0.0012],
          [s * 0.024 * reach, 0.002 - sag * 0.2, 0.011, 0.001],
          [s * 0.07 * reach, 0.007 - sag, 0.02, 0.0007],
          [s * 0.115 * reach, 0.012 - sag * 2, 0.016, 0.00036],
          [s * 0.15 * reach, 0.013 - sag * 3.2, 0.006, 0.00012],
        ],
        paint(i % 2 ? '#cfc2a6' : '#8e7a5c', 'hair', { size: 0.0003, finish: 0.8, flow: [s, 0.05, 0.1] }),
        5,
      );
    }
  }
  // A wet leather nose pad standing proud of the coat: broad above, drawn to a point where the
  // cleft of the lip begins, with a nostril turned out to each side.
  const sn = surf(h, O, r, 0, -0.165, 0.001),
    leather = paint('#35271f', 'skin', { size: 0.0004, finish: 0.95 }),
    rhinarium = [0.036, 0.027, 0.02];
  rhinarium.shape = (x, y, z) => {
    const low = Math.max(0, -y);
    return [x * (1 - 0.62 * low) * (1 + 0.12 * Math.max(0, y)), y - 0.1 * x * x, z * (1 - 0.3 * low)];
  };
  sculpt(sn, 'pika nose', rhinarium.shape, 0, 0.004, 0.004, ...rhinarium, leather, 0, 0, 0, 14);
  for (const s of sides)
    ell(
      sn,
      s * 0.0185,
      0.0015,
      0.0165,
      0.0075,
      0.0042,
      0.0045,
      paint('#120d0c', 'skin', { finish: 0.6 }),
      0,
      s * 0.5,
      s * 0.42,
      0,
    );
  // the cleft from the nose down to the lip
  trace(
    h,
    O,
    r,
    [
      [0, -0.235],
      [0, -0.3],
      [0, -0.362],
    ],
    0.0026,
    lip,
    0.0022,
  );
  mouthTrace(
    h,
    O,
    r,
    [
      [-0.43, -0.355],
      [-0.25, -0.408],
      [-0.09, -0.39],
      [0, -0.367],
      [0.09, -0.39],
      [0.25, -0.408],
      [0.43, -0.355],
    ],
    0.0046,
    lip,
    0.0032,
  );
  const t = joint(
    g,
    'tail',
    rai ? 0.05 : 0.04,
    0.248,
    -0.204,
    0,
    rai ? 0.04 : 0.14,
    rai ? -0.08 : -0.12,
  );
  if (rai) {
    // a long thin tail that ends in a bolt
    tube(
      t,
      [
        [0, 0, 0, 0.046],
        [0.15, -0.035, -0.19, 0.041],
        [0.38, 0.048, -0.31, 0.033],
        [0.45, 0.225, -0.29, 0.026],
        [0.38, 0.365, -0.255, 0.02],
        [0.38, 0.465, -0.23, 0.013],
      ],
      brown,
      10,
    );
    const f = frame(t, 0.41, 0.65, -0.227, 0, 0.2, -0.38, 1.04, 1.04, 1.04);
    slab(
      f,
      [
        [-0.035, -0.24],
        [0.13, 0.01],
        [0.038, 0.002],
        [0.24, 0.335],
        [-0.094, 0.187],
        [-0.061, 0.065],
        [-0.19, 0.009],
      ],
      0,
      0.052,
      fur('#ffd649', 0.006, [0.65, 1, 0]),
      0.045,
      0.03,
    );
  } else {
    // the lightning tail: a flat bolt that stands up behind the body, brown where it leaves the back
    tube(
      t,
      [
        [0, 0.012, 0.07, 0.04],
        [0.004, 0.0, -0.06, 0.042, 0.032],
        [0.006, -0.008, -0.15, 0.052, 0.02],
      ],
      brown,
      10,
    );
    // it is turned so that its flat faces show to the cameras that follow from behind
    const f = frame(t, 0, 0, -0.15, -0.3, 0.45, 0.36, 0.955, 0.955, 0.955),
      bolt = [
        [-0.044, 0.005],
        [0.064, -0.024],
        [0.202, 0.117],
        [0.144, 0.202],
        [0.338, 0.271],
        [0.269, 0.372],
        [0.49, 0.442],
        [0.49, 0.392],
        [0.761, 0.463],
        [0.796, 0.721],
        [0.354, 0.657],
        [0.38, 0.529],
        [0.098, 0.453],
        [0.189, 0.317],
        [-0.019, 0.232],
        [0.085, 0.133],
      ];
    // Flesh under a coat, not a sawn board: thick in the middle, rounded over at every edge.
    // The brown of the root is pigment in the same pelt, and ends where the first step does.
    const tailFur = (col) => fur(col, 0.008, [0.75, 0.85, 0]);
    slab(
      f,
      bolt,
      0,
      0.07,
      marking(tailFur('#f8c93e'), tailFur(stripe), (x, y) =>
        ease(0.5 - (0.62 * x + 0.79 * y - 0.318 - 0.014 * Math.sin(70 * (0.79 * x - 0.62 * y))) / 0.03),
      ),
      0.13,
      0.026,
    );
  }
  return { h: rai ? 1.35 : 1.05, gait: 'scamper' };
}
function foxEar(h, s, x, y, z, w, l, fur, inner, tip = null, spread = 0.32) {
  const e = joint(h, 'ear' + side(s), s * x, y, z, 0.025, 0, -s * spread);
  tube(
    e,
    [
      [0, 0, 0, w * 0.58, w * 0.47],
      [s * 0.017, l * 0.18, 0, w, w * 0.58],
      [s * 0.028, l * 0.42, -0.007, w * 0.97, w * 0.52],
      [s * 0.024, l * 0.68, -0.014, w * 0.66, w * 0.38],
      [s * 0.011, l * 0.86, -0.025, w * 0.34, w * 0.21],
      [0, l, -0.034, 0.001],
    ],
    fur,
    12,
  );
  leaf(e, [0, l * 0.09, w * 0.47], [s * 0.012, l * 0.86, -0.005], w * 0.63, w * 0.23, inner, [
    s * 0.018,
    0.005,
    0,
  ]);
  if (tip) leaf(e, [s * 0.017, l * 0.67, -0.014], [0, l * 1.004, -0.034], w * 0.49, w * 0.27, tip);
  return e;
}
// Eevee: a small fox cub. A large head with long ears on a compact body and short legs, a thick
// cream ruff round the neck and down the chest, and a bushy tail with a cream tip.
function eeveeCub(g) {
  const c = '#c4915a',
    cr = '#f7e8bc',
    inner = '#5c3a2c';
  // the body: short, round in the haunch, a little higher at the shoulder
  loft(
    g,
    [
      [0, 0.235, -0.215, 0.035, 0.04],
      [0, 0.25, -0.17, 0.105, 0.11],
      [0, 0.262, -0.07, 0.125, 0.13],
      [0, 0.275, 0.04, 0.118, 0.124],
      [0, 0.29, 0.13, 0.105, 0.112],
      [0, 0.3, 0.19, 0.045, 0.05],
    ],
    c,
    { n: 20 },
  );
  // short legs with small paws; the hind ones under a round thigh
  for (const s of sides)
    for (const f of sides) {
      const j = joint(
        g,
        'leg' + (f > 0 ? 'F' : 'B') + S(s),
        s * 0.078,
        0.2,
        f > 0 ? 0.115 : -0.125,
      );
      if (f < 0) ell(j, s * 0.012, 0.035, 0.005, 0.058, 0.082, 0.084, c, 0.2);
      tube(
        j,
        [
          [0, 0.07, 0, 0.02, 0.022],
          [0, 0.03, 0, 0.047, 0.05],
          [s * 0.004, -0.05, f > 0 ? 0.004 : 0.014, 0.043, 0.046],
          [s * 0.006, -0.12, f > 0 ? 0.002 : -0.006, 0.036, 0.038],
          [s * 0.007, -0.172, 0.012, 0.037, 0.04],
        ],
        c,
        12,
      );
      ell(j, s * 0.008, -0.178, 0.03, 0.043, 0.024, 0.056, c, -0.05);
      // three toes
      for (const i of [-1, 0, 1])
        ell(j, s * 0.008 + i * 0.024, -0.181, 0.07 - Math.abs(i) * 0.008, 0.015, 0.015, 0.02, c);
    }
  // the neck
  tube(
    g,
    [
      [0, 0.3, 0.1, 0.1, 0.105],
      [0, 0.38, 0.165, 0.09, 0.095],
      [0, 0.45, 0.2, 0.085, 0.085],
    ],
    c,
    14,
  );
  const h = joint(g, 'head', 0, 0.535, 0.225),
    r = skull(
      h,
      'eevee cub skull',
      [0.2, 0.172, 0.172],
      (x, y, z) => {
        // full cheeks low on the face and a small short muzzle
        const cheek = Math.max(0, 1 - ((Math.abs(x) - 0.62) / 0.5) ** 2) * ease(0.35 - y) * 0.07,
          m =
            Math.max(0, 1 - (x / 0.46) ** 2) ** 2 * ease((0.12 - y) / 0.5) * ease((z - 0.4) / 0.6);
        return [x * (1 + cheek) * (1 - 0.25 * m), y - 0.1 * m, z + 0.26 * m];
      },
      c,
    );
  eyes(h, O, r, { lon: 0.6, lat: 0.1, w: 0.046, h: 0.062, style: 'dark', iris: '#5a3424' });
  const tip = surf(h, O, r, 0, -0.1, 0.003);
  ell(tip, 0, 0.002, 0, 0.018, 0.012, 0.01, '#2e2626');
  trace(
    h,
    O,
    r,
    [
      [-0.26, -0.42],
      [-0.13, -0.5],
      [0, -0.4],
      [0.13, -0.5],
      [0.26, -0.42],
    ],
    0.0042,
    '#5a3a2a',
  );
  for (const s of sides)
    foxEar(h, s, r[0] * 0.62, r[1] * 0.7, -0.04, 0.092, 0.37, c, inner, null, 0.4);
  // three small tufts on the brow
  const top = joint(h, 'crest', 0, r[1] * 0.82, 0.05);
  for (const i of [-1, 0, 1])
    tuft(
      top,
      [i * 0.034, -0.03, 0.02],
      [i * 0.075, 0.07 + (i ? 0 : 0.035), -0.02],
      0.046,
      0.036,
      c,
    );
  // the ruff: a cream breast, and two rows of tufts round the neck that hang over it
  ell(g, 0, 0.3, 0.165, 0.12, 0.105, 0.085, cr, 0.25);
  const nk = [0, 0.4, 0.165];
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 13; i++) {
      const a = ((i + row * 0.5) / 13) * TAU,
        // longer and lower in front, short behind
        front = 0.5 + 0.5 * Math.cos(a),
        R = 0.15 + 0.045 * front - row * 0.02,
        drop = 0.085 + 0.085 * front + row * 0.05 + (i % 2) * 0.018;
      tuft(
        g,
        [nk[0] + Math.sin(a) * 0.07, nk[1] + 0.045 - row * 0.03, nk[2] + Math.cos(a) * 0.065],
        [nk[0] + Math.sin(a) * R, nk[1] - drop, nk[2] + Math.cos(a) * R * 0.92 - 0.015],
        0.07,
        0.046,
        cr,
      );
    }
  // the tail: bushy, carried up, brown with a cream tip that the fur overlaps in points
  const t = joint(g, 'tail', 0, 0.3, -0.19);
  loft(
    t,
    [
      [0, -0.01, 0.04, 0.035, 0.035],
      [0.01, 0.05, -0.06, 0.085, 0.082],
      [0.03, 0.17, -0.15, 0.142, 0.132],
      [0.045, 0.31, -0.19, 0.158, 0.146],
      [0.055, 0.42, -0.185, 0.135, 0.124],
    ],
    c,
    { n: 18 },
  );
  loft(
    t,
    [
      [0.053, 0.4, -0.187, 0.139, 0.128],
      [0.058, 0.5, -0.172, 0.108, 0.1],
      [0.058, 0.59, -0.145, 0.06, 0.056],
      [0.056, 0.645, -0.122, 0.004, 0.004],
    ],
    cr,
    { n: 18 },
  );
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    tuft(
      t,
      [0.05 + Math.sin(a) * 0.1, 0.34, -0.19 + Math.cos(a) * 0.092],
      [0.055 + Math.sin(a) * 0.142, 0.47 + (i % 2) * 0.02, -0.185 + Math.cos(a) * 0.13],
      0.05,
      0.03,
      c,
    );
  }
  return { h: 0.86, gait: 'quad' };
}
// Vaporeon, Jolteon and Flareon (and Eevee, which has its own build).
function eevee(g, n) {
  if (n === 'eevee') return eeveeCub(g);
  const jol = n === 'jolteon',
    vap = n === 'vaporeon',
    fla = n === 'flareon',
    c = jol ? '#f6d53c' : vap ? '#6fc2ea' : fla ? '#ee7b3c' : '#c4915a',
    cr = vap || jol ? '#fbfaf2' : fla ? '#f8dd84' : '#f7e8bc',
    inner = jol ? '#3a3336' : vap ? '#f3e39a' : '#5c3a2c',
    navy = '#2f6da8',
    q = n === 'eevee' ? 1 : 1.12;
  trunk(g, { y: 0.34 * q, len: 0.36 * q, w: 0.12 * q, d: 0.135 * q, c, n: 18 });
  legs4(g, { x: 0.085 * q, y: 0.3 * q, z: 0.15 * q, l: 0.27 * q, w: 0.046 * q, d: 0.052 * q, c });
  tube(
    g,
    [
      [0, 0.36 * q, 0.15 * q, 0.1, 0.11],
      [0, 0.45 * q, 0.22 * q, 0.085, 0.09],
      [0, 0.52 * q, 0.26 * q, 0.08, 0.08],
    ],
    c,
    14,
  );
  const h = joint(g, 'head', 0, 0.6 * q, 0.29 * q),
    r = skull(
      h,
      'eevee skull',
      [0.185, 0.165, 0.165],
      muzzle({ fwd: 0.3, drop: 0.14, wide: 0.5, top: 0.1, from: 0.35, pinch: 0.3 }),
      c,
    );
  eyes(h, O, r, {
    lon: 0.62,
    lat: 0.12,
    w: 0.042,
    h: 0.056,
    style: 'dark',
    iris: vap ? '#2c2c38' : '#5a3424',
  });
  const tip = surf(h, O, r, 0, -0.14, 0.002);
  ell(tip, 0, 0, 0, 0.016, 0.011, 0.01, '#2e2626');
  trace(
    h,
    O,
    r,
    [
      [-0.3, -0.48],
      [-0.14, -0.56],
      [0, -0.46],
      [0.14, -0.56],
      [0.3, -0.48],
    ],
    0.004,
    '#5a3a2a',
  );
  // the collar
  const nk = [0, 0.44 * q, 0.2 * q];
  if (jol)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      fang(
        g,
        [nk[0] + Math.sin(a) * 0.08, nk[1] + 0.03, nk[2] + Math.cos(a) * 0.08],
        [
          nk[0] + Math.sin(a) * (0.21 + (i % 2) * 0.04),
          nk[1] - 0.1 - (i % 3) * 0.02,
          nk[2] + Math.cos(a) * 0.2,
        ],
        0.055,
        cr,
      );
    }
  else if (vap) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      blade(
        g,
        [nk[0] + Math.sin(a) * 0.07, nk[1] + 0.03, nk[2] + Math.cos(a) * 0.07],
        [nk[0] + Math.sin(a) * 0.2, nk[1] - 0.06, nk[2] + Math.cos(a) * 0.19],
        0.06,
        0.02,
        cr,
        [0, 0.03, 0],
        8,
      );
    }
  } else
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        R = fla ? 0.2 : 0.17;
      tuft(
        g,
        [nk[0] + Math.sin(a) * 0.07, nk[1] + 0.04, nk[2] + Math.cos(a) * 0.07],
        [nk[0] + Math.sin(a) * R, nk[1] - 0.12 - (i % 2) * 0.03, nk[2] + Math.cos(a) * R],
        0.075,
        0.05,
        cr,
      );
    }
  for (const s of sides) {
    if (vap) {
      const e = joint(h, 'ear' + S(s), s * r[0] * 0.8, 0.05, -0.03, 0, s * 0.2, -s * 0.5),
        f = frame(e, 0, 0, 0, 0, 0, 0, s, 1, 1);
      cut(
        f,
        [
          [0, -0.03],
          [0.2, -0.08],
          [0.17, 0.02],
          [0.27, 0.1],
          [0.16, 0.11],
          [0.2, 0.24],
          [0.07, 0.15],
          [0.03, 0.22],
        ],
        0,
        0.03,
        inner,
        0.006,
      );
      for (const [x, y] of [
        [0.2, -0.07],
        [0.26, 0.1],
        [0.2, 0.23],
      ])
        line(
          f,
          [
            [0.01, 0.02, 0.02],
            [x * 0.55, y * 0.55, 0.022],
            [x, y, 0.016],
          ],
          0.012,
          navy,
        );
    } else
      foxEar(
        h,
        s,
        r[0] * 0.6,
        r[1] * 0.72,
        -0.045,
        jol ? 0.075 : 0.085,
        jol ? 0.36 : 0.32,
        c,
        inner,
        null,
        jol ? 0.45 : 0.34,
      );
    if (jol)
      for (let k = 0; k < 2; k++)
        fang(
          h,
          [s * r[0] * 0.8, -0.02 - k * 0.05, -0.02],
          [s * (r[0] + 0.1), -0.05 - k * 0.07, -0.06],
          0.045,
          c,
        );
  }
  const top = joint(h, 'crest', 0, r[1] * 0.8, 0.04);
  if (vap) {
    const f = frame(top, 0, -0.04, -0.02, 0, PI / 2);
    cut(
      f,
      [
        [-0.1, 0],
        [-0.06, 0.16],
        [0.02, 0.22],
        [0.1, 0.2],
        [0.14, 0.08],
        [0.12, 0],
      ],
      0,
      0.03,
      navy,
      0.008,
    );
  } else
    for (const i of [-1, 0, 1])
      tuft(
        top,
        [i * 0.035, -0.03, 0.02],
        [i * 0.07, (fla ? 0.14 : 0.07) + (i ? 0 : 0.03), -0.03],
        fla ? 0.07 : 0.045,
        fla ? 0.05 : 0.035,
        fla ? cr : c,
      );
  const t = joint(g, 'tail', 0, 0.36 * q, -0.2 * q);
  if (vap) {
    for (let i = 0; i < 6; i++)
      blade(
        g,
        [0, (0.34 + 0.135) * q - 0.01, (0.12 - i * 0.07) * q],
        [0, (0.34 + 0.135) * q + 0.07, (0.07 - i * 0.07) * q],
        0.03,
        0.045,
        navy,
        [0, 0, 0],
        7,
      );
    loft(
      t,
      [
        [0, 0.02, 0.06, 0.08, 0.09],
        [0, -0.03, -0.1, 0.085, 0.095],
        [0.04, -0.1, -0.3, 0.07, 0.075],
        [0.12, -0.08, -0.48, 0.045, 0.05],
        [0.18, -0.02, -0.58, 0.03, 0.035],
      ],
      c,
      { n: 14 },
    );
    for (const k of sides)
      blade(t, [0.17, -0.02, -0.56], [0.2 + k * 0.17, 0.12, -0.72], 0.08, 0.02, navy, [0, 0, 0], 8);
  } else if (jol) {
    for (let i = 0; i < 12; i++)
      fang(
        g,
        [Math.sin(i * 2.4) * 0.08, 0.4 * q + (i % 3) * 0.03, -0.14 * q],
        [Math.sin(i * 2.4) * 0.2, 0.42 * q + (i % 3) * 0.1, -0.4 * q - (i % 2) * 0.05],
        0.07,
        c,
      );
  } else {
    loft(
      t,
      [
        [0, 0, 0.04, 0.04],
        [0.02, 0.06, -0.08, 0.1, 0.095],
        [0.06, 0.2, -0.17, 0.15, 0.14],
        [0.09, 0.36, -0.2, 0.15, 0.135],
        [0.1, 0.46, -0.19, 0.115, 0.105],
      ],
      fla ? cr : c,
      { n: 16 },
    );
    loft(
      t,
      [
        [0.1, 0.45, -0.19, 0.116, 0.106],
        [0.1, 0.55, -0.17, 0.085, 0.078],
        [0.09, 0.63, -0.14, 0.04, 0.036],
        [0.085, 0.67, -0.12, 0.004, 0.004],
      ],
      cr,
      { n: 16 },
    );
  }
  return { h: n === 'eevee' ? 0.86 : 1.12, gait: 'quad' };
}
// Rattata and Raticate.
function rat(g, n) {
  const big = n === 'raticate',
    c = big ? '#d49b42' : '#a96bc6',
    cc = big ? '#f5e2b6' : '#f5e6ca',
    q = big ? 1.25 : 1,
    B = [0, 0.26 * q, -0.07],
    br = [0.17 * q, 0.165 * q, 0.24 * q];
  ell(g, ...B, ...br, c, 0, 0, 0, 2);
  patch(g, B, br, 0, -1.1, 1.5, 0.75, cc);
  legs4(g, {
    x: 0.11 * q,
    y: 0.18 * q,
    z: 0.15 * q,
    l: 0.16 * q,
    w: 0.045 * q,
    d: 0.05 * q,
    c,
    feet: cc,
    claw: big ? ivory : null,
    wide: 1.15,
  });
  const h = joint(g, 'head', 0, 0.36 * q, 0.18 * q),
    r = skull(
      h,
      'rattata skull',
      [0.175 * q, 0.155 * q, 0.165 * q],
      muzzle({ fwd: 0.45, drop: 0.16, wide: 0.55, top: 0.12, from: 0.3, pinch: 0.4 }),
      c,
    );
  patch(h, O, r, 0, -0.75, 0.9, 0.55, cc);
  eyes(h, O, r, {
    lon: 0.74,
    lat: 0.2,
    w: 0.036 * q,
    h: (big ? 0.032 : 0.044) * q,
    style: big ? 'angry' : 'white',
    iris: '#c9403c',
    fill: 0.6,
    angle: 0.16,
  });
  const tip = surf(h, O, r, 0, -0.14, 0.002);
  ell(tip, 0, 0, 0, 0.016 * q, 0.012 * q, 0.01, big ? '#7a5a44' : '#7a4a6a');
  const mo = surf(h, O, r, 0, -0.42, 0);
  for (const s of sides) {
    const f = frame(mo, s * 0.016 * q, -0.012, 0.004, 0, 0, s * 0.05);
    // Two incisors: curved chisels of enamel, not sugar cubes.
    tube(
      f,
      [
        [0, 0.02, -0.006, 0.0125 * q, 0.006],
        [0, -0.004, 0.001, 0.0128 * q, 0.0062],
        [0.001, big ? -0.04 : -0.026, 0.004, 0.0122 * q, 0.0055],
        [0.002, big ? -0.07 : -0.043, 0.002, 0.0108 * q, 0.0036],
        [0.003, big ? -0.078 : -0.049, 0.0, 0.006 * q, 0.0012],
      ],
      big ? '#f6dc8a' : ivory,
      8,
    );
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.72, r[1] * 0.7, -0.04, 0, s * 0.2, -s * 0.3);
    // A round, thin ear is a shallow dish with a rolled rim, pale and bare inside.
    scoop(
      e,
      [
        [0, -0.03 * q, 0, 0.035 * q, 0.02 * q],
        [0, 0.012 * q, 0, 0.066 * q, 0.021 * q],
        [0, 0.06 * q, 0, 0.087 * q, 0.019 * q],
        [0, 0.108 * q, -0.004 * q, 0.076 * q, 0.016 * q],
        [0, 0.143 * q, -0.008 * q, 0.046 * q, 0.012 * q],
        [0, 0.156 * q, -0.01 * q, 0.004, 0.003],
      ],
      c,
      cc,
      { n: 20, cup: (t) => 1.45 * Math.sin(PI * Math.min(1, t / 0.92)) ** 0.6, rim: 0.86 },
    );
  }
  whiskers(h, r[0] * 0.5, -0.07, r[2] * 1.02, 0.17 * q, '#6a5560');
  const t = joint(g, 'tail', 0, 0.26 * q, -0.3 * q);
  if (big)
    tube(
      t,
      [
        [0, 0, 0.06, 0.04],
        [0.03, -0.04, -0.1, 0.034],
        [0.1, -0.02, -0.26, 0.028],
        [0.16, 0.08, -0.36, 0.022],
        [0.19, 0.2, -0.4, 0.008],
      ],
      '#ecd0a0',
      12,
    );
  else {
    tube(
      t,
      [
        [0, 0, 0.06, 0.024],
        [0.04, 0.0, -0.1, 0.022],
        [0.12, 0.08, -0.2, 0.02],
        [0.16, 0.22, -0.22, 0.018],
      ],
      c,
      10,
    );
    swirl(t, [0.13, 0.26, -0.21], [1, 0, 0.2], [0, 1, 0], 0.055, 0.012, 0.018, 1.2, c, 9);
  }
  return { h: big ? 0.92 : 0.7, gait: 'quad' };
}
// The Nidoran lines. The first two stages go on all fours; the last stands.
function nido(g, n) {
  const male = ['nidoranm', 'nidorino', 'nidoking', 'nidoranmale', 'nidoran'].includes(n),
    last = n === 'nidoking' || n === 'nidoqueen',
    mid = n === 'nidorino' || n === 'nidorina',
    c = male
      ? last
        ? '#a56cbe'
        : mid
          ? '#b57cc6'
          : '#c68ad2'
      : last
        ? '#4f8fcb'
        : mid
          ? '#6fa4d8'
          : '#a5b9ea',
    inner = male ? '#4fa590' : last ? '#3f76b0' : '#7f93d6',
    spot = male ? (last ? '#8250a0' : '#9a62b2') : last ? '#3f76b0' : mid ? '#4f80ba' : '#7f93d6',
    bel = male ? '#f5f0e4' : '#f3e4bc',
    q = mid ? 1.12 : 1,
    blot = (o, r, list) => {
      for (const s of sides)
        for (const [lon, lat, w] of list)
          patch(
            g.isGroup ? o.g : o.g,
            o.o,
            r,
            s * lon,
            lat,
            w,
            w * 0.9,
            spot,
            s * 0.4,
            (t) => 0.92 + 0.13 * Math.cos(3 * t),
          );
    };
  if (last) return nidoRoyal(g, male, c, inner, spot, bel);
  const B = [0, 0.3 * q, -0.06],
    br = [0.2 * q, 0.19 * q, 0.26 * q];
  ell(g, ...B, ...br, c, 0, 0, 0, 2);
  blot({ g, o: B }, br, [
    [1.3, 0.4, 0.2],
    [2.0, 0.15, 0.22],
    [1.65, -0.3, 0.16],
    [2.6, 0.5, 0.17],
  ]);
  for (let i = 0; i < (mid ? 5 : 3); i++)
    fang(
      g,
      [0, B[1] + br[1] * 0.85, 0.08 - i * 0.09],
      [0, B[1] + br[1] + (male ? 0.13 : 0.08) * q, 0.02 - i * 0.1],
      (mid ? 0.05 : 0.04) * q,
      spot,
    );
  legs4(g, {
    x: 0.13 * q,
    y: 0.22 * q,
    z: 0.15 * q,
    l: 0.2 * q,
    w: 0.058 * q,
    d: 0.064 * q,
    c,
    claw: ivory,
    wide: 1.1,
  });
  const h = joint(g, 'head', 0, 0.42 * q, 0.2 * q),
    r = skull(
      h,
      'nidoran skull',
      [0.2 * q, 0.175 * q, 0.185 * q],
      muzzle({ fwd: 0.38, drop: 0.14, wide: 0.6, top: 0.15, from: 0.3, pinch: 0.3 }),
      c,
    );
  eyes(h, O, r, {
    lon: 0.72,
    lat: 0.18,
    w: 0.046 * q,
    h: (mid ? 0.036 : 0.05) * q,
    style: mid ? 'angry' : 'white',
    iris: '#c9403c',
    fill: 0.6,
    angle: mid ? 0.24 : 0.1,
  });
  fang(
    h,
    [0, r[1] * 0.62, r[2] * 0.6],
    [0, r[1] + (male ? (mid ? 0.2 : 0.15) : 0.045) * q, r[2] * 0.95],
    (male ? 0.045 : 0.026) * q,
    male ? '#f1e8d2' : c,
  );
  trace(
    h,
    O,
    r,
    [
      [-0.5, -0.4],
      [-0.25, -0.5],
      [0, -0.44],
      [0.25, -0.5],
      [0.5, -0.4],
    ],
    0.0045,
    spot,
  );
  for (const s of sides) {
    const e = joint(
        h,
        'ear' + S(s),
        s * r[0] * 0.66,
        r[1] * 0.66,
        -0.045,
        0,
        0,
        -s * (male ? 0.5 : 0.62),
      ),
      L = (male ? 0.3 : 0.24) * q,
      w = (male ? 0.1 : 0.115) * q;
    // A long ear is a deep cup: the paler lining lies in the hollow, not on a pad before it.
    scoop(
      e,
      [
        [0, -0.04, 0, w * 0.5, w * 0.36],
        [s * 0.01, L * 0.3, 0, w, w * 0.4],
        [s * 0.016, L * 0.65, -0.01, w * 0.86, w * 0.34],
        [s * 0.012, L * 0.9, -0.018, w * 0.45, w * 0.2],
        [0, L, -0.022, 0.004, 0.004],
      ],
      c,
      inner,
      { n: 18, cup: (t) => 1.5 * Math.sin(PI * Math.min(1, t / 0.9)) ** 0.7, rim: 0.84 },
    );
    patch(h, O, r, s * 1.6, 0.25, 0.2, 0.2, spot, 0, (t) => 0.92 + 0.13 * Math.cos(3 * t));
    const t = surf(h, O, r, s * (mid ? 0.42 : 0.1), mid ? -0.44 : -0.5, 0);
    fang(t, [0, 0.008, 0.002], [0, mid ? -0.04 : -0.03, 0.008], mid ? 0.014 : 0.012, ivory);
    const nz = surf(h, O, r, s * 0.1, -0.12, 0.001);
    ell(nz, 0, 0, 0, 0.007, 0.005, 0.004, spot, 0, 0, 0, 0);
    if (!mid)
      for (const [a0, y] of [
        [0.07, -0.05],
        [-0.05, -0.1],
      ])
        line(
          h,
          [
            [s * r[0] * 0.55, y, r[2] * 0.95],
            [s * (r[0] + 0.05), y + a0 * 0.4, r[2] * 0.85],
            [s * (r[0] + 0.12), y + a0, r[2] * 0.68],
          ],
          0.0022,
          '#5a4a5e',
        );
  }
  const t = joint(g, 'tail', 0, 0.28 * q, -0.3 * q);
  tube(
    t,
    [
      [0, 0.02, 0.08, 0.06],
      [0, 0, -0.03, 0.055],
      [0.02, 0.02, -0.14, 0.03],
      [0.04, 0.06, -0.22, 0.004],
    ],
    c,
    12,
  );
  return { h: mid ? 1.03 : 0.77, gait: 'quad' };
}
// Sandshrew and Sandslash.
function sand(g, n) {
  const sl = n === 'sandslash',
    c = sl ? '#e6bf58' : '#eac659',
    ln = '#b88d36',
    bel = '#f9f2de',
    quill = '#8f5d3e',
    q = sl ? 1.1 : 1,
    B = [0, 0.37, -0.03],
    br = [0.24 * q, 0.3 * q, 0.23 * q];
  ell(g, ...B, ...br, c, 0, 0, 0, 2);
  patch(g, B, br, 0, -0.1, 0.92, 1.18, bel);
  const back = (lat, from = 1.2) =>
    Array.from({ length: 13 }, (_, i) => [from + ((TAU - 2 * from) * i) / 12, lat]);
  if (!sl) {
    for (const lat of [0.62, 0.27, -0.08, -0.43]) trace(g, B, br, back(lat), 0.006, ln);
    for (let k = 0; k < 4; k++)
      for (let a = 1.55 + (k % 2) * 0.33; a < TAU - 1.5; a += 0.66)
        trace(
          g,
          B,
          br,
          [
            [a, 0.62 - k * 0.35],
            [a, 0.27 - k * 0.35],
          ],
          0.006,
          ln,
        );
  }
  const h = joint(g, 'head', 0, 0.74 * q, 0.06),
    r = skull(
      h,
      'sandshrew skull',
      [0.2 * q, 0.18 * q, 0.19 * q],
      muzzle({ fwd: 0.42, drop: 0.16, wide: 0.62, top: 0.2, from: 0.25, pinch: 0.4 }),
      c,
    );
  patch(h, O, r, 0, -0.62, 0.95, 0.62, bel);
  if (!sl) {
    for (const lat of [0.75, 0.38]) trace(h, O, r, back(lat, 1.35), 0.006, ln);
    for (const a of [1.75, 2.45, PI, TAU - 2.45, TAU - 1.75])
      trace(
        h,
        O,
        r,
        [
          [a, 0.75],
          [a, 0.38],
        ],
        0.006,
        ln,
      );
  }
  eyes(h, O, r, {
    lon: 0.7,
    lat: 0.16,
    w: 0.036 * q,
    h: (sl ? 0.034 : 0.046) * q,
    style: sl ? 'white' : 'dark',
    iris: '#2b3550',
    angle: sl ? 0.22 : 0.04,
  });
  const tip = surf(h, O, r, 0, -0.14, 0.002);
  ell(tip, 0, 0, 0, 0.022, 0.016, 0.012, '#4a3f3a');
  for (const s of sides) {
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.72, r[1] * 0.62, -0.05, 0, 0, -s * 0.4);
    tube(
      e,
      [
        [0, -0.03, 0, 0.04, 0.03],
        [0, 0.04, 0, 0.045, 0.03],
        [s * 0.01, sl ? 0.14 : 0.09, -0.01, 0.004, 0.004],
      ],
      c,
      10,
    );
    const a = joint(g, 'arm' + S(s), s * 0.2 * q, 0.5 * q, 0.05, 0, 0, s * 0.1);
    tube(
      a,
      [
        [-s * 0.05, 0.02, 0, 0.02],
        [0, 0, 0, 0.06 * q],
        [s * 0.04, -0.08, 0.04, 0.055 * q],
        [s * 0.05, -0.15, 0.1, 0.05 * q],
      ],
      c,
      12,
    );
    for (const i of sl ? [-1, 1] : [-1, 0, 1])
      fang(
        a,
        [s * 0.05 + i * 0.025, -0.16, 0.12],
        [s * 0.05 + i * 0.04, sl ? -0.3 : -0.2, sl ? 0.26 : 0.19],
        sl ? 0.032 : 0.02,
        ivory,
      );
    const l = joint(g, 'leg' + S(s), s * 0.13 * q, 0.16, 0.0);
    ell(l, 0, -0.01, 0.02, 0.085 * q, 0.09 * q, 0.1 * q, c);
    ell(l, s * 0.01, -0.105, 0.07, 0.075 * q, 0.045 * q, 0.12 * q, c);
    for (const i of [-1, 1])
      fang(
        l,
        [s * 0.01 + i * 0.03, -0.115, 0.16],
        [s * 0.01 + i * 0.04, -0.135, 0.22],
        0.02,
        ivory,
      );
  }
  const t = joint(g, 'tail', 0, 0.2, -0.2 * q);
  tube(
    t,
    [
      [0, 0.03, 0.08, 0.1 * q],
      [0, 0, -0.06, 0.1 * q, 0.095 * q],
      [0, 0.0, -0.2, 0.065 * q, 0.06 * q],
      [0, 0.03, -0.32 * q, 0.004, 0.004],
    ],
    c,
    14,
  );
  if (sl) {
    // the mantle of quills, from the crown down the back
    for (let row = 0; row < 6; row++)
      for (let i = -2; i <= 2; i++) {
        const lon = PI + i * 0.36 + (row % 2) * 0.18,
          lat = 0.95 - row * 0.3,
          o = row < 1 ? [0, 0.74 * q + 0.03, 0.03] : B,
          rr = row < 1 ? [0.19, 0.17, 0.18] : br,
          f = surf(g, o, rr, lon, row < 1 ? 0.6 : lat, -0.02);
        blade(
          f,
          [0, 0, 0],
          [0, 0.1 + (2 - Math.abs(i)) * 0.012, 0.2],
          0.062,
          0.03,
          (row + i) % 2 ? quill : '#7a4d34',
          [0, 0, 0],
          7,
        );
      }
  }
  return { h: sl ? 1.2 : 0.83 };
}
// Meowth and Persian.
function cat(g, n) {
  if (n === 'persian') return persian(g);
  const c = '#f6e6b2',
    brown = '#8d5c3c';
  loft(
    g,
    [
      [0, 0.2, -0.02, 0.05],
      [0, 0.26, -0.01, 0.125, 0.11],
      [0, 0.38, 0, 0.13, 0.115],
      [0, 0.5, 0.01, 0.1, 0.09],
      [0, 0.56, 0.02, 0.06, 0.06],
    ],
    c,
    { n: 18 },
  );
  for (const s of sides) {
    const l = joint(g, 'leg' + S(s), s * 0.08, 0.25, 0);
    tube(
      l,
      [
        [0, 0.04, 0, 0.03],
        [0, 0, 0, 0.06],
        [s * 0.01, -0.1, 0.01, 0.05],
        [s * 0.012, -0.17, 0.02, 0.045],
      ],
      c,
      12,
    );
    ell(l, s * 0.014, -0.2, 0.055, 0.06, 0.04, 0.1, brown);
    const a = joint(g, 'arm' + S(s), s * 0.115, 0.48, 0.02, 0, 0, s * 0.15);
    tube(
      a,
      [
        [-s * 0.04, 0.02, 0, 0.02],
        [0, 0, 0, 0.042],
        [s * 0.05, -0.08, 0.03, 0.036],
        [s * 0.065, -0.17, 0.08, 0.034],
      ],
      c,
      10,
    );
    ell(a, s * 0.066, -0.185, 0.09, 0.042, 0.04, 0.042, c);
    for (const i of [-1, 0, 1])
      fang(
        a,
        [s * 0.066 + i * 0.02, -0.195, 0.115],
        [s * 0.066 + i * 0.026, -0.21, 0.15],
        0.011,
        ivory,
      );
  }
  const h = joint(g, 'head', 0, 0.72, 0.03),
    r = [0.25, 0.2, 0.2];
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  eyes(h, O, r, {
    lon: 0.5,
    lat: 0.1,
    w: 0.058,
    h: 0.066,
    style: 'white',
    iris: '#2c2426',
    fill: 0.3,
    pupil: '#2c2426',
    angle: 0.12,
  });
  trace(
    h,
    O,
    r,
    [
      [-0.4, -0.3],
      [-0.2, -0.42],
      [0, -0.3],
      [0.2, -0.42],
      [0.4, -0.3],
    ],
    0.005,
    '#6a4a3a',
  );
  const tip = surf(h, O, r, 0, -0.2, 0.001);
  ell(tip, 0, 0, 0, 0.012, 0.008, 0.006, '#c98a84', 0, 0, 0, 0);
  for (const s of sides) {
    const t = surf(h, O, r, s * 0.2, -0.38, 0);
    fang(t, [0, 0.006, 0.002], [0, -0.03, 0.008], 0.011, ivory);
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.62, r[1] * 0.7, -0.03, 0, 0, -s * 0.35);
    tube(
      e,
      [
        [0, -0.04, 0, 0.06, 0.04],
        [0, 0.04, 0, 0.07, 0.045],
        [s * 0.01, 0.13, -0.01, 0.04, 0.026],
        [s * 0.015, 0.2, -0.02, 0.003, 0.003],
      ],
      '#3a3033',
      12,
    );
    leaf(e, [0, 0.0, 0.035], [s * 0.012, 0.16, -0.004], 0.04, 0.014, '#e9a0a0');
    for (const [a0, y] of [
      [0.1, -0.16],
      [-0.07, -0.24],
    ])
      line(
        h,
        [
          [s * r[0] * 0.8, y, 0.1],
          [s * (r[0] + 0.06), y + a0 * 0.3, 0.09],
          [s * (r[0] + 0.13), y + a0, 0.06],
        ],
        0.005,
        '#7a6a5c',
      );
    line(
      h,
      [
        [s * 0.05, r[1] * 0.95, 0.04],
        [s * 0.08, r[1] + 0.06, 0.02],
        [s * 0.12, r[1] + 0.1, -0.01],
      ],
      0.005,
      '#7a6a5c',
    );
  }
  const coin = frame(h, 0, r[1] * 0.78, r[2] * 0.6, -0.5);
  ell(coin, 0, 0.05, 0, 0.055, 0.1, 0.022, '#b98a2f');
  ell(coin, 0, 0.052, 0.012, 0.046, 0.09, 0.018, '#f6cf55');
  line(
    coin,
    [
      [-0.022, 0.03, 0.03],
      [-0.005, 0.07, 0.034],
      [0.003, 0.105, 0.03],
    ],
    0.006,
    '#d9a83a',
  );
  const t = joint(g, 'tail', 0, 0.26, -0.11);
  tube(
    t,
    [
      [0, 0, 0.03, 0.03],
      [0.05, 0.0, -0.09, 0.03],
      [0.14, 0.07, -0.17, 0.028],
      [0.2, 0.2, -0.2, 0.027],
      [0.24, 0.3, -0.18, 0.028],
    ],
    c,
    10,
  );
  swirl(t, [0.27, 0.34, -0.17], [1, 0, 0.2], [0, 1, 0], 0.05, 0.012, 0.03, 1.1, brown, 9);
  return { h: 0.89 };
}
// Mankey and Primeape: a ball of shaggy fur with a pig's snout.
function monkey(g, n) {
  const evo = n === 'primeape',
    c = evo ? '#efe2c6' : '#f3e9d0',
    tan = '#a8754f',
    h = joint(g, 'head', 0, 0.52, 0),
    r = evo ? [0.34, 0.33, 0.31] : [0.3, 0.29, 0.28];
  // Shag is a coat over one body. Broad locks are sculpted into its surface; only a few
  // slender guard tufts break the silhouette, instead of separate clods buried in the cheeks.
  const fleece = paint(c, 'fur', {
      size: evo ? 0.037 : 0.031,
      flow: [0, -0.87, -0.43],
      finish: 0.38,
    }),
    mask = marking(
      fleece,
      paint(c, 'fur', { size: 0.0045, flow: [0, -0.42, -1] }),
      (x, y, z) => ease((z - 0.51) * 3) * ease((0.61 - Math.abs(x)) * 5) * ease((0.66 - y) * 5),
    );
  r.shape = (x, y, z) => {
    const exposed = 1 - ease((z - 0.43) * 2.5),
      u = Math.atan2(x, z),
      locks = exposed * (0.033 * Math.sin(11 * u + 4 * y) + 0.019 * Math.sin(19 * u - 5 * y)),
      cheek = 0.08 * Math.exp(-((y + 0.11) ** 2) / 0.21),
      brow =
        0.047 * Math.exp(-((Math.abs(x) - 0.46) ** 2) / 0.06 - (y - 0.38) ** 2 / 0.07) * ease(z);
    return [x * (1 + locks + cheek - 0.047 * y), y * (1 + locks * 0.4), z * (1 + locks) + brow];
  };
  sculpt(h, evo ? 'primeape shag' : 'mankey shag', r.shape, 0, 0, 0, ...r, mask, 0, 0, 0, 48);
  for (let i = 0; i < 25; i++) {
    const lon = i * 2.39996,
      lat = Math.asin(-0.82 + (1.7 * i) / 24),
      x = Math.sin(lon) * Math.cos(lat),
      y = Math.sin(lat),
      z = Math.cos(lon) * Math.cos(lat);
    if (z > 0.38) continue;
    const [a, b, d] = r.shape(x, y, z);
    blade(
      h,
      [a * r[0] * 0.95, b * r[1] * 0.98, d * r[2] * 0.96],
      [a * r[0] * 1.1, b * r[1] - 0.043, d * r[2] * 1.1],
      0.019 + (i % 3) * 0.002,
      0.009,
      fleece,
      [0, -0.009, -0.006],
      7,
    );
  }
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.5,
      lat: 0.16,
      w: 0.062,
      h: 0.036,
      sclera: '#f8f4e8',
      iris: '#3a2d2e',
      angle: 0.34,
    });
    if (!evo) {
      const e = joint(h, 'ear' + S(s), s * r[0] * 0.66, r[1] * 0.72, -0.03, 0, 0, -s * 0.5);
      tube(
        e,
        [
          [0, -0.04, 0, 0.05, 0.035],
          [0, 0.04, 0, 0.055, 0.035],
          [s * 0.01, 0.13, -0.01, 0.004, 0.004],
        ],
        c,
        10,
      );
      leaf(e, [0, 0, 0.03], [s * 0.008, 0.1, 0], 0.03, 0.012, tan);
    }
    const a = joint(g, 'arm' + S(s), s * r[0] * 0.82, 0.52, 0.02, 0, 0, s * (evo ? 0.5 : 0.3));
    tube(
      a,
      [
        [-s * 0.06, 0.02, 0, 0.03],
        [0, 0, 0, 0.055],
        [s * 0.1, -0.08, 0.02, 0.05],
        [s * 0.15, -0.2, 0.08, 0.05],
        [s * 0.15, -0.26, 0.12, 0.052],
      ],
      evo ? c : c,
      12,
    );
    if (evo)
      pipe(
        a,
        [
          [s * 0.15, -0.2, 0.08, 0.062],
          [s * 0.15, -0.25, 0.113, 0.062],
        ],
        '#6f6d76',
        14,
      );
    loft(
      a,
      [
        [s * 0.15, -0.247, 0.115, 0.043, 0.047],
        [s * 0.15, -0.274, 0.134, 0.066, 0.056],
        [s * 0.15, -0.307, 0.15, 0.078, 0.062],
        [s * 0.15, -0.329, 0.17, 0.066, 0.044],
      ],
      tan,
      { n: 15 },
    );
    for (const i of [-1, 0, 1])
      tube(
        a,
        [
          [s * 0.15 + i * 0.039, -0.305, 0.176, 0.023],
          [s * 0.15 + i * 0.041, -0.321, 0.205, 0.024],
          [s * 0.15 + i * 0.039, -0.341, 0.209, 0.019],
          [s * 0.15 + i * 0.036, -0.348, 0.19, 0.011],
        ],
        tan,
        9,
      );
    tube(
      a,
      [
        [s * 0.101, -0.28, 0.155, 0.023],
        [s * 0.085, -0.303, 0.185, 0.023],
        [s * 0.103, -0.321, 0.199, 0.014],
      ],
      tan,
      9,
    );
    const l = joint(g, 'leg' + S(s), s * 0.15, 0.28, 0.0);
    tube(
      l,
      [
        [0, 0.06, 0, 0.03],
        [0, 0, 0, 0.055],
        [s * 0.01, -0.1, 0.01, 0.048],
        [s * 0.012, -0.19, 0.02, 0.05],
      ],
      c,
      12,
    );
    if (evo)
      pipe(
        l,
        [
          [s * 0.011, -0.12, 0.012, 0.06],
          [s * 0.012, -0.17, 0.018, 0.06],
        ],
        '#6f6d76',
        14,
      );
    ell(l, s * 0.014, -0.225, 0.06, 0.07, 0.045, 0.12, tan);
    for (const i of [-1, 1]) ell(l, s * 0.014 + i * 0.03, -0.228, 0.16, 0.03, 0.03, 0.045, tan);
  }
  const sn = frame(h, 0, -0.04, r[2] * 0.93, -0.05);
  const nr = [0.102, 0.068, 0.071];
  nr.shape = (x, y, z) => {
    const naris = Math.exp(-((Math.abs(x) - 0.4) ** 2) / 0.021 - (y - 0.06) ** 2 / 0.1) * ease(z);
    return [x * (1 - 0.11 * y), y * (1 - 0.09 * Math.max(0, -y)), z - 0.27 * naris];
  };
  sculpt(
    sn,
    'ape nasal disc',
    nr.shape,
    0,
    0,
    0,
    ...nr,
    paint('#d7978d', 'skin', { size: 0.00045, finish: 0.78 }),
    0,
    0,
    0,
    34,
  );
  for (const s of sides)
    patch(
      sn,
      O,
      nr,
      s * 0.42,
      0.063,
      0.123,
      0.25,
      paint('#805553', 'skin', { size: 0.0003, finish: 0.73 }),
      s * 0.075,
      null,
      0.001,
    );
  if (evo) {
    const v = surf(h, O, r, 0.85, 0.72, 0.004);
    for (const s of sides) {
      line(
        v,
        [
          [s * 0.012, 0.012, 0],
          [s * 0.035, 0.04, 0.003],
        ],
        0.007,
        '#c9605a',
      );
      line(
        v,
        [
          [s * 0.012, -0.012, 0],
          [s * 0.035, -0.04, 0.003],
        ],
        0.007,
        '#c9605a',
      );
    }
  } else {
    const t = joint(g, 'tail', 0, 0.36, -0.24);
    tube(
      t,
      [
        [0, 0, 0.04, 0.03],
        [0.08, -0.01, -0.12, 0.03],
        [0.2, 0.06, -0.2, 0.028],
        [0.25, 0.2, -0.19, 0.027],
        [0.23, 0.3, -0.15, 0.027],
      ],
      c,
      10,
    );
    ell(t, 0.225, 0.33, -0.14, 0.05, 0.055, 0.05, tan);
  }
  return { h: evo ? 1.13 : 0.87 };
}
function snorlax(g) {
  const c = '#537e82',
    be = '#efdcac',
    r = [0.334, 0.258, 0.297];
  // as wide as it is tall
  ell(g, 0, 0.645, -0.027, 0.605, 0.603, 0.5, c, 0, 0, 0, 2);
  patch(g, [0, 0.645, -0.027], [0.605, 0.603, 0.5], 0, -0.015, 1.17, 1.13, be);
  const h = joint(g, 'head', 0, 1.121, 0.057);
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  // the pale face: the dark fur comes down to a point between the brows
  patch(h, O, r, 0, -0.095, 1.18, 0.84, be, 0, (t) => 1 + 0.055 * Math.cos(3 * t));
  mark(
    h,
    O,
    r,
    [
      [-0.3, 0.78],
      [-0.2, 0.56],
      [-0.08, 0.45],
      [0, 0.38],
      [0.08, 0.45],
      [0.2, 0.56],
      [0.3, 0.78],
    ],
    c,
    0.0095,
  );
  for (const s of sides) {
    fang(h, [s * 0.208, 0.154, -0.028], [s * 0.264, 0.335, -0.065], 0.098, c);
    eye(h, O, r, s, { lon: 0.48, lat: 0.116, style: 'slit', w: 0.071, h: 0.047, lid: be });
    // short heavy arms that end in five pale claws
    const a = arm(g, s, 0.475, 0.86, 0.02, 0.371, 0.16, c, { out: 0.103, front: 0.119 });
    for (let k = 0; k < 5; k++) {
      const u = (k - 2) / 2;
      fang(
        a,
        [s * 0.103 + u * 0.085, -0.345 - (1 - u * u) * 0.03, 0.15 + (1 - u * u) * 0.05],
        [s * 0.103 + u * 0.11, -0.4 - (1 - u * u) * 0.04, 0.21 + (1 - u * u) * 0.06],
        0.028,
        ivory,
      );
    }
    const j = joint(g, 'leg' + side(s), s * 0.335, 0.177, 0.2);
    foot(j, 0, -0.035, 0.118, 0.195, 0.145, 0.215, be, ivory, 3);
    ell(j, 0, -0.035, 0.285, 0.118, 0.085, 0.057, '#ae926e');
  }
  mouthStroke(
    h,
    [
      [-0.11, -0.072, 0.262],
      [-0.05, -0.08, 0.288],
      [0, -0.076, 0.296],
      [0.05, -0.08, 0.288],
      [0.11, -0.072, 0.262],
    ],
    0.009,
    ink,
  );
  // two small fangs stand up from the lower jaw
  for (const s of sides)
    fang(h, [s * 0.088, -0.082, 0.272], [s * 0.086, -0.03, 0.286], 0.016, ivory);
  return { h: 2.19 };
}
// Vulpix and Ninetales.
function fox(g, n) {
  const nine = n === 'ninetales',
    c = nine ? '#f1da98' : '#b9603f',
    bel = nine ? '#faf1d2' : '#f6dba8',
    paw = nine ? c : '#8c4734',
    tipC = nine ? '#ee9d45' : '#e98f48',
    q = nine ? 1.18 : 1;
  const lg = nine ? 0.36 : 0.25;
  trunk(g, { y: 0.4 * q, len: 0.42 * q, w: 0.125 * q, d: 0.14 * q, c, belly: bel, half: 0.9 });
  legs4(g, {
    x: 0.085 * q,
    y: 0.36 * q,
    z: 0.17 * q,
    l: lg * q,
    w: (nine ? 0.044 : 0.05) * q,
    d: (nine ? 0.05 : 0.056) * q,
    c,
    feet: paw,
  });
  tube(
    g,
    [
      [0, 0.42 * q, 0.17 * q, 0.1, 0.11],
      [0, 0.53 * q, 0.25 * q, 0.085, 0.09],
      [0, 0.62 * q, 0.3 * q, 0.08, 0.08],
    ],
    c,
    14,
  );
  const h = joint(g, 'head', 0, 0.68 * q, 0.33 * q),
    r = skull(
      h,
      nine ? 'ninetales skull' : 'vulpix skull',
      nine ? [0.14, 0.13, 0.145] : [0.165, 0.15, 0.155],
      muzzle({ fwd: nine ? 0.75 : 0.5, drop: 0.2, wide: 0.5, top: 0.15, from: 0.3, pinch: 0.5 }),
      c,
    );
  const tip = surf(h, O, r, 0, -0.1, 0.002);
  ell(tip, 0, 0, 0, 0.018, 0.013, 0.012, '#3a2c2c');
  trace(
    h,
    O,
    r,
    [
      [-0.4, -0.5],
      [-0.18, -0.58],
      [0, -0.5],
      [0.18, -0.58],
      [0.4, -0.5],
    ],
    0.004,
    '#5a3328',
  );
  if (nine)
    for (const s of sides)
      keenEye(h, O, r, s, {
        lon: 0.72,
        lat: 0.16,
        w: 0.034,
        h: 0.022,
        sclera: '#f8f3e6',
        iris: '#cf3f3c',
        angle: 0.3,
      });
  else eyes(h, O, r, { lon: 0.66, lat: 0.14, w: 0.036, h: 0.046, style: 'dark', iris: '#6b3a2a' });
  for (const s of sides)
    foxEar(
      h,
      s,
      r[0] * 0.62,
      r[1] * 0.7,
      -0.045,
      nine ? 0.05 : 0.062,
      nine ? 0.22 : 0.17,
      c,
      nine ? '#e2c27c' : '#8a4636',
      null,
      0.32,
    );
  const top = joint(h, 'crest', 0, r[1] * 0.82, 0.03);
  if (nine) {
    for (const i of [-1, 0, 1])
      blade(
        top,
        [i * 0.03, -0.02, 0.02],
        [i * 0.05, 0.1, -0.2 + Math.abs(i) * 0.04],
        0.05,
        0.03,
        c,
        [0, 0.05, 0],
        8,
      );
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      tuft(
        g,
        [Math.sin(a) * 0.08, 0.5 * q, 0.24 * q + Math.cos(a) * 0.08],
        [Math.sin(a) * 0.17, 0.36 * q, 0.22 * q + Math.cos(a) * 0.16],
        0.06,
        0.035,
        bel,
      );
    }
  } else
    for (const i of [-1, 0, 1])
      swirl(
        top,
        [i * 0.06, 0.02 - Math.abs(i) * 0.02, 0.06],
        [1, 0, 0],
        [0, 1, 0.3],
        0.045,
        0.01,
        0.034,
        1.2,
        tipC,
        9,
      );
  const t = joint(g, 'tail', 0, 0.42 * q, -0.23 * q),
    count = nine ? 9 : 6;
  for (let i = 0; i < count; i++) {
    const a = ((i - (count - 1) / 2) / ((count - 1) / 2)) * (nine ? 1.15 : 0.95),
      sx = Math.sin(a),
      k = (nine ? 1.5 : 1) * (1 - 0.12 * Math.abs(sx)),
      up = 1 - 0.35 * Math.abs(sx),
      pts = [
        [sx * 0.02, 0, 0.03, 0.03],
        [sx * 0.1 * k, 0.07 * up, -0.11 * k, 0.055],
        [sx * 0.22 * k, 0.2 * up, -0.23 * k, 0.07],
        [sx * 0.3 * k, 0.36 * up, -0.3 * k, 0.062],
        [sx * 0.33 * k, 0.48 * up, -0.31 * k, 0.045],
      ];
    tube(t, pts, nine ? c : tipC, 12);
    tube(
      t,
      [
        [sx * 0.33 * k, 0.47 * up, -0.31 * k, 0.046],
        [sx * 0.32 * k, 0.56 * up, -0.28 * k, 0.034],
        [sx * 0.28 * k, 0.6 * up, -0.22 * k, 0.02],
        [sx * 0.25 * k, 0.57 * up, -0.18 * k, 0.006],
      ],
      tipC,
      12,
    );
  }
  return { h: nine ? 1.36 : 0.85, gait: 'quad' };
}
// Growlithe and Arcanine.
function hound(g, n) {
  const arc = n === 'arcanine',
    c = '#f08b39',
    cr = '#f8e6b4',
    blk = '#3a3133',
    q = arc ? 1.22 : 1;
  trunk(g, { y: 0.46 * q, len: 0.46 * q, w: 0.15 * q, d: 0.17 * q, c, belly: cr, half: 0.75 });
  for (const z of [-0.16, -0.04, 0.08])
    for (const s of sides)
      blade(
        g,
        [s * 0.02, (0.46 + 0.172) * q, z * q],
        [s * 0.16 * q, (0.46 + 0.02) * q, (z - 0.05) * q],
        0.035 * q,
        0.012,
        blk,
        [0, 0.03 * q, 0],
        7,
      );
  legs4(g, {
    x: 0.105 * q,
    y: 0.4 * q,
    z: 0.19 * q,
    l: (arc ? 0.37 : 0.31) * q,
    w: (arc ? 0.066 : 0.064) * q,
    d: 0.072 * q,
    c,
    feet: arc ? cr : c,
    claw: arc ? ivory : null,
  });
  if (arc)
    for (const s of sides)
      for (const f of sides)
        for (let k = 0; k < 3; k++)
          tuft(
            g,
            [s * 0.1 * q, (0.3 - k * 0.07) * q, (f * 0.19 - 0.05) * q],
            [s * 0.11 * q, (0.19 - k * 0.07) * q, (f * 0.19 - 0.16) * q],
            0.05,
            0.03,
            cr,
          );
  tube(
    g,
    [
      [0, 0.5 * q, 0.19 * q, 0.13 * q, 0.14 * q],
      [0, 0.62 * q, 0.28 * q, 0.11 * q, 0.115 * q],
      [0, 0.72 * q, 0.33 * q, 0.1 * q, 0.1 * q],
    ],
    c,
    16,
  );
  const ruffN = arc ? 13 : 9;
  for (let i = 0; i < ruffN; i++) {
    const a = (i / ruffN) * TAU,
      R = arc ? 0.2 : 0.13;
    tuft(
      g,
      [Math.sin(a) * R * 0.5 * q, 0.6 * q + Math.cos(a) * 0.04, 0.27 * q + Math.cos(a) * R * 0.3],
      [
        Math.sin(a) * R * 1.25 * q,
        (0.44 - (i % 2) * 0.03) * q,
        0.24 * q + Math.cos(a) * R * 1.1 * q,
      ],
      0.075 * q,
      0.045 * q,
      cr,
    );
  }
  const h = joint(g, 'head', 0, 0.78 * q, 0.36 * q),
    r = skull(
      h,
      'growlithe skull',
      [0.175, 0.16, 0.165],
      muzzle({ fwd: 0.5, drop: 0.2, wide: 0.55, top: 0.12, from: 0.3, pinch: 0.3 }),
      c,
    );
  patch(h, O, r, 0, -0.42, 0.5, 0.5, cr);
  const tip = surf(h, O, r, 0, -0.08, 0.002);
  ell(tip, 0, 0, 0, 0.024, 0.017, 0.014, blk);
  trace(
    h,
    O,
    r,
    [
      [-0.36, -0.52],
      [-0.16, -0.6],
      [0, -0.5],
      [0.16, -0.6],
      [0.36, -0.52],
    ],
    0.0045,
    '#5a3a2a',
  );
  eyes(h, O, r, {
    lon: 0.68,
    lat: 0.15,
    w: 0.034,
    h: arc ? 0.032 : 0.042,
    style: arc ? 'angry' : 'dark',
    iris: '#5a3a2e',
    angle: arc ? 0.2 : 0,
  });
  for (const s of sides) {
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.66, r[1] * 0.66, -0.05, 0, 0, -s * 0.3);
    ell(e, 0, 0.06, 0, 0.062, 0.085, 0.03, c);
    ell(e, 0, 0.055, 0.016, 0.04, 0.058, 0.02, arc ? '#6a4a3a' : cr);
    mark(
      h,
      O,
      r,
      [
        [s * 1.0, 0.5],
        [s * 1.5, 0.62],
        [s * 1.75, 0.3],
        [s * 1.3, 0.34],
      ],
      blk,
    );
  }
  const top = joint(h, 'crest', 0, r[1] * 0.8, 0.03);
  for (const i of arc ? [-2, -1, 0, 1, 2] : [-1, 0, 1])
    tuft(
      top,
      [i * 0.035, -0.03, 0.02],
      [i * 0.075, 0.11 + (i % 2 ? 0 : 0.03), -0.05 - Math.abs(i) * 0.02],
      0.06,
      0.04,
      cr,
    );
  const t = joint(g, 'tail', 0, 0.5 * q, -0.25 * q);
  loft(
    t,
    [
      [0, 0, 0.04, 0.04],
      [0, 0.07, -0.08, 0.09, 0.085],
      [0, 0.22, -0.16, 0.12, 0.11],
      [0, 0.38, -0.14, 0.115, 0.1],
      [0, 0.48, -0.05, 0.085, 0.075],
      [0, 0.5, 0.03, 0.03, 0.03],
    ],
    cr,
    { n: 14 },
  );
  return { h: arc ? 1.78 : 0.95, gait: 'quad' };
}
function persian(g) {
  const c = '#f1e2b2';
  // a big sleek cat: a long deep body on strong legs, not a spindly one
  trunk(g, { y: 0.47, len: 0.62, w: 0.148, d: 0.158, c, rise: 0.03, n: 22 });
  legs4(g, { x: 0.094, y: 0.43, z: 0.24, l: 0.4, w: 0.058, d: 0.068, c });
  tube(
    g,
    [
      [0, 0.5, 0.25, 0.11, 0.12],
      [0, 0.6, 0.33, 0.09, 0.095],
      [0, 0.685, 0.37, 0.08, 0.082],
    ],
    c,
    16,
  );
  const h = joint(g, 'head', 0, 0.755, 0.4),
    r = skull(
      h,
      'persian skull',
      [0.16, 0.135, 0.14],
      muzzle({ fwd: 0.22, drop: 0.12, wide: 0.5, top: 0.1, from: 0.4, pinch: 0.2 }),
      c,
    );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.56,
      lat: 0.1,
      w: 0.042,
      h: 0.026,
      sclera: '#f8f4e6',
      iris: '#b5403c',
      angle: 0.28,
    });
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.66, r[1] * 0.7, -0.03, 0, 0, -s * 0.4);
    tube(
      e,
      [
        [0, -0.03, 0, 0.05, 0.035],
        [0, 0.03, 0, 0.055, 0.035],
        [s * 0.01, 0.11, -0.01, 0.004, 0.004],
      ],
      '#3a3033',
      10,
    );
    leaf(e, [0, 0.0, 0.028], [s * 0.008, 0.085, 0], 0.03, 0.012, c);
    for (const [a0, y] of [
      [0.1, -0.04],
      [-0.08, -0.09],
    ])
      line(
        h,
        [
          [s * r[0] * 0.7, y, 0.1],
          [s * (r[0] + 0.08), y + a0 * 0.3, 0.1],
          [s * (r[0] + 0.17), y + a0, 0.07],
        ],
        0.005,
        '#5a4a40',
      );
    const t = surf(h, O, r, s * 0.2, -0.5, 0);
    fang(t, [0, 0.006, 0.002], [0, -0.026, 0.008], 0.009, ivory);
  }
  const tip = surf(h, O, r, 0, -0.16, 0.001);
  ell(tip, 0, 0, 0, 0.012, 0.008, 0.006, '#c98a84', 0, 0, 0, 0);
  trace(
    h,
    O,
    r,
    [
      [-0.36, -0.42],
      [-0.17, -0.52],
      [0, -0.4],
      [0.17, -0.52],
      [0.36, -0.42],
    ],
    0.0045,
    '#6a4a3a',
  );
  const gem = surf(h, O, r, 0, 0.62, 0.002);
  ell(gem, 0, 0, 0, 0.03, 0.036, 0.016, '#8f2f36');
  ell(gem, 0, 0.003, 0.008, 0.022, 0.028, 0.012, '#e0494c');
  // a long tail whose tip curls over
  const t = joint(g, 'tail', 0, 0.49, -0.36);
  tube(
    t,
    [
      [0, 0, 0.04, 0.04],
      [0.02, 0.02, -0.1, 0.036],
      [0.08, 0.12, -0.2, 0.031],
      [0.13, 0.28, -0.22, 0.028],
      [0.15, 0.4, -0.18, 0.027],
      [0.15, 0.475, -0.12, 0.026],
      [0.145, 0.49, -0.055, 0.025],
      [0.14, 0.455, -0.015, 0.024],
      [0.136, 0.415, -0.04, 0.022],
      [0.136, 0.42, -0.075, 0.016],
    ],
    c,
    10,
  );
  return { h: 1.06, gait: 'quad' };
}
// Nidoqueen and Nidoking.
function nidoRoyal(g, male, c, inner, spot, bel) {
  loft(
    g,
    [
      [0, 0.26, -0.04, 0.08],
      [0, 0.36, -0.03, 0.27, 0.25],
      [0, 0.6, 0, 0.3, 0.27],
      [0, 0.84, 0.03, 0.27, 0.23],
      [0, 1.0, 0.06, 0.2, 0.18],
      [0, 1.09, 0.085, 0.15, 0.145],
    ],
    c,
    { n: 26, belly: { col: bel, half: (t) => (male ? 1.0 - 0.3 * t : 0.85 - 0.1 * t) } },
  );
  if (male)
    for (const y of [0.5, 0.68])
      line(
        g,
        [
          [-0.2, y + 0.02, 0.2],
          [-0.1, y, 0.255],
          [0, y - 0.005, 0.27],
          [0.1, y, 0.255],
          [0.2, y + 0.02, 0.2],
        ],
        0.005,
        '#d8d2c2',
      );

  for (let i = 0; i < 5; i++)
    fang(
      g,
      [0, 1.0 - i * 0.15, -0.15 - (i > 2 ? 0.06 : 0.03 * i)],
      [0, 1.1 - i * 0.15, -0.31 - (i > 2 ? 0.06 : 0.03 * i)],
      male ? 0.075 : 0.06,
      spot,
    );
  const h = joint(g, 'head', 0, 1.22, 0.14),
    r = skull(
      h,
      'nidoking skull',
      [0.2, 0.175, 0.195],
      muzzle({ fwd: 0.48, drop: 0.14, wide: 0.8, top: 0.25, from: 0.2, pinch: 0.2 }),
      c,
    );
  if (!male) patch(h, O, r, 0, -0.7, 0.9, 0.5, bel);
  fang(
    h,
    [0, r[1] * 0.6, r[2] * 0.55],
    [0, r[1] + (male ? 0.26 : 0.1), r[2] * 0.9],
    male ? 0.06 : 0.04,
    male ? '#f1e8d2' : '#f1e8d2',
  );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.72,
      lat: 0.2,
      w: 0.042,
      h: 0.027,
      sclera: '#f6f3e6',
      iris: male ? '#2c282b' : '#2c282b',
      angle: 0.3,
    });
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.72, r[1] * 0.6, -0.05, 0, 0, -s * 0.55);
    tube(
      e,
      [
        [0, -0.04, 0, 0.05, 0.036],
        [s * 0.01, 0.07, 0, male ? 0.085 : 0.07, 0.04],
        [s * 0.014, male ? 0.2 : 0.14, -0.012, 0.045, 0.022],
        [0, male ? 0.27 : 0.19, -0.02, 0.004, 0.004],
      ],
      c,
      12,
    );
    leaf(e, [0, 0.01, 0.03], [s * 0.01, male ? 0.22 : 0.15, 0.0], male ? 0.05 : 0.04, 0.012, inner);
    if (male)
      for (let k = 0; k < 2; k++)
        fang(
          h,
          [s * 0.07, r[1] * 0.7, -0.03 - k * 0.09],
          [s * 0.1, r[1] + 0.09, -0.08 - k * 0.1],
          0.035,
          spot,
        );
    const t = surf(h, O, r, s * 0.34, -0.38, 0);
    fang(t, [0, 0.008, 0.002], [0, -0.04, 0.012], 0.015, ivory);
    const a = joint(g, 'arm' + S(s), s * 0.28, 0.92, 0.06, 0, 0, s * 0.12);
    tube(
      a,
      [
        [-s * 0.07, 0.03, -0.01, 0.03],
        [0, 0, 0, 0.09],
        [s * 0.05, -0.12, 0.03, 0.082],
        [s * 0.065, -0.23, 0.1, 0.07],
        [s * 0.055, -0.27, 0.17, 0.065],
      ],
      c,
      14,
    );
    for (const i of [-1, 0, 1])
      fang(
        a,
        [s * 0.055 + i * 0.035, -0.28, 0.2],
        [s * 0.055 + i * 0.048, -0.31, 0.28],
        0.022,
        ivory,
      );
    const l = joint(g, 'leg' + S(s), s * 0.18, 0.36, 0.0);
    ell(l, s * 0.02, -0.03, 0.03, 0.14, 0.17, 0.17, c);
    ell(l, s * 0.03, -0.25, 0.1, 0.11, 0.065, 0.17, c);
    for (const i of [-1, 0, 1])
      fang(
        l,
        [s * 0.03 + i * 0.06, -0.265, 0.23],
        [s * 0.03 + i * 0.072, -0.29, 0.32],
        0.03,
        ivory,
      );
  }
  trace(
    h,
    O,
    r,
    [
      [-0.7, -0.3],
      [-0.35, -0.4],
      [0, -0.42],
      [0.35, -0.4],
      [0.7, -0.3],
    ],
    0.006,
    spot,
  );
  const t = joint(g, 'tail', 0, 0.34, -0.2);
  loft(
    t,
    [
      [0, 0.06, 0.1, 0.14],
      [0, -0.02, -0.08, 0.15, 0.14],
      [0.03, -0.08, -0.3, 0.12, 0.11],
      [0.08, -0.06, -0.52, 0.075, 0.07],
      [0.12, 0.0, -0.68, 0.02, 0.02],
    ],
    c,
    { n: 16, belly: male ? { col: bel, half: 0.8, at: -PI / 2 } : null },
  );
  return { h: 1.78 };
}
export const mammalModels = {};
for (const [names, fn] of [
  ['pikachu raichu', pika],
  ['eevee jolteon vaporeon flareon', eevee],
  ['rattata raticate', rat],
  [
    'nidoranf nidoranm nidoran nidoranfemale nidoranmale nidorina nidorino nidoqueen nidoking',
    nido,
  ],
  ['sandshrew sandslash', sand],
  ['meowth persian', cat],
  ['vulpix ninetales', fox],
  ['growlithe arcanine', hound],
  ['mankey primeape', monkey],
  ['snorlax', snorlax],
])
  for (const n of names.split(' ')) mammalModels[n] = fn;
