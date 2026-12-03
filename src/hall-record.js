import { SPECIES } from './core/content.js';
import { readEvs, readIvs } from './core/values.js';
// An induction is historical: it must not point at the mutable party or reconstruct a team
// from whoever happens to be traveling when a pre-record Champion save is opened.
export function readInduction(raw) {
  if (!Array.isArray(raw?.team) || raw.team.length < 1 || raw.team.length > 6) return null;
  if (!Number.isSafeInteger(raw.seconds) || raw.seconds < 0) return null;
  if (
    !raw.team.every(
      (m) =>
        typeof m?.species === 'string' &&
        Object.hasOwn(SPECIES, m.species) &&
        Number.isInteger(m.level) &&
        m.level >= 1 &&
        m.level <= 100,
    )
  )
    return null;
  // An inductee's individual values are part of who stood there (src/core/values.js). One that
  // had none is recorded as before.
  return {
    seconds: raw.seconds,
    team: raw.team.map((m) => {
      const ivs = readIvs(m.ivs),
        evs = readEvs(m.evs);
      return { species: m.species, level: m.level, ...(ivs && { ivs }), ...(evs && { evs }) };
    }),
  };
}
export function registerInduction(field, game, wasChampion, played) {
  if (wasChampion || !game.flags.champion || field.induction) return false;
  const record = readInduction({ seconds: Math.floor(played), team: game.party });
  if (!record) return false;
  field.induction = record;
  return true;
}
