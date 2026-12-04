// What things are made of.
//
// Every vertex of a character, a building, a prop or a room says what its surface is (the `surf`
// and `flow` attributes, see docs/ART-DIRECTION.md), and the materials here draw it: fur with
// length and lay, skin with blood under it, scales, feathers, horn, stone, metal, wet eyes, cloth,
// timber, plaster, tile, glass. No model picks a material of its own.
import { fieldMaterial } from './surfaces/shader.js';
import { makeCoat } from './surfaces/coat.js';
import { prepareMist } from './surfaces/mist.js';
// Call with {low: world.low}. Optional maxLayers, near/far (metres)
// and extraTriangles cap the expense of every coat together. Values not supplied are retained.
export { getSurfaceQuality, setSurfaceQuality } from './surfaces/quality.js';
export { warmSurfaces } from './surfaces/patterns.js';

/** The kinds of surface: the first number of a vertex's `surf`. Names stay; numbers may grow. */
export const SURF = Object.freeze({
  clay: 0, // plain matte paint: what anything is until it is given a surface
  // living things
  fur: 1,
  skin: 2, // bare skin and hide: pores, folds, blood under it
  scales: 3,
  feathers: 4,
  horn: 5, // horn, claw, beak, tooth, shell, chitin: hard and polished
  eye: 6, // the wet globe of an eye: iris and pupil come from `color`
  hair: 7, // a person's hair, a mane, a tail tuft: long strands
  leaf: 8, // leaf, petal, membrane
  slime: 9, // wet and half clear: a slug, a jelly, a mucous hide
  mist: 10, // gas, ghost, cloud: no hard edge
  ember: 11, // gives light of its own: flame, spark, a glowing gem
  // what things are made from
  rock: 12, // living rock and rough stone
  metal: 13,
  cloth: 14,
  leather: 15,
  plastic: 16, // rubber, plastic, enamel: smooth and even
  // the world
  wood: 17, // sawn timber: planks, beams, furniture
  bark: 18,
  plaster: 19, // rendered and painted walls
  tile: 20, // roof tiles and floor tiles
  brick: 21,
  stone: 22, // dressed stone, paving, concrete
  glass: 23,
  paint: 24, // painted wood or metal: signs, fences, machines
  soil: 25, // earth, sand, gravel
});

/**
 * The four numbers of `surf` for one vertex: `[kind, size, finish, solid]`.
 *   kind    a name from SURF
 *   size    metres: length of fur, hair or a feather; width of a scale, plank, brick, tile or
 *           thread. 0 takes the kind's usual size.
 *   finish  0 dull and dry … 0.5 as the kind usually is … 1 polished or wet
 *   thin    0 solid … 1 thin enough for light to shine through (ear, fin, wing, leaf)
 */
export function surface(kind = 'clay', { size = 0, finish = 0.5, thin = 0 } = {}) {
  const id = SURF[kind];
  if (typeof id !== 'number') throw new Error(`Unknown surface "${kind}".`);
  const unit = (v) => Math.min(1, Math.max(0, v));
  return [id, Math.max(0, size), unit(finish), 1 - unit(thin)];
}

let actors = null,
  rooms = null,
  shells = null,
  strands = null,
  vapour = null;
const scenery = new Map();

/** The one material of creatures and people. */
export function actorMaterial() {
  return (actors ||= fieldMaterial('actors', SURF, { actor: true }));
}
/**
 * The material of buildings and props. With `sight`, whatever comes between the camera and the
 * player fades (see src/dissolve.js); the caller says which meshes may.
 */
export function sceneryMaterial({ sight = false } = {}) {
  const key = sight ? 'sight' : 'plain';
  if (!scenery.has(key))
    scenery.set(key, fieldMaterial(`scenery · ${key}`, SURF, { sight, double: true }));
  return scenery.get(key);
}
/** The material of rooms and battle halls. Actual scene lamps light it; an indoor rig can set
 * `scene.userData.look.lampLevel` (0–1) to switch authored emissive fixtures independently of dusk. */
export function roomMaterial() {
  return (rooms ||= fieldMaterial('rooms', SURF, { double: true, room: true }));
}
/**
 * Shells of fur, hair or feathers over a mesh: `layers` copies of its coated parts, each a
 * little further out along the strand. Returns the mesh that draws them, already added as a
 * child of `mesh`, or null on the low path, when the mesh has nothing to coat, or for zero layers.
 * Set the child's `count` to cap one coat, `visible=false` to skip it entirely. Its draw count
 * also follows distance, projected fibre size, device and this render's remaining triangle budget.
 * A scene can set userData.coatBudget = {triangles, calls, extraTriangles} for tighter limits.
 * This is the actor kit's post-fusion hook: a mist-tagged joint also gets a separate gas veil.
 * The veil isn't a fur shell, so a mist-only joint still returns null.
 */
export function coat(mesh, layers = 12) {
  prepareMist(
    mesh,
    layers,
    SURF.mist,
    () => (vapour ||= fieldMaterial('vapour', SURF, { actor: true, vapour: true })),
  );
  return makeCoat(
    mesh,
    layers,
    SURF,
    () => (shells ||= fieldMaterial('coat', SURF, { shell: true })),
    () => (strands ||= fieldMaterial('strands', SURF, { shell: true, strand: true })),
  );
}
