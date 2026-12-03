// The approach card: which wild SloppyMon it is about, and what it says about that one.
// Nothing here draws anything or moves anyone, and no rule reads it. The card itself is
// src/ui/approach-card.js; src/main.js asks `approachWatch().step` once a frame.
//
// Who. A wild SloppyMon in the field that the A prompt offers (pressing A fights that one), a
// shrine or a sleeper the prompt offers, or else the one that is coming at the player on
// purpose and will be there first. One at a time. Never in a room, a fight, a menu, a text
// window, photo mode or on the title screen (`blocked`).
//
// What. Only numbers the fight will use: the monster `wildPreview` gives for the number this
// individual drew when it appeared (`wildRoll`): its level, its stats and moves, and the IVs it
// keeps when caught (docs/INDIVIDUAL-VALUES.md). A sleeper and a shrine are set encounters:
// `createMonster(species, level)`, with no IVs of their own. A wild one's own EVs are always 0:
// the card says so in a word, and its EV column is what one that beats it earns, its species'
// base stats.
import { catchChance, fieldLevel, vouchedLevel, wildPreview, xpFor } from './core/battle.js';
import { auraTier, partyTop } from './core/aura.js';
import { createMonster } from './core/state.js';
import { baseStats, individualValues } from './core/values.js';
import { sleeperLevel, sleeperSpecies } from './core/lavender-sites.js';
import { siteEncounter } from './expeditions.js';
import { recordFor } from './ui/register.js';
import { wildApproach, wildRoll } from './wild-behavior.js';

/** Metres. Nothing farther than this has a card, whatever it is doing. */
export const APPROACH_REACH = 9;
/** Metres. A card that is up stays until its SloppyMon is this far away (the A prompt ends at 2.85). */
export const APPROACH_LINGER = 3.4;
/** Seconds. Another must be due this much sooner to take the card from the one that has it. */
export const APPROACH_MARGIN = 0.35;
/** Seconds. The same individual is announced again only after its card was down this long. */
export const APPROACH_QUIET = 6;
/** The five figures of a SloppyMon, in the order the card lists them: [id, key of the monster]. */
export const APPROACH_STATS = Object.freeze([
  ['hp', 'maxHp'],
  ['attack', 'attack'],
  ['defense', 'defense'],
  ['special', 'special'],
  ['speed', 'speed'],
]);

const away = (e, player) => Math.hypot(e.x - player.x, e.z - player.z);
/** True while this individual is coming at the player on purpose (or has just made up its mind to). */
export function isApproaching(e, time = 0) {
  if (!e || e.hidden > time) return false;
  return (
    e.behavior === 'chase' ||
    e.behavior === 'follow' ||
    // The half second in which it turns to the player before it sets off. A Timid one bolts.
    (e.behavior === 'alert' && (e.temperament === 'Bold' || e.temperament === 'Curious'))
  );
}
/** Seconds until it stands by the player, if the player stays put. */
export function arrival(e, player, time = 0) {
  const { speed, stop } = wildApproach(e),
    wait = e.behavior === 'alert' ? Math.max(0, (e.until || 0) - time) : 0;
  return wait + Math.max(0, away(e, player) - stop) / speed;
}
/**
 * The one the card is about, or null. `herd` is what can be seen (World.nearWild), `offered`
 * what the A prompt offers when that is a wild SloppyMon, a shrine or a sleeper, `current` the
 * one that has the card now.
 */
export function approachSubject({ herd = [], player, time = 0, offered = null, current = null, blocked = false }) {
  if (blocked || !player) return null;
  if (offered) return offered;
  let best = null,
    due = Infinity,
    held = Infinity;
  for (const e of herd) {
    if (!isApproaching(e, time) || away(e, player) > APPROACH_REACH) continue;
    const t = arrival(e, player, time);
    if (e === current) held = t;
    if (t < due) {
      due = t;
      best = e;
    }
  }
  if (best) return held <= due + APPROACH_MARGIN ? current : best;
  // It has stopped coming. The card stays while it is still at the player's side.
  if (current && !current.special && herd.includes(current) && !(current.hidden > time))
    return away(current, player) <= APPROACH_LINGER ? current : null;
  return null;
}
/** True wherever the card may not be up; any one of these is enough. */
export function approachBlocked({
  playing = true, // false on the title screen
  room = null,
  battle = null, // a fight in the save
  staged = false, // a fight on the field stage, its entrance and its leaving included
  locked = false, // a scene has the controls
  photo = false,
  modal = false, // a menu or a text window
  opening = false,
  pending = false, // the first walk in Mullet Town, before any wild one is about
  riding = false,
  scene = false, // an evolution
} = {}) {
  return (
    !playing || !!room || !!battle || !!staged || !!locked || !!photo || !!modal || !!opening || !!pending || !!riding || !!scene
  );
}
// A sleeper and a shrine have no individual in the herd. Each gets one lasting stand-in.
const specials = new Map();
function special(kind, site, species, level) {
  const id = `${kind}:${site.id}`;
  let s = specials.get(id);
  if (!s || s.species !== species || s.level !== level)
    specials.set(id, (s = Object.freeze({ special: kind, id, species, level, x: site.x, z: site.z })));
  return s;
}
/**
 * What the A prompt offers (`near` of src/main.js: { kind, v }) as a subject of the card: a wild
 * SloppyMon of the field itself, a sleeper that is still there, a shrine that would call one
 * now. Null for anything else.
 */
export function approachOffer(state, near) {
  if (!near?.v) return null;
  const { kind, v } = near;
  if (kind === 'wild') return v;
  if (kind === 'person' && v.sleepFlag)
    return state.flags?.[v.sleepFlag] ? null : special('asleep', v, sleeperSpecies, sleeperLevel);
  if (kind === 'site') {
    const m = siteEncounter(state, v);
    return m ? special('shrine', v, m.species, m.level) : null;
  }
  return null;
}
/** What it is doing, as the ID of a line of the card. */
export const doingOf = (who) => who.special || who.behavior || 'roam';
/** The level a fight with this one would have now; null where there would be none. */
export const levelOf = (state, who) =>
  who.special ? who.level : fieldLevel(state, who.biome, who.species, wildRoll(who));
/**
 * The monster a fight with this one would meet now: a new one each time, which no fight has.
 * Null where there would be no fight.
 */
export const monsterOf = (state, who) =>
  who.special
    ? createMonster(who.species, who.level)
    : wildPreview(state, who.biome, who.species, wildRoll(who));

const owns = (state, species) =>
  !!state.dex?.caught?.includes(species) ||
  !!state.party?.some((m) => m.species === species) ||
  !!state.box?.some((m) => m.species === species);
/** 'owned', 'seen' or 'new', as the Sloppydex counts them (roster.js, dexPage). */
export const dexMark = (state, species) =>
  owns(state, species) ? 'owned' : state.dex?.seen?.includes(species) ? 'seen' : 'new';
/** The party member a fight would send out: the first that can stand. */
export const leadOf = (state) => state.party?.find((m) => m.hp > 0) || null;

/**
 * Everything the card shows for one monster as the fight would meet it (`monsterOf`), in IDs
 * and numbers (the card looks the words up). `figures` is one string of all of it except what
 * the SloppyMon is doing.
 */
export function approachFacts(state, { id, mon, temperament = null, doing = 'roam' }) {
  if (!mon) return null;
  const lead = leadOf(state),
    top = partyTop(state.party),
    own = individualValues(mon),
    gives = baseStats(mon.species),
    facts = {
      id,
      species: mon.species,
      number: recordFor(mon.species)?.id ?? 0,
      mark: dexMark(state, mon.species),
      level: mon.level,
      // Against the highest level in the party, as the auras are (src/core/aura.js).
      gap: top > 0 ? mon.level - top : null,
      tier: auraTier(mon.level, top),
      types: mon.types,
      // The one the player would send out: its species, and `mine` is its figure, for the bars.
      lead: lead?.species ?? null,
      // `iv` is this individual's own, 0 to 15, null for one that has none (a set encounter).
      // `gives` is the EVs one that fights it earns when it goes down.
      stats: APPROACH_STATS.map(([stat, key]) => ({
        stat,
        value: mon[key],
        mine: lead ? lead[key] : null,
        iv: own.ivs ? own.ivs[stat] : null,
        gives: gives ? gives[stat] : null,
      })),
      moves: mon.moves.map((m) => ({ move: m.name, type: m.type })),
      temperament,
      doing,
      // Its own EVs, all five counters together: 0 for every wild one, which has earned none.
      evs: own.evs.hp + own.evs.attack + own.evs.defense + own.evs.speed + own.evs.special,
      // A ball thrown at once, before any damage or status: the capture rule at full health.
      catchPercent: Math.round(catchChance(mon) * 100),
      // What the one sent out would get for beating it; none at level 100.
      xp: lead && lead.level < 100 ? xpFor(mon.level, lead.level, { cap: vouchedLevel(state) }) : null,
    };
  facts.figures = JSON.stringify([
    facts.species,
    facts.number,
    facts.mark,
    facts.level,
    facts.gap,
    facts.tier,
    facts.types,
    facts.stats,
    facts.moves,
    facts.temperament,
    facts.catchPercent,
    facts.xp,
    facts.lead,
    facts.evs,
  ]);
  return facts;
}

/**
 * Keeps the card's subject from frame to frame. `step` returns the facts to show or null; the
 * object is the same one for as long as nothing it says has changed, so a caller can tell a
 * change by identity and write nothing on the other frames.
 */
export function approachWatch() {
  let current = null,
    facts = null,
    seen = null;
  return {
    get subject() {
      return current;
    },
    step({ state, herd, player, time, offered, blocked }) {
      current = approachSubject({ herd, player, time, offered, current, blocked });
      if (!current) return (facts = seen = null);
      const level = levelOf(state, current);
      if (level == null) return (facts = seen = null);
      const lead = leadOf(state),
        // An appearance is one stay in the field: after a fight the one that comes back is new.
        id = current.special ? current.id : `${current.key}:${current.appearance ?? 0}`,
        doing = doingOf(current),
        now = [
          id,
          level,
          doing,
          lead,
          lead?.species,
          lead?.level,
          lead?.maxHp,
          partyTop(state.party),
          dexMark(state, current.species),
          // The first Route 2 fight is a set one: when it is over the same individual is its own again.
          !!state.flags?.dex,
          !!state.flags?.route2Scouted,
        ];
      if (seen && now.every((v, i) => v === seen[i])) return facts;
      seen = now;
      // Only when something it says has changed is the monster made again. When that is only
      // what it is doing, the figures are the same string and the card keeps them.
      return (facts = approachFacts(state, {
        id,
        mon: monsterOf(state, current),
        temperament: current.special ? null : current.temperament,
        doing,
      }));
    },
  };
}
