// The rooms behind Kanto's doors. Each kind of building is the room it is in Pokémon Yellow:
// a Pokémon Center, a Poké Mart, Oak's lab, a gym with its own trial. A room is a set seen from
// the open south side: floor at y = 0, three walls, the door mat in the middle of the south
// edge. The builder and the furniture live in src/interiors/.
import { buildings } from './atlas.js';
import { atAddress } from './interiors/kit.js';
import { isChallenger } from './core/game.js';
import { center } from './interiors/center.js';
import { mart } from './interiors/mart.js';
import { lab } from './interiors/lab.js';
import { home } from './interiors/homes.js';
import { redsRoom } from './interiors/upstairs.js';
import { rival, cottage } from './interiors/cottages.js';
import { plainHouse } from './interiors/houses.js';
import { dayCareRoom, passageFor, undergroundRoom } from './interiors/route-services.js';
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
import { museum, museumFloor } from './interiors/museum.js';
import { tower } from './interiors/tower.js';
import { towerFloor } from './interiors/tower-upper.js';
import { silph } from './interiors/silph.js';
import { department, storeFloor } from './interiors/department.js';
import { safari } from './interiors/safari.js';
import { mansion, mansionFloor } from './interiors/mansion.js';
import { league } from './interiors/league.js';
import { gymPewter } from './interiors/gym-pewter.js';
import { gymCerulean } from './interiors/gym-cerulean.js';
import { gymVermilion } from './interiors/gym-vermilion.js';
import { gymCeladon } from './interiors/gym-celadon.js';
import { gymFuchsia } from './interiors/gym-fuchsia.js';
import { gymSaffron } from './interiors/gym-saffron.js';
import { gymCinnabar } from './interiors/gym-cinnabar.js';
import { gymViridian } from './interiors/gym-viridian.js';
import { roster } from './interiors/trainers.js';
import { cavern } from './interiors/cerulean-cave.js';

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
function townHouse(b, floor) {
  // Dispatch by exact address without re-numbering the other cottages in their towns.
  const passage = passageFor(b.id);
  if (passage) return undergroundRoom(b, floor, passage);
  if (b.id === 'day-care') return dayCareRoom();
  if (FIRST.has(b.id)) return cottage(b);
  const place = placeOf(b);
  if (place) return place[1](b, floor);
  // the house's place among the ordinary houses of its town decides its plan and its paper
  const row = buildings.filter((x) => x.town === b.town && ordinary(x));
  return plainHouse(
    b,
    row.findIndex((x) => x.id === b.id),
  );
}
// A design is called with the building and the floor wanted. Most buildings have one floor.
const designs = {
  cavern,
  home: (b, floor) => (floor === 2 ? redsRoom() : home()),
  rival,
  lab,
  center,
  mart,
  museum: (b, floor) => (floor === 2 ? museumFloor() : museum()),
  cottage: townHouse,
  department: (b, floor) => (floor > 1 ? storeFloor(floor) : department()),
  gate: safari,
  silph,
  tower: (b, floor) => (floor > 1 ? towerFloor(floor) : tower()),
  mansion: (b, floor) => (floor > 1 ? mansionFloor(floor) : mansion()),
  league,
  gym: (b) => (gyms[b.town] || gyms.pewter)[0](b),
};
// How many floors the buildings of a kind have, where it is more than one.
const FLOORS = { home: 2, department: 4, tower: 7, silph: 4, museum: 2, mansion: 3, cavern: 2 };
// A cottage is the Game Corner when the town plan names it so; under it is the hideout.
const isPlace = (b, design) =>
  b.kind === 'cottage' && !FIRST.has(b.id) && placeOf(b)?.[1] === design;
/**
 * The number of floors of a building. They are numbered from 1, the floor with the door; a
 * number says nothing about height (the Game Corner's floor 2 is its cellar).
 */
export function floorsOf(b) {
  if (passageFor(b.id)) return 2;
  return isPlace(b, gameCorner) ? 7 : isPlace(b, teaMansion) ? 3 : FLOORS[b.kind] || 1;
}
/**
 * The trainers who fight on one floor of a building, for the game's rules:
 * [{ id, name, team: [[species, level], …], role, gift?: { species, level } }]. No meshes are built. The same
 * people stand in the cast of that floor, with the same id, their team, and what they say
 * before the fight (`text`) and after it is won (`after`). To name everyone in a building,
 * ask for each floor from 1 to floorsOf(b).
 */
export function trainersIn(b, floor = 1) {
  return roster(
    b.kind === 'gym'
      ? `gym-${b.town}`
      : b.kind === 'silph' || b.kind === 'tower' || b.kind === 'mansion'
        ? b.kind
        : isPlace(b, dojo)
          ? 'dojo'
          : isPlace(b, gameCorner)
            ? 'hideout'
            : '',
    floor,
  );
}
// Where the first stair or lift of a floor is: { x, z }, or null on a floor without one.
function wayOn(spots) {
  const s = spots.find((x) => x.action === 'floor');
  return s ? { x: s.x, z: s.z } : null;
}
// One design may serve several buildings (the ten Centers, the nine Marts): its meshes are
// built once, on first entry, and shared.
const built = new Map();
/**
 * One floor of a building from src/atlas.js: floor 1 is the one with the door. Returns
 *   obj     the room: a mesh with its other layers as children, floor at y = 0;
 *   npc     { x, z } where the person of the house stands, or null on a floor without them
 *           (but see the first lines of the function for a caller that names no floor);
 *   exit    { x: 0, z: 4.74 } the door mat, or null on an upper floor;
 *   bounds  { minX, maxX, minZ, maxZ } of the walkable floor;
 *   solids  [{ x, z, w, d }] the furniture that blocks the way;
 *   cast    [{ name, species | role, x, z, rot, text }] the others in the room; one who fights
 *           also has { id, team, after } (see trainersIn);
 *   spots   [{ prompt, x, z, reach, h, name, text | action }] things to read or use; a stair
 *           or a lift is { prompt, x, z, action: 'floor', floor, arrive: { x, z } };
 *   warps   [{ x, z, to: { x, z }, r }] pads that carry the player across the room;
 *   label, accent.
 * The game hangs its models on the cast, so each building gets a cast of its own. Where rooms
 * share a design (the Centers, the Marts) the design may add `guests(b)` and `things(b)`: who
 * and what is there in that one building.
 */
export function interiorFor(b, floor) {
  // A caller that names no floor knows nothing of floors: for it a building is the room behind
  // the door, with its person in it. Where the person is upstairs, such a caller is given the
  // foot of the stairs instead: the place it can walk to on its way to them.
  const unaware = floor === undefined;
  floor ??= 1;
  if (!Number.isInteger(floor) || floor < 1 || floor > floorsOf(b))
    throw new Error(`${b.id} has no floor ${floor}`);
  const own = b.kind === 'gym' || b.kind === 'cottage' || b.id === 'league-center',
    key = (own ? b.id : b.kind) + (floor > 1 ? `:${floor}` : '');
  if (!built.has(key))
    built.set(
      key,
      atAddress({ id: key, kind: b.kind, town: own ? b.town : '', floor }, () =>
        (designs[b.kind] || townHouse)(b, floor),
      ),
    );
  const room = built.get(key),
    made = room.obj.userData; // what the builder was told is in the room
  return {
    obj: room.obj,
    npc: room.npc ? { ...room.npc } : unaware ? wayOn(made.spots) : null,
    exit: floor === 1 ? { x: 0, z: 4.74 } : null,
    label: b.kind === 'tower' && floor === 1 && !unaware ? 'Pokémon Tower · 1F · Memorial hall' : room.label || b.label,
    accent:
      b.kind === 'gym' ? (gyms[b.town] || gyms.pewter)[1] : accents[b.kind] || accents.cottage,
    bounds: room.bounds,
    solids: room.solids,
    // Someone with a team fights only once the game's rules know them; until then they talk.
    cast: [...made.cast, ...(room.guests ? room.guests(b) : [])].map((c) =>
      c.team && !isChallenger(c.id) ? { ...c, team: undefined } : { ...c },
    ),
    spots: [...made.spots, ...(room.things ? room.things(b) : [])],
    ...(room.spinner && {spinner:room.spinner}),
    warps: made.warps,
  };
}
