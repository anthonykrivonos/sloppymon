// A save remembers a room trainer by this id; never reuse or rename it. Levels follow the
// game's own curve. `text` is said before the fight and `after` once it is won. The optional
// arguments are the floor and a one-time gift delivered by the battle rules.
const t = (id, name, role, team, text, after, floor = 1, gift) => ({
  id,
  name,
  role,
  team,
  text,
  after,
  floor,
  ...(gift && { gift }),
});

const LIST = {
  'gym-pewter': [
    t(
      'gym-pewter:liam',
      'Camper Liam',
      'ace',
      [
        ['Diglett', 4],
        ['Sandshrew', 5],
      ],
      'Hold it! Nobody walks up to Brock without getting past me first.',
      'Not bad at all. Brock is just up the court. Mind the raked gravel on your way.',
    ),
    t(
      'gym-pewter:ren',
      'Youngster Ren',
      'youngster',
      [['Geodude', 6]],
      'Rock and Ground together! Let us see what your Ickatchu’s sparks do against that.',
      'Sparks sink straight into the floor here, and still you found a way. Brock will like you.',
    ),
  ],
  'gym-cerulean': [
    t(
      'gym-cerulean:luis',
      'Swimmer Luis',
      'swimmer',
      [
        ['Horsea', 8],
        ['Shellder', 9],
      ],
      'Splash! You are in my lane. Out of the pool, or into a battle!',
      'The water keeps Misty’s Staryu fast. Electricity is the one thing this pool fears.',
    ),
    t(
      'gym-cerulean:diana',
      'Picnicker Diana',
      'lass',
      [['Goldeen', 10]],
      'I came for a swim and stayed to train. Your turn to get wet!',
      'Starmie hits back with more than water, so finish it quickly.',
    ),
  ],
  'gym-vermilion': [
    t(
      'gym-vermilion:dwayne',
      'Sailor Dwayne',
      'sailor',
      [
        ['Ickatchu', 11],
        ['Ickatchu', 12],
      ],
      'The Lieutenant’s gate is my watch. Nobody passes without a fight, landlubber!',
      'He hid two switches under these bins to lock his gate. Today it stands open. He must be in a good mood.',
    ),
    t(
      'gym-vermilion:tucker',
      'Gentleman Tucker',
      'gentleman',
      [['Ickatchu', 13]],
      'I served under the Lieutenant. Allow me to show you what his drills taught my Ickatchu.',
      'A Ground Sloppymon does not feel a thunderbolt at all. Lt. Surge calls that cheating. I call it preparation.',
    ),
    t(
      'gym-vermilion:vince',
      'Rocker Vince',
      'ace',
      [
        ['Voltorb', 12],
        ['Magnemite', 13],
        ['Voltorb', 13],
      ],
      'Hear that hum? That is my amp, and it is about to get loud!',
      'Now listen to the other hum. That is Raichu warming up. One Sloppymon, and it hits like six.',
    ),
  ],
  'gym-celadon': [
    t(
      'gym-celadon:kay',
      'Lass Kay',
      'lass',
      [
        ['Oddish', 13],
        ['Bellsprout', 14],
      ],
      'Oh! A boy? Then Erika has let you in, and I shall have to test your manners.',
      'Only girls train here, mostly. Erika let you in because your Ickatchu was polite to the flowers.',
    ),
    t(
      'gym-celadon:bridget',
      'Beauty Bridget',
      'beauty',
      [
        ['Bellsprout', 14],
        ['Exeggcute', 15],
      ],
      'Mind where you breathe. My darlings have been saving their powders for a guest.',
      'Tangela, Weepinbell, Gloom: powders and spores in the air. Bring something that burns, or something that flies.',
    ),
    t(
      'gym-celadon:mary',
      'Cooltrainer Mary',
      'ace',
      [
        ['Bulbasaur', 15],
        ['Ivysaur', 16],
      ],
      'One step in the beds and you answer to me. In fact, you answer to me anyway.',
      'You fight tidily. Keep to the path: Erika forgives a lost match sooner than a crushed tulip.',
    ),
  ],
  'gym-fuchsia': [
    t(
      'gym-fuchsia:kayden',
      'Juggler Kayden',
      'juggler',
      [
        ['Drowzee', 17],
        ['Kadabra', 17],
      ],
      'Walls you cannot see, and now a foe you did not expect. Catch!',
      'Watch for the thin line of light along the top of each wall. I juggled into three of them this morning.',
    ),
    t(
      'gym-fuchsia:phil',
      'Tamer Phil',
      'tamer',
      [
        ['Sandslash', 18],
        ['Arbok', 19],
      ],
      'My whip cracks, my Sloppymon strike. Master Koga taught me the rest.',
      'Koga’s Venonat scatter powder that puts a whole team to sleep. Wings and strong minds get through.',
    ),
    t(
      'gym-fuchsia:nate',
      'Juggler Nate',
      'juggler',
      [
        ['Drowzee', 18],
        ['Hypno', 19],
      ],
      'East, back west, then north. But first: through me!',
      'East, back west, then north: I tell everyone. Master Koga says the walls test patience, not eyesight.',
    ),
  ],
  'gym-saffron': [
    t(
      'gym-saffron:johan',
      'Psychic Johan',
      'psychic',
      [
        ['Slowpoke', 19],
        ['Mr. Mime', 20],
      ],
      'I knew you would step on that pad. I also know how this ends. …Mostly.',
      'Sabrina’s room? From here, the pad in the far left corner. After that I may not say. …The near left one. I said nothing.',
    ),
    t(
      'gym-saffron:tasha',
      'Channeler Tasha',
      'channeler',
      [
        ['Gastly', 20],
        ['Haunter', 20],
      ],
      'The spirits say a challenger has come. They say other things too. Ke-ke-ke…',
      'One pad in this room leads to her: the one in the near left corner. Bugs make her Alakazam flinch… forget that I said so.',
    ),
    t(
      'gym-saffron:tyron',
      'Psychic Tyron',
      'psychic',
      [
        ['Drowzee', 20],
        ['Kadabra', 21],
      ],
      'This room leads round in circles. So will this battle!',
      'I have been walking these pads since breakfast. Abra, Kadabra, Alakazam: one mind, three times as strong each time.',
    ),
  ],
  'gym-cinnabar': [
    t(
      'gym-cinnabar:erik',
      'Super Nerd Erik',
      'supernerd',
      [
        ['Vulpix', 21],
        ['Ponyta', 21],
      ],
      'Question: who wins this battle? No, wait, do not press anything yet!',
      'Blaine asks, you answer, the door opens. Today every door stands open. He says the heat has warped the locks.',
    ),
    t(
      'gym-cinnabar:quinn',
      'Burglar Quinn',
      'hiker',
      [
        ['Growlithe', 22],
        ['Ponyta', 23],
      ],
      'I came for the quiz prizes. You look as if you were carrying some.',
      'There are no prizes. There is only fire. Bring water, or dig in.',
    ),
    t(
      'gym-cinnabar:zac',
      'Super Nerd Zac',
      'supernerd',
      [
        ['Charmander', 22],
        ['Vulpix', 23],
        ['Growlithe', 23],
      ],
      'Hot, hotter, hottest. I am “hotter”. Blaine is behind me.',
      'Ninetales, Rapidash, Arcanine. Hottest. Stand back from the grates.',
    ),
  ],
  'gym-viridian': [
    t(
      'gym-viridian:yuji',
      'Cooltrainer Yuji',
      'ace',
      [
        ['Sandslash', 24],
        ['Dugtrio', 25],
      ],
      'The plates are switched off. I am not. Come on!',
      'The plates flung you wherever their arrows pointed… until the motors were switched off for cleaning.',
    ),
    t(
      'gym-viridian:atsushi',
      'Black Belt Atsushi',
      'blackbelt',
      [
        ['Machop', 25],
        ['Machoke', 26],
      ],
      'The leader is back, and he asked for strong challengers only. Show me. Hiyah!',
      'The leader here was away for years. Now he is back, and nobody asks where he has been.',
    ),
    t(
      'gym-viridian:jason',
      'Tamer Jason',
      'tamer',
      [
        ['Rhyhorn', 26],
        ['Arbok', 26],
        ['Tauros', 27],
      ],
      'Last one before the boss. I mean, the leader. Forget that I said boss.',
      'Dugtrio, Persian, the Nido pair, Rhydon. Water and Grass for the big one. That is all the help you get.',
    ),
  ],
  dojo: [
    t(
      'dojo:hitoshi',
      'Black Belt Hitoshi',
      'blackbelt',
      [
        ['Machop', 19],
        ['Mankey', 20],
      ],
      'Hwaaah! Nobody reaches the Master without crossing my fists!',
      'Those two fighters grew up on this mat. Beat the Master and he’ll decide which one is ready to train with you.',
    ),
    t(
      'dojo:hideki',
      'Black Belt Hideki',
      'blackbelt',
      [
        ['Machop', 20],
        ['Machoke', 21],
      ],
      'We lost to the gym next door, once. We shall not lose to a boy with a mouse!',
      'Psychics. We do not speak of it. …You fight well. Of this we may speak.',
    ),
    t(
      'dojo:koichi',
      'Karate Master Koichi',
      'blackbelt',
      [
        ['Hitmonlee', 22],
        ['Hitmonchan', 22],
      ],
      'I am the Karate Master! My two fighters kick and punch as one. Face them, and learn what this dojo is!',
      'Osu! Did you see Hitmonlee bow to you before I did? I think I know who your next partner should be.',
      1,
      { species: 'Hitmonlee', level: 22 },
    ),
  ],
  silph: [
    t(
      'silph:rocket-lift',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Rattata', 17],
        ['Zubat', 18],
      ],
      'The lift is out of order. For you. Team Rocket runs this building now!',
      'Tch. Take the stairs, then. The two at the top will have that grin off your face.',
    ),
    t(
      'silph:scientist',
      'Scientist Jerry',
      'scientist',
      [
        ['Magnemite', 17],
        ['Voltorb', 18],
      ],
      'I do work for Silph. Team Rocket simply pays better. You saw nothing!',
      'All right, all right. The stairs are in the far corner. I was never here.',
      2,
    ),
    t(
      'silph:rocket-office',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Grimer', 18],
        ['Koffing', 18],
      ],
      'Nobody on this floor is to leave their desk. That goes for visitors!',
      'Fine. But the tile upstairs is guarded, and he is meaner than I am.',
      2,
    ),
    t(
      'silph:rocket-lab',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Cubone', 18],
        ['Drowzee', 19],
      ],
      'Hands off the prototypes! Everything in this lab belongs to Team Rocket now.',
      'They build a ball here that never misses. That is what the boss wants. You did not hear it from me.',
      3,
    ),
    t(
      'silph:rocket-door',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Ekans', 18],
        ['Koffing', 18],
        ['Raticate', 19],
      ],
      'This door stays shut. Boss’s orders. And you look like somebody who wants it open.',
      'No Card Key, no entry. And no, I have not lost mine. …The tile behind me goes to the top. Go, then.',
      3,
    ),
  ],
  tower: [
    t(
      'tower:hope',
      'Channeler Hope',
      'channeler',
      [['Gastly', 14]],
      'Be gone… spirit… be gone…!',
      'Oh! Where am I? I must have been dreaming on my feet. Thank you for waking me.',
      2,
    ),
    t(
      'tower:carly',
      'Channeler Carly',
      'channeler',
      [
        ['Gastly', 14],
        ['Gastly', 15],
      ],
      'Kekeke… the stones are whispering your name…',
      'It has let go of me. The higher you climb, the thicker the mist, and the stronger they hold.',
      2,
    ),
    t(
      'tower:laurel',
      'Channeler Laurel',
      'channeler',
      [
        ['Gastly', 15],
        ['Haunter', 16],
      ],
      'Zombies… no… do not come nearer… aaah!',
      'I am myself again. Something upstairs is grieving. You can feel it through the floor.',
      3,
    ),
    t(
      'tower:ruth',
      'Channeler Ruth',
      'channeler',
      [['Haunter', 17]],
      'Leave… this… place…',
      'That was not my voice. Rest on the white ring on the top floor: no ghost can cross it.',
      3,
    ),
    t(
      'tower:rocket-1',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Zubat', 16],
        ['Koffing', 17],
      ],
      'A kid, up here? This tower is Team Rocket business. Scram!',
      'We only wanted the skulls. They sell. …Do not look at me like that.',
      4,
    ),
    t(
      'tower:rocket-2',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Rattata', 16],
        ['Raticate', 17],
        ['Zubat', 17],
      ],
      'The old man got away from us and his ghost friend has been throwing things ever since. Somebody has to pay for my nerves!',
      'I am leaving. This place gives me the creeps, and so do you.',
      4,
    ),
  ],
  hideout: [
    t(
      'hideout:guard',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Raticate', 15],
        ['Zubat', 15],
      ],
      'I am guarding this poster. I mean, I like this poster. …Hey, hands off it!',
      'All right, there is a switch. There is always a switch. Do not tell the boss it was me.',
      1,
    ),
    t(
      'hideout:rocket-1',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Ekans', 14],
        ['Zubat', 15],
      ],
      'How did you get down here? Nobody finds the switch!',
      'The plates on the floor used to spin you into the wall. The boss had them switched off. He kept walking into them.',
      2,
    ),
    t(
      'hideout:rocket-2',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Machop', 15],
        ['Drowzee', 15],
      ],
      'You are standing on Team Rocket’s takings. Step off them, and into a battle!',
      'Every coin lost upstairs ends up on that table. Did you think the machines were unlucky?',
      2,
    ),
    t(
      'hideout:rocket-3',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Koffing', 15],
        ['Grimer', 16],
        ['Rattata', 16],
      ],
      'The boss is out, so today I am the boss. And the boss says: get lost!',
      'He left a note on his door and took the good Sloppymon with him. Typical.',
      2,
    ),
  ],
  mansion: [
    t(
      'mansion:burglar',
      'Burglar Simon',
      'hiker',
      [
        ['Growlithe', 21],
        ['Vulpix', 22],
      ],
      'Finders keepers, and I found this floor first. Out!',
      'Nothing left worth taking anyway. Only diaries, and they give me the shivers.',
      2,
    ),
    t(
      'mansion:scientist',
      'Scientist Ted',
      'scientist',
      [
        ['Electrode', 22],
        ['Weezing', 22],
      ],
      'I came back for my notes. Nobody was to know this house was ever a laboratory!',
      'Read the diaries if you must. We did something here that we could not undo.',
      2,
    ),
    t(
      'mansion:keeper',
      'Scientist Braydon',
      'scientist',
      [
        ['Magnemite', 22],
        ['Ditto', 23],
        ['Magmar', 23],
      ],
      'Do not touch the tank! …There is nothing in the tank. That is the trouble.',
      'It broke out the night of the fire. Nobody has seen it since. I hope nobody does.',
      3,
    ),
  ],
};
/** The trainers of a place ('gym-pewter', 'dojo', 'silph'), by the last part of their ids. */
export function fighters(place) {
  return Object.fromEntries((LIST[place] || []).map((x) => [x.id.split(':')[1], x]));
}
/** What the rules need on one floor: [{ id, name, team, role, gift? }]. */
export function roster(place, floor = 1) {
  return (LIST[place] || [])
    .filter((x) => x.floor === floor)
    .map(({ id, name, team, role, gift }) => ({
      id,
      name,
      team,
      role,
      ...(gift && { gift: { ...gift } }),
    }));
}
