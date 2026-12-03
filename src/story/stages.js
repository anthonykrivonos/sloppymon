// The story's order, as data (docs/STORY-STAGES.md). The world is open: nothing stops a new
// player walking to the last town. Every town, route, cave and special building has a stage:
// the point of the story at which a player is meant to arrive there, from the original's order
// (docs/YELLOW-SCENE-COVERAGE.md) and this game's own order of gyms. A place whose stage the
// player has not reached is "ahead" of them: a local says so, the place board and the Town Map
// say so, and the wild SloppyMon there do the rest. Nothing here blocks a path or changes a
// level, and the gates of gyms and events are where they were (src/core/game.js).
import { buildings } from '../atlas.js';

/** The stages in order. A player's progress is the last one they have reached: nothing yet,
 * the Sloppydex, then one for each badge in the order the gyms are fought, then the title. */
export const STAGES = Object.freeze([
  'start',
  'dex',
  'boulder',
  'cascade',
  'thunder',
  'rainbow',
  'soul',
  'marsh',
  'volcano',
  'earth',
  'champion',
]);
const at = (name) => STAGES.indexOf(name);

// Towns by their ids and routes by theirs (a route's id is the name the atlas gives it; what
// a player reads is looked up from it). In the order a journey meets them.
const PLACES = Object.freeze({
  // Before the Sloppydex: home, the first road, the Mart with the parcel.
  pallet: 'start',
  'Route 1': 'start',
  viridian: 'start',
  // With the Sloppydex: the old man lets you by, the forest, Brock. The rival waits west.
  'Route 2': 'dex',
  'Viridian Forest': 'dex',
  pewter: 'dex',
  'Route 22': 'dex',
  // Boulder Badge: the boy lets go of your arm. Mt. Moon, Cerulean, the bridge and the cape.
  'Route 3': 'boulder',
  'Mt. Moon': 'boulder',
  'Route 4': 'boulder',
  cerulean: 'boulder',
  'Route 24 · Nugget Bridge': 'boulder',
  'Route 25 · Cerulean Cape': 'boulder',
  // Cascade Badge: south by the Underground Path to the harbour.
  'Route 5': 'cascade',
  'Route 6': 'cascade',
  vermilion: 'cascade',
  'Route 11': 'cascade',
  // Thunder Badge, and Cut from the ship: the tree east of Cerulean, the tunnel, Lavender,
  // and west under Saffron to Celadon. Saffron's guards have had their drink by now.
  'Route 9': 'thunder',
  'Rock Tunnel': 'thunder',
  'Route 10': 'thunder',
  lavender: 'thunder',
  'Route 8': 'thunder',
  saffron: 'thunder',
  'Route 7': 'thunder',
  celadon: 'thunder',
  // Rainbow Badge: past either sleeper to Fuchsia.
  'Route 16': 'rainbow',
  'Route 17 · Cycling Road': 'rainbow',
  'Route 18': 'rainbow',
  'Route 12 · Silence Bridge': 'rainbow',
  'Route 13': 'rainbow',
  'Route 14': 'rainbow',
  'Route 15': 'rainbow',
  fuchsia: 'rainbow',
  'Safari Zone': 'rainbow',
  // Soul Badge: the sea is open, and the plant on the river.
  'Route 19': 'soul',
  'Route 20 · Seafoam': 'soul',
  'Power Plant': 'soul',
  // Marsh Badge: the island.
  'Route 21': 'marsh',
  cinnabar: 'marsh',
  // All eight: the road to the League.
  'Route 23': 'earth',
  'Victory Road': 'earth',
  indigo: 'earth',
});
// Buildings whose stage is not their town's: each gym at its place in the order they are
// fought, and the buildings the story sends a player back to later.
const BUILDINGS = Object.freeze({
  'gym-pewter': 'dex',
  museum: 'dex',
  'gym-cerulean': 'boulder',
  'day-care': 'cascade',
  'underground-5': 'cascade',
  'underground-6': 'cascade',
  'gym-vermilion': 'cascade',
  'underground-7': 'thunder',
  'underground-8': 'thunder',
  'gym-celadon': 'thunder',
  'game-corner': 'thunder',
  tower: 'rainbow',
  'gym-fuchsia': 'rainbow',
  safari: 'rainbow',
  'gym-saffron': 'soul',
  silph: 'soul',
  'fighting-dojo': 'soul',
  'gym-cinnabar': 'marsh',
  mansion: 'marsh',
  'gym-viridian': 'volcano',
  league: 'earth',
  'cerulean-cave': 'champion',
});
const townOf = Object.fromEntries(buildings.map((b) => [b.id, b.town]));

/** The ids of every place that has a stage of its own: the towns and the routes. */
export const stagedPlaces = () => Object.keys(PLACES);
/**
 * The stage of a place, as its number in STAGES: a town or a route by its id, a building by
 * its id (its own stage, or its town's). Undefined for something that is no place.
 */
export function stageOf(placeId) {
  if (Object.hasOwn(BUILDINGS, placeId)) return at(BUILDINGS[placeId]);
  if (Object.hasOwn(PLACES, placeId)) return at(PLACES[placeId]);
  if (Object.hasOwn(townOf, placeId)) return at(PLACES[townOf[placeId]]);
  return undefined;
}
/** How far the player has come, as a number in STAGES. */
export function progress(state) {
  if (!state?.flags?.dex) return 0;
  if (state.flags.champion) return at('champion');
  return 1 + Math.min(8, state.badges?.length || 0);
}
/** How many stages ahead of the player a place is: 0 when they are due there or past it. */
export function ahead(state, placeId) {
  const stage = stageOf(placeId);
  return stage === undefined ? 0 : Math.max(0, stage - progress(state));
}
/**
 * What a player should have before a place: { dex: true } for the Sloppydex, { badges: n },
 * { champion: true }, or null for a place open from the start.
 */
export function recommended(placeId) {
  const stage = stageOf(placeId);
  if (!stage) return null;
  if (stage === 1) return { dex: true };
  if (stage === at('champion')) return { champion: true };
  return { badges: stage - 1 };
}
