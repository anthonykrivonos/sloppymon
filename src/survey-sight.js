import { Vector3 } from 'three';
import { shownSize } from './scale.js';
import { groundContact } from './field-contact.js';
const probe = new Vector3();
// Check the last rendered camera, the actual rendered resident, and the game's terrain/solid
// obstacle map. Thin grass and leaves aren't walls. No GPU readback and no renderer changes.
export function studySight(world, player, resident, floor = groundContact) {
  const node = resident.obj;
  if (
    !node?.visible ||
    resident.hidden > world.wildTime ||
    Math.hypot(resident.x - player.x, resident.z - player.z) > 7.25
  )
    return false;
  const { x, z } = node.position,
    y = node.position.y + Math.max(0.13, shownSize(resident.species) * 0.52),
    camera = world.cam,
    eye = camera.position;
  probe.set(x, y, z).project(camera);
  if (!(Math.abs(probe.x) < 0.98 && Math.abs(probe.y) < 0.98 && probe.z >= -1 && probe.z <= 1))
    return false;
  const dx = eye.x - x,
    dy = eye.y - y,
    dz = eye.z - z,
    steps = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.25));
  for (let i = 1; i < steps; i++) {
    const t = i / steps,
      px = x + dx * t,
      py = y + dy * t,
      pz = z + dz * t;
    if (floor(px, pz) >= py || world.sets.blocked(px, pz, 0.04, py)) return false;
  }
  return true;
}
