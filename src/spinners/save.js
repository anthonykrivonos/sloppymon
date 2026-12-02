import { SPIN_LAYOUT, cellAt, isArrow, landing, planFor, tile, B1_GATE_X } from './board.js';
import { roomFree } from '../roomwalk.js';
export const usesSpinnerLayout = (id, n) => id === 'game-corner' && (n === 2 || n === 3 || n === 4);
export const futureSpinner = (p) =>
  usesSpinnerLayout(p?.room, p?.floor) &&
  Number.isInteger(p.spinnerLayout) &&
  p.spinnerLayout > SPIN_LAYOUT;
// An autosave, pagehide or manual save partway through a ride stores the approach, never
// either a half-crossed gate or an unearned destination. Active motion itself is not persisted.
export function spinnerEnvelope(id, n, pos, face, ride) {
  if (!usesSpinnerLayout(id, n)) return {};
  return {
    spinnerLayout: SPIN_LAYOUT,
    roomPos: ride.checkpoint(pos),
    facing: ride.checkpointFace(face),
    ...(ride.retry && { spinnerRetry: true }),
  };
}
const valid = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z);
const near = (p, x, z, rad = 1.66) => valid(p) && Math.hypot(p.x - x, p.z - z) < rad;
// No story migration. An old non-specific coordinate is an entrance, not proof that a new
// decision was solved. Explicit old approaches with matching progress retain the appropriate wing.
export function spinnerStand(id, n, room, p, layout, flags = {}, field = {}) {
  if (!usesSpinnerLayout(id, n)) return null;
  const b = planFor(id, n),
    free = (q) =>
      valid(q) &&
      roomFree(room, q.x, q.z) &&
      (!b || (!isArrow(tile(b, ...cellAt(q))) && tile(b, ...cellAt(q)) !== '#'));
  const pick = (...v) => {
    for (const a of v) if (free(a)) return { ...a };
    throw Error('No safe spinner landing on ' + n);
  };
  if (n === 2) {
    const apron = { x: -3.9, z: -3.9 },
      hall = { x: 5.9, z: -1.9 };
    return pick(p, valid(p) && p.x < B1_GATE_X ? apron : hall, hall);
  }
  const entry = landing(n, 'entry');
  if (layout === SPIN_LAYOUT) return pick(p, entry);
  if (n === 3 && near(p, -0.5, -3.72) && (field.hideoutLiftFrom === 3 || flags.liftKey))
    return pick(landing(3, 'lift'), entry);
  if (n === 3 && near(p, 5.8, -2.35)) return pick(landing(3, 'deep'), entry);
  if (n === 4 && near(p, 5.8, -2.35) && (flags.keyGuard || flags.liftKey))
    return pick(landing(4, 'key'), entry);
  return pick(entry);
}
