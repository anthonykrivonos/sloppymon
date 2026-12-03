// What a test presses when it only wants a fight to go a certain way: the slot of the move
// that should take the most off the opponent, read from the same estimate a player's move
// button shows. A move that would knock its own user out is never the choice.
import { MOVES, battleAction, estimateDamage } from '../../src/core/game.js';
import { moveSlot } from '../../src/core/state.js';

/** The index of the partner's most damaging usable move against `foe` (0 when none deals damage). */
export function strongest(mon, foe) {
  let best = 0,
    top = -1;
  mon.moves.forEach((slot, i) => {
    const move = MOVES[slot.name];
    if (!slot.pp || move.explode || move.charge || move.recharge) return;
    const damage = (estimateDamage(mon, foe, slot) * move.accuracy) / 100;
    if (damage > top) [best, top] = [i, damage];
  });
  return best;
}
/** One turn with the partner's most damaging move. */
export const strike = (game, rng) =>
  battleAction(game, { type: 'move', index: strongest(game.party[game.battle.active], game.battle.enemy) }, rng);
/** Fights on with the most damaging move until the fight is over or `turns` have passed; the last result. */
export function fightOn(game, rng, turns = 40) {
  let result;
  for (let i = 0; game.battle && i < turns; i++) result = strike(game, rng);
  return result;
}
/** The index of a move the partner knows, by ID; throws when it does not know it. */
export function slotOf(mon, id) {
  const index = mon.moves.findIndex((slot) => slot.name === id);
  if (index < 0) throw new Error(`${mon.species} does not know ${id}: ${mon.moves.map((m) => m.name).join(', ')}`);
  return index;
}
/** A repeatable stream of numbers for a fight that must simply be won: no constant can stall it. */
export function seeded(n = 2024) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const NEUTRAL_VOL = Object.freeze({
  confused: 0,
  seeded: false,
  toxic: 0,
  flinch: false,
  recharge: false,
  charging: null,
  away: false,
  lock: null,
  lockMove: null,
  lockTurns: 0,
  lockDamage: 0,
  substitute: 0,
  reflect: false,
  lightScreen: false,
  mist: false,
  focus: false,
  disabled: null,
  disabledTurns: 0,
  mimic: -1,
  converted: null,
  lastMove: null,
  hurt: 0,
  hurtBy: null,
});
/**
 * A fight as a save from before the complete move rules wrote it, with what such a fight
 * reads back as today: the same fight, plus the newer optional fields at their neutral values
 * (accuracy and evasion stages of 0, no turn states on either side, no scattered coins).
 */
export function withNeutralStates(battle) {
  if (!battle) return battle;
  // In the order a fight is written: the newer fields stand before the log.
  const { log, ...kept } = battle,
    stages = (old) => ({ ...old, accuracy: old.accuracy ?? 0, evasion: old.evasion ?? 0 });
  return {
    ...kept,
    enemy: withCurrentMoves([battle.enemy])[0],
    remaining: withCurrentMoves(battle.remaining),
    playerStages: stages(battle.playerStages),
    enemyStages: stages(battle.enemyStages),
    playerVol: { ...NEUTRAL_VOL },
    enemyVol: { ...NEUTRAL_VOL },
    coins: 0,
    log,
  };
}
/** A whole save of an older edition as it is written back today: version 2, key for key in order. */
export function asWrittenToday(save) {
  return {
    ...save,
    version: 2,
    party: withCurrentMoves(save.party),
    box: withCurrentMoves(save.box),
    battle: withNeutralStates(save.battle),
  };
}
/**
 * Monsters as an older save wrote them, with what they read back as today: the same moves in
 * the same order with the PP they had, and each move's type, power, accuracy and PP limit as
 * the move table now has them (no number of a move is ever read from a save).
 */
export function withCurrentMoves(party) {
  return party.map((mon) => ({
    ...mon,
    moves: mon.moves.map((slot) => {
      if (mon.form) return slot; // a copied move keeps its five PP
      const now = moveSlot(slot.name);
      return { ...now, pp: Math.min(slot.pp, now.maxPp) };
    }),
  }));
}
