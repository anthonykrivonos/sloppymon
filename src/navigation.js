import { buildings, townById } from './atlas.js';
import { GYMS } from './core/content.js';
const compassNames = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export function waypoint(s) {
  if (!s.flags.dex)
    return s.flags.parcel
      ? { name: 'Professor Oak', x: 2.25, z: 98.7 }
      : dest('mart-viridian', 'Viridian Poké Mart');
  const gym = GYMS.find((g) => !s.badges.includes(g.badge));
  if (gym) return dest(gym.id, gym.name + ' · ' + gym.city + ' Gym');
  if (!s.flags.champion) return dest('league', 'Indigo League');
  return null;
}
function dest(id, name) {
  const b = buildings.find((b) => b.id === id);
  return { name, x: b.door.x, z: b.door.z };
}
export function navigatorHUD(parent) {
  const wrap = document.createElement('div');
  wrap.className = 'field-bearing';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.hidden = true;
  wrap.innerHTML =
    '<div class="bearing-bar"><i class="bearing-needle"></i><div class="bearing-ticks"></div><b class="bearing-diamond">◆</b></div><small></small>';
  parent.appendChild(wrap);
  const ticks = wrap.querySelector('.bearing-ticks'),
    sub = wrap.querySelector('small'),
    diamond = wrap.querySelector('b');
  for (let i = 0; i < 17; i++) {
    let span = document.createElement('span');
    ticks.appendChild(span);
  }
  const delta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  return function (show, state, yaw) {
    wrap.hidden = !show;
    if (!show) return;
    const angle = -yaw,
      quarter = Math.PI / 4;
    for (let i = 0; i < 17; i++) {
      let slot = Math.floor(angle / (quarter / 2)) - 8 + i,
        off = slot * (quarter / 2) - angle,
        el = ticks.children[i],
        pos = 50 + off * 47;
      el.style.left = pos.toFixed(1) + '%';
      const name = slot % 2 ? '' : compassNames[(((slot / 2) % 8) + 8) % 8];
      if (el.textContent !== name) el.textContent = name;
      el.classList.toggle('major', !!name);
    }
    const p = waypoint(state);
    diamond.hidden = !p;
    if (!p) {
      sub.textContent = 'KANTO  •  FREE EXPLORATION';
      return;
    }
    const dx = p.x - state.player.x,
      dz = p.z - state.player.z,
      d = Math.hypot(dx, dz),
      bearing = Math.atan2(dx, -dz),
      a = delta(bearing, angle);
    diamond.style.left = Math.max(3, Math.min(97, 50 + a * 47)) + '%';
    sub.textContent = p.name + '   ·   ' + Math.round(d) + ' m';
  };
}
