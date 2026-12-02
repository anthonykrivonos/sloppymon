import { smooth } from './atlas.js';

// The side flights sit 6.1 m from the centreline. Pan to the wing instead of
// widening the lens: on a phone the guide and the stair must both have a place.
export function frameTower(eye, aim, floor, x, z, aspect, height) {
  const narrow = 1 - smooth(0.58, 1.14, aspect),
    pocket = narrow * (1 - smooth(615, 800, height)),
    short = smooth(0.85, 1.25, aspect) * (1 - smooth(440, 630, height)) *
      (1 - smooth(950, 1100, height * aspect)),
    weight = Math.max(narrow, short);
  if (!weight) return 0;
  // Look along the east landing to include Blue. Look straight into the west
  // landing: a diagonal through its front headstone hides the player's feet.
  const gallery = floor === 2,
    wing = gallery ? Math.sin(Math.max(-1, Math.min(1, x / 5.35)) * Math.PI / 2) : 0,
    rail = gallery ? x + (4.94 * wing - x) * smooth(2.8, 4.8, Math.abs(x)) : x,
    pan = gallery ? weight : narrow;
  eye.x += (rail - 2.75 * smooth(0, 1, wing) - eye.x) * pan;
  aim.x += (rail + 0.1 * wing - aim.x) * pan;
  eye.z += 0.85 * wing * wing * narrow;
  // A short landscape prompt sits substantially higher than a keyboard prompt.
  const shelf = 9.70 + 0.85 * z;
  eye.z += (shelf - eye.z) * short;
  aim.z += (shelf - 8 - aim.z) * short;
  aim.y += (1.12 - aim.y) * short;
  if (floor >= 6) {
    // See OVER the rising south nosings, not along their incline. Ease into the
    // short-screen pitch across the room; no heading, proximity or action switch.
    const follow = weight * (1 - Math.max(short, pocket) * (1 - smooth(-2.2, 2.4, z))),
      back = 8.48 + 0.80 * short + 0.78 * z,
      lift = 3.65 + 1.12 * short;
    eye.y += (lift - eye.y) * follow;
    eye.z += (back - eye.z) * follow;
    aim.y += (lift - 8 * (0.365 + 0.259 * short) - aim.y) * follow;
    aim.z += (back - 8 - aim.z) * follow;
  }
  eye.z += 1.20 * pocket; // clear the temporary floor ribbon on shorter portrait displays
  return weight;
}
