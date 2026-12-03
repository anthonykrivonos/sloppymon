// The look of the Sloppy Ball, shared by every maker of one: a shell of one skin tone, a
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

const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/**
 * Every kind of ball is a different skin tone, each with the disc and nub that go with it: the
 * shell, the disc and the nub of each, lightest to deepest. The ordinary ball is `peach`.
 */
export const TONES = Object.freeze({
  porcelain: ['#fbe6d6', '#f2b6ae', '#d98089'],
  peach: [SKIN, DISC, NUB],
  tan: ['#e3b184', '#cc8468', '#a9573f'],
  golden: ['#cf9c6a', '#b0714f', '#8a4a33'],
  brown: ['#a87650', '#85533a', '#70392a'],
  deep: ['#8f5f41', '#7a4a36', '#6a3328'],
  // Not a skin at all: the best ball there is, in solid gold.
  gold: ['#f4c63f', '#d79b2a', '#ad7620'],
});
/** The metal of a piercing, and of nothing else on a ball of skin. */
export const STUD = '#e8c24e';
/** Half the length of the bar through the nub, and the size of the bead on each end of it. */
export const BAR = 0.27,
  BEAD = 0.062;
const look = (name) => {
  const [skin, disc, nub] = TONES[name];
  // One kind wears a bar through its nub. The gold one is metal all through.
  return { tone: name, skin, disc, nub, pierced: name === 'tan', metal: name === 'gold' };
};
/**
 * The skin, the disc and the nub of the kind of ball that used to be marked by the colour `top`.
 * The colour itself is never painted: it only picks the tone. None, or a red, is the ordinary
 * ball; yellow is golden, green brown, blue tan (and pierced), pink deep, a grey porcelain, and
 * purple, the mark of the best ball, is the gold one.
 */
export function ballTint(top) {
  if (typeof top !== 'string' || !/^#[0-9a-f]{6}$/i.test(top)) return look('peach');
  const [r, g, b] = parts(top),
    hi = Math.max(r, g, b),
    lo = Math.min(r, g, b);
  if (hi - lo < 0.18 * hi) return look('porcelain');
  const d = hi - lo,
    hue =
      (60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4)) %
      360;
  if (hue < 20 || hue >= 340) return look('peach');
  if (hue < 75) return look('golden');
  if (hue < 170) return look('brown');
  if (hue < 255) return look('tan');
  if (hue < 300) return look('gold');
  return look('deep');
}
/** The height of the disc over a ball of radius 1, at the angle `a` from the middle of the front. */
export function swell(a) {
  const t = Math.min(1, a / Math.asin(DISC_R));
  return 1.004 + SWELL * (1 - t * t) ** 2;
}
