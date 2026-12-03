// The look of the Sloppy Ball, shared by every maker of one: a plain off-white shell, a soft
// disc in the middle of its front, and a small darker nub in the middle of that. There is no
// ring about the disc, no band and no second half. (`SKIN` is the shell: the name is older than
// the white ball.)
export const SKIN = '#f3efe4',
  DISC = '#f2a6a0',
  NUB = '#cf5f66';
/** The radius of the disc and of the nub, as parts of the radius of the ball. */
export const DISC_R = 0.47,
  NUB_R = 0.16;
/** How far the middle of the disc swells out of the shell, and the nub out of the disc. */
export const SWELL = 0.03,
  PROUD = 0.14;

const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/**
 * Every kind of ball has the same off-white shell and a disc and nub in a skin tone of its own:
 * the shell, the disc and the nub of each, lightest to deepest. The ordinary ball is `peach`.
 */
export const TONES = Object.freeze({
  porcelain: [SKIN, '#f6c9c0', '#e39aa0'],
  peach: [SKIN, DISC, NUB],
  tan: [SKIN, '#d99a7c', '#b0624a'],
  golden: [SKIN, '#c48a62', '#935238'],
  brown: [SKIN, '#9a6548', '#70392a'],
  deep: [SKIN, '#7f503a', '#6a3328'],
  // The best ball there is, in solid gold all through.
  gold: ['#fbd24a', '#eaae2c', '#d2921f'],
});
/** The metal of a piercing, and of nothing else on an ordinary ball. */
export const STUD = '#f2c53d';
/**
 * Half the length of the bar through the nub, and the size of the bead on each end of it. The
 * beads touch the nub, so the two read as one bar through it, and are large enough to be seen
 * on a sign from across the street.
 */
export const BAR = 0.27,
  BEAD = 0.105;
/**
 * What gold is cut from. Not the metal stock: that shows what the room reflects, and a room is
 * dim, so a gold ball under glass came out brown. A deep lacquer keeps its own colour and
 * still takes a highlight.
 */
export const GOLD_STOCK = 'lacquer';
const look = (name) => {
  const [skin, disc, nub] = TONES[name];
  // One kind wears a bar through its nub. The gold one is metal all through.
  return { tone: name, skin, disc, nub, pierced: name === 'tan', metal: name === 'gold' };
};
/**
 * The shell, the disc and the nub of the kind of ball that used to be marked by the colour `top`.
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
