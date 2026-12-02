// Presentation identity is not a battle flag, dialogue key, display name or array offset.
// A recurring person keeps the same casting card. A posting is an individual, not an
// assertion that the cartridge supplied a different face for each use of a class sprite.
import { ticketFor } from './ledger.js';
import { roomMark } from './room-marks.js';
const fixed = {
  red: 'red',
  blue: 'blue',
  oak: 'oak',
  mom: 'mom',
  brock: 'brock',
  misty: 'misty',
  surge: 'surge',
  erika: 'erika',
  koga: 'koga',
  sabrina: 'sabrina',
  blaine: 'blaine',
  giovanni: 'giovanni',
  lorelei: 'lorelei',
  bruno: 'bruno',
  agatha: 'agatha',
  lance: 'lance',
  jessie: 'jessie',
  james: 'james',
  fuji: 'fuji',
  bill: 'bill',
  daisy: 'daisy',
  melanie: 'melanie',
  copycat: 'copycat',
  warden: 'warden',
  captain: 'captain',
};
export const storyCard = (who) => {
  if (!Object.hasOwn(fixed, who)) throw Error(`Unknown story cast: ${who}`);
  return { id: 'person:' + who, role: fixed[who], locked: true };
};
const leaders = {
  'gym-pewter': 'brock',
  'gym-cerulean': 'misty',
  'gym-vermilion': 'surge',
  'gym-celadon': 'erika',
  'gym-fuchsia': 'koga',
  'gym-saffron': 'sabrina',
  'gym-cinnabar': 'blaine',
  'gym-viridian': 'giovanni',
  'league-lorelei': 'lorelei',
  'league-bruno': 'bruno',
  'league-agatha': 'agatha',
  'league-lance': 'lance',
  'league-champion': 'blue',
};
const recurring = {
  oak: 'oak',
  blue: 'blue',
  'blue-route22': 'blue',
  jessie: 'jessie',
  james: 'james',
  cape: 'bill',
};
const bySite = {
  'gift-squirtle': 'jenny',
  'cerulean-officer': 'jenny',
  'trainer-swimmer': 'swimmer',
  'trainer-bugcatcher': 'bugcatcher',
  'trainer-hiker': 'hiker',
  'pallet-technician': 'engineer',
  'pewter-gardener': 'gardener',
  'celadon-gambler': 'gambler',
};
const classes = [
  [/^Bird Keeper\b/i, 'birdkeeper'],
  [/^Biker\b/i, 'biker'],
  [/^Cue Ball\b/i, 'cueball'],
  [/^Burglar\b/i, 'burglar'],
  [/^Engineer\b/i, 'engineer'],
  [/^Super Nerd\b/i, 'supernerd'],
  [/^Rocker\b/i, 'rocker'],
  [/^Tamer\b/i, 'tamer'],
  [/^Juggler\b/i, 'juggler'],
  [/^Gambler\b/i, 'gambler'],
  [/^Camper\b/i, 'camper'],
  [/^Picnicker\b/i, 'picnicker'],
  [/^Gym guide$/i, 'gymguide'],
];
const slug = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
function ordinary(id, role, name = '') {
  // The original room contains Mr. Fuji; the several unrelated old men do not *become* Fuji.
  const kind =
    ticketFor(id)?.role ||
    bySite[id] ||
    classes.find(([re]) => re.test(name))?.[1] ||
    { fuji: 'elder', mom: 'householder' }[role] ||
    role;
  if (!id || !kind) throw Error('Missing a human cast identity or role');
  return { id, role: kind, locked: false };
}
export function fieldCard(e) {
  return recurring[e.id] ? storyCard(recurring[e.id]) : ordinary(e.id, e.role, e.name);
}
export function roomHost(b) {
  const canonical =
    leaders[b.id] ||
    {
      home: 'mom',
      'rival-home': 'daisy',
      'oak-lab': 'oak',
      'cerulean-home': 'melanie',
      'copycat-house': 'copycat',
      safari: 'warden',
      silph: b.service === 'jessie' ? 'jessie' : null,
    }[b.id];
  if (canonical) return storyCard(canonical);
  const role =
    {
      league: 'leagueofficial',
      'fan-club': 'clubchair',
      museum: 'curator',
      'lavender-name-rater': 'elder',
      'celadon-mansion': 'householder',
    }[b.id] ||
    b.role ||
    'clerk';
  return ordinary('post:' + b.id, role);
}
export function roomGuest(b, f, c) {
  if (c.castPerson) return storyCard(c.castPerson);
  if (b.id === 'oak-lab' && c.role === 'blue') return storyCard('blue');
  if (b.id === 'league' && ['lorelei', 'bruno', 'agatha'].includes(c.role))
    return storyCard(c.role);
  if (b.id === 'tower' && f === 7 && ['jessie', 'james', 'fuji'].includes(c.role))
    return storyCard(c.role);
  if (b.id === 'lavender-home' && c.role === 'fuji') return storyCard('fuji');
  if (c.id) return ordinary(c.id, c.role, c.name);
  const assigned = c.castSlot
    ? `room:${b.id}:${f}:${c.castSlot}`
    : roomMark.get(`${b.id}/${f}:${c.role}:${c.x},${c.z}`);
  // Authoring fallback only; the shipped cast must have an explicit/registered identity.
  return ordinary(
    assigned || `unassigned:${b.id}:${f}:${slug(c.name)}-${slug(c.role)}`,
    c.role,
    c.name,
  );
}
export function opposingCast(id, who, record) {
  if (!who) return [];
  // Legacy staged previews can name a trainer without a save/rules ID. Do not let
  // that take down a camera or silently recast a named leader as a stranger.
  if (!id) {
    const name = slug(who),
      k = { 'lt-surge': 'surge', 'champion-blue': 'blue' }[name] || name;
    return k === 'jessie-james'
      ? [storyCard('jessie'), storyCard('james')]
      : Object.hasOwn(fixed, k)
        ? [storyCard(k)]
        : [ordinary('preview:' + name, record?.role || 'ace')];
  }
  if (['jessie', 'tower-rockets', 'hideout-pair'].includes(id)) return [storyCard('jessie'), storyCard('james')];
  if (id === 'blue-tower') return [storyCard('blue')];
  if (id === 'hideout-giovanni') return [storyCard('giovanni')];
  if (id === 'corner-poster-rocket') return [ordinary('hideout:guard', 'rocket')];
  if (id === 'hideout-key-rocket') return [ordinary('hideout:key-keeper', 'rocket')];
  const named = leaders[id] || recurring[id];
  if (named) return [storyCard(named)];
  // Built-in Fern/Flint/Bay predate the register's role field. Map by trainer ID, not an
  // English substring in the name. Ordinary ring opponents use the same ID as the room/town.
  return [ordinary(id, record?.role || bySite[id] || 'ace', record?.name || who)];
}
