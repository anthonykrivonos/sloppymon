// Who is in the Centers and the Marts of each town. The rooms are one design each; the trainers
// resting in them and what they have to say differ from town to town.
import { PI } from './kit.js';
import { copy } from '../locales/world/index.js';

const CENTER = {
  viridian: [
    [
      'youngster',
      'Youngster',
      copy('people.centerViridianYoungster'),
    ],
    [
      'gentleman',
      'Old man',
      copy('people.centerViridianOldMan'),
    ],
  ],
  pewter: [
    [
      'hiker',
      'Hiker',
      copy('people.centerPewterHiker'),
    ],
    [
      'lass',
      'Lass',
      copy('people.centerPewterLass'),
    ],
  ],
  cerulean: [
    [
      'swimmer',
      'Swimmer',
      copy('people.centerCeruleanSwimmer'),
    ],
    [
      'ace',
      'Trainer',
      copy('people.centerCeruleanTrainer'),
    ],
  ],
  vermilion: [
    [
      'sailor',
      'Sailor',
      copy('people.centerVermilionSailor'),
    ],
    [
      'gentleman',
      'Gentleman',
      copy('people.centerVermilionGentleman'),
    ],
  ],
  lavender: [
    [
      'channeler',
      'Channeler',
      copy('people.centerLavenderChanneler'),
    ],
    [
      'lass',
      'Lass',
      copy('people.centerLavenderLass'),
    ],
  ],
  celadon: [
    [
      'beauty',
      'Beauty',
      copy('people.centerCeladonBeauty'),
    ],
    ['youngster', 'Youngster', copy('people.centerCeladonYoungster')],
  ],
  fuchsia: [
    [
      'fisher',
      'Fisherman',
      copy('people.centerFuchsiaFisherman'),
    ],
    [
      'ace',
      'Trainer',
      copy('people.centerFuchsiaTrainer'),
    ],
  ],
  saffron: [
    [
      'scientist',
      'Scientist',
      copy('people.centerSaffronScientist'),
    ],
    [
      'psychic',
      'Psychic',
      copy('people.centerSaffronPsychic'),
    ],
  ],
  cinnabar: [
    [
      'scientist',
      'Scientist',
      copy('people.centerCinnabarScientist'),
    ],
    [
      'hiker',
      'Traveller',
      copy('people.centerCinnabarTraveller'),
    ],
  ],
  indigo: [
    [
      'ace',
      'Ace trainer',
      copy('people.centerIndigoAceTrainer'),
    ],
    [
      'blackbelt',
      'Black Belt',
      copy('people.centerIndigoBlackBelt'),
    ],
  ],
};
const MART = {
  viridian: [
    'lass',
    'Lass',
    copy('people.martViridianLass'),
  ],
  pewter: [
    'hiker',
    'Hiker',
    copy('people.martPewterHiker'),
  ],
  cerulean: [
    'youngster',
    'Youngster',
    copy('people.martCeruleanYoungster'),
  ],
  vermilion: [
    'sailor',
    'Sailor',
    copy('people.martVermilionSailor'),
  ],
  lavender: [
    'channeler',
    'Channeler',
    copy('people.martLavenderChanneler'),
  ],
  celadon: [
    'beauty',
    'Beauty',
    copy('people.martCeladonBeauty'),
  ],
  fuchsia: [
    'fisher',
    'Fisherman',
    copy('people.martFuchsiaFisherman'),
  ],
  saffron: [
    'gentleman',
    'Gentleman',
    copy('people.martSaffronGentleman'),
  ],
  cinnabar: [
    'scientist',
    'Scientist',
    copy('people.martCinnabarScientist'),
  ],
};
const person = ([role, name, text], x, z, rot) => ({ name, role, x, z, rot, text });

/** The two trainers resting in a town's SloppyMon Center. */
export function centerGuests(town, shop = false) {
  const pair = CENTER[town] || CENTER.viridian;
  // Where the League's Center has its shop counter, the second trainer waits by the door.
  return [
    person(pair[0], -3.35, 1.95, -PI / 2),
    shop ? person(pair[1], 3.9, 2.9, -0.7) : person(pair[1], 5.25, 1.0, -PI / 2),
  ];
}
/** The shopper in a town's Sloppy Mart. */
export function martGuests(town) {
  return [person(MART[town] || MART.viridian, 0.6, -2.95, PI)];
}
