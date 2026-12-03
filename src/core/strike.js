// The arithmetic of a blow, as the original Yellow does it (engine/battle/core.asm of the
// public disassembly): whole numbers and the same rounding, so a figure here is the figure
// the cartridge would give. Nothing here changes a fight; src/core/battle.js calls these.
// Every departure from the original is listed in docs/MOVES.md.
import { SPECIES } from './content.js';
import { clamp, typeEffectiveness } from './state.js';

/** A stat stage from -6 to +6 as hundredths of the stat (data/battle/stat_modifiers.asm). */
export const STAGE_RATIO = Object.freeze([25, 28, 33, 40, 50, 66, 100, 150, 200, 250, 300, 350, 400]);
export const STAT_CAP = 999;
/** A stat after its stage: never below 1, never above 999. */
export const staged = (value, stage = 0) =>
  clamp(Math.floor((value * STAGE_RATIO[clamp(Math.trunc(stage) || 0, -6, 6) + 6]) / 100), 1, STAT_CAP);
/** The random factor of a blow runs over these 39 values, out of 255. */
export const ROLL_MIN = 217,
  ROLL_MAX = 255;
export const PARALYSIS_SPEED = 4; // the divisor
export const BURN_ATTACK = 2;

/** The speed that decides who moves first: its stage, then a quarter if paralysed. */
export function turnSpeed(mon, stages = {}) {
  const speed = staged(mon.speed, stages.speed);
  return mon.status === 'paralysis' ? Math.max(1, Math.floor(speed / PARALYSIS_SPEED)) : speed;
}
/**
 * The chance of a critical hit, out of 256, for a species and a move. The original halves the
 * species' base Speed; a sharp move (Slash and its like) has eight times the rate. Focus
 * Energy quarters the rate on the cartridge by a known slip; here it has the intended effect
 * and quadruples it.
 */
export function critThreshold(species, move, focus = false) {
  const half = Math.floor((SPECIES[species]?.base[4] ?? 0) / 2);
  if (move?.sharp) return Math.min(255, half * 8 * (focus ? 4 : 1));
  return focus ? Math.min(255, half * 4) : Math.min(127, half);
}
export const critChance = (species, move, focus) => critThreshold(species, move, focus) / 256;
/** The chance, in whole per cent, that a move lands, with both sides' stages. 100 never misses. */
export function hitPercent(move, accuracy = 0, evasion = 0) {
  const own = Math.floor((move.accuracy * STAGE_RATIO[clamp(accuracy, -6, 6) + 6]) / 100);
  return clamp(Math.floor((own * STAGE_RATIO[6 - clamp(evasion, -6, 6)]) / 100), 1, 100);
}
/**
 * The damage of one blow of a move that uses the damage formula. `roll` is the random factor
 * (217 to 255). A critical hit doubles the level and reads both stats bare: no stage, no burn,
 * no screen. Returns 0 when the type chart leaves nothing.
 *   attacker, defender   monsters (level, attack, defense, special, types, status)
 *   aStages, dStages     the stages of each side
 *   screens              { reflect, lightScreen } of the defender
 */
export function blow(attacker, defender, move, { aStages = {}, dStages = {}, crit = false, roll = ROLL_MAX, screens = {} } = {}) {
  if (!move?.power) return 0;
  const special = move.category === 'special',
    a = special ? 'special' : 'attack',
    d = special ? 'special' : 'defense';
  let atk = attacker[a],
    def = defender[d];
  if (!crit) {
    atk = staged(atk, aStages[a]);
    def = staged(def, dStages[d]);
    if (!special && attacker.status === 'burn') atk = Math.max(1, Math.floor(atk / BURN_ATTACK));
    if (special ? screens.lightScreen : screens.reflect) def *= 2;
  }
  if (move.explode) def = Math.max(1, Math.floor(def / 2));
  if (atk > 255 || def > 255) {
    atk = Math.max(1, Math.floor(atk / 4));
    def = Math.max(1, Math.floor(def / 4));
  }
  const level = attacker.level * (crit ? 2 : 1);
  let damage = Math.floor((Math.floor((2 * level) / 5 + 2) * move.power * atk) / def);
  damage = Math.min(997, Math.floor(damage / 50)) + 2;
  if (attacker.types.includes(move.type)) damage += Math.floor(damage / 2);
  for (const type of defender.types) damage = Math.floor((damage * Math.round(typeEffectiveness(move.type, [type]) * 10)) / 10);
  if (damage > 1) damage = Math.floor((damage * clamp(roll, ROLL_MIN, ROLL_MAX)) / 255);
  return damage;
}
/** What a move that sets its damage deals: 20, 40, the user's level or half of what is left. */
export function setDamage(attacker, defender, move, unit = 0.5) {
  if (move.set === 'level') return attacker.level;
  if (move.set === 'half') return Math.max(1, Math.floor(defender.hp / 2));
  if (move.set === 'psywave') {
    const top = Math.max(1, Math.floor(attacker.level * 1.5) - 1);
    return 1 + Math.floor(clamp(unit, 0, 1 - Number.EPSILON) * top);
  }
  return move.set;
}
