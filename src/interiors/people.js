// Who is in the Centers and the Marts of each town. The rooms are one design each; the trainers
// resting in them and what they have to say differ from town to town.
import { PI } from './kit.js';

const CENTER = {
  viridian: [
    [
      'youngster',
      'Youngster',
      'The nurse heals your team for nothing, as often as you ask. I asked four times today.',
    ],
    [
      'gentleman',
      'Old man',
      'The gym at the top of town only opens for trainers who carry seven badges. I have watched that door stay shut for years.',
    ],
  ],
  pewter: [
    [
      'hiker',
      'Hiker',
      'Brock’s rocks shrug off a spark. Kicks and vines are what they fear. I learned that the slow way.',
    ],
    [
      'lass',
      'Lass',
      'The museum keeps a shell from Mt. Moon under glass. They say its twin is still up there in the rock.',
    ],
  ],
  cerulean: [
    [
      'swimmer',
      'Swimmer',
      'Misty trains in the deep end. Her Starmie is quicker than anything I have ever raced.',
    ],
    [
      'ace',
      'Trainer',
      'The cave across the river is sealed. Only a Champion is let in, and nobody will say what waits inside.',
    ],
  ],
  vermilion: [
    [
      'sailor',
      'Sailor',
      'The big liner sits in the harbour all season. Her captain gets seasick, would you believe it.',
    ],
    [
      'gentleman',
      'Gentleman',
      'Lt. Surge’s Raichu fells most teams in one bolt. A partner with its feet in the ground will not even blink.',
    ],
  ],
  lavender: [
    [
      'channeler',
      'Channeler',
      'Speak softly in the Tower. The ones who rest there were somebody’s partners.',
    ],
    [
      'lass',
      'Lass',
      'Mr. Fuji takes in Sloppymon that have nobody left. He keeps a house in town for them.',
    ],
  ],
  celadon: [
    [
      'beauty',
      'Beauty',
      'The department store has a floor for everything. I go in for one thing and come home with six.',
    ],
    ['youngster', 'Youngster', 'Erika’s gym smells like a flower shop. Bring fire, or wings.'],
  ],
  fuchsia: [
    [
      'fisher',
      'Fisherman',
      'Koga’s badge is the one the ferrymen ask for. Without it the southern sea is closed to you.',
    ],
    [
      'ace',
      'Trainer',
      'They say the rarest Sloppymon in the Safari Zone run the moment they hear a twig snap.',
    ],
  ],
  saffron: [
    [
      'scientist',
      'Scientist',
      'Team Rocket walked into Silph Co. as if they owned it. Two of them carry a flute that is not theirs.',
    ],
    [
      'psychic',
      'Psychic',
      'Sabrina knew I would lose before I had chosen my first Sloppymon. Bugs unsettle her team, they say.',
    ],
  ],
  cinnabar: [
    [
      'scientist',
      'Scientist',
      'The laboratory on this island can wake what sleeps in a fossil. Bring a shell, and patience.',
    ],
    [
      'hiker',
      'Traveller',
      'The old mansion is full of diaries. Whoever wrote them was afraid of what they had made.',
    ],
  ],
  indigo: [
    [
      'ace',
      'Ace trainer',
      'Four masters and then the Champion, without a rest between. Heal here. Then breathe.',
    ],
    [
      'blackbelt',
      'Black Belt',
      'Bruno does not talk before a match. He cracks his knuckles, and Onix does the rest.',
    ],
  ],
};
const MART = {
  viridian: [
    'lass',
    'Lass',
    'Sloppy Balls first, Potions second. That is the whole secret of a first journey.',
  ],
  pewter: [
    'hiker',
    'Hiker',
    'I buy Potions by the armful before Mt. Moon. The Zubat in there never let you rest.',
  ],
  cerulean: [
    'youngster',
    'Youngster',
    'A bicycle costs more than this whole shop. I checked. Twice.',
  ],
  vermilion: [
    'sailor',
    'Sailor',
    'Shore leave! I spend it all on Potions and write home that I saw the sights.',
  ],
  lavender: [
    'channeler',
    'Channeler',
    'I only came in for incense. They sell Potions and Sloppy Balls. No incense.',
  ],
  celadon: [
    'beauty',
    'Beauty',
    'This little Mart is quieter than the department store, and the clerk remembers your name.',
  ],
  fuchsia: [
    'fisher',
    'Fisherman',
    'Stocking up for the Safari Zone? No use. In there they hand you their own.',
  ],
  saffron: [
    'gentleman',
    'Gentleman',
    'Silph makes half of what is on these shelves. With Rockets in the building, deliveries come late.',
  ],
  cinnabar: [
    'scientist',
    'Scientist',
    'Burn medicine sells out first on a volcano. I bring my own.',
  ],
};
const person = ([role, name, text], x, z, rot) => ({ name, role, x, z, rot, text });

/** The two trainers resting in a town's Sloppymon Center. */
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
