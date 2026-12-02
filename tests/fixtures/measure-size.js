// Independent check on rendered base vertices (not Three's conservative morph/culling boxes).
import { Box3, Quaternion, Vector3 } from 'three';
const p = new Vector3(),
  axis = new Vector3();
export function measureSize(actor) {
  actor.updateWorldMatrix(true, true);
  const box = new Box3(),
    local = new Box3(),
    origin = actor.getWorldPosition(new Vector3()),
    unturn = actor.getWorldQuaternion(new Quaternion()).invert();
  let top = -Infinity,
    radial = 0;
  const tape = actor.userData.tape?.map((q) =>
    new Vector3(...q).applyMatrix4(actor.getObjectByName('body').matrixWorld),
  );
  const ends = tape ? [tape[0], tape.at(-1)] : [],
    nearest = ends.map(() => Infinity);
  function walk(o, skip) {
    if (o.userData.actorCoat) return;
    skip ||= o.userData.rigJoint && /^(arm|wing|tail|cape)/.test(o.name);
    if (o.isMesh) {
      const pos = o.geometry.attributes.position,
        omit = o.geometry.userData.sizeExclusions || [];
      for (let i = 0, k = 0; i < pos.count; i++) {
        // Neutral mesh except for a model's authored neutral morph (e.g. sleepy eyelids).
        o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld);
        box.expandByPoint(p);
        axis.copy(p).sub(origin).applyQuaternion(unturn);
        local.expandByPoint(axis);
        while (k < omit.length && i >= omit[k][1]) k++;
        if (!skip && (k === omit.length || i < omit[k][0])) top = Math.max(top, axis.y);
        radial = Math.max(radial, axis.x * axis.x + axis.z * axis.z);
        for (let j = 0; j < ends.length; j++)
          nearest[j] = Math.min(nearest[j], p.distanceToSquared(ends[j]));
      }
    }
    for (const ch of o.children) walk(ch, skip);
  }
  walk(actor, false);
  return {
    box,
    height: box.max.y - box.min.y,
    stature: top - local.min.y,
    depth: local.max.z - local.min.z,
    span: local.max.x - local.min.x,
    radial: Math.sqrt(radial),
    tape: tape?.reduce((s, p, i) => s + (i ? p.distanceTo(tape[i - 1]) : 0), 0),
    endSkin: Math.sqrt(Math.max(0, ...nearest)),
  };
}
export const measureMode = (m, mode) =>
  mode === 'centreline' ? m.tape : mode === 'length-z' ? m.depth : m.stature;
