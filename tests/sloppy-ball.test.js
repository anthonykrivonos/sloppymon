// The look of the Sloppy Ball, wherever one is made. It is a prison uniform: an off-white shell
// with four dark stripes level all round it, two above its middle and two below; and on its
// front, across the white middle, a plate in the colour of its kind with the number of the
// inmate, a little proud of the shell. Nothing else stands out of it, and nothing on it is pink
// or a skin tone. The best ball is gold with the same stripes. A ball drawn small keeps its
// stripes and its plate and leaves the digits out.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Room, tone } from '../src/interiors/kit.js';
import { ballMark, floorBall, wallBall, shelfBall, captureBall } from '../src/interiors/props.js';
import { fieldBall } from '../src/art/scenery/kit.js';
import { finishScenery } from '../src/art/scenery/stock.js';
import * as look from '../src/art/ball-look.js';
import {
  SHELL,
  STRIPE,
  EDGE,
  GOLD,
  NUMBER,
  STRIPES,
  PLATE,
  PLATES,
  LINE,
  DIGIT,
  BARS,
  GOLD_STOCK,
  BALL_STOCK,
  ballTint,
  ballDrawing,
  stripeSlice,
  plateOutline,
} from '../src/art/ball-look.js';
import { PART, RISE, backOf, ballSolid, paints } from '../src/art/ball-solid.js';
import { ENAMEL, ballGeometry, ballParts, looseBall } from '../src/art/loose-ball.js';
import { starterBall } from '../src/story/pallet-lab.js';
import { makeStage } from '../src/center/stage.js';
import { createEffects } from '../src/render/effects.js';
import { ball as ballIcon } from '../src/ui/handheld.js';
import { icon } from '../src/ui/marks.js';
import { bootScene } from '../src/boot-scene.js';
import { fieldmark, SMALL_ICON } from '../src/site/fieldmark.js';
import { STOCK } from '../src/interiors/stock.js';

// Colours are linear [r, g, b].
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
// Scenery weathers a pigment from vertex to vertex: the same paint, a little lighter or darker.
const samePaint = (a, b) =>
  a.every((v, i) => Math.abs(v / Math.max(...a) - b[i] / Math.max(...b)) < 0.06) ||
  // a dark paint has too little of any colour for that: it stays as dark, to a hair
  (Math.max(...a, ...b) < 0.06 && Math.hypot(...a.map((v, i) => v - b[i])) < 0.015);
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
/** Hue in degrees, saturation and value of an sRGB hex colour. */
function hsv(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255),
    hi = Math.max(r, g, b),
    d = hi - Math.min(r, g, b),
    hue = !d
      ? 0
      : (60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4)) %
        360;
  return { hue, s: hi ? d / hi : 0, v: hi };
}
/** A skin tone (a pale or middling red to orange) or a pink (a magenta or a pale red). */
function fleshy(hex) {
  const { hue, s, v } = hsv(hex),
    warm = hue >= 345 || hue <= 40;
  return (warm && s > 0.15 && s < 0.62 && v > 0.45) || (hue >= 285 && hue < 345 && s > 0.15);
}
const EPS = 1e-6;
/** The stripe that holds the height y, edges included, or none. */
const stripeAt = (y, slack = EPS) => STRIPES.find(([lo, hi]) => y >= lo - slack && y <= hi + slack);
/** Whether y lies properly inside a stripe, off its two edges. */
const insideStripe = (y, slack = EPS) =>
  STRIPES.some(([lo, hi]) => y > lo + slack && y < hi - slack);
const HEIGHTS = STRIPES.flat();

/** Every vertex a room drew, as { p: [x, y, z], c: [r, g, b] }, and the triangles it costs. */
function drawn(fn) {
  const r = new Room(),
    out = [];
  fn(r);
  let triangles = 0;
  out.stocks = new Set();
  for (const l of r.layers.values()) {
    const step = l.alpha ? 4 : 3;
    triangles += (l.i.length + (l.receivers?.length || 0)) / 3;
    for (let i = 0; i < l.p.length / 3; i++) {
      out.push({
        p: l.p.slice(i * 3, i * 3 + 3),
        c: l.c.slice(i * step, i * step + 3),
        surf: l.surf.slice(i * 4, i * 4 + 4),
      });
    }
  }
  out.triangles = triangles;
  return out;
}
/** Every vertex of an object's meshes in its own space, coloured by `colourOf(mesh, i)`. */
function meshVertices(root, colourOf) {
  const out = [],
    v = new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((m) => {
    if (!m.isMesh) return;
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      out.push({ p: v.toArray(), c: colourOf(m, i), part: m.name });
    }
  });
  return out;
}
const vertexColour = (m, i) => {
  const c = m.geometry.attributes.color;
  return [c.getX(i), c.getY(i), c.getZ(i)];
};
const triangles = (root) => {
  let n = 0;
  root.traverse(
    (m) => m.isMesh && (n += (m.geometry.index || m.geometry.attributes.position).count / 3),
  );
  return n;
};
/** The corners of the bars of the number, sorted, each as "x y" to four places. */
const corners = (list) => list.map(([x, y]) => `${x.toFixed(4)} ${y.toFixed(4)}`).sort();
const BAR_CORNERS = corners(
  BARS.flatMap(([x0, y0, x1, y1]) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ]),
);

/**
 * A ball in the round, of radius R about `centre`, that looks along +z and stands upright.
 * Every vertex (but what `fitting` passes) is shell, stripe, edge, plate or digit, and:
 *   shell and stripe lie on the sphere; a stripe lies between its two heights and the shell
 *   nowhere inside one, so each stripe is level and whole all the way round;
 *   the plate lies on the front across the white middle, in the colour of the kind, a little
 *   proud of the shell, and its dark edge about it and under it;
 *   the digits are the bars of the number on the plate, the right way round and upright, or
 *   are left out when `o.digits` is false;
 *   nothing stands farther out than the digits.
 * Returns the lists of vertices by part.
 */
function expectUniformBall(vertices, centre, R, label, top, o = {}) {
  const kind = ballTint(top),
    paint = paints(kind).map((hex) => tone(hex)),
    part = { shell: [], stripe: [], edge: [], plate: [], digit: [] },
    fitting = o.fitting || (() => false);
  for (const { p, c } of vertices) {
    const v = {
      x: (p[0] - centre[0]) / R,
      y: (p[1] - centre[1]) / R,
      z: (p[2] - centre[2]) / R,
      c,
    };
    v.axis = Math.hypot(v.x, v.z);
    v.r = Math.hypot(v.x, v.y, v.z);
    v.u = Math.atan2(v.x, v.z);
    if (fitting(v)) continue;
    let name = Object.keys(PART).find((k) => same(c, paint[PART[k]]));
    expect(name, label + ': only shell, stripe, edge, plate and digit').toBeDefined();
    // On the gold ball the digits are the colour of the edge: they are the ones on top.
    if (name === 'edge' && v.axis > (RISE.plate + RISE.digit) / 2) name = 'digit';
    part[name].push(v);
    expect(v.r, label + ': nothing stands out of the ball').toBeLessThan(1.06);
  }
  const { shell, stripe, edge, plate, digit } = part;
  // The shell and its stripes: one sphere, pole to pole.
  for (const v of [...shell, ...stripe])
    expect(Math.abs(v.r - 1), label + ': the shell is round').toBeLessThan(1e-5);
  expect(Math.max(...shell.map((v) => v.y)), label).toBeCloseTo(1, 5);
  expect(Math.min(...shell.map((v) => v.y)), label).toBeCloseTo(-1, 5);
  for (const v of stripe)
    expect(stripeAt(v.y, 1e-5), label + ': a stripe keeps to its heights, ' + v.y).toBeDefined();
  for (const v of shell)
    expect(insideStripe(v.y, 1e-5), label + ': no white inside a stripe, ' + v.y).toBe(false);
  // Each stripe is whole and level: a ring of dark at both of its heights, all the way round,
  // and a ring of white against each.
  for (const h of HEIGHTS)
    for (const [list, what] of [
      [stripe, 'dark'],
      [shell, 'white'],
    ]) {
      const ring = list.filter((v) => Math.abs(v.y - h) < 1e-5),
        turn = ring.map((v) => v.u).sort((a, b) => a - b);
      expect(ring.length, `${label}: a ${what} ring at ${h}`).toBeGreaterThanOrEqual(8);
      for (let i = 1; i < turn.length; i++)
        expect(turn[i] - turn[i - 1], `${label}: the ring at ${h} is whole`).toBeLessThan(0.9);
      expect(turn[0] + 2 * Math.PI - turn.at(-1), label).toBeLessThan(0.9);
    }
  // The stripes are four, the same on the back as on the front.
  for (const [lo, hi] of STRIPES)
    for (const side of [1, -1])
      expect(
        stripe.some((v) => v.y >= lo - 1e-5 && v.y <= hi + 1e-5 && v.z * side > 0.3),
        `${label}: the stripe from ${lo} ${side > 0 ? 'in front' : 'behind'}`,
      ).toBe(true);
  // The middle is white: where the ball opens, and where the plate lies.
  expect(shell.some((v) => Math.abs(v.y) <= STRIPES[2][0] + 1e-5 && v.z < 0)).toBe(true);
  // The plate: on the front, across the middle, its colour that of the kind.
  expect(plate.length, label + ': a plate').toBeGreaterThanOrEqual(8);
  const reach = (list, of) => Math.max(...list.map((v) => Math.abs(v[of])));
  for (const v of plate) {
    expect(v.z, label + ': the plate is on the front').toBeGreaterThan(0.85);
    expect(Math.abs(v.axis - RISE.plate), label + ': the plate is a little proud').toBeLessThan(
      1e-5,
    );
  }
  expect(reach(plate, 'u'), label + ': the width of the plate').toBeCloseTo(PLATE.w / 2 - LINE, 5);
  expect(reach(plate, 'y'), label + ': the height of the plate').toBeCloseTo(PLATE.h / 2 - LINE, 5);
  expect(
    Math.max(...plate.map((v) => v.u)) + Math.min(...plate.map((v) => v.u)),
    label,
  ).toBeCloseTo(0, 5);
  expect(
    Math.max(...plate.map((v) => v.y)) + Math.min(...plate.map((v) => v.y)),
    label,
  ).toBeCloseTo(0, 5);
  // Its dark edge: a line about it, lower than the plate, never farther out.
  const rim = edge.filter((v) => v.axis > 1);
  expect(rim.length, label + ': an edge').toBeGreaterThanOrEqual(8);
  expect(reach(rim, 'u'), label + ': the edge is a line about the plate').toBeCloseTo(
    PLATE.w / 2 + LINE,
    5,
  );
  expect(reach(rim, 'y'), label).toBeCloseTo(PLATE.h / 2 + LINE, 5);
  for (const v of edge) {
    expect(v.z, label + ': the edge is on the front').toBeGreaterThan(0.75);
    expect(v.axis, label + ': the edge lies under the plate').toBeLessThan(RISE.plate);
    expect(Math.abs(v.u), label).toBeLessThan(PLATE.w / 2 + LINE + 1e-5);
    expect(Math.abs(v.y), label).toBeLessThan(PLATE.h / 2 + LINE + 1e-5);
  }
  // The number: its bars as they are read from the front, x to the right and y up.
  if (o.digits === false) expect(digit.length, label + ': too small for digits').toBe(0);
  else {
    expect(digit.length, label + ': the number').toBe(BARS.length * 4);
    for (const v of digit)
      expect(Math.abs(v.axis - RISE.digit), label + ': the digits lie on the plate').toBeLessThan(
        1e-5,
      );
    expect(corners(digit.map((v) => [v.u, v.y])), label + ': 0151, not mirrored, upright').toEqual(
      BAR_CORNERS,
    );
  }
  return part;
}

test('the look: a white shell, four dark stripes, and a plate in the colour of the kind with the number', () => {
  expect([SHELL, STRIPE, EDGE]).toEqual(['#f3efe4', '#263433', '#1c2b2a']);
  expect(NUMBER).toBe('0151');
  // Four stripes, each a quarter of the radius high, two above the middle and two below; the
  // middle, where the ball opens, and the two caps are shell.
  expect(STRIPES.map((s) => [...s])).toEqual([
    [-0.875, -0.625],
    [-0.375, -0.125],
    [0.125, 0.375],
    [0.625, 0.875],
  ]);
  for (const [lo, hi] of STRIPES)
    expect(STRIPES.some(([a, b]) => a === -hi && b === -lo)).toBe(true);
  expect({ ...PLATE }).toEqual({ w: 0.92, h: 0.4, r: 0.06, edge: 0.07 });
  expect(LINE).toBe(PLATE.edge / 2);
  // the plate lies across the white middle and its edge laps the stripes above and below
  expect(PLATE.h / 2 - LINE).toBeGreaterThan(STRIPES[2][0]);
  expect(PLATE.h / 2 + LINE).toBeLessThan(STRIPES[2][1]);
  // The module says what a ball is and nothing of the ball before it.
  expect(Object.keys(look).sort()).toEqual(
    [
      'BALL_STOCK',
      'BARS',
      'DIGIT',
      'EDGE',
      'GOLD',
      'GOLD_STOCK',
      'LINE',
      'NUMBER',
      'PLATE',
      'PLATES',
      'SHELL',
      'STRIPE',
      'STRIPES',
      'ballDrawing',
      'ballTint',
      'plateOutline',
      'stripeSlice',
    ].sort(),
  );
  // The ordinary ball.
  expect({ ...ballTint() }).toEqual({
    kind: 'ordinary',
    shell: SHELL,
    stripe: STRIPE,
    edge: EDGE,
    plate: '#d9463c',
    digits: '#ffffff',
    gold: false,
  });
  // a red mark is the ordinary ball
  for (const red of ['#e8483f', '#b22b2e', '#bb473d']) expect(ballTint(red).kind).toBe('ordinary');
  // the colours that mark the kinds of ball pick a kind each by their hue
  const marks = {
    '#e8483f': 'ordinary',
    '#3f8fd6': 'blue',
    '#3f76a1': 'blue',
    '#5fa85a': 'green',
    '#f2c230': 'yellow',
    '#f2c14e': 'yellow',
    '#7b4fc9': 'gold',
    '#d94fa0': 'pink',
    '#888888': 'grey',
  };
  for (const [top, kind] of Object.entries(marks)) {
    expect(ballTint(top).kind, top).toBe(kind);
    expect(ballTint(top).plate, top).toBe(PLATES[kind]);
  }
  expect(new Set(Object.values(marks))).toEqual(new Set(Object.keys(PLATES)));
  expect({ ...PLATES }).toMatchObject({
    ordinary: '#d9463c',
    blue: '#3f74d6',
    yellow: '#f2b62c',
    green: '#4e9f57',
    gold: '#e9a82a',
  });
  // Every kind has the same shell and the same stripes; only the plate differs. But the best
  // one: its shell is gold, in lacquer, with the same dark stripes, and its digits are dark.
  const plates = new Set();
  for (const kind of new Set(Object.values(marks))) {
    const top = Object.keys(marks).find((k) => marks[k] === kind),
      l = ballTint(top),
      gold = kind === 'gold';
    expect(l.gold, kind).toBe(gold);
    expect(l.shell, kind).toBe(gold ? '#fbd24a' : SHELL);
    expect(l.stripe, kind).toBe(STRIPE);
    expect(l.edge, kind).toBe(EDGE);
    expect(l.digits, kind).toBe(gold ? EDGE : '#ffffff');
    plates.add(l.plate);
    // nothing on any ball is pink or a skin tone
    for (const hex of paints(l)) expect([kind, hex, fleshy(hex)]).toEqual([kind, hex, false]);
    // the stripes are dark on the shell, and the plate shows on the white middle
    const light = (hex) => tone(hex).reduce((a, b) => a + b, 0);
    expect(light(l.shell), kind).toBeGreaterThan(light(l.stripe) * 8);
    expect(light(l.shell), kind).toBeGreaterThan(light(l.plate) * 1.2);
  }
  expect(plates.size).toBe(Object.keys(PLATES).length);
  expect(GOLD).toBe('#fbd24a');
  expect(GOLD_STOCK).toBe('lacquer');
  expect(BALL_STOCK).toBe('enamel');
  // what the old ball was told apart by is told apart
  for (const hex of ['#f2a6a0', '#cf5f66', '#f6c9c0', '#d99a7c', '#9a6548', '#f6c9a8', '#ee9a92'])
    expect(fleshy(hex), hex).toBe(true);
});

test('the number: four digits cut from upright and level bars, inside the plate', () => {
  expect(BARS.length).toBe(4 + 2 + 5 + 2);
  const ground = [PLATE.w / 2 - LINE, PLATE.h / 2 - LINE];
  for (const [x0, y0, x1, y1] of BARS) {
    expect(x1).toBeGreaterThan(x0);
    expect(y1).toBeGreaterThan(y0);
    expect(Math.max(-x0, x1)).toBeLessThan(ground[0] - 0.03);
    expect(Math.max(-y0, y1)).toBeLessThan(ground[1] - 0.03);
  }
  // Each digit keeps to its own cell, and the cells stand side by side in the order 0, 1, 5, 1.
  const cell = (i) => (i - 1.5) * DIGIT.step,
    of = (i) => BARS.filter(([x0, , x1]) => Math.abs((x0 + x1) / 2 - cell(i)) < DIGIT.w / 2 + 1e-9);
  expect([0, 1, 2, 3].map((i) => of(i).length)).toEqual([4, 2, 5, 2]);
  const shape = (i) =>
    of(i)
      .map((b) => b.map((v, k) => (k % 2 ? v : v - cell(i)).toFixed(4)).join(' '))
      .sort();
  expect(shape(1)).toEqual(shape(3)); // the two ones are one shape
  expect(shape(0)).not.toEqual(shape(2));
  // A zero is a closed box: the same from left to right and from top to bottom.
  const flip = (i, fx, fy) =>
    of(i)
      .map(([x0, y0, x1, y1]) => {
        const a = [x0 - cell(i), x1 - cell(i)].map((v) => v * fx).sort((p, q) => p - q),
          b = [y0, y1].map((v) => v * fy).sort((p, q) => p - q);
        return [a[0], b[0], a[1], b[1]].map((v) => (v + 0).toFixed(4)).join(' ');
      })
      .sort();
  expect(flip(0, -1, 1)).toEqual(flip(0, 1, 1));
  expect(flip(0, 1, -1)).toEqual(flip(0, 1, 1));
  // A five and a one are not: mirrored or upside down they are told apart, so a maker that
  // turned the number over would be caught.
  for (const i of [1, 2]) {
    expect(flip(i, -1, 1)).not.toEqual(flip(i, 1, 1));
    expect(flip(i, 1, -1)).not.toEqual(flip(i, 1, 1));
  }
  // the five: its top bar, then the stem on the left, the middle, the stem on the right, the foot
  const five = of(2).map(([x0, y0, x1, y1]) => [x0 - cell(2), y0, x1 - cell(2), y1]);
  const upper = five.find((b) => b[1] > 0 && b[3] - b[1] > b[2] - b[0]),
    lower = five.find((b) => b[3] < 0.03 && b[3] - b[1] > b[2] - b[0]);
  expect(upper[2]).toBeLessThan(0); // left, above
  expect(lower[0]).toBeGreaterThan(0); // right, below
  // the one: its flag on the left of its stem, at the top
  const one = of(1).map(([x0, y0, x1, y1]) => [x0 - cell(1), y0, x1 - cell(1), y1]),
    stem = one.find((b) => b[3] - b[1] > 0.2),
    flag = one.find((b) => b !== stem);
  expect(flag[2]).toBeLessThanOrEqual(stem[0] + 1e-9);
  expect(flag[1]).toBeGreaterThan(0);
});

test('the ball in the round: stripes that are bands of the shell, and a plate bent round the front', () => {
  for (const o of [
    { seg: 8, cols: 2, corner: 1, digits: false },
    { seg: 16, cols: 4, corner: 1, skirt: false },
    { seg: 16 },
    { seg: 20, cap: 1, cols: 6, corner: 2 },
    { seg: 26, cap: 1, cols: 6, corner: 3, seam: 0.012 },
    { seg: 28, cap: 1, cols: 8, corner: 3, back: true, seam: 0.02 },
  ]) {
    const s = ballSolid(o),
      label = JSON.stringify(o),
      tones = paints(ballTint()).map((hex) => tone(hex)),
      v = [];
    for (let i = 0; i < s.part.length; i++)
      v.push({ p: s.position.slice(i * 3, i * 3 + 3), c: tones[s.part[i]] });
    const part = expectUniformBall(v, [0, 0, 0], 1, label, undefined, o);
    // a ball in two halves leaves a hairline at the middle, in the white band
    const near = Math.min(...part.shell.map((q) => Math.abs(q.y)));
    if (o.seam) expect(near).toBeCloseTo(o.seam, 6);
    // the sides of the plate reach back into the shell, so nothing shows under it
    const back = Math.min(...part.edge.map((q) => q.axis));
    if (o.skirt === false) expect(back).toBeCloseTo(RISE.edge, 6);
    else {
      expect(back).toBeCloseTo(backOf(o.seg), 6);
      expect(back).toBeLessThan(
        Math.sqrt(1 - (PLATE.h / 2 + LINE) ** 2) * Math.cos(Math.PI / o.seg),
      );
    }
    // Every triangle faces the way its corners' normals do, and the normals of the shell
    // point out of the ball.
    const P = (i) => new T.Vector3(...s.position.slice(i * 3, i * 3 + 3)),
      N = (i) => new T.Vector3(...s.normal.slice(i * 3, i * 3 + 3));
    for (let i = 0; i < s.index.length; i += 3) {
      const [a, b, c] = s.index.slice(i, i + 3),
        face = P(b)
          .sub(P(a))
          .cross(P(c).sub(P(a)));
      expect(face.dot(N(a)), label).toBeGreaterThanOrEqual(0);
    }
    for (let i = 0; i < s.part.length; i++) {
      expect(N(i).length(), label).toBeCloseTo(1, 5);
      if (s.part[i] <= PART.stripe) expect(N(i).dot(P(i)), label).toBeCloseTo(1, 5);
    }
  }
  expect(RISE.edge).toBeGreaterThan(1);
  expect(RISE.plate).toBeGreaterThan(RISE.edge);
  expect(RISE.digit).toBeGreaterThan(RISE.plate);
  expect(RISE.digit).toBeLessThan(1.05); // a little proud, as an enamel plate is, and no more
  // A ball with no plate at all can be asked for; nobody asks.
  expect(new Set(ballSolid({ cols: 0 }).part)).toEqual(new Set([PART.shell, PART.stripe]));
});

test('the furniture ball: the uniform, its plate to the front, in enamel; the best one in gold lacquer', () => {
  // Seen close, a ball has a hairline groove at the middle, in the white band, and a small
  // steel hinge at the back of it.
  const steel = tone('#b3b6ad'),
    fitting = (R) => (q) =>
      R >= 0.125 &&
      ((same(q.c, steel) && q.z < -0.9 && Math.abs(q.y) < 0.25 && Math.abs(q.x) < 0.35) ||
        (Math.abs(q.axis - 0.984) < 1e-5 && Math.abs(q.y) <= 0.012 + 1e-6));
  for (const [R, o, label] of [
    [0.09, {}, 'small'],
    [0.15, {}, 'close'],
    [0.4, { turn: 0 }, 'great'],
    [0.09, { top: '#e8483f' }, 'red'],
    [0.09, { top: '#3f8fd6' }, 'blue'],
    [0.16, { top: '#7b4fc9' }, 'purple'],
    [0.12, { top: '#f2c230' }, 'yellow'],
    [0.085, { top: '#5fa85a' }, 'green'],
  ]) {
    const v = drawn((r) => captureBall(r, 1, 2, 3, R, o));
    expectUniformBall(v, [1, 2, 3], R, label, o.top, { fitting: fitting(R) });
    // enamel, or lacquer for the gold one: a little glossy, and never skin
    const [id, size, finish] = STOCK[ballTint(o.top).gold ? GOLD_STOCK : BALL_STOCK].surf,
      paint = paints(ballTint(o.top)).map((hex) => tone(hex));
    for (const q of v.filter((q) => paint.some((c) => same(c, q.c))))
      expect(q.surf.slice(0, 3), label).toEqual([id, size, finish]);
  }
  expect(STOCK[BALL_STOCK].surf[2]).toBeGreaterThan(0.6);
  expect(Object.keys(STOCK)).not.toContain('skin');
  // The groove is in the shell's own colour: it only catches the light.
  const close = drawn((r) => captureBall(r, 0, 0, 0, 0.15)),
    groove = close.filter(
      (q) => Math.abs(Math.hypot(q.p[0], q.p[2]) / 0.15 - 0.984) < 1e-5 && Math.abs(q.p[1]) < 0.01,
    );
  expect(groove.length).toBeGreaterThan(20);
  for (const q of groove) expect(same(q.c, tone(SHELL))).toBe(true);
  // A turned ball turns about its upright axis: its stripes stay level, its plate goes round.
  const turned = drawn((r) => captureBall(r, 0, 0, 0, 0.09, { turn: Math.PI / 2 })),
    dark = tone(STRIPE),
    red = tone(PLATES.ordinary);
  for (const q of turned.filter((q) => same(q.c, dark)))
    expect(stripeAt(q.p[1] / 0.09, 1e-5)).toBeDefined();
  for (const q of turned.filter((q) => same(q.c, red))) expect(q.p[0] / 0.09).toBeGreaterThan(0.85);
  // No dearer than the ball with a bezel and a dome, which drew 350, 1196 and 1292 triangles.
  expect(drawn((r) => captureBall(r, 0, 0, 0, 0.09)).triangles).toBeLessThanOrEqual(350);
  expect(drawn((r) => captureBall(r, 0, 0, 0, 0.15)).triangles).toBeLessThanOrEqual(1196);
  expect(drawn((r) => captureBall(r, 0, 0, 0, 0.4)).triangles).toBeLessThanOrEqual(1292);
});

test('the shelf ball: the same ball in few triangles, too small for digits', () => {
  for (const top of [undefined, '#e8483f', '#3f8fd6', '#5fa85a', '#b22b2e']) {
    const R = 0.075,
      v = drawn((r) => shelfBall(r, 0.5, 1, -2, R, top));
    expectUniformBall(v, [0.5, 1 + R, -2], R, 'shelf ' + top, top, { digits: false });
    expect(v.triangles).toBeLessThanOrEqual(170);
  }
});

/**
 * A flat mark about cx, cy, as the shapes `ballMark` puts: [{ colour, points, level }]. The
 * points are [x, y], y up as the mark is read.
 */
function expectFlatBall(shapes, cx, cy, R, o = {}) {
  const kind = ballTint(o.top),
    by = (level) => shapes.filter((s) => s.level === level),
    span = (points, k) => [
      Math.min(...points.map((p) => p[k])),
      Math.max(...points.map((p) => p[k])),
    ];
  expect(new Set(shapes.map((s) => s.level))).toEqual(
    new Set(o.digits === false ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5]),
  );
  // the outline and the shell inside it: whole circles about one centre
  const [outline] = by(0),
    [shell] = by(1);
  expect([by(0).length, by(1).length]).toEqual([1, 1]);
  for (const [s, radius] of [
    [outline, 1],
    [shell, 0.93],
  ]) {
    const d = s.points.map(([x, y]) => Math.hypot(x - cx, y - cy));
    expect(Math.max(...d) - Math.min(...d)).toBeLessThan(R * 1e-6);
    expect(d[0] / R).toBeCloseTo(radius, 6);
    const turn = s.points.map(([x, y]) => Math.atan2(y - cy, x - cx)).sort((a, b) => a - b);
    for (let i = 1; i < turn.length; i++) expect(turn[i] - turn[i - 1]).toBeLessThan(0.7);
  }
  expect(outline.colour).toBe(o.line || '#3a3f4c');
  expect(shell.colour).toBe(o.bottom || kind.shell);
  // the four stripes: each the whole width of the shell between its two heights, and level
  expect(by(2).length).toBe(4);
  by(2)
    .sort((a, b) => a.points[0][1] - b.points[0][1])
    .forEach((s, i) => {
      const [lo, hi] = STRIPES[i],
        [y0, y1] = span(s.points, 1),
        [x0, x1] = span(s.points, 0);
      expect(s.colour).toBe(o.stripe || kind.stripe);
      expect((y0 - cy) / R).toBeCloseTo(lo, 6);
      expect((y1 - cy) / R).toBeCloseTo(hi, 6);
      // as wide as the shell is at the height nearer the middle, and the same on both sides
      const wide = Math.sqrt(0.93 ** 2 - Math.min(Math.abs(lo), Math.abs(hi)) ** 2);
      expect((x1 - cx) / R).toBeCloseTo(wide, 6);
      expect((x0 - cx) / R).toBeCloseTo(-wide, 6);
      for (const [x, y] of s.points)
        expect(Math.hypot(x - cx, y - cy) / R).toBeLessThan(0.93 + 1e-6);
      // level: a point at each height on each side
      for (const h of [lo, hi])
        for (const side of [1, -1])
          expect(
            s.points.some(([x, y]) => Math.abs((y - cy) / R - h) < 1e-6 && (x - cx) * side > 0),
          ).toBe(true);
    });
  // the plate: its dark edge and its ground, about the middle
  const [edge] = by(3),
    [ground] = by(4);
  expect([by(3).length, by(4).length]).toEqual([1, 1]);
  expect(edge.colour).toBe(o.edge || kind.edge);
  expect(ground.colour).toBe(o.plate || kind.plate);
  for (const [s, grow] of [
    [edge, LINE],
    [ground, -LINE],
  ]) {
    expect(span(s.points, 0).map((v) => (v - cx) / R)[1]).toBeCloseTo(PLATE.w / 2 + grow, 6);
    expect(span(s.points, 0).map((v) => (v - cx) / R)[0]).toBeCloseTo(-PLATE.w / 2 - grow, 6);
    expect(span(s.points, 1).map((v) => (v - cy) / R)[1]).toBeCloseTo(PLATE.h / 2 + grow, 6);
    expect(span(s.points, 1).map((v) => (v - cy) / R)[0]).toBeCloseTo(-PLATE.h / 2 - grow, 6);
  }
  // the number, the right way round and upright
  if (o.digits === false) return;
  expect(by(5).length).toBe(BARS.length);
  for (const s of by(5)) expect(s.colour).toBe(o.number || kind.digits);
  expect(
    corners(by(5).flatMap((s) => s.points.map(([x, y]) => [(x - cx) / R, (y - cy) / R]))),
  ).toEqual(BAR_CORNERS);
}
test('the flat mark: an outline, the shell, four level stripes, the plate and its number', () => {
  for (const o of [
    {},
    { top: '#3b8de0' },
    { top: '#45ad7c', line: '#54412e' },
    { top: '#7b4fc9' },
    { digits: false },
    // an inlay, chalk or a carving names its colours outright
    {
      bottom: '#e6d6c7',
      stripe: '#a9a79b',
      edge: '#a39a8c',
      plate: '#c2877b',
      number: '#e6d6c7',
      line: '#b7afa0',
    },
    // options of older marks mean nothing: no half, no band, no disc and no nub is drawn
    { flip: true, band: 0.2, button: '#ff0000', disc: '#ff0000', nub: '#ff0000' },
  ]) {
    const shapes = [];
    ballMark((colour, points, level) => shapes.push({ colour, points, level }), 2, -1, 0.5, o);
    expectFlatBall(shapes, 2, -1, 0.5, o);
    // every shape is convex, as `put` asks
    for (const { points } of shapes) {
      let sign = 0;
      points.forEach(([x, y], i) => {
        const [bx, by] = points[(i + 1) % points.length],
          [cx, cy] = points[(i + 2) % points.length],
          turn = (bx - x) * (cy - by) - (by - y) * (cx - bx);
        if (Math.abs(turn) < 1e-12) return;
        sign ||= Math.sign(turn);
        expect(Math.sign(turn)).toBe(sign);
      });
    }
  }
});
test('the shapes of the mark: a stripe is the slice of a disc, the plate a rounded rectangle', () => {
  for (const [lo, hi] of STRIPES)
    for (const clip of [1, 0.93, 0.9]) {
      const pts = stripeSlice(lo, hi, clip, 4);
      for (const [x, y] of pts) {
        expect(y).toBeGreaterThanOrEqual(lo - 1e-9);
        expect(y).toBeLessThanOrEqual(hi + 1e-9);
        expect(Math.hypot(x, y)).toBeLessThanOrEqual(clip + 1e-9);
      }
      // its ends are on the disc
      expect(Math.hypot(...pts[0])).toBeCloseTo(clip, 9);
      expect(Math.hypot(...pts.at(-1))).toBeCloseTo(clip, 9);
    }
  for (const grow of [LINE, 0, -LINE]) {
    const pts = plateOutline(grow, 3);
    expect(Math.max(...pts.map((p) => p[0]))).toBeCloseTo(PLATE.w / 2 + grow, 9);
    expect(Math.max(...pts.map((p) => p[1]))).toBeCloseTo(PLATE.h / 2 + grow, 9);
    expect(Math.min(...pts.map((p) => p[0]))).toBeCloseTo(-PLATE.w / 2 - grow, 9);
    expect(Math.min(...pts.map((p) => p[1]))).toBeCloseTo(-PLATE.h / 2 - grow, 9);
  }
});
test('the wall and floor marks are that mark, flat on their surface, read from where the camera is', () => {
  const collect = (fn, flat) => {
    const r = new Room(),
      shapes = [],
      wall = r.wall.bind(r),
      floor = r.floor.bind(r);
    r.wall = (colour, pts, z, o) => (
      shapes.push({ colour, points: pts, at: z }),
      wall(colour, pts, z, o)
    );
    r.floor = (colour, pts, y, o) => (
      shapes.push({ colour, points: pts, at: y }),
      floor(colour, pts, y, o)
    );
    fn(r);
    // each shape lies a hair above the one before it: its level
    const levels = [...new Set(shapes.map((s) => s.at))].sort((a, b) => a - b);
    return shapes.map((s) => ({
      colour: s.colour,
      points: s.points.map(flat),
      level: levels.indexOf(s.at),
    }));
  };
  const hex = (shapes, named) =>
    shapes.map((s) => ({
      ...s,
      colour: named.find((n) => same(tone(n), s.colour)) ?? s.colour,
    }));
  const all = [SHELL, STRIPE, EDGE, '#3a3f4c', '#ffffff', ...Object.values(PLATES)];
  // A wall that faces south: x to the right, y up.
  expectFlatBall(
    hex(
      collect(
        (r) => wallBall(r, 0, 2, -3, 0.5),
        (p) => p,
      ),
      all,
    ),
    0,
    2,
    0.5,
  );
  expectFlatBall(
    hex(
      collect(
        (r) => wallBall(r, 0, 2, -3, 0.5, { top: '#3f8fd6' }),
        (p) => p,
      ),
      all,
    ),
    0,
    2,
    0.5,
    { top: '#3f8fd6' },
  );
  // A mark on a wall that is seen small leaves the digits out; a larger one has them.
  for (const [R, digits] of [
    [0.1, false],
    [0.105, false],
    [0.16, true],
    [0.26, true],
  ])
    expectFlatBall(
      hex(
        collect(
          (r) => wallBall(r, 1, 1, 0, R),
          (p) => p,
        ),
        all,
      ),
      1,
      1,
      R,
      {
        digits: digits && undefined,
      },
    );
  // A floor is read from the south, where the camera is: x to the right, and up in the mark
  // is north, which is less z. So the number is not mirrored and not upside down.
  expectFlatBall(
    hex(
      collect(
        (r) => floorBall(r, 1, 2, 0.8),
        ([x, z]) => [x, 4 - z],
      ),
      all,
    ),
    1,
    2,
    0.8,
  );
  // what the two cost
  expect(drawn((r) => wallBall(r, 0, 2, -3, 0.5)).triangles).toBeLessThanOrEqual(170);
  expect(drawn((r) => floorBall(r, 1, 2, 0.8)).triangles).toBeLessThanOrEqual(170);
  // and both are drawn where they are asked for, flat
  for (const q of drawn((r) => wallBall(r, 0, 2, -3, 0.5))) {
    expect(Math.hypot(q.p[0], q.p[1] - 2)).toBeLessThan(0.5 + 1e-6);
    expect(Math.abs(q.p[2] + 3)).toBeLessThan(0.02);
  }
  for (const q of drawn((r) => floorBall(r, 1, 2, 0.8))) {
    expect(Math.hypot(q.p[0] - 1, q.p[2] - 2)).toBeLessThan(0.8 + 1e-6);
    expect(q.p[1]).toBeLessThan(0.05);
  }
});

test('the sign on a Center, a Mart and the League: the medallion, its stripes painted on, its plate proud', () => {
  for (const [top, r, label] of [
    [undefined, 0.62, 'center'],
    ['#3f76a1', 0.44, 'mart'],
    [undefined, 0.5, 'league'],
    [undefined, 0.36, 'the back of a Center'],
  ]) {
    const g = new T.Group(),
      kind = ballTint(top),
      paint = (hex) => new T.Color(hex).toArray(),
      digits = r >= 0.4;
    fieldBall(g, 0, 0, 0, r, undefined, top);
    // the rim, the face, four stripes, the edge and the ground of the plate, and the number
    expect(g.children.length, label).toBe(digits ? 9 : 8);
    // no dearer than the medallion before it, which drew 320 triangles
    expect(triangles(g), label).toBeLessThanOrEqual(320);
    const [rim, face, ...rest] = g.children,
      stripes = rest.slice(0, 4),
      [edge, ground, number] = rest.slice(4);
    for (const m of [rim, face]) {
      expect(m.geometry.type, label).toBe('CylinderGeometry');
      expect([m.position.x, m.position.y], label).toEqual([0, 0]);
      expect(m.scale.x, label).toBe(m.scale.z);
    }
    expect(rim.scale.x, label).toBe(r);
    expect(face.scale.x, label).toBeCloseTo(r * 0.9, 9);
    finishScenery(g);
    const of = (m) => meshVertices(m, vertexColour),
      front = (m) => Math.max(...of(m).map((q) => q.p[2])),
      span = (m, k) => [
        Math.min(...of(m).map((q) => q.p[k] / r)),
        Math.max(...of(m).map((q) => q.p[k] / r)),
      ];
    // the rim is dark and lies behind the face; the face is the shell
    for (const q of of(rim)) expect(Math.max(...q.c), label).toBeLessThan(0.12);
    for (const q of of(face)) expect(samePaint(q.c, paint(kind.shell)), label).toBe(true);
    expect(front(face), label).toBeGreaterThan(front(rim));
    // the stripes: flat on the face, level, each between its heights and inside the face
    stripes
      .sort((a, b) => span(a, 1)[0] - span(b, 1)[0])
      .forEach((m, i) => {
        const [lo, hi] = STRIPES[i],
          v = of(m);
        expect(span(m, 1)[0], label).toBeCloseTo(lo, 5);
        expect(span(m, 1)[1], label).toBeCloseTo(hi, 5);
        for (const q of v) {
          expect(samePaint(q.c, paint(kind.stripe)), label).toBe(true);
          expect(Math.hypot(q.p[0], q.p[1]) / r, label).toBeLessThan(0.9 + 1e-5);
          expect(q.p[2], label).toBeCloseTo(v[0].p[2], 9);
        }
        expect(span(m, 0)[0], label).toBeCloseTo(-span(m, 0)[1], 5);
        expect(front(m), label).toBeGreaterThan(front(face));
        expect(front(m) - front(face), label).toBeLessThan(0.02);
      });
    // the plate: a little proud of the face and of the stripes, in the colour of the kind
    for (const q of of(edge)) expect(samePaint(q.c, paint(kind.edge)), label).toBe(true);
    for (const q of of(ground)) expect(samePaint(q.c, paint(kind.plate)), label).toBe(true);
    for (const [m, grow] of [
      [edge, LINE],
      [ground, -LINE],
    ]) {
      expect(span(m, 0)[0], label).toBeCloseTo(-PLATE.w / 2 - grow, 5);
      expect(span(m, 0)[1], label).toBeCloseTo(PLATE.w / 2 + grow, 5);
      expect(span(m, 1)[0], label).toBeCloseTo(-PLATE.h / 2 - grow, 5);
      expect(span(m, 1)[1], label).toBeCloseTo(PLATE.h / 2 + grow, 5);
    }
    expect(front(edge), label).toBeGreaterThan(front(stripes[0]));
    expect(front(ground), label).toBeGreaterThan(front(edge));
    expect(front(ground) - front(face), label).toBeLessThan(0.04);
    // the number, on a sign that is large enough on the street: read from the front
    expect(!!number, label).toBe(digits);
    if (!number) continue;
    for (const q of of(number)) expect(samePaint(q.c, paint(kind.digits)), label).toBe(true);
    expect(front(number), label).toBeGreaterThan(front(ground));
    expect(front(number) - front(face), label).toBeLessThan(0.05);
    const seen = new Set(
      of(number).map((q) => `${(q.p[0] / r).toFixed(4)} ${(q.p[1] / r).toFixed(4)}`),
    );
    expect([...seen].sort(), label).toEqual([...new Set(BAR_CORNERS)].sort());
    // and it faces out of the wall
    number.geometry.computeVertexNormals();
    const n = number.geometry.attributes.normal;
    for (let i = 0; i < n.count; i++) expect(n.getZ(i), label).toBeCloseTo(1, 5);
  }
});

test('the loose ball (the Professor’s table, his throw, the Center counter): one mesh of painted enamel', () => {
  for (const [ball, R, label, top] of [
    [starterBall(), 0.14, 'starter'],
    [looseBall(ballParts(0.084)), 0.084, 'counter'],
    [looseBall(ballParts(0.1, { top: '#3f8fd6' })), 0.1, 'blue', '#3f8fd6'],
    [looseBall(ballParts(0.1, { top: '#7b4fc9' })), 0.1, 'gold', '#7b4fc9'],
  ]) {
    expect(ball.isMesh, label).toBe(true);
    expect(ball.name, label).toBe('ball');
    expect(ball.children.length, label).toBe(0);
    const kind = ballTint(top),
      tones = paints(kind).map((hex) => new T.Color(hex).toArray()),
      v = meshVertices(ball, vertexColour).map((q) => ({
        p: q.p,
        // the mesh keeps its paint as three.js keeps a colour; name it as a room does
        c: tone(
          paints(kind)[tones.findIndex((c) => c.every((x, i) => Math.abs(x - q.c[i]) < 1e-6))],
        ),
      }));
    expectUniformBall(v, [0, 0, 0], R, label, top);
    // painted enamel: a little glossy, not metal, and no warmth of its own
    const m = ball.material;
    expect(m.vertexColors, label).toBe(true);
    expect(m.color.getHex(), label).toBe(0xffffff);
    expect(m.roughness, label).toBeLessThanOrEqual(0.45);
    expect(m.roughness, label).toBeGreaterThanOrEqual(0.25);
    expect(m.metalness, label).toBe(0);
    expect(m.emissive.getHex(), label).toBe(0);
    expect(m.map, label).toBeNull();
    // one whole sphere
    const box = new T.Box3().setFromObject(ball);
    expect(box.min.y, label).toBeCloseTo(-R, 6);
    expect(box.max.y, label).toBeCloseTo(R, 6);
  }
  expect({ ...ENAMEL }).toEqual({ roughness: 0.36, metalness: 0 });
  // the part of each vertex goes with the mesh, for a maker that treats the parts apart
  const g = ballGeometry(ballTint(), { seg: 16 });
  expect(g.attributes.part.count).toBe(g.attributes.position.count);
  // No dearer than the balls with a bezel and a dome: 432 and 620 triangles, and one draw
  // call where they were three.
  expect(triangles(starterBall())).toBeLessThanOrEqual(432);
  expect(triangles(looseBall(ballParts(0.084)))).toBeLessThanOrEqual(620);
});

test('the six balls of a treatment are loose balls that share their geometry and their paint', () => {
  const V = () => new T.Vector3(),
    indoor = new T.Group(),
    w = {
      room: { patron: { position: V() } },
      red: { position: V(), rotation: { y: 0 } },
      buddy: { position: V() },
      marker: {},
      sh: { position: V() },
      indoor,
    };
  makeStage().start(w, { x: 0, z: 0 });
  const balls = indoor.children.filter((c) => c.name === 'ball');
  expect(balls.length).toBe(6);
  for (const b of balls) {
    expect(b.isMesh).toBe(true);
    expect(b.geometry).toBe(balls[0].geometry);
    expect(b.material).toBe(balls[0].material);
    // upright, its stripes level and its plate to the room
    expect(b.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
    expect(b.scale.toArray()).toEqual([1, 1, 1]);
  }
  const tones = paints(ballTint()).map((hex) => new T.Color(hex).toArray());
  expectUniformBall(
    meshVertices(balls[0], vertexColour).map((q) => ({
      p: q.p,
      c: tone(
        paints(ballTint())[tones.findIndex((c) => c.every((x, i) => Math.abs(x - q.c[i]) < 1e-6))],
      ),
    })),
    [0, 0, 0],
    0.084,
    'treatment',
  );
});

test('the thrown ball: it opens at the white middle, the lid above, and the plate stays on the base', () => {
  const cast = new T.Group(),
    fx = createEffects(cast),
    mesh = cast.children.find((c) => c.isMesh && c.geometry.attributes.lid),
    a = mesh.geometry.attributes,
    kind = ballTint(),
    tones = paints(kind).map((hex) => new T.Color(hex).toArray()),
    inside = new T.Color('#22262d').toArray(),
    near = (x, y) => x.every((v, i) => Math.abs(v - y[i]) < 1e-6),
    v = [];
  for (let i = 0; i < a.position.count; i++) {
    const c = [a.color.getX(i), a.color.getY(i), a.color.getZ(i)],
      p = [a.position.getX(i), a.position.getY(i), a.position.getZ(i)];
    v.push({ p, c, lid: a.lid.getX(i) > 0.5, part: tones.findIndex((t) => near(t, c)) });
  }
  // The inside of the two halves is dark, and is seen only when the ball is open: both discs
  // lie inside the shell, flat, at the top of the groove.
  const dark = v.filter((q) => near(q.c, inside)),
    rim = Math.max(...dark.map((q) => q.p[1]));
  expect(dark.length).toBeGreaterThan(40);
  expect(rim).toBeGreaterThan(0);
  expect(rim).toBeLessThan(0.03);
  for (const q of dark) {
    expect(q.p[1]).toBeCloseTo(rim, 6);
    expect(Math.hypot(q.p[0], q.p[2])).toBeLessThan(0.99);
  }
  expect(dark.some((q) => q.lid) && dark.some((q) => !q.lid)).toBe(true);
  // The groove: a band of the shell's own colour, set in by a hair, between lid and base.
  const groove = v.filter(
    (q) => Math.abs(Math.hypot(q.p[0], q.p[2]) - 0.985) < 1e-6 && q.part === PART.shell,
  );
  expect(groove.length).toBeGreaterThan(20);
  for (const q of groove) {
    expect(Math.abs(q.p[1])).toBeLessThanOrEqual(rim + 1e-6);
    expect(q.lid).toBe(false);
  }
  // Everything else is the uniform.
  const rest = v.filter((q) => !dark.includes(q) && !groove.includes(q));
  for (const q of rest) expect(q.part).toBeGreaterThanOrEqual(0);
  const got = expectUniformBall(
    rest.map((q) => ({ p: q.p, c: tone(paints(kind)[q.part]) })),
    [0, 0, 0],
    1,
    'thrown',
  );
  // It opens along the hairline in the white middle: the lid is the shell and the stripes
  // above it, and nothing else. The stripes do not move on their halves.
  const lid = v.filter((q) => q.lid && !dark.includes(q));
  expect(Math.min(...lid.map((q) => q.p[1]))).toBeCloseTo(rim, 6);
  for (const q of lid) expect([PART.shell, PART.stripe]).toContain(q.part);
  for (const q of rest.filter((q) => q.part <= PART.stripe)) expect(q.lid).toBe(q.p[1] > 0);
  expect(lid.filter((q) => q.part === PART.stripe).length).toBe(
    rest.filter((q) => q.part === PART.stripe && q.p[1] > 0).length,
  );
  // The plate, its edge and its number are riveted to the base: whole, and readable while
  // the ball is open. It has a back, which the open ball shows.
  for (const q of rest.filter((q) => q.part >= PART.edge)) expect(q.lid).toBe(false);
  expect(Math.max(...got.plate.map((q) => q.y))).toBeGreaterThan(rim);
  const back = got.edge.filter((q) => Math.abs(q.axis - backOf(28)) < 1e-6);
  expect(back.length).toBeGreaterThan(got.edge.length / 4);
  // The hinge is at the back, so the mouth opens to the front, over the plate.
  expect(mesh.material.onBeforeCompile).toBeDefined();
  const shader = {
    uniforms: {},
    vertexShader: '#include <begin_vertex>\n#include <beginnormal_vertex>',
  };
  mesh.material.onBeforeCompile(shader);
  expect(shader.vertexShader).toContain('transformed.yz - vec2( 0.0, - 1.0 )');
  // It turns its plate to whoever looks, about its upright axis, so its stripes stay level; it
  // tumbles on the way, and on the ground it rocks from side to side as that one sees it.
  expect(mesh.rotation.order).toBe('YXZ');
  const face = 0.6,
    to = new T.Vector3(1, 1, 2);
  fx.play('ball', { from: new T.Vector3(-2, 1, 0), to, size: 1, duration: 1, face });
  fx.update(0, 0.05);
  fx.update(0, 0.05);
  expect(mesh.visible).toBe(true);
  expect(mesh.rotation.y).toBe(face);
  expect(mesh.rotation.x).toBeLessThan(0);
  expect(mesh.rotation.z).toBe(0);
  fx.play('catch', { to, size: 1, ground: 0.4, duration: 2, shakes: 3, held: true, face });
  let rocked = 0,
    swayed = 0;
  for (let i = 0; i < 44; i++) {
    fx.update(0, 0.05);
    if (!mesh.visible) break;
    expect(mesh.rotation.y).toBe(face);
    expect(mesh.rotation.x).toBe(0);
    const roll = -mesh.rotation.z,
      dx = mesh.position.x - to.x,
      dz = mesh.position.z - to.z;
    rocked = Math.max(rocked, Math.abs(roll));
    swayed = Math.max(swayed, Math.hypot(dx, dz));
    // it leans the way it rolls: along its own left and right, which are the looker's
    expect(dx * Math.sin(face) + dz * Math.cos(face)).toBeCloseTo(0, 9);
    expect(dx * Math.cos(face) - dz * Math.sin(face)).toBeCloseTo(roll * mesh.scale.x, 9);
  }
  expect(rocked).toBeGreaterThan(0.3);
  expect(swayed).toBeGreaterThan(0.03);
  // and it lies still at the end, upright
  expect(mesh.rotation.z).toBeCloseTo(0, 9);
  // a ball that is not told where the looker stands faces the front of the stage
  fx.play('catch', { to, size: 1, ground: 0.4, duration: 2 });
  fx.update(0, 0.05);
  expect(mesh.rotation.y).toBe(0);
  // Painted enamel, a little glossy, with no warmth of its own.
  expect(mesh.material.roughness).toBe(ENAMEL.roughness);
  expect(mesh.material.metalness).toBe(0);
  expect(mesh.material.emissive.getHex()).toBe(0);
  expect(mesh.material.vertexColors).toBe(true);
  // No dearer than the ball it replaces, which drew 1184 triangles.
  expect(mesh.geometry.index.count / 3).toBeLessThanOrEqual(1184);
  fx.dispose();
});

/** The numbers of an SVG path made of M, L, A, h, v and z. */
const subpaths = (d) => d.split(/(?=M)/).filter(Boolean);
function expectDrawnBall(inner, cx, cy, R, clip, label) {
  const art = ballDrawing(cx, cy, R, clip);
  // one outline, the stripes, the two rectangles of the plate, the number: in that order
  const order = ['<circle', art.stripes, art.edge, art.ground, art.number].map((part) =>
    inner.indexOf(part),
  );
  expect(
    order.every((at) => at >= 0),
    label,
  ).toBe(true);
  expect(
    [...order].sort((a, b) => a - b),
    label,
  ).toEqual(order);
  expect(inner.match(/<circle/g).length, label).toBe(1);
  expect(inner.match(/<rect/g).length, label).toBe(2);
  expect(inner.match(/<path/g).length, label).toBe(2);
  expect(inner, label).not.toContain('<line');
  expect(inner, label).not.toContain('<text');
  // the four stripes: each from one height straight across to the other side, round the disc
  const stripes = subpaths(art.stripes);
  expect(stripes.length, label).toBe(4);
  stripes
    .map((d) =>
      [...d.matchAll(/[ML]([\d.-]+) ([\d.-]+)|A[\d.]+ [\d.]+ 0 0 0 ([\d.-]+) ([\d.-]+)/g)].map(
        (m) => [Number(m[1] ?? m[3]), Number(m[2] ?? m[4])],
      ),
    )
    .sort((p, q) => q[0][1] - p[0][1])
    .forEach((pts, i) => {
      const [lo, hi] = STRIPES[i];
      expect(pts.length, label).toBe(4);
      // y runs down the page
      [lo, hi, hi, lo].forEach((h, k) => expect(pts[k][1], label).toBeCloseTo(cy - h * R, 1));
      expect(pts[0][0] - cx, label).toBeCloseTo(cx - pts[3][0], 1);
      expect(pts[1][0] - cx, label).toBeCloseTo(cx - pts[2][0], 1);
      for (const [x, y] of pts) expect(Math.hypot(x - cx, y - cy), label).toBeLessThan(clip + 0.02);
    });
  // the plate, about the middle
  for (const [attrs, grow] of [
    [art.edge, LINE],
    [art.ground, -LINE],
  ]) {
    const n = Object.fromEntries(
      [...attrs.matchAll(/(\w+)="([\d.-]+)"/g)].map((m) => [m[1], Number(m[2])]),
    );
    expect(n.width, label).toBeCloseTo((PLATE.w + 2 * grow) * R, 1);
    expect(n.height, label).toBeCloseTo((PLATE.h + 2 * grow) * R, 1);
    expect(n.x + n.width / 2, label).toBeCloseTo(cx, 1);
    expect(n.y + n.height / 2, label).toBeCloseTo(cy, 1);
  }
  // the number: a box for each bar, left to right as it is read, y down the page
  const bars = subpaths(art.number).map((d) => {
    const [, x, y, w, h] = d
      .match(/^M([\d.-]+) ([\d.-]+)h([\d.-]+)v([\d.-]+)h-[\d.]+z$/)
      .map(Number);
    return [x, y, w, h];
  });
  expect(bars.length, label).toBe(BARS.length);
  bars.forEach(([x, y, w, h], i) => {
    const [x0, y0, x1, y1] = BARS[i];
    expect(x, label).toBeCloseTo(cx + x0 * R, 1);
    expect(y, label).toBeCloseTo(cy - y1 * R, 1);
    expect(w, label).toBeCloseTo((x1 - x0) * R, 1);
    expect(h, label).toBeCloseTo((y1 - y0) * R, 1);
  });
  return art;
}
test('the ball in the interface: an outline, four stripes, the plate, and the number where it is large enough', () => {
  for (const style of ['', 'empty', 'spent']) {
    const svg = ballIcon(style),
      inner = svg.slice(svg.indexOf('>') + 1),
      art = expectDrawnBall(inner, 14, 14, 11.3, 10.1, 'ball ' + style);
    expect(svg).toContain(`class="pk-ball ${style}"`);
    // the shell in its outline; the stripes stop inside the outline
    expect(inner).toContain(
      `<circle cx="14" cy="14" r="11.3" fill="var(--ball-base,${SHELL})" stroke="var(--ball-ink,${EDGE})" stroke-width="2.4"/>`,
    );
    expect(11.3 - 2.4 / 2).toBeCloseTo(10.1, 9);
    expect(inner).toContain(`<path d="${art.stripes}" fill="var(--ball-stripe,${STRIPE})"/>`);
    expect(inner).toContain(`<rect ${art.edge} fill="var(--ball-stripe,${EDGE})"/>`);
    expect(inner).toContain(`<rect ${art.ground} fill="var(--ball-plate,${PLATES.ordinary})"/>`);
    expect(inner).toContain(
      `<path class="pk-ball-no" d="${art.number}" fill="var(--ball-no,#fff)"/>`,
    );
    expect(svg.match(/stroke=/g).length).toBe(1);
  }
  {
    const mark = icon('ball'),
      inner = mark.slice(mark.indexOf('>') + 1),
      art = expectDrawnBall(inner, 12, 12, 9.2, 8.4, 'icon');
    // the stripes and the edge of the plate in the ink, the plate in the second-lightest shade
    expect(inner).toContain('<circle cx="12" cy="12" r="9.2"/>');
    expect(inner).toContain(`<path d="${art.stripes}" fill="currentColor" stroke="none"/>`);
    expect(inner).toContain(`<rect ${art.edge} fill="currentColor" stroke="none"/>`);
    expect(inner).toContain(`<rect ${art.ground} fill="var(--mist)" stroke="none"/>`);
    expect(inner).toContain(
      `<path class="pk-ball-no" d="${art.number}" fill="currentColor" stroke="none"/>`,
    );
  }
  {
    // The mark of a party is two balls, one behind the other. The one in front is a quarter
    // of the mark across: it has its stripes and its plate, and is always too small for digits.
    const mark = icon('party'),
      inner = mark.slice(mark.indexOf('>') + 1),
      art = ballDrawing(8.4, 13.8, 6.1, 5.3);
    expect(inner).toBe(
      `<circle cx="8.4" cy="13.8" r="6.1"/><path d="M10.3 6.2a6.1 6.1 0 1 1 6.2 9.1"/><path d="${art.stripes}" fill="currentColor" stroke="none"/><rect ${art.edge} fill="currentColor" stroke="none"/><rect ${art.ground} fill="var(--mist)" stroke="none"/></svg>`,
    );
    expect(subpaths(art.stripes).length).toBe(4);
  }
  // In the four shades: paper in an ink outline, ink stripes, the plate one shade down.
  const classic = read('src/ui/classic.css'),
    rule = classic.match(/\.gb-ui \.pk-ball:not\(\.empty, \.spent\) \{([^}]*)\}/)[1];
  expect(rule).toContain('--ball-base: var(--paper);');
  expect(rule).toContain('--ball-ink: var(--ink);');
  expect(rule).toContain('--ball-stripe: var(--ink);');
  expect(rule).toContain('--ball-plate: var(--mist);');
  expect(rule).toContain('--ball-no: var(--ink);');
  // On a bar of ink its outline is paper, or only the white between the stripes would show.
  const bars = classic.match(
    /\.gb-ui :is\(([^)]*)\) \.pk-ball:not\(\.empty, \.spent\) \{([^}]*)\}/,
  );
  expect(bars[1].split(', ')).toEqual(['.pk-start header', '.pk-hall-head', '.pk-pass-top']);
  expect(bars[2].trim()).toBe('--ball-ink: var(--paper);');
  const tip = read('src/ui/tooltips.css').match(/\.gb-ui \.pk-tip-mark \.pk-ball \{([^}]*)\}/)[1];
  expect(tip).toContain('--ball-ink: var(--paper);');
  expect(tip).toContain('--ball-stripe: var(--ink);');
  // An empty and a spent ball keep every part, in the shades of the system.
  const sheet = read('src/interface.css');
  for (const state of ['empty', 'spent']) {
    const faded = sheet.match(new RegExp(`\\.pk-ball\\.${state} \\{([^}]*)\\}`))[1];
    for (const part of ['--ball-base', '--ball-ink', '--ball-stripe', '--ball-plate', '--ball-no'])
      expect(faded, state).toMatch(new RegExp(`${part}: var\\(--(paper|mist|ink2|ink)\\);`));
    expect(faded, state).not.toContain('#');
  }
  // The number is left out where the mark is small: the mark measures itself. Under 20 px
  // there are no digits; where a screen has two dots to the pixel, under 14 px.
  expect(sheet).toMatch(
    /\.pk-ball,\n\.fu-icon:has\(\.pk-ball-no\) \{\n  container-type: inline-size;\n\}/,
  );
  expect(sheet).toMatch(/\n\.pk-ball-no \{\n  display: none;\n\}/);
  expect(sheet).toMatch(
    /\n@container \(min-width: 20px\) \{\n  \.pk-ball-no \{\n    display: inline;\n  \}\n\}/,
  );
  expect(sheet).toMatch(
    /@media \(min-resolution: 2dppx\) \{\n  @container \(min-width: 14px\) \{\n    \.pk-ball-no \{\n      display: inline;\n    \}\n  \}\n\}/,
  );
  // no sheet styles a part of the ball before this one
  for (const p of [
    'src/interface.css',
    'src/ui/classic.css',
    'src/ui/tooltips.css',
    'src/ui/team.css',
    'src/ui/approach-card.css',
    'src/ui/handheld-layout.css',
  ])
    expect([p, /--ball-(disc|top)\b/.test(read(p))]).toEqual([p, false]);
});

test('the ball of the loading screen: twelve dots across, its stripes and its plate, too small for digits', () => {
  const art = bootScene({ megabytes: 4.4 }).match(
      /<svg class="boot-art boot-art-ball"[^>]*>(.*?)<\/svg>/,
    )[1],
    grid = Array.from({ length: 12 }, () => Array(12).fill('.'));
  for (const [, shade, d] of art.matchAll(/<path class="s(\d)" d="([^"]*)"/g))
    for (const [, x, y, w, h] of d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/g))
      for (let j = +y; j < +y + +h; j++) for (let i = +x; i < +x + +w; i++) grid[j][i] = shade;
  const rows = grid.map((r) => r.join(''));
  // 1 is the ink, 4 the paper and 3 the second-lightest shade; nothing else is used
  expect(new Set(rows.join(''))).toEqual(new Set(['.', '1', '3', '4']));
  // the same from left to right and from top to bottom, as a ball with level stripes is
  for (const [j, row] of rows.entries()) {
    expect(row).toBe([...row].reverse().join(''));
    expect(row).toBe(rows[11 - j]);
  }
  // four whole rows of ink between the outline: the stripes; white between them
  const whole = (row) => /^\.*1+\.*$/.test(row);
  expect([2, 4, 7, 9].every((j) => whole(rows[j]))).toBe(true);
  for (const j of [1, 3, 8, 10]) expect(rows[j]).toMatch(/^\.*1+4+1+\.*$/);
  // the plate in the middle, two rows high, with a dark edge on each side, on the white
  for (const j of [5, 6]) expect(rows[j]).toBe('144133331441');
});

test('the marks drawn by hand are the same mark in their own medium', () => {
  const src = (p) => read('src/interiors/' + p);
  // chalk on the School board and the picture at the Fan Club; the Mart's poster; the monitor;
  // the carved stones and the memorial in the Tower
  expect(src('cottages.js')).toContain('ballMark((c, pts) => chalk(c, pts), 1.5, 2.2, 0.3, {');
  expect(src('cottages.js')).toContain('ballMark((c, pts) => put(c, pts), 0, 0, 0.28);');
  expect(src('mart.js')).toContain('ballMark((c, pts) => put(c, pts), -0.75, 0, 0.3);');
  expect(src('lab.js')).toMatch(
    /ballMark\(\s*\(c, pts, l\) => r\.wall\(ink\(c, 'raw', 1\.3\), pts, -0\.084 \+ l \* 0\.0004, \{ m: 'glow' \}\),/,
  );
  expect(src('tower.js')).toMatch(
    /ballMark\(\s*\(c, pts, l\) => r\.wall\(ink\(c, 'south'\), pts, z \+ 0\.102 \+ l \* 0\.002\),/,
  );
  expect(src('tower.js')).toContain("plate: '#857ca6', digits: false }");
  expect(src('tower.js')).toMatch(
    /ballMark\(\s*\(c, pts, l\) => r\.wall\(ink\(c, 'south'\), pts, north \+ 0\.704 \+ l \* 0\.0015, \{ m: 'gloss' \}\),/,
  );
});

test('no maker of a ball keeps anything of the balls before this one in its source', () => {
  const makers = [
    'src/art/ball-look.js',
    'src/art/ball-solid.js',
    'src/art/loose-ball.js',
    'src/art/scenery/kit.js',
    'src/art/scenery/houses.js',
    'src/render/effects.js',
    'src/interiors/props.js',
    'src/interiors/instruments.js',
    'src/interiors/cottages.js',
    'src/interiors/lab.js',
    'src/interiors/tower.js',
    'src/interiors/mart.js',
    'src/interiors/center.js',
    'src/interiors/silph.js',
    'src/interiors/halls-rooms.js',
    'src/center/stage.js',
    'src/story/pallet-lab.js',
    'src/ui/handheld.js',
    'src/ui/marks.js',
    'src/ui/classic.css',
    'src/ui/tooltips.css',
    'src/interface.css',
    'src/boot-scene.js',
  ];
  // a red half, a belt or a bezel; a disc, a nub or a piercing; skin
  const said =
      /hemisphere|upper half|red half|dark belt|equatorial|halves\[|bezel|\bnub\b|pierc|\bskin\b|soft disc|disc and nub|swells? /i,
    named =
      /\b(STUD|BEAD|BAR|DISC|DISC_R|NUB|NUB_R|SKIN|TONES|PROUD|SWELL|discCap|nubDome|swell)\b/;
  for (const p of makers)
    expect([p, said.exec(read(p))?.[0] ?? named.exec(read(p))?.[0] ?? null]).toEqual([p, null]);
  // (`disc(` in the scenery kit is its round slab, which the medallion of a sign is made of.)
  expect(read('src/art/scenery/kit.js')).toContain('export function disc(');
  // The colours of the ball before: none is left in a maker, and no maker paints a ball in a
  // colour of its own. A mark in another medium (chalk, an inlay, a carving) names muted
  // colours, and none of those is a skin tone or a pink either.
  const old = [
    '#f2a6a0',
    '#cf5f66',
    '#f6c9c0',
    '#e39aa0',
    '#d99a7c',
    '#b0624a',
    '#c48a62',
    '#935238',
    '#9a6548',
    '#70392a',
    '#7f503a',
    '#6a3328',
    '#f2c53d',
    '#ee9a92',
    '#f3b8a9',
    '#e2707a',
    '#bd8178',
    '#dbbbb0',
    '#7a2a1a',
  ];
  for (const p of makers)
    for (const hex of old) expect([p, hex, read(p).includes(hex)]).toEqual([p, hex, false]);
  for (const [p, call] of [
    ['src/interiors/cottages.js', /ballMark\([^;]*?\{([^}]*)\}\);/],
    ['src/interiors/center.js', /floorBall\(r, 0, 1\.15, 2\.1, \{([^}]*)\}\);/],
    ['src/interiors/tower.js', /0\.14,\s*\{([^}]*)\},\s*\);/],
  ]) {
    const named = read(p)
      .match(call)[1]
      .match(/#[0-9a-f]{6}/g);
    expect(named.length, p).toBeGreaterThan(1);
    for (const hex of named) expect([p, hex, fleshy(hex)]).toEqual([p, hex, false]);
  }
  // Every maker takes the ball from the shared look: none imports a name that is gone.
  const names = Object.keys(look);
  const files = new Bun.Glob('src/**/*.js').scanSync({
    cwd: new URL('../', import.meta.url).pathname,
  });
  let users = 0;
  for (const f of files) {
    const m = read(f).match(/import \{([^}]*)\} from '[^']*\/ball-look\.js';/);
    if (!m) continue;
    users++;
    for (const name of m[1]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean))
      expect([f, name, names.includes(name)]).toEqual([f, name, true]);
  }
  expect(users).toBeGreaterThanOrEqual(7);
  // The site's icon is the same drawing: the file is what the look gives, and the PNG icons
  // are drawn from the file (tools/og.js). At the size of a tab's icon it leaves the number out.
  const mark = read('public/fieldmark.svg'),
    art = ballDrawing(32, 32, 21, 19.5);
  expect(mark).toBe(fieldmark());
  expectDrawnBall(mark.slice(mark.indexOf('<circle')), 32, 32, 21, 19.5, 'site icon');
  for (const part of [art.stripes, art.edge, art.ground, art.number]) expect(mark).toContain(part);
  expect(mark).toContain(
    `<circle cx="32" cy="32" r="21" fill="${SHELL}" stroke="#0b1a1c" stroke-width="3"/>`,
  );
  expect(21 - 3 / 2).toBe(19.5);
  expect(mark).toContain(`fill="${STRIPE}"`);
  expect(mark).toContain(`fill="${PLATES.ordinary}"`);
  expect(mark).toContain(`<path class="n" d="${art.number}" fill="#fff"/>`);
  expect(mark).toContain(`<style>@media (max-width:${SMALL_ICON - 1}px){.n{display:none}}</style>`);
  expect(SMALL_ICON).toBeGreaterThan(16);
  expect(SMALL_ICON).toBeLessThanOrEqual(32);
  for (const hex of mark.match(/#[0-9a-f]{6}/g)) expect([hex, fleshy(hex)]).toEqual([hex, false]);
});
