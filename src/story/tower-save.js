import { TOWER_LAYOUT, towerTrainer, towerRival, towerStairs } from './tower-plan.js';
import { roomFree } from '../roomwalk.js';
// Only translate a Tower location. Do not write milestones, create an item, heal, or
// change any party/battle/Hall data. A confirmed battle is stronger evidence than a floor number.
export function towerLocation(packet, g) {
  const id = g.battle?.opponentId,
    floor = packet.floor,
    current = packet.towerLayout === TOWER_LAYOUT;
  if (packet.room !== 'tower') return null;
  const battleFloor =
    id === 'tower-spirit'
      ? 6
      : id === 'tower-rockets'
        ? 7
        : id === towerRival
          ? 2
          : towerTrainer(id)?.floor;
  const valid = Number.isInteger(floor) && floor >= 1 && floor <= (current ? 7 : 4);
  let n = battleFloor || (valid ? (current ? floor : [0, 1, 3, 6, 7][floor]) : 1);
  // Older builds allowed a visit to the top without clearing the ghost. Such a save belongs
  // at the gate, not behind it. Legacy Flute ownership alone proves nothing about this battle.
  if (
    n === 7 &&
    !g.flags.towerSpirit &&
    !g.flags.towerRockets &&
    !g.flags.fujiHome &&
    id !== 'tower-rockets'
  )
    n = 6;
  const gPos = packet.roomPos;
  const reusable = (current || floor === 1) && valid && floor === n;
  const anchor =
    n === 6 && (!current || id === 'tower-spirit')
      ? { x: 0.15, z: 3.68 }
      : n === 7
        ? { x: 0, z: 3.45 }
        : n === 1
          ? { x: 0, z: 3 }
          : towerStairs[n - 1].landing;
  return {
    floor: n,
    roomPos:
      reusable && Number.isFinite(gPos?.x) && Number.isFinite(gPos?.z)
        ? { x: gPos.x, z: gPos.z }
        : { ...anchor },
  };
}
// Check the live, stage-filtered cast and furniture, not just the numeric room bounds.
export function towerStand(room, n, preferred) {
  const free = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z) && roomFree(room, p.x, p.z);
  if (free(preferred)) return { x: preferred.x, z: preferred.z };
  const landing = n === 1 ? { x: 0, z: 3 } : towerStairs[n - 1].landing;
  if (free(landing)) return { ...landing };
  for (let k = 1; k <= 24; k++)
    for (let i = 0; i < 12; i++) {
      const p = {
        x: landing.x + 0.25 * k * Math.cos((i * Math.PI) / 6),
        z: landing.z + 0.25 * k * Math.sin((i * Math.PI) / 6),
      };
      if (free(p)) return p;
    }
  throw Error('SloppyMon Tower has no safe landing on ' + n + 'F');
}
