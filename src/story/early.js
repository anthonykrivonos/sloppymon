// Early in a place (docs/STORY-STAGES.md): who warns a player that has walked ahead of the
// story, what they say, and what the journey remembers of it. The walk up and the text window
// are the spot's (src/spot.js); the order of the story is src/story/stages.js.
//
// A warden is somebody who already stands near the way in: where the original had a figure
// who turned players back (the old man on the road north, the boy at the east gate, the thirsty
// guards, the sleeper on the road, the tree to cut, the badge check), it is that figure and
// that idea, softened to a warning. The player gets control back and may walk on.
import { ahead, progress, stageOf } from './stages.js';
import { copy } from '../locales/world/index.js';

/** How near a player must come for a warden to notice them, in metres, unless they say. */
export const NOTICE = 8;
/**
 * Who warns where: { place, who, line(objective), reach? }. `who` is the permanent id of
 * somebody standing outdoors; `line` is what they say, ending in the player's own objective.
 * A place may have several (a town with more than one gate): the nearest one speaks.
 */
export const WARDENS = Object.freeze([
  { place: 'Route 2', who: 'viridian-oldman', line: (objective) => copy('early.viridianOldman', { objective }) },
  { place: 'Viridian Forest', who: 'forest-tip', line: (objective) => copy('early.forestTip', { objective }) },
  { place: 'pewter', who: 'pewter-trainer', line: (objective) => copy('early.pewterTrainer', { objective }) },
  { place: 'Route 22', who: 'route22-youngster', line: (objective) => copy('early.route22Youngster', { objective }) },
  { place: 'Route 3', who: 'pewter-guide', reach: 10, line: (objective) => copy('early.pewterGuide', { objective }) },
  { place: 'Mt. Moon', who: 'moon-mouth-hiker', line: (objective) => copy('early.moonHiker', { objective }) },
  { place: 'cerulean', who: 'cerulean-witness', line: (objective) => copy('early.ceruleanWitness', { objective }) },
  { place: 'Route 5', who: 'route5-traveller', line: (objective) => copy('early.route5Traveller', { objective }) },
  { place: 'vermilion', who: 'vermilion-north-sailor', line: (objective) => copy('early.vermilionSailor', { objective }) },
  { place: 'Route 9', who: 'route9-gardener', line: (objective) => copy('early.route9Gardener', { objective }) },
  { place: 'lavender', who: 'lavender-scope', line: (objective) => copy('early.lavenderScope', { objective }) },
  { place: 'celadon', who: 'celadon-poliwrath-man', line: (objective) => copy('early.celadonPoliwrathMan', { objective }) },
  { place: 'saffron', who: 'saffron-guard-north', line: (objective) => copy('early.saffronGuardNorth', { objective }) },
  { place: 'saffron', who: 'saffron-guard-south', line: (objective) => copy('early.saffronGuardSouth', { objective }) },
  { place: 'saffron', who: 'saffron-guard-west', line: (objective) => copy('early.saffronGuardWest', { objective }) },
  { place: 'saffron', who: 'saffron-guard-east', line: (objective) => copy('early.saffronGuardEast', { objective }) },
  { place: 'Route 16', who: 'route16-sightseer', reach: 10, line: (objective) => copy('early.route16Sightseer', { objective }) },
  { place: 'Route 12 · Silence Bridge', who: 'route12-fisherman', line: (objective) => copy('early.route12Fisherman', { objective }) },
  { place: 'fuchsia', who: 'fuchsia-safari-swimmer', reach: 10, line: (objective) => copy('early.fuchsiaSwimmer', { objective }) },
  { place: 'fuchsia', who: 'fuchsia-voltorb-boy', line: (objective) => copy('early.fuchsiaVoltorbBoy', { objective }) },
  { place: 'Safari Zone', who: 'fuchsia-slowpoke-watcher', reach: 10, line: (objective) => copy('early.safariWatcher', { objective }) },
  { place: 'Power Plant', who: 'plant-researcher', line: (objective) => copy('early.plantResearcher', { objective }) },
  { place: 'cinnabar', who: 'cinnabar-islander', reach: 10, line: (objective) => copy('early.cinnabarIslander', { objective }) },
  { place: 'Route 23', who: 'route23-guard', line: (objective) => copy('early.route23Guard', { objective }) },
  { place: 'indigo', who: 'indigo-veteran', line: (objective) => copy('early.indigoVeteran', { objective }) },
]);
const byPlace = {};
for (const w of WARDENS) (byPlace[w.place] ??= []).push(w);

/**
 * What a journey remembers of being early, read from a save: { known, places }.
 *   places  place id -> the progress (a number of src/story/stages.js) at which its warning
 *           was last given. A warning is given once a place at each stage of the journey.
 *   known   the stage of the furthest town the journey had already been to when this was
 *           first read. Nothing at or below it is ever warned about.
 * A save from before this was kept has no record: `known` is then worked out from the towns
 * on its map, so somebody already living in a late town is not told they are early there. A
 * new journey has been nowhere: nothing is known.
 */
export function earlyRecord(raw, visited = []) {
  const top = stageOf('indigo'),
    places = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    if (raw.places && typeof raw.places === 'object')
      for (const [id, at] of Object.entries(raw.places))
        if (stageOf(id) !== undefined && Number.isInteger(at) && at >= 0 && at <= top + 1) places[id] = at;
    if (Number.isInteger(raw.known) && raw.known >= 0 && raw.known <= top + 1)
      return { known: raw.known, places };
  }
  let known = 0;
  for (const id of visited || []) known = Math.max(known, stageOf(id) ?? 0);
  return { known, places };
}
/** True when a player who has just come to a place is due its warning. */
export function warningDue(record, state, placeId) {
  if (!ahead(state, placeId)) return false;
  if (stageOf(placeId) <= record.known) return false;
  return record.places[placeId] !== progress(state);
}
/** The warning has been given: it is not given again at this stage of the journey. */
export function noteWarning(record, state, placeId) {
  record.places[placeId] = progress(state);
}
/**
 * The warden of a place who notices a player at `p`: near enough, with nothing between them.
 * `standing(id)` gives where somebody stands now ({ x, z }, or null when they are not about);
 * `clear(a, b)` says whether one sees the other. Returns { warden, actor } or null.
 */
export function wardenFor(placeId, p, standing, clear) {
  let best = null,
    nearest = Infinity;
  for (const warden of byPlace[placeId] || []) {
    const actor = standing(warden.who);
    if (!actor) continue;
    const d = Math.hypot(actor.x - p.x, actor.z - p.z);
    if (d > (warden.reach || NOTICE) || d >= nearest || !clear(actor, p)) continue;
    best = { warden, actor };
    nearest = d;
  }
  return best;
}
