import { LEGENDARIES, MOVES, SPECIES } from './content.js';
import { hideoutFlags } from './hideout.js';

export const VERSION = 1;
export const PARTY_LIMIT = 6;
export const POTION_HEAL = 30;
export const SPAWN = Object.freeze({ x: 0, z: 99 });
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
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
function currentMoves(spec, level) {
  return spec.learnset
    .map((slot) => slot.filter((m) => m.level <= level).at(-1)?.name)
    .filter(Boolean);
}
export function createMonster(species, level = 5, palletPartner = false) {
  if (!Object.hasOwn(SPECIES, species) || !Number.isFinite(level)) return null;
  level = clamp(Math.trunc(level), 1, 100);
  const spec = SPECIES[species];
  const [hp, attack, defense, special, speed] = spec.base.map((b) =>
    Math.floor(((2 * b + 15) * level) / 100),
  );
  const maxHp = hp + level + 10;
  return {
    species,
    types: [...spec.types],
    level,
    hp: maxHp,
    maxHp,
    attack: attack + 5,
    defense: defense + 5,
    special: special + 5,
    speed: speed + 5,
    xp: 0,
    xpNext: xpForNext(level),
    status: null,
    sleepTurns: 0,
    ...(palletPartner && species === 'Pikachu' && { palletPartner: true }),
    moves: (palletPartner && species === 'Pikachu' && level <= 6
      ? ['Thunder Shock', 'Growl', ...(level === 6 ? ['Tail Whip'] : [])]
      : currentMoves(spec, level)).map((name) => moveSlot(name)),
  };
}
// Exact save keys and initial values. Optional events never gate the badges or the League.
export const STORY_FLAGS = Object.freeze({
  ...hideoutFlags,
  parcel: false,
  dex: false, // Carrying Oak’s parcel / delivered and registered the Pokédex.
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
  return `Your team blacked out. You woke at your last healing spot with your whole party restored${fee ? `; travel cost ₽${fee}` : ''}.`;
}
/** XP is progress toward the next level, not lifetime XP. The traveling team shares battle experience. */
export function grantXp(
  state,
  mon,
  amount,
  lines,
  { evolve = true, maxLevel = 100, onEvolution } = {},
) {
  if (mon.level >= maxLevel) return;
  mon.xp += Math.max(0, Math.trunc(amount));
  let leveled = false;
  while (mon.level < maxLevel && mon.xp >= xpForNext(mon.level)) {
    mon.xp -= xpForNext(mon.level);
    const old = mon.species,
      oldHP = mon.hp,
      oldMax = mon.maxHp,
      oldMoves = mon.moves;
    let next = old;
    const evo = SPECIES[old].evolution;
    if (evolve && evo && mon.level + 1 >= evo.level) next = evo.species;
    const grown = createMonster(next, mon.level + 1, mon.palletPartner);
    for (const m of grown.moves) {
      const previous = oldMoves.find((p) => p.name === m.name);
      if (previous) m.pp = previous.pp;
    }
    const learned = grown.moves
      .filter((m) => !oldMoves.some((o) => o.name === m.name))
      .map((m) => m.name);
    const xp = mon.xp;
    Object.assign(mon, grown, {
      xp: grown.level === maxLevel ? 0 : xp,
      hp: oldHP > 0 ? Math.min(grown.maxHp, oldHP + Math.max(0, grown.maxHp - oldMax)) : 0,
      status: mon.status,
      sleepTurns: mon.sleepTurns,
    });
    if (old !== next) {
      record(state.dex, next, true);
      lines.push(`${old} evolved into ${next}!`);
      onEvolution?.(old, next, mon.level); // transient observation, never part of the save
    }
    if (learned.length) lines.push(`${next} learned ${learned.join(' and ')}.`);
    leveled = true;
  }
  if (leveled) lines.push(`${mon.species} reached Lv. ${mon.level}.`);
}
export function switchLead(state, index) {
  if (state.battle) return message('Use Switch in battle.');
  const mon = Number.isInteger(index) && state.party[index];
  if (!mon) return message('Choose a partner in your party.');
  if (!mon.hp) return message(`${mon.species} needs a Pokémon Center first.`);
  if (index === 0) return message(`${mon.species} is already leading.`);
  [state.party[0], state.party[index]] = [mon, state.party[0]];
  return message(`${mon.species} is now your lead partner.`, { ok: true });
}
export function applyPotion(state, index) {
  if (state.bag.potions <= 0) return message('No Potions left. The Poké Mart sells more.');
  const mon = Number.isInteger(index) && state.party[index];
  if (!mon) return message('Choose a partner in your party.');
  if (!mon.hp) return message('A fainted partner needs a Pokémon Center.');
  if (mon.hp >= mon.maxHp) return message(`${mon.species} already has full HP.`);
  const hp = Math.min(POTION_HEAL, mon.maxHp - mon.hp);
  state.bag.potions--;
  mon.hp += hp;
  return message(`${mon.species} recovered ${hp} HP with a Potion.`, { ok: true });
}
export function usePotion(state, index = 0) {
  if (state.battle) return message('Choose Potion in the battle menu.');
  return applyPotion(state, index);
}
/** Omit partyIndex to withdraw; a full party swaps its last partner. Explicit index swaps anywhere. */
export function swapBox(
  state,
  boxIndex,
  partyIndex = state.party.length < PARTY_LIMIT ? -1 : PARTY_LIMIT - 1,
) {
  if (state.battle) return message('The storage link is offline during battle.');
  if (!Number.isInteger(boxIndex) || !state.box[boxIndex])
    return message('Choose a Pokémon in storage.');
  if (partyIndex !== -1 && (!Number.isInteger(partyIndex) || !state.party[partyIndex]))
    return message('Choose a party slot to swap.');
  const incoming = state.box[boxIndex];
  if (partyIndex === -1) {
    if (state.party.length >= PARTY_LIMIT)
      return message('Your party is full. Select a partner to swap.');
    state.party.push(...state.box.splice(boxIndex, 1));
    return message(`${incoming.species} moved from storage to your party.`, { ok: true });
  }
  const outgoing = state.party[partyIndex];
  if (!incoming.hp && !state.party.some((p, i) => i !== partyIndex && p.hp > 0))
    return message('Keep at least one battle-ready partner.');
  [state.party[partyIndex], state.box[boxIndex]] = [incoming, outgoing];
  return message(`${incoming.species} joined the party; ${outgoing.species} went to storage.`, {
    ok: true,
  });
}
export function deposit(state, partyIndex) {
  if (state.battle) return message('The storage link is offline during battle.');
  if (!Number.isInteger(partyIndex) || !state.party[partyIndex])
    return message('Choose a partner to store.');
  if (!state.party.some((p, i) => i !== partyIndex && p.hp > 0))
    return message('Keep at least one battle-ready partner.');
  const [mon] = state.party.splice(partyIndex, 1);
  state.box.push(mon);
  return message(`${mon.species} moved to storage.`, { ok: true });
}
