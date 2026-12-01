// The halls that battles indoors are fought in. A gym's hall is its own room opened out into a
// battlefield; the Indigo League has a chamber for each of its five trainers; a fight in any
// other building gets a hall that fits that building. The halls are drawn with the room builder
// of src/interiors/ and handed to the battle view as vertex-coloured meshes, which it bakes.
import { buildings } from './atlas.js';
import { Hall, LAMPS } from './interiors/hall.js';
import { under } from './interiors/shell.js';
import {
  pewterHall,
  ceruleanHall,
  vermilionHall,
  celadonHall,
  fuchsiaHall,
  saffronHall,
  cinnabarHall,
  viridianHall,
} from './interiors/halls-gyms.js';
import {
  loreleiHall,
  brunoHall,
  agathaHall,
  lanceHall,
  championHall,
} from './interiors/halls-league.js';
import { silphHall, roomHall } from './interiors/halls-rooms.js';

const gyms = {
  pewter: pewterHall,
  cerulean: ceruleanHall,
  vermilion: vermilionHall,
  celadon: celadonHall,
  fuchsia: fuchsiaHall,
  saffron: saffronHall,
  cinnabar: cinnabarHall,
  viridian: viridianHall,
};
// The chambers of the League, by a word of the opponent's name. The last one is the Champion's.
const league = [
  [/lorelei/, loreleiHall],
  [/bruno/, brunoHall],
  [/agatha/, agathaHall],
  [/lance/, lanceHall],
  [/./, championHall],
];

/** The hall for a fight in the town `town`, in the room and against the opponent of `bout`. */
function design(town, bout) {
  const who = bout?.trainer || '',
    b = bout?.room ? buildings.find((x) => x.id === bout.room) : null;
  if (b?.kind === 'league' || (!b && town === 'indigo'))
    return league.find(([name]) => name.test(who) || name.source === '.')[1];
  if (b?.kind === 'silph') return silphHall;
  // a gym, or a caller that names only the town of one
  if (b?.kind === 'gym' || (!b && gyms[town])) return gyms[b?.town || town] || gyms[town];
  return (r) => roomHall(r, b);
}

/**
 * Builds the hall a trainer battle is fought in into `g`, as meshes to bake. `bout` tells which
 * room the fight started in and who the opponent is: { room: building id, trainer: name in
 * lower case }.
 * Returns null, or one more mesh that must not be baked: the hall's lamps, flames and other
 * lights as they glow, unlit. Added to the scene beside the baked hall it makes them shine; the
 * hall is complete without it.
 */
export function gymSet(g, town = 'indigo', bout = null) {
  const hall = new Hall(),
    draw = design(town, bout) || ((r) => roomHall(r, null));
  under(LAMPS, () => draw(hall));
  return hall.into(g);
}
