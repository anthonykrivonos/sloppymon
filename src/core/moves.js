// The 165 moves of the original Yellow, as rules. The numbers (type, power, accuracy, PP) and
// the effect of each move are the original's own, read from the public disassembly by
// tools/moves-import.js into src/core/yellow/moves.json and never typed here. This file says
// what each of the original's effect constants MEANS in a fight; src/core/battle.js plays them.
// IDs are this game's stable move IDs, never display names. See docs/MOVES.md.
import reference from './yellow/moves.json';

/** Generation 1 decides physical or special by the type of the move. */
export const SPECIAL_TYPES = Object.freeze(['fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon']);
export const STAGE_STATS = Object.freeze(['attack', 'defense', 'special', 'speed', 'accuracy', 'evasion']);

const stat = (on, key, change) => ({ family: 'stat', on, stat: key, change });
const ail = (status, chance) => ({ family: 'hit', ail: status, chance });
const lower = (key) => ({ family: 'hit', lower: key, chance: 33 });
// One row per effect constant of the original's move table (data/moves/moves.asm).
const EFFECTS = {
  NO_ADDITIONAL_EFFECT: { family: 'hit' },
  TWO_TO_FIVE_ATTACKS_EFFECT: { family: 'hit', hits: 'many' },
  ATTACK_TWICE_EFFECT: { family: 'hit', hits: 2 },
  TWINEEDLE_EFFECT: { family: 'hit', hits: 2, ail: 'poison', chance: 20 },
  PAY_DAY_EFFECT: { family: 'hit', payDay: true },
  BURN_SIDE_EFFECT1: ail('burn', 10),
  BURN_SIDE_EFFECT2: ail('burn', 30),
  FREEZE_SIDE_EFFECT1: ail('freeze', 10),
  PARALYZE_SIDE_EFFECT1: ail('paralysis', 10),
  PARALYZE_SIDE_EFFECT2: ail('paralysis', 30),
  POISON_SIDE_EFFECT1: ail('poison', 20),
  POISON_SIDE_EFFECT2: ail('poison', 40),
  FLINCH_SIDE_EFFECT1: { family: 'hit', flinch: 10 },
  FLINCH_SIDE_EFFECT2: { family: 'hit', flinch: 30 },
  CONFUSION_SIDE_EFFECT: { family: 'hit', confuse: 10 },
  ATTACK_DOWN_SIDE_EFFECT: lower('attack'),
  DEFENSE_DOWN_SIDE_EFFECT: lower('defense'),
  SPEED_DOWN_SIDE_EFFECT: lower('speed'),
  SPECIAL_DOWN_SIDE_EFFECT: lower('special'),
  OHKO_EFFECT: { family: 'hit', ohko: true },
  CHARGE_EFFECT: { family: 'hit', charge: true },
  FLY_EFFECT: { family: 'hit', charge: true, away: true },
  TRAPPING_EFFECT: { family: 'hit', trap: true },
  JUMP_KICK_EFFECT: { family: 'hit', crash: true },
  RECOIL_EFFECT: { family: 'hit', recoil: 4 },
  THRASH_PETAL_DANCE_EFFECT: { family: 'hit', thrash: true },
  HYPER_BEAM_EFFECT: { family: 'hit', recharge: true },
  DRAIN_HP_EFFECT: { family: 'hit', drain: true },
  DREAM_EATER_EFFECT: { family: 'hit', drain: true, dream: true },
  RAGE_EFFECT: { family: 'hit', rage: true },
  EXPLODE_EFFECT: { family: 'hit', explode: true },
  SWIFT_EFFECT: { family: 'hit', sure: true },
  SPECIAL_DAMAGE_EFFECT: { family: 'hit', set: 'level' },
  SUPER_FANG_EFFECT: { family: 'hit', set: 'half' },
  ATTACK_UP1_EFFECT: stat('self', 'attack', 1),
  ATTACK_UP2_EFFECT: stat('self', 'attack', 2),
  DEFENSE_UP1_EFFECT: stat('self', 'defense', 1),
  DEFENSE_UP2_EFFECT: stat('self', 'defense', 2),
  SPEED_UP2_EFFECT: stat('self', 'speed', 2),
  SPECIAL_UP1_EFFECT: stat('self', 'special', 1),
  SPECIAL_UP2_EFFECT: stat('self', 'special', 2),
  EVASION_UP1_EFFECT: stat('self', 'evasion', 1),
  ATTACK_DOWN1_EFFECT: stat('foe', 'attack', -1),
  DEFENSE_DOWN1_EFFECT: stat('foe', 'defense', -1),
  DEFENSE_DOWN2_EFFECT: stat('foe', 'defense', -2),
  SPEED_DOWN1_EFFECT: stat('foe', 'speed', -1),
  ACCURACY_DOWN1_EFFECT: stat('foe', 'accuracy', -1),
  SLEEP_EFFECT: { family: 'status', status: 'sleep' },
  POISON_EFFECT: { family: 'status', status: 'poison' },
  PARALYZE_EFFECT: { family: 'status', status: 'paralysis' },
  CONFUSION_EFFECT: { family: 'confuse' },
  SWITCH_AND_TELEPORT_EFFECT: { family: 'leave' },
  DISABLE_EFFECT: { family: 'disable' },
  MIST_EFFECT: { family: 'guard', guard: 'mist' },
  LIGHT_SCREEN_EFFECT: { family: 'guard', guard: 'lightScreen' },
  REFLECT_EFFECT: { family: 'guard', guard: 'reflect' },
  FOCUS_ENERGY_EFFECT: { family: 'guard', guard: 'focus' },
  LEECH_SEED_EFFECT: { family: 'seed' },
  MIMIC_EFFECT: { family: 'mimic' },
  HEAL_EFFECT: { family: 'heal' },
  HAZE_EFFECT: { family: 'haze' },
  BIDE_EFFECT: { family: 'bide' },
  METRONOME_EFFECT: { family: 'metronome' },
  MIRROR_MOVE_EFFECT: { family: 'mirror' },
  TRANSFORM_EFFECT: { family: 'transform' },
  SPLASH_EFFECT: { family: 'splash' },
  CONVERSION_EFFECT: { family: 'conversion' },
  SUBSTITUTE_EFFECT: { family: 'substitute' },
};
// What the original decides by the move itself and not by its effect constant.
const BY_MOVE = {
  'Quick Attack': { priority: 1 },
  Counter: { family: 'counter', priority: -1 },
  Dig: { away: true },
  'Sonic Boom': { set: 20 },
  'Dragon Rage': { set: 40 },
  Psywave: { set: 'psywave' },
  Toxic: { status: 'toxic' },
  Rest: { rest: true },
  // Struggle is Normal in the original and so can never touch a Ghost. Here it has no type, so
  // that two creatures out of PP can always end their fight (docs/MOVES.md).
  Struggle: { recoil: 2, type: 'typeless' },
  // Thunder Wave is the one status move that asks the type chart (it does nothing to Ground).
  'Thunder Wave': { typed: true },
};
/** The four moves that land a critical hit eight times as often (data/battle/critical_hit_moves.asm). */
export const SHARP_MOVES = Object.freeze([...reference.sharp]);

const moves = Object.create(null);
for (const row of reference.moves) {
  const rule = { ...EFFECTS[row.effect], ...BY_MOVE[row.id] };
  if (!rule.family) throw new Error(`No rule for the effect ${row.effect} of ${row.id}`);
  const damaging = rule.family === 'hit' || rule.family === 'counter' || rule.family === 'bide';
  moves[row.id] = Object.freeze({
    name: row.id,
    number: row.number,
    type: row.type,
    power: row.power,
    accuracy: row.accuracy,
    maxPp: row.pp,
    category: !damaging ? 'status' : SPECIAL_TYPES.includes(row.type) ? 'special' : 'physical',
    effect: row.effect,
    damaging,
    ...rule,
    ...(reference.sharp.includes(row.id) && { sharp: true }),
  });
}
export const MOVES = Object.freeze(moves);
export const MOVE_IDS = Object.freeze(Object.keys(MOVES));
/** The reference rows themselves, for the table test and the public pages. */
export const YELLOW_MOVES = Object.freeze(reference.moves.map((row) => Object.freeze({ ...row })));

/** The learn level in this game of a move the original teaches at `level`. See docs/MOVES.md. */
export const learnLevel = (level) => (level <= 5 ? level : 5 + Math.ceil((level - 5) / 2));

/**
 * How much an attack is worth to the creature that knows it, as one comparable figure: what a
 * use deals on average before the opponent's defenses. Used for two things only: which move a
 * creature with four moves gives up for a new one, and a trainer's choice. 0 for a move that
 * deals no damage.
 */
export function attackWorth(id, types = []) {
  const move = MOVES[id];
  if (!move?.damaging) return 0;
  let power = move.power;
  if (move.set === 'level') power = 45;
  else if (move.set === 'half') power = 50;
  else if (move.set === 'psywave') power = 35;
  else if (typeof move.set === 'number') power = move.set;
  else if (move.ohko) power = 100;
  else if (move.family === 'counter' || move.family === 'bide') power = 30;
  if (move.hits === 'many') power *= 3;
  else if (move.hits === 2) power *= 2;
  if (move.charge || move.recharge) power *= 0.5;
  if (move.explode) power *= 0.25;
  if (move.dream) power *= 0.3;
  if (move.trap) power *= 2;
  if (move.sharp) power *= 1.5;
  const stab = !move.set && !move.ohko && types.includes(move.type) ? 1.5 : 1;
  return (power * stab * move.accuracy) / 100;
}
/**
 * A creature that knows `known` (move IDs, oldest first) learns `id`. With four moves the
 * earliest-learned one makes room, as in the original's Day Care, except that the strongest
 * attack is never the one given up. Returns the new list; the same list when `id` is known.
 */
export function learnMove(known, id, types = []) {
  if (known.includes(id)) return known;
  if (known.length < 4) return [...known, id];
  const all = [...known, id],
    best = all.reduce((top, m) => (attackWorth(m, types) > attackWorth(top, types) ? m : top), all[0]),
    drop = known.findIndex((m) => m !== best || !attackWorth(best, types));
  return [...known.slice(0, drop), ...known.slice(drop + 1), id];
}
