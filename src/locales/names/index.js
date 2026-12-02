// The rename surface: every SloppyMon, move, item, type, status, badge, person, trainer class,
// place and franchise term the player can read. The game keeps its English ID strings
// (`'Pikachu'`, `'Thunder Shock'`, `'Pallet Town'`, `'balls'`) in saves, rules, models and cues;
// what is SHOWN comes from here, so changing one value in copy.en.json renames it everywhere,
// including inside the sentences of the other areas (`$t(names:species.pikachu)`).
// See docs/LOCALIZATION.md.
import { copyRevision, createMessages } from '../messages.js';
import messages from './copy.en.json';
import ids from './ids.json';

export const { copy, has, resource } = createMessages('names', messages);

// ID → catalog path (`group.key`). Nothing derives a key from an ID at run time.
export const SPECIES_KEYS = Object.freeze(ids.species);
export const MOVE_KEYS = Object.freeze(ids.moves);
export const ITEM_KEYS = Object.freeze(ids.items);
export const TYPE_KEYS = Object.freeze(ids.types);
export const STATUS_KEYS = Object.freeze(ids.statuses);
export const TEMPERAMENT_KEYS = Object.freeze(ids.temperaments);
export const BADGE_KEYS = Object.freeze(ids.badges);
export const PERSON_KEYS = Object.freeze(ids.people);
export const TRAINER_CLASS_KEYS = Object.freeze(ids.trainerClasses);
export const PLACE_KEYS = Object.freeze(ids.places);
export const NAME_KEYS = Object.freeze({
  species: SPECIES_KEYS,
  moves: MOVE_KEYS,
  items: ITEM_KEYS,
  types: TYPE_KEYS,
  statuses: STATUS_KEYS,
  temperaments: TEMPERAMENT_KEYS,
  badges: BADGE_KEYS,
  people: PERSON_KEYS,
  trainerClasses: TRAINER_CLASS_KEYS,
  places: PLACE_KEYS,
});

let seen = -1;
const cache = new Map();
function read(path) {
  if (seen !== copyRevision()) {
    cache.clear();
    seen = copyRevision();
  }
  let text = cache.get(path);
  if (text === undefined) cache.set(path, (text = copy(path)));
  return text;
}
const lookup = (kind, ...maps) =>
  function name(id) {
    for (const map of maps) if (Object.hasOwn(map, id)) return read(map[id]);
    throw new Error(`Unknown ${kind} "${id}": add it to src/locales/names (ids.json and copy.en.json)`);
  };

/** The display name of a species ID: speciesName('Mr. Mime'). Throws on an unknown ID. */
export const speciesName = lookup('species', SPECIES_KEYS);
/** moveName('Thunder Shock') */
export const moveName = lookup('move', MOVE_KEYS);
/** itemName('balls'), itemName('Sloppy Ball'), itemName('lift-key'): bag keys, key-item ids, English ids. */
export const itemName = lookup('item', ITEM_KEYS);
/** typeName('electric') */
export const typeName = lookup('type', TYPE_KEYS);
/** statusName('sleep'); statusCode('sleep') is the three-letter tag. */
export const statusName = lookup('status', STATUS_KEYS);
export const statusCode = (id) => {
  if (!Object.hasOwn(STATUS_KEYS, id)) throw new Error(`Unknown status "${id}"`);
  return read(`${STATUS_KEYS[id]}Code`);
};
/** temperamentName('Curious'): the field temperament of a wild SloppyMon. */
export const temperamentName = lookup('temperament', TEMPERAMENT_KEYS);
/** badgeName('Boulder Badge'); badgeShortName('Boulder Badge') is the word on the Trainer Card. */
export const badgeName = lookup('badge', BADGE_KEYS);
export const badgeShortName = (id) => {
  if (!Object.hasOwn(BADGE_KEYS, id)) throw new Error(`Unknown badge "${id}"`);
  return read(BADGE_KEYS[id].replace(/Badge$/, ''));
};
/**
 * personName('Professor Oak'), personName('Bug Catcher Ashby'), personName('Old man'): anyone who
 * can stand in the world or be named above a line. A SloppyMon that stands in a room is labelled
 * with its species ID and resolves to the species name.
 */
export const personName = lookup('person', PERSON_KEYS, SPECIES_KEYS);
/** trainerClassName('Bug Catcher') */
export const trainerClassName = lookup('trainer class', TRAINER_CLASS_KEYS);
/** placeName('Pallet Town'), placeName('Route 24 · Nugget Bridge'), placeName('SloppyMon Center') */
export const placeName = lookup('place', PLACE_KEYS);
/** term('sloppymon'), term('sloppymon'), term('ball'): the vocabulary that has no ID in the rules. */
export const term = (key) => read(`terms.${key}`);

const order = [PERSON_KEYS, PLACE_KEYS, SPECIES_KEYS, ITEM_KEYS, BADGE_KEYS, MOVE_KEYS, TRAINER_CLASS_KEYS];
/** Whether a string is a registered name ID of any kind that can head a text box. */
export const isName = (id) => typeof id === 'string' && order.some((map) => Object.hasOwn(map, id));
/**
 * For a label that may be a name ID or text that is already copy (the name above a text box, an
 * area banner, a value read back from a save): the display name when it is an ID, otherwise the
 * string unchanged. Where the kind is known, call the exact lookup instead: it throws on a
 * mistake, this cannot.
 */
export function displayName(id) {
  if (typeof id === 'string') for (const map of order) if (Object.hasOwn(map, id)) return read(map[id]);
  return id;
}
