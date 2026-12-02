// What the battle effects share: the pictures a sprite can be and the ways it can lie, the forms
// of a solid piece, the measures of the Sloppy Ball, and small sums on points, which are [x, y, z].
import { Color } from 'three';

// The pictures a sprite can be.
export const GLOW = 0,
  PUFF = 1,
  STAR = 2,
  RING = 3,
  BURST = 4,
  DROP = 5,
  BUBBLE = 6,
  CRESCENT = 7,
  STREAK = 8,
  BEAM = 9,
  PLUS = 10,
  TONGUE = 11,
  LEAF = 12;
// How a sprite lies: facing the camera, along its own flight, from one point to another, flat on
// the ground, or square to an axis.
export const FACING = 0,
  ALONG = 1,
  SPAN = 2,
  FLOOR = 3,
  ACROSS = 4;
// The forms a solid piece can have.
export const ROCK = 0,
  CRYSTAL = 1;

/** The radius of the Sloppy Ball in metres: larger than life, as the games draw it. */
export const BALL = 0.13;
/** How far above the middle of its target the open ball hangs while it draws the target in. */
export const hoverAbove = (size) => 0.5 * size + 0.3;
/** How far a thrown ball rises above the straight line to its target. */
export const ballRise = (dist) => Math.min(0.6, 0.14 * dist);
// When the ball on the ground starts to rock, and how long each rock takes, as parts of the
// whole catch.
export const ROCK_FROM = 0.62,
  ROCK_EACH = 0.11;

export const TAU = Math.PI * 2,
  UP = [0, 1, 0],
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ease = (t) => t * t * (3 - 2 * t),
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  len = (a) => Math.hypot(a[0], a[1], a[2]),
  unit = (a) => mul(a, 1 / (len(a) || 1)),
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
const tones = new Map(),
  work = new Color();
/** A colour as light: a CSS colour, made `k` times as bright, with opacity `a`. */
export function hue(css, k = 1, a = 1) {
  let c = tones.get(css);
  if (!c) {
    work.set(css);
    tones.set(css, (c = [work.r, work.g, work.b]));
  }
  return [c[0] * k, c[1] * k, c[2] * k, a];
}
/** The same colour, seen through: what a sprite fades to when nothing else is said. */
export const clear = (c) => [c[0], c[1], c[2], 0];
/** A repeatable random stream. */
export function dice(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}
