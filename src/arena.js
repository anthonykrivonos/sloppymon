// The halls that battles indoors are fought in. A gym's hall is its own room opened out into a
// battlefield; the Indigo League has a chamber for each of its five trainers; a fight in any
// other building gets a hall that fits that building. The halls are drawn with the room builder
// of src/interiors/ and handed to the battle view as vertex-coloured meshes, which it bakes.
import { buildings } from './atlas.js';
import { Hall } from './interiors/hall.js';
import { caveHall } from './interiors/cerulean-cave.js';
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
import { silphHall, roomHall, roomAir } from './interiors/halls-rooms.js';

// Each hall, and its air: the colour of its far wall, which the haze of the hall takes, and
// from how near to how far (in metres) that haze thickens. Most halls have only a breath of it.
const gyms = {
  pewter: [pewterHall, { wall: '#d9c9a8' }],
  cerulean: [ceruleanHall, { wall: '#effaff' }],
  vermilion: [vermilionHall, { wall: '#fbf7e4' }],
  celadon: [celadonHall, { wall: '#f3fbee' }],
  fuchsia: [fuchsiaHall, { wall: '#f3eaf6' }],
  saffron: [saffronHall, { wall: '#d6c4f2' }],
  cinnabar: [cinnabarHall, { wall: '#ffe9cf' }],
  viridian: [viridianHall, { wall: '#ece2c8' }],
};
// The chambers of the League, by a word of the opponent's name. The last one is the Champion's.
const league = [
  [/lorelei/, loreleiHall, { wall: '#e6f1ff', near: 7, far: 60 }],
  [/bruno/, brunoHall, { wall: '#dcc7a6' }],
  [/agatha/, agathaHall, { wall: '#c6b6e6', near: 5, far: 46 }],
  [/lance/, lanceHall, { wall: '#a9a6e6' }],
  [/./, championHall, { wall: '#f6f3fd' }],
];

/** The hall for a fight in the town `town`, in the room and against the opponent of `bout`:
 * [the function that draws it, its air]. */
function design(town, bout) {
  if (bout?.room === 'cerulean-cave') return [caveHall, { wall: '#202b31', near: 9, far: 34 }];
  const who = bout?.trainer || '',
    b = bout?.room ? buildings.find((x) => x.id === bout.room) : null;
  if (b?.kind === 'league' || (!b && town === 'indigo'))
    return league.find(([name]) => name.test(who) || name.source === '.').slice(1);
  if (b?.kind === 'silph') return [silphHall, { wall: '#f1f5f9' }];
  // a gym, or a caller that names only the town of one
  const gym = b?.kind === 'gym' || !b ? gyms[b?.town || town] || gyms[town] : null;
  return gym || [(r) => roomHall(r, b), roomAir(b)];
}

/**
 * Builds the hall a trainer battle is fought in into `g`, as meshes to bake. `bout` tells which
 * room the fight started in and who the opponent is: { room: building id, trainer: name in
 * lower case }.
 * Returns null or one supplemental mesh, already positioned for the lowered court. Add it as
 * a child after baking: it holds the visible light sources and any transparent panes. Neither
 * must cast a solid slab of shadow. Their physical frames and burners stay in the opaque stage.
 */
export function gymSet(g, town = 'indigo', bout = null) {
  const hall = new Hall(),
    [draw] = design(town, bout);
  hall.address = { id: bout?.room || town, town, kind: 'hall' };
  draw(hall);
  return hall.into(g);
}
/** The hall's air is an authored sRGB swatch from its wall palette, not a prediction of a
 * lit pixel. Three interprets both colour strings; fog distance is linear, in metres. */
export function hallAir(town = 'indigo', bout = null) {
  const [, air] = design(town, bout);
  return {
    background: air.wall,
    fog: air.wall,
    near: air.near ?? 10,
    far: air.far ?? 80,
  };
}
