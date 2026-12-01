// The rooms behind the 41 doors. Each kind of building is the room it is in Pokémon Yellow:
// a Pokémon Center, a Poké Mart, Oak's lab, a gym with its own trial. A room is a set seen from
// the open south side: floor at y = 0, three walls, the door mat in the middle of the south
// edge. The builder and the furniture live in src/interiors/.
import { buildings } from './atlas.js';
import { center } from './interiors/center.js';
import { mart } from './interiors/mart.js';
import { lab } from './interiors/lab.js';
import { home } from './interiors/homes.js';
import { rival, cottage } from './interiors/cottages.js';
import { plainHouse } from './interiors/houses.js';
import { bikeShop, gameCorner, prizeCorner, diner, hotel } from './interiors/shops.js';
import {
  dojo,
  teaMansion,
  pokeLab,
  nameRater,
  copycat,
  mrPsychic,
  warden,
  guru,
} from './interiors/places.js';
import { museum } from './interiors/museum.js';
import { tower } from './interiors/tower.js';
import { silph } from './interiors/silph.js';
import { department } from './interiors/department.js';
import { safari } from './interiors/safari.js';
import { mansion } from './interiors/mansion.js';
import { league } from './interiors/league.js';
import { gymPewter } from './interiors/gym-pewter.js';
import { gymCerulean } from './interiors/gym-cerulean.js';
import { gymVermilion } from './interiors/gym-vermilion.js';
import { gymCeladon } from './interiors/gym-celadon.js';
import { gymFuchsia } from './interiors/gym-fuchsia.js';
import { gymSaffron } from './interiors/gym-saffron.js';
import { gymCinnabar } from './interiors/gym-cinnabar.js';
import { gymViridian } from './interiors/gym-viridian.js';

// The colour that stands for each kind of room, and for each gym.
const accents = {
  home: '#d9584a',
  rival: '#4f7fc4',
  lab: '#45a593',
  center: '#e8483f',
  mart: '#3b8de0',
  museum: '#b9a27a',
  cottage: '#c98d55',
  department: '#45ad7c',
  gate: '#5f9a57',
  silph: '#35a89c',
  tower: '#8f79c9',
  mansion: '#b0564e',
  league: '#5a5fb4',
};
const gyms = {
  pewter: [gymPewter, '#a39a8c'],
  cerulean: [gymCerulean, '#2f9fd6'],
  vermilion: [gymVermilion, '#f7cf3d'],
  celadon: [gymCeladon, '#4fae5f'],
  fuchsia: [gymFuchsia, '#ff7ad9'],
  saffron: [gymSaffron, '#8a68d6'],
  cinnabar: [gymCinnabar, '#d9483a'],
  viridian: [gymViridian, '#6f8a5c'],
};
// Houses and shops come from the town plans as kind 'cottage'. The four that were there first
// are known by id; a place with a name of its own is known by that name; every other house is
// an ordinary one, in a plan and a paper that its neighbours do not share.
const FIRST = new Set(['viridian-school', 'cerulean-home', 'fan-club', 'lavender-home']);
const PLACES = [
  [/bike/, bikeShop],
  [/game.?corner/, gameCorner],
  [/prize/, prizeCorner],
  [/dojo/, dojo],
  [/celadon.?mansion/, teaMansion],
  [/diner|restaurant/, diner],
  [/hotel/, hotel],
  [/\blab\b|laboratory/, pokeLab],
  [/name.?rater/, nameRater],
  [/copycat/, copycat],
  [/psychic/, mrPsychic],
  [/warden/, warden],
  [/fishing|\brod\b|guru/, guru],
];
const placeOf = (b) => PLACES.find(([re]) => re.test(`${b.id} ${b.label}`.toLowerCase()));
const ordinary = (b) => b.kind === 'cottage' && !FIRST.has(b.id) && !placeOf(b);
function townHouse(b) {
  if (FIRST.has(b.id)) return cottage(b);
  const place = placeOf(b);
  if (place) return place[1](b);
  // the house's place among the ordinary houses of its town decides its plan and its paper
  const row = buildings.filter((x) => x.town === b.town && ordinary(x));
  return plainHouse(
    b,
    row.findIndex((x) => x.id === b.id),
  );
}
const designs = {
  home,
  rival,
  lab,
  center,
  mart,
  museum,
  cottage: townHouse,
  department,
  gate: safari,
  silph,
  tower,
  mansion,
  league,
  gym: (b) => (gyms[b.town] || gyms.pewter)[0](b),
};
// One design may serve several buildings (the ten Centers, the nine Marts): its meshes are
// built once, on first entry, and shared.
const built = new Map();
/**
 * The room of a building from src/atlas.js. Returns
 *   obj     the room: a mesh with its other layers as children, floor at y = 0;
 *   npc     { x, z } where the person inside stands;
 *   exit    { x: 0, z: 4.74 } the door mat;
 *   bounds  { minX, maxX, minZ, maxZ } of the walkable floor;
 *   solids  [{ x, z, w, d }] the furniture that blocks the way;
 *   cast    [{ name, species | role, x, z, rot, text }] the others in the room;
 *   spots   [{ prompt, x, z, reach, h, name, text | action }] things to read or use;
 *   warps   [{ x, z, to: { x, z }, r }] pads that carry the player across the room;
 *   label, accent.
 * The game hangs its models on the cast, so each building gets a cast of its own. Where rooms
 * share a design (the Centers, the Marts) the design may add `guests(b)` and `things(b)`: who
 * and what is there in that one building.
 */
export function interiorFor(b) {
  const own = b.kind === 'gym' || b.kind === 'cottage' || b.id === 'league-center',
    key = own ? b.id : b.kind;
  if (!built.has(key)) built.set(key, (designs[b.kind] || townHouse)(b));
  const room = built.get(key),
    made = room.obj.userData; // what the builder was told is in the room
  return {
    obj: room.obj,
    npc: { ...room.npc },
    exit: { x: 0, z: 4.74 },
    label: b.label,
    accent:
      b.kind === 'gym' ? (gyms[b.town] || gyms.pewter)[1] : accents[b.kind] || accents.cottage,
    bounds: room.bounds,
    solids: room.solids,
    cast: [...made.cast, ...(room.guests ? room.guests(b) : [])].map((c) => ({ ...c })),
    spots: [...made.spots, ...(room.things ? room.things(b) : [])],
    warps: made.warps,
  };
}
