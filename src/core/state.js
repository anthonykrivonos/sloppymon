import { GYMS, LEAGUE, LEGENDARIES, MOVES, SPECIES } from './content.js';
import { learnMove } from './moves.js';
import { learnedAt, learnedOnEvolving, movesAt } from './learnsets.js';
import { hideoutFlags } from './hideout.js';
import { moveName, speciesName } from '../locales/names/index.js';
import { copy } from '../locales/battle/index.js';
import { knownTemperament } from './temperament.js';
import { readEvs, readIvs, statsFor } from './values.js';

export const VERSION = 2; // 2: no stored string holds the old franchise word (save-migration.js)
export const PARTY_LIMIT = 6;
export const POTION_HEAL = 30;
export const SPAWN = Object.freeze({ x: 0, z: 99 });
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
/** What the step from `level` to the next costs in experience. */
export const xpForNext = (level) => (level >= 100 ? 0 : 12 + 4 * level);
export const message = (text, extra = {}) => ({ text, ...extra });
export function unit(rng) {
  const n = rng();
  return Number.isFinite(n) ? clamp(n, 0, 1 - Number.EPSILON) : 0.5;
}

// Attacking type -> [strong against, resisted by, cannot hit]. No Steel, Dark or Fairy in Kanto.
const matchups = {
  normal: ['', 'rock', 'ghost'],
  fighting: ['normal ice rock', 'poison flying psychic bug', 'ghost'],
  flying: ['fighting bug grass', 'rock electric', ''],
  poison: ['grass bug', 'poison ground rock ghost', ''],
  ground: ['poison rock fire electric', 'bug grass', 'flying'],
  rock: ['flying bug fire ice', 'fighting ground', ''],
  bug: ['grass psychic poison', 'fighting flying ghost fire', ''],
  ghost: ['ghost', '', 'normal psychic'],
  fire: ['bug grass ice', 'rock fire water dragon', ''],
  water: ['ground rock fire', 'water grass dragon', ''],
  grass: ['ground rock water', 'flying poison bug fire grass dragon', ''],
  electric: ['flying water', 'grass electric dragon', 'ground'],
  psychic: ['fighting poison', 'psychic', ''],
  ice: ['flying ground grass dragon', 'water ice', ''],
  dragon: ['dragon', '', ''],
};
const chart = Object.fromEntries(
  Object.entries(matchups).map(([name, row]) => [
    name,
    row.map((s) => new Set(s.split(' ').filter(Boolean))),
  ]),
);
/** Accept a move type and a species, monster, type string, or array of defending types. */
export function typeEffectiveness(type, target) {
  const row = chart[String(type).toLowerCase()];
  if (!Array.isArray(row)) return 1;
  let types = Array.isArray(target) ? target : target?.types;
  if (!Array.isArray(types))
    types = typeof target === 'string' ? (SPECIES[target]?.types ?? [target]) : [];
  return types.reduce((n, t) => {
    const s = String(t).toLowerCase();
    return n * (row[2].has(s) ? 0 : row[0].has(s) ? 2 : row[1].has(s) ? 0.5 : 1);
  }, 1);
}
export function moveSlot(name, pp) {
  const m = MOVES[name];
  return {
    name,
    type: m.type,
    power: m.power,
    category: m.category,
    accuracy: m.accuracy,
    pp: pp ?? m.maxPp,
    maxPp: m.maxPp,
  };
}
/**
 * `values` gives an individual what is its own: its field `temperament`, and its numbers
 * (src/core/values.js): `ivs`, the `evs` it has earned, and `evsApplied`, the EVs its stats are
 * made with. Any monster can be passed. Without IVs it is neutral and has the stats the species
 * has always had at that level.
 */
export function createMonster(species, level = 5, palletPartner = false, values = null) {
  if (!Object.hasOwn(SPECIES, species) || !Number.isFinite(level)) return null;
  level = clamp(Math.trunc(level), 1, 100);
  const spec = SPECIES[species];
  const ivs = readIvs(values?.ivs),
    evs = readEvs(values?.evs),
    evsApplied = evs && readEvs(values?.evsApplied, evs);
  const { maxHp, attack, defense, special, speed } = statsFor(species, level, ivs, evsApplied);
  return {
    species,
    types: [...spec.types],
    level,
    hp: maxHp,
    maxHp,
    attack,
    defense,
    special,
    speed,
    xp: 0,
    xpNext: xpForNext(level),
    status: null,
    sleepTurns: 0,
    ...(palletPartner && species === 'Pikachu' && { palletPartner: true }),
    // What its species knows at this level (src/core/learnsets.js), raised or met wild.
    moves: movesAt(species, level, spec.types).map((name) => moveSlot(name)),
    // Optional, and always in this order after the moves: a save reads back as it was written.
    ...(knownTemperament(values?.temperament) && { temperament: values.temperament }),
    ...(ivs && { ivs }),
    ...(evs && { evs }),
    ...(evsApplied && { evsApplied }),
  };
}
// Exact save keys and initial values. Optional events never gate the badges or the League.
export const STORY_FLAGS = Object.freeze({
  ...hideoutFlags,
  parcel: false,
  dex: false, // Carrying Oak’s parcel / delivered and registered the Sloppydex.
  blue: false,
  blueRoute22: false, // Optional rival wins affect Blue’s Champion team.
  jessie: false, // Existing Mt. Moon / Silph encounter; not the Tower duo.
  towerRival: false, // Only the distinct 2F encounter, never inferred from reaching an upper floor.
  towerSpirit: false,
  towerRockets: false,
  fujiHome: false,
  flute: false, // Unique key item; keep earlier editions’ already-owned Flutes.
  snorlax: false, // Existing Route 16 site, independent of Route 12.
  snorlax12: false,
  giftBulbasaur: false,
  giftCharmander: false,
  giftSquirtle: false,
  museumFossil: false,
  bugcatcher: false,
  hiker: false,
  swimmer: false,
  route2Scouted: false,
  ...Object.fromEntries(Object.values(LEGENDARIES).map((site) => [site.flag, false])),
  leagueStep: 0,
  champion: false, // League opponents defeated (0–5) / entered Hall of Fame.
});
export function createGame() {
  return {
    version: VERSION,
    player: { ...SPAWN, facing: 0 },
    lastCenter: { ...SPAWN },
    party: [createMonster('Pikachu', 5)],
    box: [],
    dayCare: null,
    bag: { balls: 0, potions: 3 },
    money: 500,
    badges: [],
    dex: { seen: ['Pikachu'], caught: ['Pikachu'] },
    flags: { ...STORY_FLAGS },
    beaten: [], // ids of the ordinary trainers already defeated
    battle: null,
  };
}
export function record(dex, species, caught = false) {
  if (!dex.seen.includes(species)) dex.seen.push(species);
  if (caught && !dex.caught.includes(species)) dex.caught.push(species);
}
/** Register a capture or gift and return 'party' or 'box'. Callers should award a given story gift once. */
export function joinParty(state, mon) {
  record(state.dex, mon.species, true);
  if (state.party.length < PARTY_LIMIT) {
    state.party.push(mon);
    return 'party';
  }
  state.box.push(mon);
  return 'box';
}
export function heal(mon) {
  mon.hp = mon.maxHp;
  mon.status = null;
  mon.sleepTurns = 0;
  for (const move of mon.moves) move.pp = move.maxPp;
}
export function rest(state) {
  state.party.forEach(heal);
}
export function blackout(state) {
  const fee = Math.min(80, Math.floor(state.money / 5));
  state.money -= fee;
  state.battle = null;
  Object.assign(state.player, state.lastCenter ?? SPAWN);
  rest(state);
  return fee ? copy('state.blackoutFee', { fee }) : copy('state.blackout');
}
/** How far past the next leader's strongest the player's badges vouch for a level. */
export const VOUCH_MARGIN = 2;
/** What a creature above the vouched level keeps of the experience it earns: 3 percent. */
export const VOUCH_REST = 0.03;
/**
 * The level the player's badges vouch for: two above the strongest of the next leader, with
 * all eight badges two above the strongest of the Champion, and no limit for a Champion. A
 * party member above it keeps 3 percent of its experience (`vouchFactor`), so the story's
 * own opponents cannot carry a team far past the gym it is on its way to (docs/BALANCE.md).
 */
export function vouchedLevel(state) {
  if (state?.flags?.champion) return 100;
  const next = GYMS[Math.min(GYMS.length, state?.badges?.length || 0)] ?? LEAGUE.at(-1);
  return Math.min(100, Math.max(...next.team.map(([, level]) => level)) + VOUCH_MARGIN);
}
/** What is left of a gain for a creature of `level` when the badges vouch for `cap`. */
export const vouchFactor = (level, cap = 100) => (level > cap ? VOUCH_REST : 1);
/** How many moves may wait for an answer at once (docs/MOVES.md, Four moves). */
export const LEARNING_LIMIT = 8;
/** Keeps the moves a creature is waiting to learn as the last thing written of it, so that a
 * save reads back as it was written; none waiting, no field. */
export function setLearning(mon, list) {
  delete mon.learning;
  if (list?.length) mon.learning = list.slice(0, LEARNING_LIMIT);
}
/**
 * The first party member that knows four moves and is waiting to learn another, with the
 * move: { index, mon, move }, or null. Its trainer answers with `settleMove`.
 */
export function pendingMove(state) {
  for (let index = 0; index < (state?.party?.length || 0); index++) {
    const mon = state.party[index],
      move = Array.isArray(mon?.learning) ? mon.learning[0] : null;
    if (move) return { index, mon, move };
  }
  return null;
}
/**
 * The answer to "forget which move?" for the party member at `index`: `forget` is the place
 * (0 to 3) of the move that makes room, or null to give the new move up. One move at a time,
 * in the order they were met. Never during a fight: the report after it asks.
 */
export function settleMove(state, index, forget = null) {
  const mon = Number.isInteger(index) ? state.party[index] : null,
    move = Array.isArray(mon?.learning) ? mon.learning[0] : null;
  if (!move) return message(copy('state.noMoveWaiting'));
  if (state.battle) return message(copy('state.moveAfterFight'));
  const species = speciesName(mon.species),
    rest = mon.learning.slice(1);
  // Nothing to choose: it has learned the move since, or has room for it after all.
  if (mon.moves.some((m) => m.name === move)) {
    setLearning(mon, rest);
    return message(copy('state.learned', { species, moves: moveName(move) }), { ok: true, learned: move, forgot: null });
  }
  if (mon.moves.length < 4) {
    mon.moves.push(moveSlot(move));
    setLearning(mon, rest);
    return message(copy('state.learned', { species, moves: moveName(move) }), { ok: true, learned: move, forgot: null });
  }
  if (forget === null) {
    setLearning(mon, rest);
    return message(copy('state.gaveUpMove', { species, move: moveName(move) }), { ok: true, learned: null, forgot: null });
  }
  if (!Number.isInteger(forget) || !mon.moves[forget]) return message(copy('state.chooseMoveToForget'));
  const old = mon.moves[forget].name;
  mon.moves[forget] = moveSlot(move);
  setLearning(mon, rest);
  return message(copy('state.learnedOver', { species, move: moveName(move), old: moveName(old) }), {
    ok: true,
    learned: move,
    forgot: old,
  });
}
/**
 * XP is progress toward the next level, not lifetime XP. The traveling team shares battle
 * experience. With `choose` (a party member in a fight) a move met with four already known is
 * not learned over another: it waits in `mon.learning` for its trainer's answer (`settleMove`).
 * Without it (the Day Care, and how every wild and trainer's creature is made) the rule of
 * src/core/moves.js makes room.
 */
export function grantXp(
  state,
  mon,
  amount,
  lines,
  { evolve = true, maxLevel = 100, onEvolution, choose = false, vouched = 100 } = {},
) {
  if (mon.level >= maxLevel) return;
  mon.xp += Math.max(0, Math.trunc(amount));
  let leveled = false;
  // What was earned at or below the vouched level was earned in full. The part of it that
  // is left over on the level above is cut like anything earned there.
  const full = mon.level <= vouched;
  while (mon.level < maxLevel && mon.xp >= xpForNext(mon.level)) {
    mon.xp -= xpForNext(mon.level);
    const old = mon.species,
      oldHP = mon.hp,
      oldMax = mon.maxHp,
      oldMoves = mon.moves;
    let next = old;
    const evo = SPECIES[old].evolution;
    if (evolve && evo && mon.level + 1 >= evo.level) next = evo.species;
    // A new level (and a new species) is made with the EVs earned so far.
    const grown = createMonster(next, mon.level + 1, mon.palletPartner, {
      ivs: mon.ivs,
      evs: mon.evs,
      evsApplied: mon.evs,
    });
    // It keeps the moves it has. A level teaches what the species learns at exactly that
    // level; evolving teaches what the new form would otherwise have missed. With four moves
    // known the earliest makes room, never the strongest attack (src/core/moves.js).
    let known = oldMoves.map((m) => m.name);
    const told = [],
      waiting = Array.isArray(mon.learning) ? [...mon.learning] : [],
      asked = [];
    for (const name of [
      ...learnedAt(old, grown.level),
      ...(old !== next ? learnedOnEvolving(old, next, grown.level) : []),
    ]) {
      if (choose && known.length >= 4) {
        // Its trainer chooses what makes room, or that nothing does.
        if (!known.includes(name) && !waiting.includes(name)) {
          waiting.push(name);
          asked.push(name);
        }
        continue;
      }
      const after = learnMove(known, name, grown.types);
      if (after === known) continue;
      told.push({ name, forgot: known.find((m) => !after.includes(m)) ?? null });
      known = after;
    }
    grown.moves = known.map((name) => oldMoves.find((m) => m.name === name) ?? moveSlot(name));
    const xp = mon.xp;
    Object.assign(mon, grown, {
      xp: grown.level === maxLevel ? 0 : xp,
      hp: oldHP > 0 ? Math.min(grown.maxHp, oldHP + Math.max(0, grown.maxHp - oldMax)) : 0,
      status: mon.status,
      sleepTurns: mon.sleepTurns,
    });
    if (choose) setLearning(mon, waiting);
    if (full && mon.level === vouched + 1) mon.xp = Math.floor(mon.xp * vouchFactor(mon.level, vouched));
    if (old !== next) {
      record(state.dex, next, true);
      lines.push(copy('state.evolved', { from: speciesName(old), to: speciesName(next) }));
      onEvolution?.(old, next, mon.level); // transient observation, never part of the save
    }
    // A move that was learned and gave way again at the same level is not told.
    const kept = told.filter((t) => known.includes(t.name)),
      plain = kept.filter((t) => !t.forgot);
    if (plain.length)
      lines.push(
        copy('state.learned', {
          species: speciesName(next),
          moves: plain
            .map((t) => moveName(t.name))
            .reduce((listed, name) => copy('state.moveAnd', { first: listed, next: name })),
        }),
      );
    for (const t of kept.filter((t) => t.forgot))
      lines.push(
        copy('state.learnedOver', {
          species: speciesName(next),
          move: moveName(t.name),
          old: moveName(t.forgot),
        }),
      );
    for (const name of asked.slice(0, LEARNING_LIMIT))
      if (mon.learning?.includes(name))
        lines.push(copy('state.wantsToLearn', { species: speciesName(next), move: moveName(name) }));
    leveled = true;
  }
  if (leveled)
    lines.push(copy('state.reachedLevel', { species: speciesName(mon.species), level: mon.level }));
}
export function switchLead(state, index) {
  if (state.battle) return message(copy('state.leadInBattle'));
  const mon = Number.isInteger(index) && state.party[index];
  if (!mon) return message(copy('state.leadChoose'));
  if (!mon.hp)
    return message(copy('state.leadNeedsCenter', { species: speciesName(mon.species) }));
  if (index === 0) return message(copy('state.leadAlready', { species: speciesName(mon.species) }));
  [state.party[0], state.party[index]] = [mon, state.party[0]];
  return message(copy('state.leadNow', { species: speciesName(mon.species) }), { ok: true });
}
export function applyPotion(state, index) {
  if (state.bag.potions <= 0) return message(copy('state.noPotions'));
  const mon = Number.isInteger(index) && state.party[index];
  if (!mon) return message(copy('state.potionChoose'));
  if (!mon.hp) return message(copy('state.potionFainted'));
  if (mon.hp >= mon.maxHp)
    return message(copy('state.potionFull', { species: speciesName(mon.species) }));
  const hp = Math.min(POTION_HEAL, mon.maxHp - mon.hp);
  state.bag.potions--;
  mon.hp += hp;
  return message(copy('state.potionUsed', { species: speciesName(mon.species), amount: hp }), {
    ok: true,
  });
}
export function usePotion(state, index = 0) {
  if (state.battle) return message(copy('state.potionInBattle'));
  return applyPotion(state, index);
}
/** Omit partyIndex to withdraw; a full party swaps its last partner. Explicit index swaps anywhere. */
export function swapBox(
  state,
  boxIndex,
  partyIndex = state.party.length < PARTY_LIMIT ? -1 : PARTY_LIMIT - 1,
) {
  if (state.battle) return message(copy('state.storageOffline'));
  if (!Number.isInteger(boxIndex) || !state.box[boxIndex])
    return message(copy('state.storageChoose'));
  if (partyIndex !== -1 && (!Number.isInteger(partyIndex) || !state.party[partyIndex]))
    return message(copy('state.storageChooseSlot'));
  const incoming = state.box[boxIndex];
  if (partyIndex === -1) {
    if (state.party.length >= PARTY_LIMIT)
      return message(copy('state.storagePartyFull'));
    state.party.push(...state.box.splice(boxIndex, 1));
    return message(copy('state.storageWithdrawn', { species: speciesName(incoming.species) }), {
      ok: true,
    });
  }
  const outgoing = state.party[partyIndex];
  if (!incoming.hp && !state.party.some((p, i) => i !== partyIndex && p.hp > 0))
    return message(copy('state.storageKeepOne'));
  [state.party[partyIndex], state.box[boxIndex]] = [incoming, outgoing];
  return message(
    copy('state.storageSwapped', {
      incoming: speciesName(incoming.species),
      outgoing: speciesName(outgoing.species),
    }),
    { ok: true },
  );
}
export function deposit(state, partyIndex) {
  if (state.battle) return message(copy('state.depositOffline'));
  if (!Number.isInteger(partyIndex) || !state.party[partyIndex])
    return message(copy('state.depositChoose'));
  if (!state.party.some((p, i) => i !== partyIndex && p.hp > 0))
    return message(copy('state.depositKeepOne'));
  const [mon] = state.party.splice(partyIndex, 1);
  state.box.push(mon);
  return message(copy('state.deposited', { species: speciesName(mon.species) }), { ok: true });
}
