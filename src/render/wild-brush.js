// A short trail between actual positions, not an expanding effect attached to the camera.
// One animal affects the existing grass/flower vertices. No extra mesh, render pass or mask.
import { SPECIES } from '../core/content.js';
import { shownSize } from '../scale.js';
const aerial = new Set([
  'Zubat',
  'Golbat',
  'Butterfree',
  'Beedrill',
  'Venomoth',
  'Koffing',
  'Weezing',
  'Magnemite',
  'Magneton',
  'Gastly',
  'Haunter',
  'Gengar',
]);
function grounded(e) {
  return !e.aquatic && !aerial.has(e.species) && !SPECIES[e.species]?.types.includes('flying');
}
export function wildBrush() {
  let last = null,
    px = 0,
    pz = 0;
  const strip = { x: 0, z: 0, tailX: 0, tailZ: 0, radius: 0, strength: 0 };
  return {
    strip,
    clear() {
      last = null;
      strip.strength = 0;
    },
    step(herd, player, dt) {
      if (!(dt > 0)) return strip;
      let chosen = null,
        score = Infinity;
      for (const e of herd) {
        if (e.behavior !== 'chase' && e.behavior !== 'flee' && e.behavior !== 'follow') continue;
        if (e.speed < 0.1 || !grounded(e)) continue;
        const d = Math.hypot(e.x - player.x, e.z - player.z);
        if (d < 8 && d < score) {
          chosen = e;
          score = d;
        }
      }
      if (chosen) {
        const { x, z, species } = chosen,
          contiguous = last === chosen && Math.hypot(x - px, z - pz) < 0.8;
        // The trailing contact eases along the animal's true path; radioing in a distant
        // animal or switching animals must never draw an imaginary line across the map.
        const k = 1 - Math.exp(-dt * 8.5);
        strip.tailX = contiguous ? strip.tailX + (px - strip.tailX) * k : x;
        strip.tailZ = contiguous ? strip.tailZ + (pz - strip.tailZ) * k : z;
        strip.x = px = x;
        strip.z = pz = z;
        last = chosen;
        strip.radius = Math.max(0.24, Math.min(0.88, 0.16 + 0.55 * shownSize(species)));
        const target = Math.min(1, 0.31 + 0.22 * chosen.speed);
        strip.strength = contiguous
          ? strip.strength + (target - strip.strength) * (1 - Math.exp(-dt * 15))
          : Math.min(target, dt * 10);
      } else {
        strip.strength *= Math.exp(-dt * 7);
        if (strip.strength < 0.005) {
          strip.strength = 0;
          last = null;
        }
      }
      return strip;
    },
  };
}
