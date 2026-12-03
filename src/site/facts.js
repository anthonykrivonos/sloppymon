// What the public pages (docs/SEO.md) say about the game, read from the game's own data: the
// rules (src/core/content.js), the register (src/ui/register.js), the map (src/atlas.js) and
// the catalogs. IDs stay IDs here; a name is looked up when it is shown, so a page follows a
// rename. Nothing in the game imports this folder; it is not in the bundle.
import { BIOMES, GYMS, LEAGUE, LEGEND_BY_SPECIES, MOVES, SPECIES, gymPlace, habitatFamilies } from '../core/content.js';
import { register } from '../ui/register.js';
import { towns as atlasTowns, townLore } from '../atlas.js';

/** The address of the public site. Every canonical address, share image and sitemap line starts here. */
export const ORIGIN = 'https://sloppymon.com';
/** The five base stats, in the order the rules keep them. */
export const STAT_IDS = ['hp', 'attack', 'defense', 'special', 'speed'];
/** How a SloppyMon is come by other than in a field, by evolution or at a shrine. */
const SPECIAL = {
  Pikachu: 'partner',
  Bulbasaur: 'gift',
  Charmander: 'gift',
  Squirtle: 'gift',
  Snorlax: 'sleeper',
  Omanyte: 'fossil',
  Kabuto: 'fossil',
};
export const nnn = (number) => String(number).padStart(3, '0');

const moveIds = Object.keys(MOVES);
const evolvesFrom = Object.fromEntries(
  Object.values(SPECIES)
    .filter((s) => s.evolution)
    .map((s) => [s.evolution.species, s.name]),
);
function familyOf(id) {
  let first = id;
  while (evolvesFrom[first]) first = evolvesFrom[first];
  const line = [];
  for (let at = first; at; at = SPECIES[at].evolution?.species) line.push(at);
  return line;
}
/** Every move a species learns, in the order it learns them: [{ id, level }]. */
const learned = (species) =>
  species.learnset
    .flat()
    .map(({ name, level }) => ({ id: name, level }))
    .sort((a, b) => a.level - b.level || moveIds.indexOf(a.id) - moveIds.indexOf(b.id));
const habitatsOf = (id) =>
  habitatFamilies()
    .filter(([, field]) => field.pool.some(([name]) => name === id))
    .map(([biome, field]) => {
      const total = field.pool.reduce((sum, [, weight]) => sum + weight, 0),
        weight = field.pool.find(([name]) => name === id)[1];
      return { biome, place: field.name, min: field.min, max: field.max, share: Math.max(1, Math.round((weight / total) * 100)) };
    });

/** All 151, in register order: IDs and numbers only, no words. */
export const dex = register.map((row) => {
  const species = SPECIES[row.name],
    legend = LEGEND_BY_SPECIES[row.name];
  return {
    id: row.name,
    number: row.id,
    nnn: nnn(row.id),
    path: `/dex/${nnn(row.id)}`,
    types: species.types,
    base: species.base,
    total: species.base.reduce((a, b) => a + b, 0),
    kg: row.kg,
    height: row.height,
    get category() {
      return row.category;
    },
    get entry() {
      return row.description;
    },
    moves: learned(species),
    evolvesTo: species.evolution,
    evolvesFrom: evolvesFrom[row.name] ?? null,
    family: familyOf(row.name),
    habitats: habitatsOf(row.name),
    legend: legend ? { place: BIOMES[legend.biome].name, level: legend.level, requires: legend.requires } : null,
    special: SPECIAL[row.name] ?? null,
  };
});
export const byId = Object.fromEntries(dex.map((mon) => [mon.id, mon]));
export const types = [...new Set(dex.flatMap((mon) => mon.types))];
export const typePath = (type) => `/types/${type}`;

/** Every move some SloppyMon learns, with who learns it. The anchor is its place in the rules' list. */
export const moves = moveIds
  .map((id, i) => ({
    ...MOVES[id],
    id,
    anchor: `m${nnn(i + 1)}`,
    learners: dex.filter((mon) => mon.moves.some((m) => m.id === id)).map((mon) => mon.id),
  }))
  .filter((move) => move.learners.length);
export const moveById = Object.fromEntries(moves.map((move) => [move.id, move]));

export const gyms = GYMS.map((gym, i) => ({
  number: i + 1,
  anchor: `gym${i + 1}`,
  leader: gym.name,
  place: gymPlace(gym),
  town: atlasTowns.find((t) => t.id === gym.city.toLowerCase())?.id ?? null,
  type: gym.type,
  badge: gym.badge,
  hint: gym.hint,
  team: gym.team.map(([species, level]) => ({ species, level })),
}));
export const league = LEAGUE.map((member, i) => ({
  anchor: `league${i + 1}`,
  name: member.name,
  champion: i === LEAGUE.length - 1,
  team: member.team.map(([species, level]) => ({ species, level })),
}));
export const towns = atlasTowns.map((town) => ({
  id: town.id,
  anchor: town.id,
  name: town.name,
  subtitle: town.subtitle,
  lore: townLore[town.id],
  gym: gyms.find((gym) => gym.town === town.id) ?? null,
}));
/** The fields with wild SloppyMon, in the order the road reaches them. */
export const fields = habitatFamilies().map(([id, field]) => ({
  id,
  anchor: `field-${id}`,
  place: field.name,
  min: field.min,
  max: field.max,
  pool: field.pool.map(([species]) => species),
}));
