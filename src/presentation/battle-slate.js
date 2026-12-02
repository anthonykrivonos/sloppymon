import { BIOMES, GYMS, LEAGUE, LEGENDARIES, gymPlace } from '../core/content.js';
import { ghostId, rocketId, sleeperAt } from '../core/lavender-sites.js';
import { SPECIES_KEYS, displayName, placeName, speciesName } from '../locales/names/index.js';
import { copy } from '../locales/battle/index.js';

// Classification, not a story script. Read the live bout's identity and its first visible
// opponent, never its pending roster, reward, catch roll, text log or future outcome.
export function battleSlate(bout, location = '') {
  if (!bout?.enemy?.species || !['trainer', 'wild'].includes(bout.kind)) return null;
  // IDs come from the live bout; the slate shows their names from the names catalog. `location`
  // is given as display text by the caller.
  const id0 = bout.enemy.species,
    species = Object.hasOwn(SPECIES_KEYS, id0) ? speciesName(id0) : id0,
    level = Number.isInteger(bout.enemy.level)
      ? copy('battleSlate.level', { level: bout.enemy.level })
      : '',
    partner = [species, level].filter(Boolean).join(' · '),
    id = bout.opponentId;
  if (bout.kind === 'wild') {
    const rare = Object.hasOwn(LEGENDARIES, id) || id === ghostId,
      stationary = !!sleeperAt(id);
    return {
      kind: rare || stationary ? 'event' : 'wild',
      category: rare
        ? copy('battleSlate.categorySpecial')
        : stationary
          ? copy('battleSlate.categoryStationary')
          : copy('battleSlate.categoryWild'),
      name: species,
      // At a town boundary the player and a roaming wild actor can be on opposite sides.
      // Use that encounter's own habitat; a stationary scripted event uses its real context.
      location: stationary
        ? copy('battleSlate.fluteEncounter')
        : rare
          ? location
          : BIOMES[bout.biome]?.name ? placeName(BIOMES[bout.biome].name) : location,
      detail: level,
    };
  }
  const gym = GYMS.find((g) => g.id === id),
    league = LEAGUE.find((g) => g.id === id),
    name = bout.trainer;
  if (!name) return null;
  if (gym)
    return {
      kind: 'gym',
      category: copy('battleSlate.categoryGym'),
      name: displayName(name),
      location: placeName(gymPlace(gym)),
      detail: partner,
    };
  if (league)
    return {
      kind: id === 'league-champion' ? 'champion' : 'league',
      category:
        id === 'league-champion'
          ? copy('battleSlate.categoryChampion')
          : copy('battleSlate.categoryLeague'),
      name: displayName(name),
      location: placeName('Indigo League'),
      detail: partner,
    };
  const rival = id === 'blue' || id === 'blue-route22' || id === 'blue-tower',
    rocket = id === 'jessie' || id === rocketId || id === 'hideout-pair' || name === 'Jessie & James';
  return {
    kind: rival ? 'rival' : rocket ? 'rocket' : 'trainer',
    category: rival
      ? copy('battleSlate.categoryRival')
      : rocket
        ? copy('battleSlate.categoryRocket')
        : copy('battleSlate.categoryTrainer'),
    name: displayName(name),
    location,
    detail: partner,
  };
}

// The view boundary deliberately uses object identity, not turn === 0: a brand-new fight and
// a restored pre-first-turn save both have turn zero, but only the former may run the wipe.
export function entryGate() {
  const seen = new WeakSet();
  return (bout, fresh) => {
    if (!bout || typeof bout !== 'object' || seen.has(bout)) return false;
    seen.add(bout);
    return fresh === true;
  };
}
// One timing for every device. A low device draws less detail; it does not move for less time.
export function entryTiming(kind) {
  return {
    enter: 245,
    hold: kind === 'wild' ? 1200 : kind === 'league' || kind === 'champion' ? 2200 : 1750,
    leave: 230,
  };
}
