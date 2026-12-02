// Pay cold procedural construction and shader linking at a loading boundary, not on the walk
// when a resident enters range, changes LOD or comes into view. This never changes those tests.
import { fieldActorTemplate } from '../art/actors.js';
import { warmWardrobe } from '../cast/wardrobe.js';
import { sceneryMaterial } from './surfaces.js';
const prepared = new WeakMap();
const approach = 12; // metres the player or a nearby animal may cover in the opening seconds
export function departureModels(w, x, z) {
  const plans = new Map(),
    far = w.low ? 0.3 : 0.35;
  function add(name, person, detail,card) {
    const id = `${person}:${card?.id||name}:${detail}`;
    if (!plans.has(id)) plans.set(id, { name, person, detail,...(card?{card}:{}) });
  }
  function resident(e, person, range) {
    const d = Math.hypot(e.x - x, e.z - z);
    if (d > range + approach) return;
    const name = e.species || e.cast?.role || e.role;
    if (d <= 10 + approach) add(name, person, person ? 0.6 : 0.55,e.cast);
    // An initially close resident stays close out to 13 m on the return leg of the LOD band.
    if (d + approach >= 13) add(name, person, far,e.cast);
  }
  for (const e of w.npcs) resident(e, !e.species, 32);
  for (const e of w.wild) resident(e, false, 23);
  return [...plans.values()];
}
export function prepareDeparture(w, point) {
  if (!Number.isFinite(point?.x) || !Number.isFinite(point.z)) return;
  let seen = prepared.get(w);
  if (!seen) prepared.set(w, (seen = new WeakSet()));
  const objects = new Set(),
    add = (object) => {
      if (object && !seen.has(object)) objects.add(object);
    };
  for (const { name, person, detail,card } of departureModels(w, point.x, point.z)) {
    const master=fieldActorTemplate(name,person,detail);if(card)warmWardrobe(master,card);add(master);
  }
  // Unlike instanced buildings, the first visible rigid bridge/deck uses the plain non-instanced
  // program. A turn in the forest used to block on its link even with every actor already loaded.
  const plain = sceneryMaterial();
  add(w.scene.children.find((o) => o.isMesh && !o.isInstancedMesh && o.material === plain));
  // The auras: their two programs once, and the shell of every wild SloppyMon that can come
  // into view in the opening seconds (whether it wears one depends on the party, live).
  const shells = w.auras && !w.auras.warmed ? w.wild.filter((e) => Math.hypot(e.x - point.x, e.z - point.z) < 23 + approach).map((e) => e.species) : null;
  if (!objects.size && !shells) return;
  const r = w.renderer,
    previous = r.getRenderTarget(),
    face = r.getActiveCubeFace(),
    mip = r.getActiveMipmapLevel();
  try {
    // The HDR scene and the low direct canvas compile different tone/output programs. Three's
    // public compile starts the real links with the actual field lights; no draw or GL readback.
    r.setRenderTarget(w.finish.enabled ? w.finish.target : null);
    for (const o of objects) {
      r.compile(o, w.cam, w.scene);
      seen.add(o);
    }
    if (shells) w.auras.warm(r, w.cam, w.scene, shells);
  } finally {
    r.setRenderTarget(previous, face, mip);
  }
}
