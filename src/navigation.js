import { buildings } from './atlas.js';
import { GYMS } from './core/content.js';
// Used by map and exploration tools. The field itself no longer draws a permanent compass.
export function waypoint(s) {
  if (!s.flags.dex)
    return s.flags.parcel
      ? { name: 'Professor Oak', x: 2.25, z: 98.7 }
      : dest('mart-viridian', 'Viridian Sloppy Mart');
  const gym = GYMS.find((g) => !s.badges.includes(g.badge));
  if (gym) return dest(gym.id, gym.name + ' · ' + gym.city + ' Gym');
  if (!s.flags.champion) return dest('league', 'Indigo League');
  return null;
}
function dest(id, name) {
  const b = buildings.find((b) => b.id === id);
  return b ? { name, x: b.door.x, z: b.door.z } : null;
}
export function navigatorHUD() {
  return () => {};
}
