// What each share image (docs/SEO.md) shows, as plain data: tools/og.js draws it in a browser
// from the game's own models, and its fingerprint is made of this data, the model and the card
// design. The pages name the finished picture through src/site/share-images.json.
import { speciesName, typeName } from '../locales/names/index.js';
import { copy } from '../locales/site/index.js';
import { ORIGIN, byId, dex, types } from './facts.js';

const host = ORIGIN.replace(/^https?:\/\//, '');
const statLabels = () => [copy('card.statHp'), copy('card.statAttack'), copy('card.statDefense'), copy('card.statSpecial'), copy('card.statSpeed')];
/** The little plate every card carries of the SloppyMon in its window. */
const plate = (mon) => ({
  species: mon.id, // the model; an ID, never shown
  number: copy('card.numbered', { number: mon.nnn }),
  name: speciesName(mon.id),
  types: mon.types.map(typeName),
  stats: mon.base.map((value, i) => ({ label: statLabels()[i], value })),
});
/** The Sloppydex card of one SloppyMon. */
export const monCard = (mon) => ({
  kind: 'mon',
  ...plate(mon),
  category: copy('card.kind', { category: mon.category }),
  entry: mon.entry,
  address: `${host}${mon.path}`,
  free: copy('card.play'),
});
/** A card for a page that is not about one SloppyMon: its title and line beside one of them. */
export const pageCard = (mon, title, line, path) => ({
  kind: 'page',
  ...plate(mon),
  title,
  line,
  boasts: [copy('card.boastCatch'), copy('card.boastGyms'), copy('card.boastInstall')],
  address: `${host}${path === '/' ? '' : path}`,
  free: copy('card.free'),
});
/**
 * The home page shows one of these, a different one after each change to the game (the build
 * picks by the bytes of app.js). Social crawlers keep a picture for days, so a draw per visit
 * would only ever show the first one; see docs/SEO.md.
 */
export const HOME_ROTATION = [
  'Pikachu', 'Bulbasaur', 'Charmander', 'Squirtle', 'Charizard', 'Blastoise', 'Venusaur', 'Eevee',
  'Snorlax', 'Gengar', 'Psyduck', 'Jigglypuff', 'Meowth', 'Mankey', 'Magikarp', 'Gyarados',
  'Slowpoke', 'Cubone', 'Lapras', 'Dragonite', 'Arcanine', 'Geodude', 'Mewtwo', 'Mew',
];
export const homeCard = (id) => pageCard(byId[id], copy('card.homeTitle'), copy('card.homeLine'), '/');
/** The strongest of a type that has it first; of a type nobody has first, the strongest that has it. */
export const faceOfType = (type) => {
  const strongest = (list) => [...list].sort((a, b) => b.total - a.total || a.number - b.number)[0];
  return strongest(dex.filter((mon) => mon.types[0] === type)) ?? strongest(dex.filter((mon) => mon.types.includes(type)));
};
/** Who stands on the card of each page that is not about one SloppyMon. */
export const PAGE_FACES = { dex: 'Ditto', types: 'Eevee', moves: 'Machop', guide: 'Psyduck', gyms: 'Onix', towns: 'Pidgey', about: 'Slowpoke' };
export const typeCount = (type) => dex.filter((mon) => mon.types.includes(type)).length;
/** Every card there is: key → what it shows. The key is also the stem of its file name. */
export function allCards() {
  const cards = {};
  for (const mon of dex) cards[`mon-${mon.nnn}`] = monCard(mon);
  for (const id of HOME_ROTATION) cards[`home-${byId[id].nnn}`] = homeCard(id);
  const page = (key, title, line, path) => (cards[`page-${key}`] = pageCard(byId[PAGE_FACES[key]], title, line, path));
  page('dex', copy('dex.indexCardTitle'), copy('dex.indexCardLine'), '/dex');
  page('types', copy('types.indexCardTitle'), copy('types.indexCardLine'), '/types');
  page('moves', copy('moves.cardTitle'), copy('moves.cardLine'), '/moves');
  page('guide', copy('guide.cardTitle'), copy('guide.cardLine'), '/guide');
  page('gyms', copy('gyms.cardTitle'), copy('gyms.cardLine'), '/gyms');
  page('towns', copy('towns.cardTitle'), copy('towns.cardLine'), '/towns');
  page('about', copy('about.cardTitle'), copy('about.cardLine'), '/about');
  for (const type of types)
    cards[`type-${type}`] = pageCard(
      faceOfType(type),
      copy('types.heading', { type: typeName(type) }),
      copy('types.cardLine', { count: typeCount(type) }),
      `/types/${type}`,
    );
  return cards;
}
