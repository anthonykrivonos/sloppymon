// The look of the Sloppy Ball, shared by every maker of one: a shell of one warm skin tone, a
// soft disc in the middle of its front, and a small darker nub in the middle of that. There is
// no ring about the disc, no band and no second half.
export const SKIN = '#f6c9a8',
  DISC = '#ee9a92',
  NUB = '#cf5f66';
/** The radius of the disc and of the nub, as parts of the radius of the ball. */
export const DISC_R = 0.47,
  NUB_R = 0.16;
/** How far the middle of the disc swells out of the shell, and the nub out of the disc. */
export const SWELL = 0.03,
  PROUD = 0.14;

const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  blend = (a, b, t) =>
    '#' +
    parts(a)
      .map((v, i) =>
        Math.round(v + (parts(b)[i] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
/**
 * The disc and the nub of a ball tinted `top`: the disc takes a soft tint, the nub the strong one,
 * and the shell none. No tint, or a red one, is the ordinary ball.
 */
export function ballTint(top) {
  if (typeof top !== 'string' || !/^#[0-9a-f]{6}$/i.test(top)) return { disc: DISC, nub: NUB };
  const [r, g, b] = parts(top);
  if (r > g * 1.5 && r > b * 1.5) return { disc: DISC, nub: NUB };
  return { disc: blend(top, SKIN, 0.45), nub: blend(top, '#2a1a1c', 0.2) };
}
/** The height of the disc over a ball of radius 1, at the angle `a` from the middle of the front. */
export function swell(a) {
  const t = Math.min(1, a / Math.asin(DISC_R));
  return 1.004 + SWELL * (1 - t * t) ** 2;
}
