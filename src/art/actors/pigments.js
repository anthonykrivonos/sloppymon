// Albedo, not lighting. Features are sampled in the animal's neutral coordinates, so a marking
// continues across joints, stays put as the animal turns and is the same at every detail level.
import { Vector3 } from 'three';
import { SURF } from '../../render/surfaces.js';
const unit = (x) => Math.min(1, Math.max(0, x));
const organism = new Set(
  ['fur', 'skin', 'scales', 'feathers', 'hair', 'slime'].map((k) => SURF[k]),
);
const plant = new Set([SURF.leaf, SURF.bark]);
const pt = new Vector3();
export function pigmentBody(root, meshes, bounds, name) {
  const [x0, y0, z0, x1, y1, z1] = bounds,
    H = Math.max(0.01, y1 - y0),
    D = Math.max(0.01, z1 - z0);
  let hash = 2166136261;
  for (const ch of name) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  const phase = ((hash >>> 0) / 4294967296) * 6.28318;
  root.updateMatrixWorld(true); // fit has not yet been applied
  for (const m of meshes) {
    const { position, surf, color } = m.geometry.attributes,
      foot = /^leg/.test(m.parent.name),
      ear = /^ear/.test(m.parent.name);
    for (let i = 0; i < position.count; i++) {
      const kind = surf.getX(i);
      if (kind === SURF.clay || kind === SURF.eye || kind === SURF.glass || kind === SURF.ember)
        continue;
      pt.fromBufferAttribute(position, i).applyMatrix4(m.matrixWorld);
      const x = (pt.x - (x0 + x1) * 0.5) / H,
        y = (pt.y - y0) / H,
        z = (pt.z - z0) / D,
        broad = Math.sin(11 * x + 4 * y + phase) * Math.sin(8 * z - 5 * y + phase * 0.61),
        grain =
          Math.sin(31 * y + 14 * z + 3 * Math.sin(11 * x + phase)) *
          Math.sin(19 * x - 15 * z + phase),
        value = organism.has(kind)
          ? 1.03 + 0.24 * (z - 0.5) - 0.13 * (y - 0.5) + 0.06 * broad + 0.028 * grain
          : plant.has(kind)
            ? 1 + 0.075 * broad + 0.055 * grain + 0.04 * Math.sin(17 * y - 8 * x + phase)
            : kind === SURF.rock || kind === SURF.soil
              ? 0.96 +
                0.09 * broad +
                0.07 * Math.sin(35 * y - 7 * x + 4 * Math.sin(7 * z)) +
                0.025 * grain
              : kind === SURF.horn
                ? 0.99 + 0.04 * broad + 0.017 * grain
                : 1 + 0.017 * broad,
        flush = ear && kind === SURF.skin ? 0.125 * (1 - surf.getW(i)) * (0.66 + 0.34 * broad) : 0,
        dust = foot && kind !== SURF.slime ? 0.12 * unit(1 - y / 0.09) * (0.55 + 0.45 * grain) : 0,
        // No animal is one paint: where a hide is a little deeper it is a little warmer too.
        warm = organism.has(kind) ? 0.03 * broad + 0.018 * grain : 0,
        r = color.getX(i) * value * (1 + flush) * (1 - 0.3 * warm),
        g = color.getY(i) * value * (1 - 0.43 * flush),
        b = color.getZ(i) * value * (1 - 0.34 * flush) * (1 + 1.5 * warm);
      color.setXYZ(i, r + (0.26 - r) * dust, g + (0.172 - g) * dust, b + (0.092 - b) * dust);
    }
  }
}
