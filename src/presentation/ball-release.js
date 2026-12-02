import { ALONG, STREAK, BALL, add, hue, sub, mul, clamp, ease } from '../render/effect-kit.js';

// Seconds after the *rules' own* escape point. The existing beat already reserves 0.6s.
export const LID_TIME = 0.24,
  EGRESS_LEAD = 0.105;
export const escapeLid = (seconds) => 1.28 * ease(clamp(seconds / 0.16));

// Replace (do not stack with) the white breakout blast: a short fan rises from the open seam
// to the returning body. A disappearing ball never emits on a successful catch. No new mesh,
// sound, global RNG draw, screen-space flash, jolt, ongoing emitter or change to beat timing.
export function releaseFilaments(e, rest, onset) {
  if (e.still) return;
  const count = e.low ? 3 : 7;
  for (let i = 0; i < count; i++) {
    const phase = (i + 0.5) * 2.399963,
      x = Math.cos(phase),
      z = Math.sin(phase),
      start = add(rest, [x * BALL * 0.56, BALL * 0.45, z * BALL * 0.56]),
      end = add(e.B, [x * 0.36 * e.size, (0.14 + 0.16 * (i % 2)) * e.size, z * 0.29 * e.size]),
      bow = [x * 0.22 * e.size, 0.14 * e.size, z * 0.22 * e.size],
      duration = 0.26 + 0.035 * (i % 3);
    e.releaseSprite({
      at: start,
      v: mul(add(sub(end, start), bow, 2), 1 / duration),
      a: mul(bow, -4 / (duration * duration)),
      t: onset + 0.035 + 0.015 * (i % 3),
      life: duration,
      shape: STREAK,
      lie: ALONG,
      stretch: 0.05,
      size: 0.045,
      grow: 0.015,
      cover: 0.74,
      c0: hue(i % 2 ? '#f5d3b1' : '#eab8ab', 1.05, 0.8),
      c1: hue('#c68e84', 0.8, 0),
    });
  }
}
