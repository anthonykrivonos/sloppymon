// The shell renderer indexes only the coated triangles but shares the base vertex buffers.
// Keep fur on a moving cheek, jaw or leg. Per-layer weights are local to one actor; shape data
// stays shared. A blinking lid by itself needs no second copy: it is bare skin, not a coat.
import { DataTexture, RedFormat, FloatType } from 'three';
const channels = new WeakMap();
export function relayShell(shell) {
  const src = shell.parent,
    g = shell.geometry,
    base = src?.geometry;
  if (
    !base?.morphAttributes.position?.length ||
    !shell.isInstancedMesh ||
    !shell.instanceMatrix ||
    !g.index ||
    g.attributes.position !== base.attributes.position
  )
    return;
  let slots = channels.get(g);
  if (!slots) {
    slots = [];
    const index = g.index.array;
    base.morphAttributes.position.forEach((attr, k) => {
      const a = attr.array;
      for (const j of index) {
        if (a[3 * j] || a[3 * j + 1] || a[3 * j + 2]) {
          slots.push(k);
          break;
        }
      }
    });
    if (slots.length) {
      g.morphAttributes.position = slots.map((k) => base.morphAttributes.position[k]);
      g.morphTargetsRelative = true;
    }
    channels.set(g, slots);
  }
  if (!slots.length) return;
  const width = slots.length + 1,
    h = shell.instanceMatrix.count,
    a = new Float32Array(width * h);
  // InstancedMesh.copy may clone a texture while sharing its backing Source. Never write to it.
  const texture = new DataTexture(a, width, h, RedFormat, FloatType),
    last = new Float32Array(slots.length).fill(NaN);
  shell.morphTexture = texture;
  const sync = () => {
    const weights = src.morphTargetInfluences;
    if (!slots.some((idx, j) => last[j] !== Math.fround(weights[idx]))) return;
    a[0] = 1;
    slots.forEach((idx, j) => {
      a[j + 1] = last[j] = weights[idx];
    });
    for (let i = 1; i < h; i++) a.copyWithin(i * width, 0, width);
    texture.needsUpdate = true;
  };
  sync();
  const before = shell.onBeforeRender;
  shell.onBeforeRender = function (...args) {
    before.apply(this, args);
    if (this.count) sync();
  };
}
