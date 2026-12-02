// Red's four-page notebook. These are observations of individual actors, never a dex capture,
// a guess about an entire species, or an additional RNG draw. Keep only one page per question.
import { SPECIES } from './core/content.js';
import { temperaments, knownTemperament } from './core/temperament.js';
import { routes, towns } from './atlas.js';

export const trailQuestions = Object.freeze({
  Bold: {
    action: 'chase',
    title: 'The pursuit',
    verb: 'gave chase',
    hint: 'On Route 1, watch the grass at the bend south of Viridian. Leave yourself room to sprint.',
  },
  Curious: {
    action: 'follow',
    title: 'A few steps behind',
    verb: 'followed at a distance',
    hint: 'Near the Pallet end of Route 1, slow down at the verge. Give a curious resident space to follow.',
  },
  Timid: {
    action: 'flee',
    title: 'Into cover',
    verb: 'backed away',
    hint: 'Walk near the low plants at the southern end of Viridian Forest. Watch without starting a battle.',
  },
  Calm: {
    action: 'watch',
    title: 'Standing its ground',
    verb: 'stayed to watch',
    hint: 'Take the western trail out of Viridian. Pause near a resident and give it time to look back.',
  },
});
const areas = new Set([...routes, ...towns].map((r) => r.name));
export const pageCount = (book) => temperaments.reduce((n, k) => n + Number(!!book?.pages?.[k]), 0);
export function readSurvey(raw) {
  const pages = {};
  for (const k of temperaments) {
    const n = raw?.pages?.[k];
    if (
      n &&
      typeof n.species === 'string' &&
      Object.hasOwn(SPECIES, n.species) &&
      areas.has(n.place)
    )
      pages[k] = { species: n.species, place: n.place };
  }
  return { pages, filed: raw?.filed === true && pageCount({ pages }) === temperaments.length };
}
// The lab files a complete report only on a successful save. No repeat money/XP, no change
// to a badge, the Hall roster, a party, or either half of the ordinary Oak parcel exchange.
export function fileSurvey(book, game, persist) {
  if (!game?.flags?.dex || game.battle || book?.filed || pageCount(book) !== temperaments.length)
    return null;
  book.filed = true;
  let ok = false;
  try {
    ok = persist() === true;
  } finally {
    if (!ok) book.filed = false;
  }
  return ok;
}
export function createObserver() {
  const held = new Map();
  let elapsed = 0,
    sample = 0;
  const reset = () => {
    elapsed = 0;
    if (held.size) held.clear();
  };
  return {
    reset,
    // Call only AFTER a real field frame. Zero/paused/oversized intervals never buy dwell time.
    step(book, residents, dt, canSee, locate) {
      if (!book?.pages || book.filed || pageCount(book) === 4 || !(dt > 0 && dt <= 0.075)) {
        reset();
        return null;
      }
      elapsed += dt;
      if (elapsed < 0.095) return null;
      const span = elapsed;
      elapsed = 0;
      sample++;
      for (const e of residents) {
        const k = e.temperament;
        if (
          !knownTemperament(k) ||
          book.pages[k] ||
          e.behavior !== trailQuestions[k].action ||
          (k !== 'Calm' && !(e.speed > 0.08)) ||
          !canSee(e)
        )
          continue;
        let h = held.get(e);
        if (!h) {
          h = { time: 0, sample: 0 };
          held.set(e, h);
        }
        // The first sample establishes the subject. Do not credit time before it came into view.
        if (h.sample && h.sample === sample - 1) h.time += span;
        else h.time = 0;
        h.sample = sample;
        if (h.time + 1e-8 < 0.29) continue;
        const place = locate(e);
        if (!areas.has(place) || !Object.hasOwn(SPECIES, e.species)) continue;
        book.pages[k] = { species: e.species, place };
        held.delete(e);
        return k;
      }
      for (const [e, h] of held) if (h.sample !== sample) held.delete(e);
      return null;
    },
  };
}
