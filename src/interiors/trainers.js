// A save remembers a room trainer by this id; never reuse or rename it. Levels follow the
// game's own curve. `text` is said before the fight and `after` once it is won. The optional
// arguments are the floor and a one-time gift delivered by the battle rules.
import { towerTrainers } from '../story/tower-plan.js';
import { copy } from '../locales/world/index.js';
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
      copy('trainers.pewterLiamBefore'),
      copy('trainers.pewterLiamAfter'),
    ),
    t(
      'gym-pewter:ren',
      'Youngster Ren',
      'youngster',
      [['Geodude', 6]],
      copy('trainers.pewterRenBefore'),
      copy('trainers.pewterRenAfter'),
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
      copy('trainers.ceruleanLuisBefore'),
      copy('trainers.ceruleanLuisAfter'),
    ),
    t(
      'gym-cerulean:diana',
      'Picnicker Diana',
      'lass',
      [['Goldeen', 10]],
      copy('trainers.ceruleanDianaBefore'),
      copy('trainers.ceruleanDianaAfter'),
    ),
  ],
  'gym-vermilion': [
    t(
      'gym-vermilion:dwayne',
      'Sailor Dwayne',
      'sailor',
      [
        ['Pikachu', 11],
        ['Pikachu', 12],
      ],
      copy('trainers.vermilionDwayneBefore'),
      copy('trainers.vermilionDwayneAfter'),
    ),
    t(
      'gym-vermilion:tucker',
      'Gentleman Tucker',
      'gentleman',
      [['Pikachu', 13]],
      copy('trainers.vermilionTuckerBefore'),
      copy('trainers.vermilionTuckerAfter'),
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
      copy('trainers.vermilionVinceBefore'),
      copy('trainers.vermilionVinceAfter'),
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
      copy('trainers.celadonKayBefore'),
      copy('trainers.celadonKayAfter'),
    ),
    t(
      'gym-celadon:bridget',
      'Beauty Bridget',
      'beauty',
      [
        ['Bellsprout', 14],
        ['Exeggcute', 15],
      ],
      copy('trainers.celadonBridgetBefore'),
      copy('trainers.celadonBridgetAfter'),
    ),
    t(
      'gym-celadon:mary',
      'Cooltrainer Mary',
      'ace',
      [
        ['Bulbasaur', 15],
        ['Ivysaur', 16],
      ],
      copy('trainers.celadonMaryBefore'),
      copy('trainers.celadonMaryAfter'),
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
      copy('trainers.fuchsiaKaydenBefore'),
      copy('trainers.fuchsiaKaydenAfter'),
    ),
    t(
      'gym-fuchsia:phil',
      'Tamer Phil',
      'tamer',
      [
        ['Sandslash', 18],
        ['Arbok', 19],
      ],
      copy('trainers.fuchsiaPhilBefore'),
      copy('trainers.fuchsiaPhilAfter'),
    ),
    t(
      'gym-fuchsia:nate',
      'Juggler Nate',
      'juggler',
      [
        ['Drowzee', 18],
        ['Hypno', 19],
      ],
      copy('trainers.fuchsiaNateBefore'),
      copy('trainers.fuchsiaNateAfter'),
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
      copy('trainers.saffronJohanBefore'),
      copy('trainers.saffronJohanAfter'),
    ),
    t(
      'gym-saffron:tasha',
      'Channeler Tasha',
      'channeler',
      [
        ['Gastly', 20],
        ['Haunter', 20],
      ],
      copy('trainers.saffronTashaBefore'),
      copy('trainers.saffronTashaAfter'),
    ),
    t(
      'gym-saffron:tyron',
      'Psychic Tyron',
      'psychic',
      [
        ['Drowzee', 20],
        ['Kadabra', 21],
      ],
      copy('trainers.saffronTyronBefore'),
      copy('trainers.saffronTyronAfter'),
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
      copy('trainers.cinnabarErikBefore'),
      copy('trainers.cinnabarErikAfter'),
    ),
    t(
      'gym-cinnabar:quinn',
      'Burglar Quinn',
      'hiker',
      [
        ['Growlithe', 22],
        ['Ponyta', 23],
      ],
      copy('trainers.cinnabarQuinnBefore'),
      copy('trainers.cinnabarQuinnAfter'),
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
      copy('trainers.cinnabarZacBefore'),
      copy('trainers.cinnabarZacAfter'),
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
      copy('trainers.viridianYujiBefore'),
      copy('trainers.viridianYujiAfter'),
    ),
    t(
      'gym-viridian:atsushi',
      'Black Belt Atsushi',
      'blackbelt',
      [
        ['Machop', 25],
        ['Machoke', 26],
      ],
      copy('trainers.viridianAtsushiBefore'),
      copy('trainers.viridianAtsushiAfter'),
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
      copy('trainers.viridianJasonBefore'),
      copy('trainers.viridianJasonAfter'),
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
      copy('trainers.dojoHitoshiBefore'),
      copy('trainers.dojoHitoshiAfter'),
    ),
    t(
      'dojo:hideki',
      'Black Belt Hideki',
      'blackbelt',
      [
        ['Machop', 20],
        ['Machoke', 21],
      ],
      copy('trainers.dojoHidekiBefore'),
      copy('trainers.dojoHidekiAfter'),
    ),
    t(
      'dojo:koichi',
      'Karate Master Koichi',
      'blackbelt',
      [
        ['Hitmonlee', 22],
        ['Hitmonchan', 22],
      ],
      copy('trainers.dojoKoichiBefore'),
      copy('trainers.dojoKoichiAfter'),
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
      copy('trainers.silphRocketLiftBefore'),
      copy('trainers.silphRocketLiftAfter'),
    ),
    t(
      'silph:scientist',
      'Scientist Jerry',
      'scientist',
      [
        ['Magnemite', 17],
        ['Voltorb', 18],
      ],
      copy('trainers.silphScientistBefore'),
      copy('trainers.silphScientistAfter'),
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
      copy('trainers.silphRocketOfficeBefore'),
      copy('trainers.silphRocketOfficeAfter'),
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
      copy('trainers.silphRocketLabBefore'),
      copy('trainers.silphRocketLabAfter'),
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
      copy('trainers.silphRocketDoorBefore'),
      copy('trainers.silphRocketDoorAfter'),
      3,
    ),
  ],
  tower: towerTrainers,
  hideout: [
    t(
      'hideout:guard',
      'Team Rocket Grunt',
      'rocket',
      [
        ['Raticate', 15],
        ['Zubat', 15],
      ],
      copy('trainers.hideoutGuardBefore'),
      copy('trainers.hideoutGuardAfter'),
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
      copy('trainers.hideoutRocket1Before'),
      copy('trainers.hideoutRocket1After'),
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
      copy('trainers.hideoutRocket2Before'),
      copy('trainers.hideoutRocket2After'),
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
      copy('trainers.hideoutRocket3Before'),
      copy('trainers.hideoutRocket3After'),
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
      copy('trainers.mansionBurglarBefore'),
      copy('trainers.mansionBurglarAfter'),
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
      copy('trainers.mansionScientistBefore'),
      copy('trainers.mansionScientistAfter'),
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
      copy('trainers.mansionKeeperBefore'),
      copy('trainers.mansionKeeperAfter'),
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
    .map(({ id, name, team, role, gift, payout }) => ({
      ...(payout && { payout }),
      id,
      name,
      team,
      role,
      ...(gift && { gift: { ...gift } }),
    }));
}
