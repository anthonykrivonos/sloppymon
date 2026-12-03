// Individual values: what makes two SloppyMon of one species and level differ.
//
// IVs: four numbers from 0 to 15 that an individual has from the moment it is met and keeps for
// life (Attack, Defense, Speed, Special). Its HP value is made of the low bit of each of them.
// EVs: five counters from 0 to 65535 (HP, Attack, Defense, Speed, Special) that start at 0. Each
// opponent that goes down adds its species' five base stats to those who earn experience for it.
//
// A stat is floor(((base + IV) * 2 + floor(ceil(sqrt(EV)) / 4)) * level / 100) + 5, and HP is
// the same with + level + 10 in place of + 5. Stats are worked out when a SloppyMon is made and
// again each time it gains a level or evolves, from the EVs it has at that moment (`evsApplied`
// keeps what they were, so that a save gives back the same numbers).
//
// A SloppyMon without `ivs` is neutral: it computes with 15 in place of IV * 2 (an IV of 7.5),
// which is the game's rule from before there were individual values. Every creature of an older
// save, every trainer's team, every gift and every set encounter is neutral and has the stats it
// always had. A neutral one still earns EVs. See docs/INDIVIDUAL-VALUES.md.
import { SPECIES } from './content.js';
import { trailHash } from './temperament.js';

export const IV_MAX = 15;
export const EV_MAX = 65535;
/** The five stats in the order a summary lists them. Stable keys, not display text. */
export const VALUE_STATS = Object.freeze(['hp', 'attack', 'defense', 'speed', 'special']);
/** The four stats an individual has an IV of its own for. HP is made of these. */
export const IV_STATS = Object.freeze(['attack', 'defense', 'speed', 'special']);
// The order of `base` in content.js.
const BASE_ORDER = ['hp', 'attack', 'defense', 'special', 'speed'];
const NEUTRAL_TWICE_IV = 15;

const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const whole = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi;

/** The species' base stats by name: { hp, attack, defense, special, speed }. */
export function baseStats(species) {
  const base = SPECIES[species]?.base;
  return base ? Object.fromEntries(BASE_ORDER.map((stat, i) => [stat, base[i]])) : null;
}
/** The HP value of four IVs: the low bit of Attack, Defense, Speed and Special, as 8, 4, 2, 1. */
export const hpIv = (ivs) =>
  (ivs.attack & 1) * 8 + (ivs.defense & 1) * 4 + (ivs.speed & 1) * 2 + (ivs.special & 1);
/** What an EV counter adds before the level is applied: 0 to 63. */
export function evBonus(ev) {
  if (!(ev > 0)) return 0;
  let root = Math.ceil(Math.sqrt(Math.min(ev, EV_MAX)));
  if ((root - 1) * (root - 1) >= ev) root--;
  return Math.floor(Math.min(255, root) / 4); // the original's root is one byte
}
/** One stat. `iv` null computes the neutral value. */
export function statValue(base, iv, ev, level, hp = false) {
  const twice = iv === null || iv === undefined ? NEUTRAL_TWICE_IV : iv * 2;
  return Math.floor(((base * 2 + twice + evBonus(ev)) * level) / 100) + (hp ? level + 10 : 5);
}
/** Four valid IVs as an object of their own, or null. */
export function readIvs(raw) {
  if (!object(raw) || !IV_STATS.every((stat) => whole(raw[stat], IV_MAX))) return null;
  return Object.fromEntries(IV_STATS.map((stat) => [stat, raw[stat]]));
}
/** Five EV counters, each within 0 to `limit` (a number or five numbers), or null when all are 0. */
export function readEvs(raw, limit = EV_MAX) {
  if (!object(raw)) return null;
  const evs = {};
  let any = false;
  for (const stat of VALUE_STATS) {
    const hi = object(limit) ? (limit[stat] ?? 0) : limit;
    evs[stat] = Number.isSafeInteger(raw[stat]) ? Math.min(hi, Math.max(0, raw[stat])) : 0;
    any ||= evs[stat] > 0;
  }
  return any ? evs : null;
}
const noEvs = () => ({ hp: 0, attack: 0, defense: 0, speed: 0, special: 0 });
/**
 * The stats of a species at a level: { maxHp, attack, defense, special, speed }. `ivs` null is
 * neutral; `evs` are the counters to apply (null for none).
 */
export function statsFor(species, level, ivs = null, evs = null) {
  const base = baseStats(species);
  if (!base) return null;
  const iv = ivs ? { ...ivs, hp: hpIv(ivs) } : {};
  const stat = (name) => statValue(base[name], iv[name] ?? null, evs?.[name] ?? 0, level, name === 'hp');
  return {
    maxHp: stat('hp'),
    attack: stat('attack'),
    defense: stat('defense'),
    special: stat('special'),
    speed: stat('speed'),
  };
}
/**
 * What the interface shows of a monster:
 * - neutral: true when it has no IVs of its own (shown as unknown, computed with the constant)
 * - ivs: { hp, attack, defense, speed, special } from 0 to 15, or null when neutral
 * - evs: { hp, attack, defense, speed, special } from 0 to 65535, all 0 when it has earned none
 * - applied: the EVs its present stats were made with (at its last level or when it was made)
 */
export function individualValues(mon) {
  const ivs = readIvs(mon?.ivs),
    evs = readEvs(mon?.evs) ?? noEvs();
  return {
    neutral: !ivs,
    ivs: ivs ? { hp: hpIv(ivs), ...ivs } : null,
    evs,
    applied: readEvs(mon?.evsApplied, evs) ?? noEvs(),
  };
}
/**
 * An opponent of `species` went down: `mon` adds its base stats to its counters, times `share`
 * (1 for one that fought, less for one that only shares). Stats do not move until its next level.
 */
export function gainEvs(mon, species, share = 1) {
  const base = baseStats(species);
  if (!mon || !base || !(share > 0)) return null;
  const evs = readEvs(mon.evs) ?? noEvs(),
    gained = noEvs();
  for (const stat of VALUE_STATS) {
    const next = Math.min(EV_MAX, evs[stat] + Math.floor(base[stat] * Math.min(1, share)));
    gained[stat] = next - evs[stat];
    evs[stat] = next;
  }
  mon.evs = evs;
  return gained;
}

// A stream of its own (see temperament.js): the IVs never take a number from the rng of a fight.
const float = new DataView(new ArrayBuffer(8));
function mix(h) {
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
/**
 * The IVs of a wild SloppyMon, from its species and the number between 0 and 1 its level comes
 * from. A field individual draws that number when it appears (`wildRoll`), a step encounter
 * draws it from the rng as before: the same number always gives the same individual, and no
 * further number is drawn.
 */
export function wildIvs(species, roll) {
  float.setFloat64(0, Number.isFinite(roll) ? roll : 0.5);
  const h = mix(trailHash(`${species}:${float.getUint32(0)}:${float.getUint32(4)}:values`));
  return {
    attack: h >>> 28,
    defense: (h >>> 24) & 15,
    speed: (h >>> 20) & 15,
    special: (h >>> 16) & 15,
  };
}
