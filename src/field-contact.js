// Recover the same two planes per grid cell that the terrain renderer draws. The walking
// height function alone is curved between vertices; a paw or footprint on that curve can float.
import { clamp, deckHeight, height } from './atlas.js';
import { field, terrainCells as N, meshHeight } from './render/ground.js';
const stride = N + 1,
  corners = new Float32Array(stride * stride).fill(NaN),
  survey = { corners };
function corner(i, j) {
  const k = i + stride * j;
  if (Number.isNaN(corners[k]))
    corners[k] = height(field.left + (i / N) * field.width, field.top + (j / N) * field.depth);
}
export function groundContact(x, z) {
  const i = Math.floor(clamp(((x - field.left) / field.width) * N, 0, N - 0.000001)),
    j = Math.floor(clamp(((z - field.top) / field.depth) * N, 0, N - 0.000001));
  corner(i, j);
  corner(i + 1, j);
  corner(i, j + 1);
  corner(i + 1, j + 1);
  return meshHeight(survey, x, z);
}
/** Rendering contact only. Navigation keeps its smoothly graded trail, while the soles (and
 * their shadows) meet the triangle or the plank that is actually on screen. */
export function actorContact(x, z) {
  return Math.max(groundContact(x, z), deckHeight(x, z, 2.2) ?? 0.1);
}
// Gradient of the terrain underneath a wide stance, not the normal of a decorative rock.
export function footingSlope(x, z, r) {
  return [
    (actorContact(x + r, z) - actorContact(x - r, z)) / (2 * r),
    (actorContact(x, z + r) - actorContact(x, z - r)) / (2 * r),
  ];
}
// Pick a legal follower mark at actual body size rather than putting Pikachu inside a
// wall, chair or doorway. The first mark is the original trail position. No navigation changes.
export function partnerMark(x, z, face, free) {
  for (const turn of [0, -0.92, 0.92, -1.62, 1.62, Math.PI]) {
    const a = face + turn,
      xx = x - Math.sin(a) * 0.86 + 0.52 * Math.cos(a),
      zz = z - Math.cos(a) * 0.86 - 0.52 * Math.sin(a);
    if (free(xx, zz) && free((x + xx) / 2, (z + zz) / 2)) return [xx, zz];
  }
  return null;
}
