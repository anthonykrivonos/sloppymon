// Compact, original campaign data. Types are lowercase; species and moves are named by their IDs.
import { HIDEOUT_TRAINERS } from './hideout.js';
import { towerRival, towerRivalTeam, towerTrainers } from '../story/tower-plan.js';
import { copy } from '../locales/story/index.js';
import { MOVES } from './moves.js';
import { learnsetOf } from './learnsets.js';
// The move table is the original Yellow's (src/core/moves.js); so is what each species learns
// (src/core/learnsets.js). docs/MOVES.md lists every deliberate difference.
export { MOVES };

// name, types, base HP/attack/defense/special/speed, optional field-guide evolution.
const roster = [
  ['Pikachu', 'electric', [35, 55, 30, 50, 90]],
  ['Raichu', 'electric', [60, 90, 55, 90, 100]],
  ['Pidgey', 'normal/flying', [40, 45, 40, 35, 56], 16, 'Pidgeotto'],
  ['Pidgeotto', 'normal/flying', [63, 60, 55, 50, 71], 30, 'Pidgeot'],
  ['Pidgeot', 'normal/flying', [83, 80, 75, 70, 91]],
  ['Spearow', 'normal/flying', [40, 60, 30, 31, 70], 20, 'Fearow'],
  ['Fearow', 'normal/flying', [65, 90, 65, 61, 100]],
  ['Rattata', 'normal', [30, 56, 35, 25, 72], 18, 'Raticate'],
  ['Raticate', 'normal', [55, 81, 60, 50, 97]],
  ['Mankey', 'fighting', [40, 80, 35, 35, 70], 26, 'Primeape'],
  ['Primeape', 'fighting', [65, 105, 60, 60, 95]],
  ['Caterpie', 'bug', [45, 30, 35, 20, 45], 7, 'Metapod'],
  ['Metapod', 'bug', [50, 20, 55, 25, 30], 10, 'Butterfree'],
  ['Butterfree', 'bug/flying', [60, 45, 50, 80, 70]],
  ['Weedle', 'bug/poison', [40, 35, 30, 20, 50], 7, 'Kakuna'],
  ['Kakuna', 'bug/poison', [45, 25, 50, 25, 35], 10, 'Beedrill'],
  ['Beedrill', 'bug/poison', [65, 80, 40, 45, 75]],
  ['Nidoran♂', 'poison', [46, 57, 40, 40, 50], 16, 'Nidorino'],
  ['Nidorino', 'poison', [61, 72, 57, 55, 65], 26, 'Nidoking'],
  ['Nidoking', 'poison/ground', [81, 92, 77, 75, 85]],
  ['Nidoran♀', 'poison', [55, 47, 52, 40, 41], 16, 'Nidorina'],
  ['Nidorina', 'poison', [70, 62, 67, 55, 56], 26, 'Nidoqueen'],
  ['Nidoqueen', 'poison/ground', [90, 82, 87, 75, 76]],
  ['Sandshrew', 'ground', [50, 75, 85, 30, 40], 20, 'Sandslash'],
  ['Sandslash', 'ground', [75, 100, 110, 55, 65]],
  ['Diglett', 'ground', [10, 55, 25, 45, 95], 24, 'Dugtrio'],
  ['Dugtrio', 'ground', [35, 80, 50, 70, 120]],
  ['Geodude', 'rock/ground', [40, 80, 100, 30, 20], 23, 'Graveler'],
  ['Graveler', 'rock/ground', [55, 95, 115, 45, 35], 33, 'Golem'],
  ['Golem', 'rock/ground', [80, 110, 130, 55, 45]],
  ['Onix', 'rock/ground', [35, 45, 160, 30, 70]],
  ['Zubat', 'poison/flying', [40, 45, 35, 40, 55], 21, 'Golbat'],
  ['Golbat', 'poison/flying', [75, 80, 70, 75, 90]],
  ['Clefairy', 'normal', [70, 45, 48, 60, 35], 25, 'Clefable'],
  ['Clefable', 'normal', [95, 70, 73, 85, 60]],
  ['Bulbasaur', 'grass/poison', [45, 49, 49, 65, 45], 16, 'Ivysaur'],
  ['Ivysaur', 'grass/poison', [60, 62, 63, 80, 60], 32, 'Venusaur'],
  ['Venusaur', 'grass/poison', [80, 82, 83, 100, 80]],
  ['Charmander', 'fire', [39, 52, 43, 50, 65], 16, 'Charmeleon'],
  ['Charmeleon', 'fire', [58, 64, 58, 65, 80], 32, 'Charizard'],
  ['Charizard', 'fire/flying', [78, 84, 78, 85, 100]],
  ['Squirtle', 'water', [44, 48, 65, 50, 43], 16, 'Wartortle'],
  ['Wartortle', 'water', [59, 63, 80, 65, 58], 32, 'Blastoise'],
  ['Blastoise', 'water', [79, 83, 100, 85, 78]],
  ['Oddish', 'grass/poison', [45, 50, 55, 75, 30], 19, 'Gloom'],
  ['Gloom', 'grass/poison', [60, 65, 70, 85, 40], 29, 'Vileplume'],
  ['Vileplume', 'grass/poison', [75, 80, 85, 100, 50]],
  ['Bellsprout', 'grass/poison', [50, 75, 35, 70, 40], 19, 'Weepinbell'],
  ['Weepinbell', 'grass/poison', [65, 90, 50, 85, 55], 29, 'Victreebel'],
  ['Victreebel', 'grass/poison', [80, 105, 65, 100, 70]],
  ['Tangela', 'grass', [65, 55, 115, 100, 60]],
  ['Vulpix', 'fire', [38, 41, 40, 65, 65], 24, 'Ninetales'],
  ['Ninetales', 'fire', [73, 76, 75, 100, 100]],
  ['Growlithe', 'fire', [55, 70, 45, 50, 60], 26, 'Arcanine'],
  ['Arcanine', 'fire', [90, 110, 80, 80, 95]],
  ['Ponyta', 'fire', [50, 85, 55, 65, 90], 28, 'Rapidash'],
  ['Rapidash', 'fire', [65, 100, 70, 80, 105]],
  ['Staryu', 'water', [30, 45, 55, 70, 85], 22, 'Starmie'],
  ['Starmie', 'water/psychic', [60, 75, 85, 100, 115]],
  ['Tentacool', 'water/poison', [40, 40, 35, 100, 70], 26, 'Tentacruel'],
  ['Tentacruel', 'water/poison', [80, 70, 65, 120, 100]],
  ['Krabby', 'water', [30, 105, 90, 25, 50], 24, 'Kingler'],
  ['Kingler', 'water', [55, 130, 115, 50, 75]],
  ['Psyduck', 'water', [50, 52, 48, 50, 55], 26, 'Golduck'],
  ['Golduck', 'water', [80, 82, 78, 80, 85]],
  ['Poliwag', 'water', [40, 50, 40, 40, 90], 20, 'Poliwhirl'],
  ['Poliwhirl', 'water', [65, 65, 65, 50, 90], 30, 'Poliwrath'],
  ['Poliwrath', 'water/fighting', [90, 85, 95, 70, 70]],
  ['Magnemite', 'electric', [25, 35, 70, 95, 45], 27, 'Magneton'],
  ['Magneton', 'electric', [50, 60, 95, 120, 70]],
  ['Voltorb', 'electric', [40, 30, 50, 55, 100], 27, 'Electrode'],
  ['Electrode', 'electric', [60, 50, 70, 80, 140]],
  ['Electabuzz', 'electric', [65, 83, 57, 85, 105]],
  ['Ekans', 'poison', [35, 60, 44, 40, 55], 20, 'Arbok'],
  ['Arbok', 'poison', [60, 85, 69, 65, 80]],
  ['Koffing', 'poison', [40, 65, 95, 60, 35], 28, 'Weezing'],
  ['Weezing', 'poison', [65, 90, 120, 85, 60]],
  ['Meowth', 'normal', [40, 45, 35, 40, 90], 23, 'Persian'],
  ['Persian', 'normal', [65, 70, 60, 65, 115]],
  ['Eevee', 'normal', [55, 55, 50, 65, 55]],
  ['Jolteon', 'electric', [65, 65, 60, 110, 130]],
  ['Flareon', 'fire', [65, 130, 60, 110, 65]],
  ['Vaporeon', 'water', [130, 65, 60, 110, 65]],
  ['Abra', 'psychic', [25, 20, 15, 105, 90], 16, 'Kadabra'],
  ['Kadabra', 'psychic', [40, 35, 30, 120, 105], 29, 'Alakazam'],
  ['Alakazam', 'psychic', [55, 50, 45, 135, 120]],
  ['Machop', 'fighting', [70, 80, 50, 35, 35], 24, 'Machoke'],
  ['Machoke', 'fighting', [80, 100, 70, 50, 45], 33, 'Machamp'],
  ['Machamp', 'fighting', [90, 130, 80, 65, 55]],
  ['Hitmonlee', 'fighting', [50, 120, 53, 35, 87]],
  ['Hitmonchan', 'fighting', [50, 105, 79, 35, 76]],
  ['Gastly', 'ghost/poison', [30, 35, 30, 100, 80], 23, 'Haunter'],
  ['Haunter', 'ghost/poison', [45, 50, 45, 115, 95], 32, 'Gengar'],
  ['Gengar', 'ghost/poison', [60, 65, 60, 130, 110]],
  ['Seel', 'water', [65, 45, 55, 70, 45], 27, 'Dewgong'],
  ['Dewgong', 'water/ice', [90, 70, 80, 95, 70]],
  ['Cloyster', 'water/ice', [50, 95, 180, 85, 70]],
  ['Lapras', 'water/ice', [130, 85, 80, 95, 60]],
  ['Jynx', 'ice/psychic', [65, 50, 35, 95, 95]],
  ['Slowbro', 'water/psychic', [95, 75, 110, 80, 30]],
  ['Rhyhorn', 'ground/rock', [80, 85, 95, 30, 25], 30, 'Rhydon'],
  ['Rhydon', 'ground/rock', [105, 130, 120, 45, 40]],
  ['Tauros', 'normal', [75, 100, 95, 70, 110]],
  ['Venonat', 'bug/poison', [60, 55, 50, 40, 45], 22, 'Venomoth'],
  ['Venomoth', 'bug/poison', [70, 65, 60, 90, 90]],
  ['Scyther', 'bug/flying', [70, 110, 80, 55, 105]],
  ['Pinsir', 'bug', [65, 125, 100, 55, 85]],
  ['Magikarp', 'water', [20, 10, 55, 20, 80], 20, 'Gyarados'],
  ['Gyarados', 'water/flying', [95, 125, 79, 100, 81]],
  ['Dratini', 'dragon', [41, 64, 45, 50, 50], 26, 'Dragonair'],
  ['Dragonair', 'dragon', [61, 84, 65, 70, 70], 35, 'Dragonite'],
  ['Dragonite', 'dragon/flying', [91, 134, 95, 100, 80]],
  ['Aerodactyl', 'rock/flying', [80, 105, 65, 60, 130]],
  ['Snorlax', 'normal', [160, 110, 65, 65, 30]],
  ['Cubone', 'ground', [50, 50, 95, 40, 35], 24, 'Marowak'],
  ['Marowak', 'ground', [60, 80, 110, 50, 45]],
  ['Exeggcute', 'grass/psychic', [60, 40, 80, 60, 40], 25, 'Exeggutor'],
  ['Exeggutor', 'grass/psychic', [95, 95, 85, 125, 55]],
];
// The remaining Kanto register; five-stat tuples are Gen I HP / Attack / Defense / Special / Speed.
roster.push(
  ['Jigglypuff', 'normal', [115, 45, 20, 25, 20], 24, 'Wigglytuff'],
  ['Wigglytuff', 'normal', [140, 70, 45, 50, 45]],
  ['Paras', 'bug/grass', [35, 70, 55, 55, 25], 24, 'Parasect'],
  ['Parasect', 'bug/grass', [60, 95, 80, 80, 30]],
  ['Slowpoke', 'water/psychic', [90, 65, 65, 40, 15], 30, 'Slowbro'],
  ["Farfetch'd", 'normal/flying', [52, 65, 55, 58, 60]],
  ['Doduo', 'normal/flying', [35, 85, 45, 35, 75], 29, 'Dodrio'],
  ['Dodrio', 'normal/flying', [60, 110, 70, 60, 100]],
  ['Grimer', 'poison', [80, 80, 50, 40, 25], 31, 'Muk'],
  ['Muk', 'poison', [105, 105, 75, 65, 50]],
  ['Shellder', 'water', [30, 65, 100, 45, 40], 25, 'Cloyster'],
  ['Drowzee', 'psychic', [60, 48, 45, 90, 42], 26, 'Hypno'],
  ['Hypno', 'psychic', [85, 73, 70, 115, 67]],
  ['Lickitung', 'normal', [90, 55, 75, 60, 30]],
  ['Chansey', 'normal', [250, 5, 5, 105, 50]],
  ['Kangaskhan', 'normal', [105, 95, 80, 40, 90]],
  ['Horsea', 'water', [30, 40, 70, 70, 60], 29, 'Seadra'],
  ['Seadra', 'water', [55, 65, 95, 95, 85]],
  ['Goldeen', 'water', [45, 67, 60, 50, 63], 28, 'Seaking'],
  ['Seaking', 'water', [80, 92, 65, 80, 68]],
  ['Mr. Mime', 'psychic', [40, 45, 65, 100, 90]],
  ['Magmar', 'fire', [65, 95, 57, 85, 93]],
  ['Ditto', 'normal', [48, 48, 48, 48, 48]],
  ['Porygon', 'normal', [65, 60, 70, 75, 40]],
  ['Omanyte', 'rock/water', [35, 40, 100, 90, 35], 40, 'Omastar'],
  ['Omastar', 'rock/water', [70, 60, 125, 115, 55]],
  ['Kabuto', 'rock/water', [30, 80, 90, 45, 55], 40, 'Kabutops'],
  ['Kabutops', 'rock/water', [60, 115, 105, 70, 80]],
  ['Articuno', 'ice/flying', [90, 85, 100, 125, 85]],
  ['Zapdos', 'electric/flying', [90, 90, 85, 125, 100]],
  ['Moltres', 'fire/flying', [90, 100, 90, 125, 90]],
  ['Mewtwo', 'psychic', [106, 110, 90, 154, 130]],
  ['Mew', 'psychic', [100, 100, 100, 100, 100]],
);
export const SPECIES = Object.freeze(
  Object.fromEntries(
    roster.map(([name, types, base, at, into]) => [
      name,
      {
        name,
        types: types.split('/'),
        base,
        // Every move it learns, in order: [{ name, level }], its starting moves at level 1.
        learnset: learnsetOf(name),
        evolution: into ? { level: at, species: into } : null,
      },
    ]),
  ),
);

export const speciesNames = Object.freeze(Object.keys(SPECIES));

// Compact route levels and merged Red/Blue/Yellow habitats: no link trade is needed for a version-exclusive species.
// Families unavailable in Yellow, such as Weedle, Ekans and Meowth, join the field pools; trade evolutions use levels.
// Shell fossils are expedition gifts; legends are stationary encounters. Oak hosts Yellow’s event-only Mew after the League.
//
// A habitat is who lives somewhere and at what level. The eleven below are the FAMILIES: who
// lives in a kind of country. A road that the story reaches at another stage than its family
// has a habitat of its own further down (`road`): the family's residents at the levels of that
// stage (docs/BALANCE.md). `was` is the range a family had before the levels were fitted to
// the stages: a wild fight saved then is still read back (src/core/save.js).
function biome(name, min, max, pool, more) {
  return { name, min, max, pool, ...more };
}
export const BIOMES = {
  route1: biome('Route 1', 2, 5, [
    ['Pidgey', 52],
    ['Rattata', 39],
    ['Spearow', 9],
  ]),
  route2: biome('Route 2', 4, 7, [
    ['Mankey', 42],
    ['Nidoran♂', 16],
    ['Nidoran♀', 16],
    ['Pidgey', 16],
    ['Rattata', 10],
  ], { was: [5, 8] }),
  forest: biome('Viridian Forest', 4, 7, [
    ['Caterpie', 32],
    ['Pidgey', 16],
    ['Metapod', 16],
    ['Weedle', 15],
    ['Oddish', 12],
    ['Butterfree', 9],
    ['Paras', 8],
  ], { was: [5, 9] }),
  // Route 3, the mountain and Route 4 each have their own levels below; this is the three.
  mountain: biome('Mt. Moon', 6, 11, [
    ['Geodude', 32],
    ['Zubat', 26],
    ['Sandshrew', 18],
    ['Machop', 12],
    ['Clefairy', 12],
    ['Jigglypuff', 9],
    ['Paras', 7],
  ], { was: [8, 13] }),
  cave: biome('Rock Tunnel', 14, 18, [
    ['Diglett', 28],
    ['Geodude', 22],
    ['Zubat', 18],
    ['Machop', 14],
    ['Cubone', 11],
    ['Onix', 7],
  ], { was: [12, 18] }),
  // The shores from Cerulean's cape (8) to the sea south of Pallet (25), road by road below.
  coast: biome('Coastal routes', 8, 25, [
    ['Poliwag', 22],
    ['Tentacool', 21],
    ['Krabby', 17],
    ['Staryu', 16],
    ['Psyduck', 13],
    ['Magikarp', 8],
    ['Slowbro', 3],
    ['Slowpoke', 10],
    ['Shellder', 8],
    ['Horsea', 10],
    ['Goldeen', 10],
    // The original hands a Jynx over in Cerulean. Met this early it still knows Lovely Kiss.
    ['Jynx', 2],
  ], { was: [12, 19] }),
  // The grass roads from Nugget Bridge (8) to Cycling Road (21), road by road below.
  meadow: biome('Central meadows', 8, 21, [
    ['Oddish', 16],
    ['Growlithe', 15],
    ['Bellsprout', 14],
    ['Abra', 13],
    ['Meowth', 11],
    ['Vulpix', 10],
    ['Pidgeotto', 8],
    ['Ekans', 6],
    ['Tangela', 4],
    ['Eevee', 3],
    ["Farfetch'd", 6],
    ['Doduo', 8],
    ['Drowzee', 9],
    ['Mr. Mime', 3],
    ['Ditto', 4],
  ], { was: [15, 21] }),
  marsh: biome('Safari marsh', 17, 21, [
    ['Venonat', 18],
    ['Rhyhorn', 17],
    ['Exeggcute', 16],
    ['Gastly', 14],
    ['Tauros', 11],
    ['Scyther', 9],
    ['Pinsir', 8],
    ['Dratini', 7],
    ['Lickitung', 5],
    ['Chansey', 3],
    ['Kangaskhan', 4],
  ], { was: [18, 25] }),
  power: biome('Power Plant', 19, 23, [
    ['Magnemite', 26],
    ['Voltorb', 22],
    ['Pikachu', 17],
    ['Electabuzz', 13],
    ['Koffing', 13],
    ['Raichu', 6],
    ['Jolteon', 3],
    ['Grimer', 8],
    ['Porygon', 3],
  ], { was: [19, 26] }),
  island: biome('Cinnabar shores', 19, 23, [
    ['Seel', 15],
    ['Ponyta', 14],
    ['Growlithe', 14],
    ['Tentacruel', 13],
    ['Golduck', 11],
    ['Dewgong', 7],
    ['Lapras', 6],
    ['Cloyster', 6],
    ['Jynx', 5],
    ['Vaporeon', 5],
    ['Flareon', 4],
    ['Magmar', 7],
  ], { was: [23, 30] }),
  plateau: biome('Victory Road', 27, 34, [
    ['Graveler', 18],
    ['Machoke', 16],
    ['Marowak', 15],
    ['Golbat', 15],
    ['Primeape', 12],
    ['Rhydon', 8],
    ['Dragonair', 5],
    ['Hitmonlee', 4],
    ['Hitmonchan', 4],
    ['Aerodactyl', 3],
  ]),
};
// Below the level at which it would have evolved, a resident is the form it grew from.
const earlier = Object.fromEntries(
  roster.filter(([, , , , into]) => into).map(([name, , , at, into]) => [into, { species: name, at }]),
);
function residents(pool, max) {
  const weights = new Map();
  for (let [species, weight] of pool) {
    while (earlier[species] && earlier[species].at > max) species = earlier[species].species;
    weights.set(species, (weights.get(species) || 0) + weight);
  }
  return [...weights];
}
/**
 * The roads with levels of their own: [habitat id, the road's name (an ID of the names
 * catalog), the family that lives there, lowest level, highest level, and the country it looks
 * like when that is not the family's]. The levels follow the
 * stage of the story that reaches the road (src/story/stages.js): about the levels of the
 * trainers who stand on it, and never above the strongest of the leader that stage leads to.
 * The picture of the country (the ground, the fight's backdrop) is the road's own
 * (src/atlas.js): Route 22 is meadow to look at and has the residents of Route 2.
 */
export const ROAD_HABITATS = Object.freeze([
  ['route22', 'Route 22', 'route2', 3, 6, 'meadow'],
  ['route3', 'Route 3', 'mountain', 6, 9],
  ['moon', 'Mt. Moon', 'mountain', 7, 10, 'cave'],
  ['route4', 'Route 4', 'mountain', 8, 11],
  ['route24', 'Route 24', 'meadow', 8, 12],
  ['route25', 'Route 25', 'coast', 8, 12],
  ['route5', 'Route 5', 'meadow', 10, 14],
  ['route6', 'Route 6', 'coast', 10, 14],
  ['route11', 'Route 11', 'meadow', 11, 15],
  ['route9', 'Route 9', 'power', 13, 17],
  ['route10', 'Route 10', 'power', 13, 17],
  ['route7', 'Route 7', 'meadow', 14, 18],
  ['route8', 'Route 8', 'meadow', 14, 18],
  ['route12', 'Route 12', 'coast', 17, 21],
  ['route13', 'Route 13', 'coast', 17, 21],
  ['route16', 'Route 16', 'meadow', 17, 21],
  ['route17', 'Route 17', 'meadow', 17, 21],
  ['route19', 'Route 19', 'coast', 19, 23],
  ['route21', 'Route 21', 'coast', 21, 25],
]);
for (const [id, name, family, min, max, look = family] of ROAD_HABITATS)
  BIOMES[id] = biome(name, min, max, residents(BIOMES[family].pool, max), { family, look });
/** The family of a habitat: itself, unless it is a road's own (then the country it is part of). */
export const habitatFamily = (id) => (Object.hasOwn(BIOMES, id) ? (BIOMES[id].family ?? id) : null);
/** The country a habitat is in, for the backdrop of a fight there (one of the families). */
export const habitatLook = (id) => (Object.hasOwn(BIOMES, id) ? (BIOMES[id].look ?? id) : null);
/** The eleven families, for a list of where a species lives: [id, habitat]. */
export const habitatFamilies = () => Object.entries(BIOMES).filter(([, field]) => !field.family);
export const biomePools = Object.freeze(
  Object.fromEntries(
    Object.entries(BIOMES).map(([id, field]) => [
      id,
      Object.freeze(field.pool.map(([name]) => name)),
    ]),
  ),
);
function trainer(id, name, payout, team, fields = {}) {
  return { id, name, payout, team, ...fields };
}
export const GYMS = [
  trainer(
    'gym-pewter',
    'Brock',
    480,
    [
      ['Geodude', 6],
      ['Onix', 8],
    ],
    {
      city: 'Pewter',
      type: 'rock',
      badge: 'Boulder Badge',
      hint: copy('content.hintPewter'),
    },
  ),
  trainer(
    'gym-cerulean',
    'Misty',
    620,
    [
      ['Staryu', 10],
      ['Starmie', 12],
    ],
    {
      city: 'Cerulean',
      type: 'water',
      badge: 'Cascade Badge',
      hint: copy('content.hintCerulean'),
    },
  ),
  trainer('gym-vermilion', 'Lt. Surge', 750, [['Raichu', 15]], {
    city: 'Vermilion',
    type: 'electric',
    badge: 'Thunder Badge',
    hint: copy('content.hintVermilion'),
  }),
  trainer(
    'gym-celadon',
    'Erika',
    900,
    [
      ['Tangela', 16],
      ['Weepinbell', 17],
      ['Gloom', 18],
    ],
    {
      city: 'Celadon',
      type: 'grass',
      badge: 'Rainbow Badge',
      hint: copy('content.hintCeladon'),
    },
  ),
  trainer(
    'gym-fuchsia',
    'Koga',
    1050,
    [
      ['Venonat', 19],
      ['Venonat', 20],
      ['Venomoth', 21],
    ],
    {
      city: 'Fuchsia',
      type: 'poison',
      badge: 'Soul Badge',
      hint: copy('content.hintFuchsia'),
    },
  ),
  trainer(
    'gym-saffron',
    'Sabrina',
    1200,
    [
      ['Abra', 21],
      ['Kadabra', 22],
      ['Alakazam', 23],
    ],
    {
      city: 'Saffron',
      type: 'psychic',
      badge: 'Marsh Badge',
      hint: copy('content.hintSaffron'),
    },
  ),
  trainer(
    'gym-cinnabar',
    'Blaine',
    1350,
    [
      ['Ninetales', 23],
      ['Rapidash', 24],
      ['Arcanine', 25],
    ],
    {
      city: 'Cinnabar',
      type: 'fire',
      badge: 'Volcano Badge',
      hint: copy('content.hintCinnabar'),
    },
  ),
  trainer(
    'gym-viridian',
    'Giovanni',
    1600,
    [
      ['Dugtrio', 25],
      ['Persian', 26],
      ['Nidoqueen', 26],
      ['Nidoking', 27],
      ['Rhydon', 28],
    ],
    {
      city: 'Viridian',
      type: 'ground',
      badge: 'Earth Badge',
      hint: copy('content.hintViridian'),
    },
  ),
];
export const LEAGUE = [
  trainer('league-lorelei', 'Lorelei', 1200, [
    ['Dewgong', 28],
    ['Cloyster', 28],
    ['Slowbro', 29],
    ['Jynx', 29],
    ['Lapras', 30],
  ]),
  trainer('league-bruno', 'Bruno', 1250, [
    ['Onix', 29],
    ['Hitmonchan', 29],
    ['Hitmonlee', 30],
    ['Onix', 30],
    ['Machamp', 31],
  ]),
  trainer('league-agatha', 'Agatha', 1300, [
    ['Gengar', 30],
    ['Golbat', 30],
    ['Haunter', 31],
    ['Arbok', 31],
    ['Gengar', 32],
  ]),
  trainer('league-lance', 'Lance', 1400, [
    ['Gyarados', 31],
    ['Dragonair', 32],
    ['Dragonair', 32],
    ['Aerodactyl', 33],
    ['Dragonite', 34],
  ]),
  trainer('league-champion', 'Champion Blue', 2400, [
    ['Sandslash', 32],
    ['Alakazam', 33],
    ['Exeggutor', 33],
    ['Cloyster', 34],
    ['Ninetales', 34],
    ['Jolteon', 35],
  ]),
];
export const TRAINERS = Object.fromEntries(
  [
    ...GYMS,
    ...LEAGUE,
    ...HIDEOUT_TRAINERS,
    trainer('blue', 'Blue', 200, [['Eevee', 5]], { flag: 'blue' }),
    trainer(
      'blue-route22',
      'Blue',
      320,
      [
        ['Spearow', 7],
        ['Eevee', 8],
      ],
      { flag: 'blueRoute22' },
    ),
    trainer(
      'jessie',
      'Jessie & James',
      700,
      [
        ['Ekans', 14],
        ['Koffing', 14],
        ['Meowth', 15],
      ],
      { flag: 'jessie' },
    ),
    trainer(towerRival, 'Blue', 1625, towerRivalTeam(), {flag:'towerRival',role:'blue'}),
    trainer('tower-rockets', 'Rocket', 810, [['Meowth', 27], ['Arbok', 27], ['Weezing', 27]], {
      flag: 'towerRockets', role: 'jessie',
    }),
    trainer(
      'trainer-bugcatcher',
      'Bug Catcher Fern',
      200,
      [
        ['Caterpie', 5],
        ['Metapod', 6],
      ],
      { flag: 'bugcatcher' },
    ),
    trainer(
      'trainer-hiker',
      'Hiker Flint',
      380,
      [
        ['Geodude', 10],
        ['Machop', 11],
      ],
      { flag: 'hiker' },
    ),
    trainer(
      'trainer-swimmer',
      'Swimmer Bay',
      420,
      [
        ['Poliwag', 13],
        ['Staryu', 14],
      ],
      { flag: 'swimmer' },
    ),
  ].map((t) => [t.id, t]),
);
export const BADGES = GYMS.map((gym) => gym.badge);
/** The place ID of a gym's building, as the atlas labels it and src/locales/names lists it. */
export const gymPlace = (gym) => `${gym.city} Gym`;
// Interaction IDs name the shrine; the lowercase species flag records its outcome for the expedition map.
const sites = [
  ['Articuno', 30, 'island', 'Soul Badge', copy('content.introArticuno')],
  ['Zapdos', 30, 'power', 'Soul Badge', copy('content.introZapdos')],
  ['Moltres', 30, 'plateau', 'Soul Badge', copy('content.introMoltres')],
  ['Mewtwo', 45, 'cave', 'champion', copy('content.introMewtwo')],
  [
    'Mew',
    35,
    'meadow',
    'champion',
    copy('content.introMew'),
  ],
];
export const LEGENDARIES = Object.freeze(
  Object.fromEntries(
    sites.map(([species, level, biome, requires, intro]) => {
      const id = `legendary-${species.toLowerCase()}`;
      return [
        id,
        Object.freeze({ id, flag: species.toLowerCase(), species, level, biome, requires, intro }),
      ];
    }),
  ),
);
export const LEGEND_BY_SPECIES = Object.freeze(
  Object.fromEntries(Object.values(LEGENDARIES).map((site) => [site.species, site])),
);
export const legendaryUnlocked = (state, site) =>
  site.requires === 'champion' ? state.flags.champion : state.badges.includes(site.requires);
export const SHOP = {
  balls: { name: 'Sloppy Ball', price: 100 },
  potions: { name: 'Potion', price: 80 },
};
// How Blue raised Eevee depends on the optional rivalry. His roster keeps three elements.
// Trainers who are not part of the story: a gym's own trainers, the people of the trails. The
// places that have them name them when the game starts; beating one is kept in `state.beaten`.
const CHALLENGERS = {};
export const TRAINER_ID = /^[a-z0-9][a-z0-9:_-]{1,63}$/;
/** Adds an ordinary trainer: { id, name, team: [[species, level], …], payout, role, gift }.
 * `role` is the model that stands opposite in the fight. `gift` is { species, level }: a SloppyMon
 * handed over once, when that trainer is first beaten. Naming the same id again replaces the
 * entry. */
export function registerTrainer({ id, name, team, payout, role, gift } = {}) {
  if (typeof id !== 'string' || !TRAINER_ID.test(id)) throw new Error(`Bad trainer id "${id}"`);
  if (Object.hasOwn(TRAINERS, id)) throw new Error(`"${id}" is a trainer of the story`);
  if (!Array.isArray(team) || !team.length || team.length > 6)
    throw new Error(`${id} needs a team of one to six`);
  for (const [species, level] of team) {
    if (!Object.hasOwn(SPECIES, species)) throw new Error(`${id} has an unknown ${species}`);
    if (!Number.isInteger(level) || level < 2 || level > 70)
      throw new Error(`${id}: ${species} at level ${level}`);
  }
  if (gift != null) {
    if (!Object.hasOwn(SPECIES, gift.species)) throw new Error(`${id} gives an unknown SloppyMon`);
    if (!Number.isInteger(gift.level) || gift.level < 2 || gift.level > 70)
      throw new Error(`${id} gives ${gift.species} at level ${gift.level}`);
  }
  const top = Math.max(...team.map(([, level]) => level));
  CHALLENGERS[id] = {
    id,
    name: String(name || 'Trainer'),
    payout: Number.isInteger(payout) && payout >= 0 ? payout : top * 24,
    team: team.map(([species, level]) => [species, level]),
    role: role || null,
    gift: gift ? { species: gift.species, level: gift.level } : null,
    challenger: true,
  };
  return CHALLENGERS[id];
}
// Available even to an offline save reader before any floor is instantiated.
for (const t of towerTrainers) registerTrainer(t);
export const isChallenger = (id) => Object.hasOwn(CHALLENGERS, id);
export function trainerFor(id, flags = {}) {
  if (Object.hasOwn(CHALLENGERS, id)) return CHALLENGERS[id];
  if (!Object.hasOwn(TRAINERS, id)) return null;
  const t = TRAINERS[id];
  if (id === towerRival) return { ...t, team:towerRivalTeam(flags) };
  if (flags.pallet && id === 'blue') return { ...t, payout: 175 };
  if (flags.pallet && id === 'blue-route22') return { ...t, team: [['Spearow', 9], ['Eevee', 8]] };
  if (id !== 'league-champion') return t;
  // On a Yellow start the lab loss alone decides Vaporeon. Preserve old Champion battles.
  const wins = flags.pallet && !flags.blue ? 0 : Number(!!flags.blue) + Number(!!flags.blueRoute22);
  const lastThree =
    wins === 2
      ? [
          ['Cloyster', 34],
          ['Ninetales', 34],
          ['Jolteon', 35],
        ]
      : wins === 1
        ? [
            ['Cloyster', 34],
            ['Magneton', 34],
            ['Flareon', 35],
          ]
        : [
            ['Magneton', 34],
            ['Ninetales', 34],
            ['Vaporeon', 35],
          ];
  return { ...t, team: [...t.team.slice(0, 3), ...lastThree] };
}
