// Original signs for the Kanto field atlas. All shapes are local, inline artwork.
import {
  SPECIES_KEYS,
  TYPE_KEYS,
  speciesName as speciesLabel,
  term,
  typeName,
} from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';
import { ballDrawing } from '../art/ball-look.js';
const ballMarkArt = ballDrawing(12, 12, 9.2, 8.4),
  partyMarkArt = ballDrawing(8.4, 13.8, 6.1, 5.3);
export const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const clamp = (n, lo, hi) =>
  Math.min(hi, Math.max(lo, Number.isFinite(Number(n)) ? Number(n) : lo));
export const num = (n, fallback = 0) => (Number.isFinite(Number(n)) ? Number(n) : fallback);
export const asName = (value) => {
  if (value == null) return '';
  if (typeof value === 'object')
    return asName(value.name ?? value.title ?? value.text ?? value.species ?? value.id ?? '');
  return String(value)
    .replace(/_/g, ' ')
    .replace(/(^|\s)([a-z])/g, (_, space, char) => space + char.toUpperCase());
};
export const slug = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/♀/g, 'f')
    .replace(/♂/g, 'm')
    .replace(/[^a-z0-9]/g, '');
const marks = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  back: '<path d="m13 5-7 7 7 7m-7-7h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  plus: '<path d="M12 4v16m-8-8h16"/>',
  compass:
    '<circle cx="12" cy="12" r="9.3"/><path d="m15.7 8.3-2.3 5.1-5.1 2.3 2.3-5.1 5.1-2.3Z"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
  map: '<path d="m2.7 5.7 6-2.3 6.6 2.6 6-2.3v14.6l-6 2.3L8.7 18l-6 2.3V5.7ZM8.7 3.7v14.1m6.6-11.6v14"/>',
  // two balls, one behind the other: the one in front has its stripes and its plate
  party: `<circle cx="8.4" cy="13.8" r="6.1"/><path d="M10.3 6.2a6.1 6.1 0 1 1 6.2 9.1"/><path d="${partyMarkArt.stripes}" fill="currentColor" stroke="none"/><rect ${partyMarkArt.edge} fill="currentColor" stroke="none"/><rect ${partyMarkArt.ground} fill="var(--mist)" stroke="none"/>`,
  journal:
    '<path d="M5 4.6A1.8 1.8 0 0 1 6.8 3h12.1v17.1H7c-1.3 0-2-.7-2-1.9V4.6Zm0 13.2c.1-.9.8-1.6 2-1.6h11.7M9 3.5v12.7m3-9h4m-4 3h3"/>',
  guide:
    '<path d="M2.8 5.1C6 4.1 9.5 5 12 7.4c2.5-2.4 6-3.3 9.2-2.3v13c-3.4-.9-6.1-.5-9.2 2-3.1-2.5-5.8-2.9-9.2-2V5.1Zm9.2 2.5v12m-6.8-11 3.6 1.5m6.4-.2 3.6-1.3"/>',
  volume:
    '<path d="M3 9h3.5L12 4.5v15l-5.5-4.6H3V9Zm12.1-.9a5.1 5.1 0 0 1 0 7.8m2.7-10.8a9.2 9.2 0 0 1 0 13.8"/>',
  mute: '<path d="M3 9h3.5L12 4.5v15l-5.5-4.6H3V9Zm12.7.1 5.2 5.8m0-5.8-5.2 5.8"/>',
  camera:
    '<path d="M4.1 7.1h3.6L9.2 4h5.7l1.4 3.1h3.6a1.8 1.8 0 0 1 1.8 1.8v9.3c0 1-.8 1.8-1.8 1.8H4.1c-1 0-1.8-.8-1.8-1.8V8.9c0-1 .8-1.8 1.8-1.8Z"/><circle cx="12" cy="13.4" r="3.6"/>',
  badge:
    '<path d="m12 2.4 3.1 2.2 3.8.4.6 3.6 2 3.4-2 3.2-.6 3.8-3.7.4-3.2 2.2-3.2-2.2-3.7-.4-.6-3.8-2-3.2 2-3.4.6-3.6 3.8-.4L12 2.4Z"/><path d="m8.4 12.2 2.4 2.4 4.7-5"/>',
  flag: '<path d="M5.5 21V4c4-3 7.2 2.6 13.2-.5v9.2c-5.4 3-9.3-2.8-13.2.4"/>',
  // the shell in its outline, the four stripes in the ink, and the plate in the second-lightest
  // shade with its number; a sheet that shows the mark small hides `.pk-ball-no`
  ball: `<circle cx="12" cy="12" r="9.2"/><path d="${ballMarkArt.stripes}" fill="currentColor" stroke="none"/><rect ${ballMarkArt.edge} fill="currentColor" stroke="none"/><rect ${ballMarkArt.ground} fill="var(--mist)" stroke="none"/><path class="pk-ball-no" d="${ballMarkArt.number}" fill="currentColor" stroke="none"/>`,
  potion:
    '<path d="M9 3h6v4l3.6 3v8.1a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-8.1L9 7V3Zm-.6 0h7.2M6 12h12m-7.9 4.1H14m-2-1.8v3.6"/>',
  swap: '<path d="M3 7h16m-4.2-4L19 7l-4.2 4M21 17H5m4.2 4L5 17l4.2-4"/>',
  run: '<circle cx="15.4" cy="4.9" r="1.9"/><path d="m5.2 10 4.4-2.4 4.3 2.1 1.8 3.5 3.6.6m-6.8-3-3 4.6 4.3 2.3 1.9 3M9.3 15l-2.1 3.6-4.6 1.3"/>',
  bag: '<path d="M8.2 7V5.4A2.4 2.4 0 0 1 10.6 3h2.8a2.4 2.4 0 0 1 2.4 2.4V7m-9 .1h10.4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6.8a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2Zm-1.6 6.6h13.6m-10.7 3.6h3"/>',
  box: '<path d="M3.2 6.3 12 2.9l8.8 3.4v11.2L12 21l-8.8-3.5V6.3Zm0 0L12 10l8.8-3.7M12 10v10.6M7.7 4.5l8.9 3.6"/>',
  key: '<rect x="2" y="5.5" width="20" height="13" rx="2.3"/><path d="M5.5 9.2h.3m3.7 0h.3m3.7 0h.3m3.7 0h.3m-12.3 3.2h.3m3.7 0h.3m3.7 0h.3m3.7 0h.3m-9.7 3h7"/>',
  settings:
    '<path d="M4 7h7m4 0h5M4 17h3m4 0h9"/><circle cx="13" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  trail:
    '<path d="M4 20c1.5-3 8-3.1 8.2-5.1.3-2-6.1-2-5.8-4.5.3-1.9 3.5-1.7 5.8-3m2.4.3 3.1-4.5 3 4.5h-6.1Z"/>',
  mountain: '<path d="m2 19 8.6-14 6.1 9.9 1.7-2.8 3.6 6.9H2Zm5.8-9.4 2.8 2.8 2.2-2.8"/>',
  grass: '<path d="M5 18c-1.7-6.9 1.3-12.6 14.8-14.6-1.5 10.9-6.2 16.1-14.8 14.6Zm-2 3L15.4 8.2"/>',
  electric: '<path d="m14.4 1.9-11 12.3h7.1l-1.1 7.9 11.1-13.4h-7.2l1.1-6.8Z"/>',
  water:
    '<path d="M12 2.2C10 6.8 4.7 10.4 4.7 14.8a7.3 7.3 0 0 0 14.6 0C19.3 10.4 14 6.8 12 2.2Z"/><path d="M8.3 14.3c-.4 2 1.1 3.9 3.1 4.3"/>',
  fire: '<path d="M13.3 2.2c1.6 5.3-3.9 6-2.3 10.3 2-.9 3.4-2.6 3.8-4.7 3.3 2.9 5 5.1 4.6 8.2-.4 3.4-3.4 5.8-7.2 5.8-4.4 0-7.8-3-7.8-7.1 0-3.6 2.1-6 3.1-7.2-.4 2.3.2 3.2 1 3.8-.8-4.6 3.8-5.2 4.8-9.1Z"/>',
  ice: '<path d="M12 2v20M3.4 7l17.2 10M3.4 17 20.6 7M9.3 4.3 12 7l2.7-2.7M9.3 19.7 12 17l2.7 2.7M4 10.3l3.7-.9-.9-3.7m10.4 12.6-.9-3.7 3.7-.9m-13.2 4.6.9-3.7-3.7-.9m16-3.4-3.7-.9.9-3.7"/>',
  psychic:
    '<path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.6"/>',
  poison:
    '<path d="M6 15.1C4.2 14 3.6 12.4 3.6 10.3a8.4 7 0 0 1 16.8 0c0 2.1-.6 3.7-2.4 4.8l-.9 1v3.1H7v-3.1l-1-1Z"/><circle cx="9" cy="10.8" r="1.1"/><circle cx="15" cy="10.8" r="1.1"/><path d="M10 16.5v2.4m4-2.4v2.4"/>',
  bug: '<path d="m8 4 2 2.3m6-2.3-2 2.3M6 10H3.5m2.4 4.1H3m4.3 3.3-2.5 2m13.2-9.4h2.5m-2.4 4.1H21m-4.3 3.3 2.5 2"/><rect x="6.1" y="6.1" width="11.8" height="14.2" rx="5.9"/><path d="M6.5 10.5h11M12 11v9"/>',
  flying:
    '<path d="M3 19c4.7.4 8.2-1.4 10.1-4.4l-4 .1c4.5-.9 7.5-2.7 9.1-5.6l-4.6.7c3.4-2 5.5-4.4 6.6-7-7.6 2.7-14.8 5.5-14.7 13.3L3 19Z"/>',
  ground: '<path d="m2 18 6-7 5 7H2Zm9-4 4.1-9 7 13H15m-7.7 3h13"/>',
  rock: '<path d="m2.6 15 3.1-8 7.7-3.8 6.4 3.4 1.6 9.6-6.1 4.1-12.7-2.4V15Zm3.1-8 6.5 3.6 7.6-4m-7.6 4 3.1 9.7"/>',
  fighting:
    '<path d="M5 12V8.2c0-2 2.8-2.4 3.2-.7V6.2c0-2.4 3.2-2.4 3.3-.6 0-2.4 3.2-2.4 3.3-.1 0-1.7 3.2-1.7 3.2.4v6l.8-1.7c1-1.8 3.4-.5 2.4 1.4l-3 6.2-2.1 2.5H8.8L5 14.9V12Z"/>',
  ghost:
    '<path d="M4.4 20v-8.7a7.6 7.6 0 0 1 15.2 0v8.6l-3.8-2.2-3.8 2.2-3.7-2.2L4.4 20Z"/><path d="M9 10.7v1.5m6-1.5v1.5"/>',
  dragon:
    '<path d="m3.4 16.3 4.5-4.7L6.5 8.3l5 .2L18 3l-.8 6.1 3.5 2.4-3.9 3.3-3.8-.4-2.6 4.2-5.4 1.8 1-3.5-2.6-.6Z"/><path d="M14.3 10h.3"/>',
  normal:
    '<path d="M8.7 11.7c1.8-2.4 4.8-2.4 6.6 0 2.3 2.4 4.6 4.6 3.1 6.4-1.6 2-4.4-.3-6.4-.3s-4.7 2.3-6.4.3c-1.5-1.8.8-4 3.1-6.4Z"/><ellipse cx="5.2" cy="9.1" rx="1.3" ry="2" transform="rotate(-22 5.2 9.1)"/><ellipse cx="9.4" cy="5.9" rx="1.3" ry="2"/><ellipse cx="14.6" cy="5.9" rx="1.3" ry="2"/><ellipse cx="18.8" cy="9.1" rx="1.3" ry="2" transform="rotate(22 18.8 9.1)"/>',
  star: '<path d="m12 2 2.2 7.4 7.3 2.6-7.3 2.3L12 22l-2.4-7.7L2 12l7.6-2.6L12 2Z"/>',
  lock: '<rect x="5.5" y="10" width="13" height="10.5" rx="2"/><path d="M8.5 9.8v-3a3.5 3.5 0 0 1 7 0v3m-3.5 4.4v2"/>',
  speech:
    '<path d="M20.5 14c0 1.3-.9 2.2-2.2 2.2H10l-5.5 4v-4H4.2A2.2 2.2 0 0 1 2 14V6.4c0-1.3.9-2.3 2.2-2.3h14.1c1.3 0 2.2 1 2.2 2.3V14Z"/><path d="M6.4 9.9h.1m4.2 0h.1m4.2 0h.1"/>',
  move: '<path d="M12 2v20M2 12h20M8.5 5.5 12 2l3.5 3.5m-7 13L12 22l3.5-3.5m3-10L22 12l-3.5 3.5m-13-7L2 12l3.5 3.5"/>',
  shutter:
    '<circle cx="12" cy="12" r="9.5"/><path d="m15.6 3.5-4.7 8.2m10.5-.9H12m3.4 10.2-4.7-8.1m-8.2 0h9.3m-7.1-7L10 14m7.9 4.8L13 10.6"/>',
};
export function icon(key, extra = '') {
  return `<svg class="fu-icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${marks[key] || marks.star}</svg>`;
}
export function parkMark() {
  return `<svg class="fu-parkmark" viewBox="0 0 44 48" fill="none" aria-hidden="true"><path d="M3 8 22 2l19 6v19.8c0 7.1-7.6 13.2-19 18.1C10.6 41 3 34.9 3 27.8V8Z" stroke="currentColor" stroke-width="1.8"/><path d="m6.3 28.4 8.1-11.9 5.2 6.7 5.2-8.5 12.1 16.9M8.4 32h8.1m10.2 0h7.6m-17.6 4.1 3.7-5.6h-3.1l5.9-7.8-1.1 5.5h3.2L18.1 39" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="29.8" cy="10.8" r="1.7" fill="currentColor"/></svg>`;
}
export const COLORS = {
  normal: '#7d775f',
  electric: '#a87912',
  grass: '#427342',
  water: '#357486',
  fire: '#b25739',
  ice: '#41848b',
  psychic: '#96597e',
  poison: '#825488',
  bug: '#667b3b',
  flying: '#676f94',
  ground: '#856841',
  rock: '#7d705c',
  fighting: '#9f593d',
  ghost: '#686086',
  dragon: '#60598f',
  fairy: '#a56078',
  steel: '#586c70',
  dark: '#61585f',
};
const families = {
  electric: 'pikachu raichu magnemite magneton voltorb electrode electabuzz jolteon zapdos',
  grass:
    'bulbasaur ivysaur venusaur oddish gloom vileplume bellsprout weepinbell victreebel exeggcute exeggutor tangela',
  water:
    'squirtle wartortle blastoise psyduck golduck poliwag poliwhirl poliwrath tentacool tentacruel slowpoke slowbro seel dewgong shellder cloyster krabby kingler horsea seadra goldeen seaking staryu starmie magikarp gyarados lapras vaporeon omanyte omastar kabuto kabutops',
  fire: 'charmander charmeleon charizard vulpix ninetales growlithe arcanine ponyta rapidash magmar flareon moltres',
  bug: 'caterpie metapod butterfree weedle kakuna beedrill paras parasect venonat venomoth pinsir scyther',
  flying: 'pidgey pidgeotto pidgeot spearow fearow zubat golbat farfetchd doduo dodrio aerodactyl',
  poison:
    'ekans arbok nidoran nidoranf nidoranm nidorina nidorino nidoqueen nidoking grimer muk koffing weezing',
  ground: 'sandshrew sandslash diglett dugtrio cubone marowak rhyhorn rhydon',
  rock: 'geodude graveler golem onix',
  fighting: 'mankey primeape machop machoke machamp hitmonlee hitmonchan',
  psychic: 'abra kadabra alakazam drowzee hypno mrmime jynx mewtwo mew',
  ghost: 'gastly haunter gengar',
  ice: 'articuno',
  dragon: 'dratini dragonair dragonite',
  normal:
    'rattata raticate clefairy clefable jigglypuff wigglytuff meowth persian lickitung chansey kangaskhan tauros ditto eevee porygon snorlax',
};
const fieldTypes = Object.fromEntries(
  Object.entries(families).flatMap(([t, names]) => names.split(' ').map((n) => [n, t])),
);
/** The species ID of a monster (or of a name): what saves, models and rules know it by. */
export function speciesOf(m) {
  return asName(typeof m === 'string' ? m : (m?.species ?? m?.name ?? 'Partner'));
}
/** What the player reads for that monster: its name from the names catalog. */
export function speciesName(m) {
  const id = speciesOf(m);
  // 'Partner' stands for a monster with no species: an ID in speciesOf, a word on the screen.
  return Object.hasOwn(SPECIES_KEYS, id) ? speciesLabel(id) : id === 'Partner' ? copy('marks.partner') : id;
}
export function typeOf(m) {
  const raw = m?.types?.[0] ?? (Array.isArray(m?.type) ? m.type[0] : m?.type);
  return slug(raw || fieldTypes[slug(speciesOf(m))] || 'normal');
}
export const typeIcon = (t) =>
  marks[t] ? t : t === 'fairy' ? 'star' : t === 'steel' ? 'rock' : 'normal';
// A geometric fallback is immediately available. The optional local specimen
// renderer upgrades it to a portrait generated from the original 3D actor.
export function partnerArt(m) {
  return `<span class="model-portrait" data-model="${esc(speciesOf(m))}" aria-hidden="true">${fallbackArt(m)}</span>`;
}
function fallbackArt(m) {
  const n = slug(speciesOf(m)),
    t = typeOf(m);
  if (n === 'pikachu')
    return `<svg class="fu-partner-art" viewBox="0 0 64 64" aria-hidden="true"><path d="M7 8c7 1 16 9 18 17a25 25 0 0 1 14-1c1-8 8-18 15-22 3 11 .2 22-7 29 4 4 6 9 5 13 4 3 1 7-4 9-4 5-11 7-18 6-8 0-15-3-18-9-5-2-6-5-3-8-.4-4 2-10 5-13C9 23 6 15 7 8Z" fill="#f9cf57" stroke="#423c30" stroke-width="2" stroke-linejoin="round"/><path d="M7.6 8.6c4.5 1.5 8.1 4 11.7 8.1l-7.1 5.1C9.9 18 8.1 12.8 7.6 8.6ZM53.6 3q2.1 7.4-.5 15.2l-8-.9C47.9 10.8 51 6.1 53.6 3Z" fill="#403c35"/><ellipse cx="22" cy="37.8" rx="2.7" ry="3.5" fill="#39372d"/><ellipse cx="41.2" cy="36.8" rx="2.8" ry="3.6" fill="#39372d"/><g fill="#fff5d8"><circle cx="22.7" cy="36.7" r=".9"/><circle cx="42" cy="35.7" r="1"/></g><ellipse cx="15.5" cy="44.7" rx="4.1" ry="3" fill="#d67b52"/><ellipse cx="47.3" cy="43.4" rx="4.1" ry="3.1" fill="#d67b52"/><path d="m29.5 41.4 4.2-.3-1.9 2Z" fill="#423c30"/><path d="M26.4 45.5q3.3 2.9 5.3-.4 2.4 2.7 5.1-.6" fill="none" stroke="#423c30" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  return `<span class="fu-partner-emblem" style="--element:${COLORS[t] || COLORS.normal}">${icon(typeIcon(t))}</span>`;
}
/** The least of a health bar that is drawn while any health is left, in percent of its track. */
export const MIN_FILL = 8;
export function hpBar(m, showText = true) {
  const max = Math.max(1, num(m?.maxHp ?? m?.maxHP ?? m?.hp, 1)),
    hp = clamp(m?.hp ?? max, 0, max),
    percent = (hp / max) * 100;
  return `<div class="fu-hpline"><small>${copy('marks.hp')}</small><span class="fu-hp" role="meter" aria-label="${copy('marks.health')}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${hp}"><i style="width:${(hp > 0 ? Math.max(percent, MIN_FILL) : 0).toFixed(1)}%;--hp-color:${percent <= 20 ? '#d87560' : percent <= 50 ? '#deac4e' : '#76bb83'}"></i></span>${showText ? `<span class="fu-hp-numbers">${hp}<em> / ${max}</em></span>` : ''}</div>`;
}
export function typeBadge(type) {
  const t = slug(type || 'normal');
  return `<span class="fu-type" data-tip="kw:type.${esc(t)}" style="--element:${COLORS[t] || COLORS.normal}">${icon(typeIcon(t))}${esc(Object.hasOwn(TYPE_KEYS, t) ? typeName(t) : asName(t))}</span>`;
}
export function dexEntries(state = {}) {
  const entries = new Map();
  const d = state.dex ?? {};
  function register(name, value) {
    if (!value) return;
    const display = asName(value?.species ?? value?.name ?? name);
    if (!display) return;
    entries.set(slug(display), {
      name: display,
      owned: !!(
        value?.caught ||
        value?.owned ||
        value?.captured ||
        value === 'caught' ||
        value === 'owned'
      ),
      notes: typeof value?.notes === 'string' ? value.notes : '',
      type: typeOf({ species: display, type: value?.type, types: value?.types }),
    });
  }
  if (Array.isArray(d.seen) || Array.isArray(d.caught)) {
    for (const name of d.seen || []) register(name, true);
    for (const name of d.caught || []) register(name, { caught: true });
  } else if (Array.isArray(d)) d.forEach((v) => register(typeof v === 'string' ? v : v?.name, v));
  else if (d instanceof Set) d.forEach((v) => register(v, true));
  else Object.entries(d).forEach(([k, v]) => register(k, v));
  for (const m of [...(state.party || []), ...(state.box || [])]) {
    const n = speciesOf(m),
      k = slug(n),
      o = entries.get(k);
    entries.set(k, { ...o, name: n, owned: true, type: typeOf(m) });
  }
  return [...entries.values()].sort((a, b) => a.name.localeCompare(b.name));
}
export function visitedSet(state = {}, info = {}) {
  const value = info.visited ?? state.visited ?? [];
  if (value instanceof Set || Array.isArray(value))
    return new Set([...value].map((t) => String(t?.id ?? t)));
  return new Set(Object.keys(value || {}).filter((k) => value[k]));
}
export function objectiveOf(info = {}, state = {}) {
  const value = info.objective ?? state.objective ?? '';
  if (Array.isArray(value)) return value.filter(Boolean).join(' · ');
  if (value && typeof value === 'object')
    return [value.title, value.text ?? value.description ?? value.detail ?? value.body]
      .filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i)
      .join(' — ');
  return value ? String(value) : copy('marks.defaultObjective');
}
export const credits = (n) => `${term('currency')}${Math.max(0, Math.floor(num(n))).toLocaleString('en-US')}`;
export function action(op, label, mark, options = {}) {
  const { value, cls = '', title, disabled = false, pressed, extra = '' } = options;
  return `<button type="button" class="${cls}" data-fu="${esc(op)}"${value !== undefined ? ` data-val="${esc(value)}"` : ''}${title ? ` title="${esc(title)}" aria-label="${esc(title)}"` : ''}${pressed !== undefined ? ` aria-pressed="${!!pressed}"` : ''}${disabled ? ' disabled' : ''}${extra ? ` ${extra}` : ''}>${mark ? icon(mark) : ''}${label}</button>`;
}
export const smallCap = (text) => `<span class="fu-cap">${esc(text)}</span>`;
