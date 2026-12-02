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
