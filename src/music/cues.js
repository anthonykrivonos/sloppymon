// Cue identities, NOT scores. Sources and adapter exceptions are in docs/YELLOW-MUSIC.md.
// The reference symbols and dotted names are stable public IDs for private local packs.
// Family, shift, speed and finite lengths are OUR performance choices, never cartridge data.
const catalog = Object.create(null),
  aliases = Object.create(null);
function cue(id, alias, family, shift = 0, speed = 1, seconds = 0, exclusive = false) {
  catalog[id] = Object.freeze({
    id,
    alias,
    family,
    shift,
    speed,
    seconds,
    loop: seconds === 0,
    exclusive,
  });
  aliases[alias] = id;
}
cue('MUSIC_TITLE_SCREEN', 'title', 'field', 5, 1.15);
cue('MUSIC_PALLET_TOWN', 'town.pallet', 'field');
cue('MUSIC_CITIES1', 'town.viridian', 'field', 2, 1.13);
cue('MUSIC_CITIES2', 'town.cerulean', 'sea', -2, 1.08);
cue('MUSIC_VERMILION', 'town.vermilion', 'sea', 1, 1.18);
cue('MUSIC_CELADON', 'town.celadon', 'forest', 3, 1.11);
cue('MUSIC_LAVENDER', 'town.lavender', 'bare', -4, 0.91);
cue('MUSIC_CINNABAR', 'town.cinnabar', 'sea', -4, 0.92);
cue('MUSIC_INDIGO_PLATEAU', 'town.indigo', 'bare', 2, 1.12);
cue('MUSIC_ROUTES1', 'route.1', 'field', 4, 1.24);
cue('MUSIC_ROUTES2', 'route.24', 'field', -2, 1.27);
cue('MUSIC_ROUTES3', 'route.3', 'forest', 0, 1.19);
cue('MUSIC_ROUTES4', 'route.11', 'sea', 3, 1.23);
cue('MUSIC_DUNGEON1', 'dungeon.hideout', 'bare', -5, 1.08);
cue('MUSIC_DUNGEON2', 'dungeon.forest', 'forest', -3, 0.91);
cue('MUSIC_DUNGEON3', 'dungeon.moon', 'bare', -2, 0.93);
cue('MUSIC_POKECENTER', 'room.center', 'field', 7, 0.98);
cue('MUSIC_GYM', 'room.gym', 'field', -3, 1.25);
cue('MUSIC_OAKS_LAB', 'room.oak-lab', 'field', 3, 1.03);
cue('MUSIC_SILPH_CO', 'room.silph', 'bare', 3, 1.18);
cue('MUSIC_GAME_CORNER', 'room.game-corner', 'field', 8, 1.32);
cue('MUSIC_POKEMON_TOWER', 'room.tower', 'bare', -7, 0.88);
cue('MUSIC_CINNABAR_MANSION', 'room.mansion', 'bare', -1, 1.13);
cue('MUSIC_SAFARI_ZONE', 'area.safari', 'forest', 5, 1.22);
cue('MUSIC_SS_ANNE', 'area.ss-anne', 'sea', 6, 0.95);
cue('MUSIC_SURFING', 'travel.surf', 'sea', 3, 0.94);
cue('MUSIC_MEET_PROF_OAK', 'encounter.oak', 'field', 6, 1.31);
cue('MUSIC_MEET_RIVAL', 'encounter.rival', 'combat', 2, 0.89);
cue('MUSIC_MEET_JESSIE_JAMES', 'encounter.jessie-james', 'combat', -3, 0.91);
cue('MUSIC_MEET_EVIL_TRAINER', 'encounter.evil', 'combat', -5, 0.83);
cue('MUSIC_MEET_FEMALE_TRAINER', 'encounter.female', 'field', 6, 1.34);
cue('MUSIC_MEET_MALE_TRAINER', 'encounter.male', 'field', 1, 1.37);
cue('MUSIC_WILD_BATTLE', 'battle.wild', 'combat', 0, 1);
cue('MUSIC_TRAINER_BATTLE', 'battle.trainer', 'combat', 3, 1.06);
cue('MUSIC_GYM_LEADER_BATTLE', 'battle.leader', 'combat', -2, 1.14);
cue('MUSIC_FINAL_BATTLE', 'battle.champion', 'combat', 5, 1.19);
cue('MUSIC_DEFEATED_WILD_MON', 'victory.wild', 'field', 5, 1.25);
cue('MUSIC_DEFEATED_TRAINER', 'victory.trainer', 'field', 7, 1.28);
cue('MUSIC_DEFEATED_GYM_LEADER', 'victory.leader', 'field', 9, 1.19);
cue('MUSIC_HALL_OF_FAME', 'hall.induction', 'field', 4, 0.9);
cue('SFX_HEALING_MACHINE', 'event.healing-machine', 'machine', 0, 1, 0.5, true);
cue('MUSIC_PKMN_HEALED', 'event.healed', 'heal', 0, 1, 1.2, true);
cue('SFX_GET_KEY_ITEM', 'event.key-item', 'reward', 2, 1, 0.8);
cue('SFX_GET_ITEM_1', 'event.item', 'reward', -2, 1, 0.65);
cue('SFX_CAUGHT_MON', 'event.caught', 'catch', 0, 1, 0.87);
cue('SFX_DEX_PAGE_ADDED', 'event.dex-page', 'reward', 5, 1, 0.68);
cue('SFX_LEVEL_UP', 'event.level', 'reward', 4, 1, 0.72);
// Only channel two of the ball poof is heard for these two badges, not a generic badge fanfare.
cue('YELLOW_BADGE_POOF_CH2', 'event.badge-poof', 'poof', 0, 1, 0.22);
cue('SFX_POKEFLUTE', 'event.flute', 'flute', 0, 1, 1.4, true);
// Reserved hooks: these reference scenes/modes don't exist in the base private copy.
cue('MUSIC_YELLOW_INTRO', 'intro.yellow', 'field', 10, 1.27, 4.5, true);
cue('MUSIC_CREDITS', 'ending.credits', 'field', 5, 0.85, 8, true);
cue('MUSIC_BIKE_RIDING', 'travel.bicycle', 'field', 2, 1.33);
// Project-specific keys for alternate entry points, not separate original MUSIC_* constants.
cue('YELLOW_RIVAL_ALTERNATE_START', 'encounter.rival-exit', 'combat', 2, 0.96);
cue('YELLOW_RIVAL_ALTERNATE_TEMPO', 'encounter.rival-late', 'combat', 2, 1.08);
cue('YELLOW_CITIES1_ALTERNATE_TEMPO', 'ending.oak', 'field', 2, 0.86);
Object.assign(aliases, {
  'town.pewter': 'MUSIC_CITIES1',
  'town.saffron': 'MUSIC_CITIES1',
  'town.fuchsia': 'MUSIC_CITIES2',
  'room.mart': 'MUSIC_POKECENTER',
  'battle.rival': 'MUSIC_TRAINER_BATTLE',
  'battle.lance': 'MUSIC_GYM_LEADER_BATTLE',
  'room.underground-path': 'MUSIC_ROUTES1',
  'event.evolution': 'MUSIC_SAFARI_ZONE',
});
export const CUES = Object.freeze(catalog),
  CUE_ALIASES = Object.freeze(aliases);
export const cueId = (key) =>
  (typeof key === 'string' && (Object.hasOwn(CUES, key) ? key : CUE_ALIASES[key])) || null;

const townSongs = Object.freeze({
  pallet: 'MUSIC_PALLET_TOWN',
  viridian: 'MUSIC_CITIES1',
  pewter: 'MUSIC_CITIES1',
  saffron: 'MUSIC_CITIES1',
  cerulean: 'MUSIC_CITIES2',
  fuchsia: 'MUSIC_CITIES2',
  vermilion: 'MUSIC_VERMILION',
  celadon: 'MUSIC_CELADON',
  lavender: 'MUSIC_LAVENDER',
  cinnabar: 'MUSIC_CINNABAR',
  indigo: 'MUSIC_INDIGO_PLATEAU',
});
const trails = Object.freeze({
  'Viridian Forest': 'MUSIC_DUNGEON2',
  'Mt. Moon': 'MUSIC_DUNGEON3',
  'Rock Tunnel': 'MUSIC_DUNGEON3',
  'Power Plant': 'MUSIC_DUNGEON1',
  'Safari Zone': 'MUSIC_SAFARI_ZONE',
  'Victory Road': 'MUSIC_DUNGEON3',
});
const kinds = Object.freeze({
  center: 'MUSIC_POKECENTER',
  mart: 'MUSIC_POKECENTER',
  department: 'MUSIC_POKECENTER',
  gym: 'MUSIC_GYM',
  tower: 'MUSIC_POKEMON_TOWER',
  mansion: 'MUSIC_CINNABAR_MANSION',
  silph: 'MUSIC_SILPH_CO',
  league: 'MUSIC_INDIGO_PLATEAU',
  lab: 'MUSIC_OAKS_LAB',
  cavern: 'MUSIC_DUNGEON1',
});
const addresses = Object.freeze({
  'league-center': 'MUSIC_INDIGO_PLATEAU',
  'cerulean-badge-house': 'MUSIC_CITIES1',
  'day-care': 'MUSIC_CITIES1',
  'vermilion-rod-house': 'MUSIC_CITIES2',
  'lavender-name-rater': 'MUSIC_CITIES2',
  'route12-super-rod': 'MUSIC_CELADON',
  safari: 'MUSIC_CITIES2',
});
const lookup = (table, key) => (Object.hasOwn(table, key) ? table[key] : null);
export function mapCue(place, room = null, floor = 1, surfing = false, dock = false) {
  if (room) {
    if (/^underground-[5678]$/.test(room.id))
      return floor === 2 ? 'MUSIC_ROUTES1' : 'MUSIC_CITIES1';
    if (room.id === 'game-corner') return floor === 1 ? 'MUSIC_GAME_CORNER' : 'MUSIC_DUNGEON1';
    return lookup(addresses, room.id) || lookup(kinds, room.kind) || lookup(townSongs, room.town);
  }
  if (surfing) return 'MUSIC_SURFING';
  if (dock) return 'MUSIC_SS_ANNE';
  const id = place?.id;
  const direct = lookup(townSongs, id) || lookup(trails, id);
  if (direct) return direct;
  const n = Number(/^Route (\d+)(?:$| · )/.exec(id || '')?.[1]);
  if (!(n >= 1 && n <= 25)) return null; // Unknown content doesn't silently become Pallet.
  return n <= 2
    ? 'MUSIC_ROUTES1'
    : n >= 24
      ? 'MUSIC_ROUTES2'
      : n === 23
        ? 'MUSIC_INDIGO_PLATEAU'
        : n >= 11 && n <= 15
          ? 'MUSIC_ROUTES4'
          : 'MUSIC_ROUTES3';
}
// No original dock map here: only the playable, admitted gangway between the two existing sites.
export function onGangway(field, player, berth, helm) {
  return (
    !!field.anneBoarded &&
    !!berth &&
    !!helm &&
    Math.abs(player.x - berth.x) <= 2.35 &&
    player.z >= berth.z - 2.35 &&
    player.z <= helm.z + 2.35
  );
}
const leaders = new Set(
  ['pewter', 'cerulean', 'vermilion', 'celadon', 'fuchsia', 'saffron', 'cinnabar', 'viridian'].map(
    (id) => `gym-${id}`,
  ),
);
export function battleCue(b) {
  if (!b) return null;
  if (!b.trainer) return 'MUSIC_WILD_BATTLE';
  if (b.opponentId === 'league-champion') return 'MUSIC_FINAL_BATTLE';
  return leaders.has(b.opponentId) || b.opponentId === 'league-lance'
    ? 'MUSIC_GYM_LEADER_BATTLE'
    : 'MUSIC_TRAINER_BATTLE';
}
export function victoryCue(b) {
  if (!b) return null;
  if (!b.trainer) return 'MUSIC_DEFEATED_WILD_MON';
  return leaders.has(b.opponentId) || b.opponentId === 'league-champion'
    ? 'MUSIC_DEFEATED_GYM_LEADER'
    : 'MUSIC_DEFEATED_TRAINER';
}
export function encounterCue(b, role) {
  if (!b?.trainer || leaders.has(b.opponentId) || b.opponentId === 'league-champion') return null;
  if (['blue', 'blue-route22', 'blue-tower'].includes(b.opponentId)) return 'MUSIC_MEET_RIVAL';
  if (['jessie', 'tower-rockets', 'hideout-pair'].includes(b.opponentId)) return 'MUSIC_MEET_JESSIE_JAMES';
  // Prefer the documented trainer CLASS, not name, pronouns or character-model appearance.
  if (
    /^(?:Gambler|Juggler|Rocker|Scientist|Rocket|Team Rocket)\b/.test(b.trainer) ||
    role === 'rocket'
  )
    return 'MUSIC_MEET_EVIL_TRAINER';
  if (/^(?:Lass|Picnicker|Beauty)\b/.test(b.trainer) || b.opponentId === 'gym-celadon:mary')
    return 'MUSIC_MEET_FEMALE_TRAINER';
  return 'MUSIC_MEET_MALE_TRAINER';
}
export function badgeCue(id) {
  if (id === 'gym-saffron' || id === 'gym-cinnabar') return 'YELLOW_BADGE_POOF_CH2';
  if (id === 'gym-pewter' || id === 'gym-viridian') return 'SFX_LEVEL_UP';
  return null; // The other four receipt texts have no extra badge sound. TM gifts are separate.
}
export function rewardCues(id, result, partySize = 1) {
  if (result.healed) {
    const n =
      id === 'center' || id.startsWith('center-')
        ? Math.max(1, Math.min(6, Math.trunc(partySize) || 1))
        : 0;
    return [...Array(n).fill('SFX_HEALING_MACHINE'), 'MUSIC_PKMN_HEALED'];
  }
  if (result.gift) return ['SFX_GET_ITEM_1'];
  if (['dex', 'parcel'].includes(result.quest)) return ['SFX_GET_KEY_ITEM'];
  if (!result.ok || !result.item) return [];
  if (id === 'ss-anne-captain') return ['MUSIC_PKMN_HEALED', 'SFX_GET_KEY_ITEM'];
  // Old Amber is a scientist's regular-item command; the Scope is a picked-up item ball.
  // The fact that an inventory item is a key item does not determine its sound.
  if (id === 'fuji-home' && result.item === 'Poké Flute') return ['SFX_GET_KEY_ITEM'];
  // The exterior silph-scope ID is only a notice. The hideout's two actual floor
  // pickups queue their found-item cue after their save is accepted in bindHideout.
  if (id === 'old-amber') return ['SFX_GET_ITEM_1'];
  if (['fossil-helix', 'fossil-dome', 'ss-ticket'].includes(id)) return ['SFX_GET_KEY_ITEM'];
  return [];
}
// Named scene hooks for the scene owner. The five baseline recap panels have no film/name input/credits.
export const SCENE_CUES = Object.freeze({
  title: 'MUSIC_TITLE_SCREEN',
  'oak-speech': 'MUSIC_ROUTES2',
  'oak-warning': 'MUSIC_MEET_PROF_OAK',
  'oak-capture': 'MUSIC_WILD_BATTLE',
  'oak-lab': 'MUSIC_OAKS_LAB',
  'rival-challenge': 'MUSIC_MEET_RIVAL',
  'rival-exit': 'YELLOW_RIVAL_ALTERNATE_START',
  'rival-late': 'YELLOW_RIVAL_ALTERNATE_TEMPO',
  'champion-oak': 'YELLOW_CITIES1_ALTERNATE_TEMPO',
  'champion-induction': 'MUSIC_HALL_OF_FAME',
  evolution: 'MUSIC_SAFARI_ZONE',
});
export const recapCue = (phase) =>
  phase === 0
    ? SCENE_CUES['oak-warning']
    : phase === 1
      ? SCENE_CUES['oak-capture']
      : SCENE_CUES['oak-lab'];
