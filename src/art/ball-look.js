// The look of the Sloppy Ball, shared by every maker of one. The ball is a prison uniform: an
// off-white shell with four dark stripes level all round it, two above its middle and two
// below, and on its front an enamel plate in the colour of its kind that carries the number of
// the inmate. Every maker takes its colours, its measures and the shapes of the digits from
// here. Measures are parts of the radius of the ball; its up is y and its front is +z.
export const SHELL = '#f3efe4',
  STRIPE = '#263433',
  EDGE = '#1c2b2a';
/** The number of the inmate, on every ball. */
export const NUMBER = '0151';
/** The four dark stripes, each from one height to another. The middle and the caps are shell. */
export const STRIPES = Object.freeze([
  Object.freeze([-0.875, -0.625]),
  Object.freeze([-0.375, -0.125]),
  Object.freeze([0.125, 0.375]),
  Object.freeze([0.625, 0.875]),
]);
/**
 * The plate: as wide and as high as this, its corners rounded by `r`, its middle on the middle
 * of the front. A dark line `edge` wide runs along its outline, half of it outside.
 */
export const PLATE = Object.freeze({ w: 0.92, h: 0.4, r: 0.06, edge: 0.07 });
/** A digit: its width and height, the weight of a stroke, and the step from one to the next. */
export const DIGIT = Object.freeze({ w: 0.15, h: 0.24, t: 0.045, step: 0.195 });

const KINDS = {
  ordinary: '#d9463c',
  blue: '#3f74d6',
  yellow: '#f2b62c',
  green: '#4e9f57',
  // nothing on a ball is pink: the kind that a pink mark picks has a violet plate
  pink: '#7d55c7',
  grey: '#76838c',
};
/**
 * The colour of the plate of each kind of ball. The shell and the stripes are the same on all
 * of them but the best one there is, which is gold: see `ballTint`.
 */
export const PLATES = Object.freeze({ ...KINDS, gold: '#e9a82a' });
/** The shell of the gold ball. Its stripes are the same dark ones, and its digits are dark. */
export const GOLD = '#fbd24a';
/**
 * What gold is cut from. Not the metal stock: that shows what the room reflects, and a room is
 * dim, so a gold ball under glass came out brown. A deep lacquer keeps its own colour and
 * still takes a highlight.
 */
export const GOLD_STOCK = 'lacquer';
/** What every other ball is cut from: painted enamel, a little glossy. */
export const BALL_STOCK = 'enamel';

const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const look = (kind) => {
  const gold = kind === 'gold';
  return Object.freeze({
    kind,
    shell: gold ? GOLD : SHELL,
    stripe: STRIPE,
    edge: EDGE,
    plate: PLATES[kind],
    digits: gold ? EDGE : '#ffffff',
    gold,
  });
};
const LOOKS = Object.fromEntries(Object.keys(PLATES).map((kind) => [kind, look(kind)]));
/**
 * The colours of the kind of ball that is marked by the colour `top`: its shell, its stripes,
 * the edge and the ground of its plate, and its digits. The mark is not painted as it is: its
 * hue picks the kind. None, or a red, is the ordinary ball; then yellow, green, blue and pink,
 * and grey for a mark with no colour in it. Purple, the mark of the best ball, is the gold one.
 */
export function ballTint(top) {
  if (typeof top !== 'string' || !/^#[0-9a-f]{6}$/i.test(top)) return LOOKS.ordinary;
  const [r, g, b] = parts(top),
    hi = Math.max(r, g, b),
    lo = Math.min(r, g, b);
  if (hi - lo < 0.18 * hi) return LOOKS.grey;
  const d = hi - lo,
    hue =
      (60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4)) %
      360;
  if (hue < 20 || hue >= 340) return LOOKS.ordinary;
  if (hue < 75) return LOOKS.yellow;
  if (hue < 170) return LOOKS.green;
  if (hue < 255) return LOOKS.blue;
  if (hue < 300) return LOOKS.gold;
  return LOOKS.pink;
}

// The digits are cut from upright and level bars, as a stencil is: [x, y, width, height] from
// the lower left corner of the digit.
const { w: W, h: H, t: S } = DIGIT,
  half = (H - S) / 2,
  stem = (W - S) / 2 + 0.012;
const GLYPHS = {
  0: [
    [0, 0, S, H],
    [W - S, 0, S, H],
    [S, 0, W - 2 * S, S],
    [S, H - S, W - 2 * S, S],
  ],
  // no foot: drawn small, a foot without its flag would make an L of it
  1: [
    [stem, 0, S, H],
    [stem - S, H - S - 0.04, S, S],
  ],
  5: [
    [0, H - S, W, S],
    [0, half + S, S, H - 2 * S - half],
    [0, half, W, S],
    [W - S, S, S, half - S],
    [0, 0, W, S],
  ],
};
/**
 * The bars of the number on the plate, as [x0, y0, x1, y1] about the middle of the plate, x to
 * the right and y up as the number is read.
 */
export const BARS = Object.freeze(
  [...NUMBER].flatMap((digit, i) => {
    const x = (i - (NUMBER.length - 1) / 2) * DIGIT.step - W / 2;
    return GLYPHS[digit].map(([bx, by, bw, bh]) =>
      Object.freeze([x + bx, by - H / 2, x + bx + bw, by - H / 2 + bh]),
    );
  }),
);

/**
 * The part of a disc of radius `R` between two heights, as a convex outline of [x, y] about the
 * middle of the disc: a stripe as it is seen from the front. `steps` points round each end.
 */
export function stripeSlice(lo, hi, R = 1, steps = 5) {
  const a0 = Math.asin(Math.max(-1, Math.min(1, lo / R))),
    a1 = Math.asin(Math.max(-1, Math.min(1, hi / R))),
    right = [],
    left = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps,
      x = Math.cos(a) * R,
      y = Math.sin(a) * R;
    right.push([x, y]);
    left.unshift([-x, y]);
  }
  return [...right, ...left];
}
/**
 * The outline of the plate as [x, y] about its middle, grown by `grow` all round (half the
 * edge out for the dark line, half in for the ground). `steps` points round each corner.
 */
export function plateOutline(grow = 0, steps = 2) {
  const a = PLATE.w / 2 + grow,
    b = PLATE.h / 2 + grow,
    r = Math.max(0, PLATE.r + grow),
    out = [];
  for (const [sx, sy, from] of [
    [1, -1, -0.5],
    [1, 1, 0],
    [-1, 1, 0.5],
    [-1, -1, 1],
  ])
    for (let i = 0; i <= steps; i++) {
      const t = (from + (0.5 * i) / steps) * Math.PI;
      out.push([sx * (a - r) + Math.cos(t) * r, sy * (b - r) + Math.sin(t) * r]);
    }
  return out;
}
/** Half the edge of the plate: how far its dark line reaches out, and its ground stops short. */
export const LINE = PLATE.edge / 2;

const n2 = (v) => String(Math.round(v * 100) / 100);
/**
 * The ball as a drawing: the parts of an SVG picture of a ball of radius `R` about cx, cy, y
 * down. `stripes` is the path of the four stripes inside a disc of radius `clip`; `edge` and
 * `ground` are the attributes of the two rectangles of the plate; `number` is the path of the
 * digits. A drawing too small for digits leaves `number` out.
 */
export function ballDrawing(cx, cy, R, clip = R) {
  const stripes = STRIPES.map(
      ([lo, hi]) =>
        stripeSlice(lo * R, hi * R, clip, 1)
          .map(([x, y]) => [cx + x, cy - y])
          .map(([x, y], i, all) => {
            // straight across at each height, round the disc between them
            if (i === 0) return `M${n2(x)} ${n2(y)}`;
            const arc = i === 1 || i === all.length - 1;
            return arc ? `A${n2(clip)} ${n2(clip)} 0 0 0 ${n2(x)} ${n2(y)}` : `L${n2(x)} ${n2(y)}`;
          })
          .join('') + 'Z',
    ).join(''),
    box = (grow) => {
      const w = (PLATE.w + 2 * grow) * R,
        h = (PLATE.h + 2 * grow) * R;
      return `x="${n2(cx - w / 2)}" y="${n2(cy - h / 2)}" width="${n2(w)}" height="${n2(h)}" rx="${n2(Math.max(0, PLATE.r + grow) * R)}"`;
    },
    number = BARS.map(
      ([x0, y0, x1, y1]) =>
        `M${n2(cx + x0 * R)} ${n2(cy - y1 * R)}h${n2((x1 - x0) * R)}v${n2((y1 - y0) * R)}h${n2((x0 - x1) * R)}z`,
    ).join('');
  return { stripes, edge: box(LINE), ground: box(-LINE), number };
}
