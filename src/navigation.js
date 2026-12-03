import { buildings } from './atlas.js';
import { GYMS } from './core/content.js';
import { placeName } from './locales/names/index.js';
// Used by map and exploration tools. The field itself draws no compass: a place board is shown
// on entry (src/interface.js, area) and navigation otherwise lives in the Town Map. navigatorHUD
// is kept as the call main.js makes each frame; it puts nothing on screen.
export function waypoint(s) {
  if (s.flags.pallet === 'grass' || s.flags.pallet === 'catch')
    return { name: 'Northern grass', x: 0, z: 76 };
  if (['table', 'gift', 'duel'].includes(s.flags.pallet) || (s.flags.pallet && s.flags.parcel))
    return dest('oak-lab', 'Professor Oak’s laboratory');
  if (!s.flags.dex)
    return s.flags.parcel
      ? { name: 'Professor Oak', x: 2.25, z: 98.7 }
      : dest('mart-viridian', `${placeName('Viridian')} ${placeName('Sloppy Mart')}`);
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
