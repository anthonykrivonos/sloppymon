// How a turn of a fight is shown: the rules report it as beats (src/core/battle.js), and each
// beat is acted out in order, with time enough to see it and to read its line.
import { ROCK_FROM, ROCK_EACH } from './render/effect-kit.js';
import { moveTiming } from './moves/scores.js';
import { moveName, speciesName } from './locales/names/index.js';
import { copy } from './locales/battle/index.js';

/** Seconds from wind-up to release, in flight, and from contact to a settled ball. */
export const BALL = { release: 0.3, fly: 0.5, shut: 1.7 };
export const ballLands = () => BALL.fly + BALL.release;
/** Seconds after it lands at which a ball that does not hold bursts open again. */
export const breakout = (shakes) => (ROCK_FROM + ROCK_EACH * shakes) * BALL.shut;
// The trainer's command is separate from the named move's wind-up, flight and recovery.
export const STRIKE = Object.freeze({ command: 0.27, lasts: 0.39, lands: 0.195 }); // legacy anonymous beats only
/** A wild SloppyMon needs no command. A trainer points before their partner moves. */
export const moveStarts = (beat) => (beat.side !== 'foe' || beat.trainer ? STRIKE.command : 0);

const acting = {
  stuck: 0.8,
  faint: 1.0,
  send: 0.9,
  switch: 1.25,
  item: 1.0,
  hurt: 0.75,
  ail: 0.75,
  heal: 0.8,
  text: 0,
};
/** Seconds a line of this length needs to be read. Every timed scene uses this one rule. */
export const readSeconds = (text = '') => Math.min(1.7, 0.4 + 0.014 * text.length);
/**
 * Seconds a new fight needs before its first command is acted on: the ball's release and the
 * send-out light (src/encounter-scene.js, the `arrive` beat). A command chosen sooner is kept
 * and played when the light has finished; it never cuts the arrival short.
 */
export const arrivalSeconds = () => BALL.release + 0.5;
/** Seconds for the cheer or the slump after the last beat of a fight that is won or lost. */
export const closingSeconds = (won, trainer) => (won || trainer ? 1.2 : 0.9);
/** How long a beat stays on screen: long enough to act it out and to read its line. */
export function beatSeconds(beat) {
  const read = readSeconds(beat.text || '');
  const act = acting[beat.kind] ?? 0;
  if (beat.kind === 'move') {
    const t = moveTiming(beat),
      start = moveStarts(beat);
    const rest = (beat.text?.length || 0) - (lead(beat)?.length || 0);
    // Leave room to read the result AFTER the landing, not during the wind-up. The result is
    // typed on from the lead (src/ui/fight.js): the time to type it at the ordinary pace, and
    // a moment to read it. A critical hit and a type note make a line long; it still gets all.
    return Math.max(
      1.05,
      read,
      start + t.end + 0.04,
      start + t.land + Math.min(2.2, 0.45 + Math.max(0, rest) * 0.024),
    );
  }
  if (beat.kind === 'ball')
    return ballLands() + (beat.caught ? BALL.shut + 0.75 : breakout(beat.shakes) + 0.6);
  return Math.max(act, read);
}
/** Seconds into a beat at which its result shows: the bars move, a ball gives its answer. */
export function impact(beat) {
  if (beat.kind === 'move')
    return moveStarts(beat) + (beat.move ? moveTiming(beat).land : STRIKE.lands);
  if (beat.kind === 'heal' && beat.cause === 'drain') return 0.32;
  if (beat.kind === 'ball') return ballLands() + (beat.caught ? BALL.shut : breakout(beat.shakes));
  if (beat.kind === 'send' || beat.kind === 'switch') return beat.kind === 'switch' ? 0.5 : 0.12;
  if (beat.kind === 'item') return 0.3;
  return 0;
}
/** What the text box says while a beat's own line would give its ending away. */
export function lead(beat) {
  if (beat.kind === 'ball') return copy('turn.threwBall');
  if (beat.result === 'study') return `Animation study: ${beat.move}.`;
  if (beat.lead === false) return null;
  const actor = (beat.side === 'foe' ? beat.foe : beat.own)?.species;
  // A later blow of a move that strikes more than once, and a move that goes on by itself.
  if (beat.kind === 'move' && actor && beat.hit > 1) return copy('turn.again', { species: speciesName(actor) });
  if (beat.kind === 'move' && actor && beat.move && beat.again)
    return copy('turn.goesOn', { species: speciesName(actor), move: moveName(beat.move) });
  if (beat.kind === 'move' && actor && beat.move)
    return copy('turn.used', { species: speciesName(actor), move: moveName(beat.move) });
  if (beat.kind === 'heal' && beat.cause === 'drain' && actor)
    return copy('turn.drainReturned', { species: speciesName(actor) });
  return null;
}
/**
 * Splits the beats of a turn. While the fight goes on, all of them are acted out. When it is
 * over, the closing lines (experience, prize money, a badge) are told afterwards instead.
 * Returns { acted: [beat], told: text }.
 */
export function script(beats = [], over = false) {
  if (!beats.length) return { acted: [], told: '' };
  if (!over) return { acted: beats, told: beats.at(-1).text };
  let last = beats.length - 1;
  while (last >= 0 && beats[last].kind === 'text') last--;
  const told = beats
    .slice(last + 1)
    .map((b) => b.text)
    .join(' ');
  return { acted: beats.slice(0, last + 1), told: told || beats.at(-1).text };
}
/**
 * Brings what the status plates show up to a beat. `shown` is { party, battle }, a copy made
 * before the turn was played; the rules' own state is already at the end of the turn.
 */
export function showBeat(shown, beat) {
  const b = shown.battle;
  if (!b) return shown;
  if (beat.own && Number.isInteger(beat.active) && shown.party[beat.active]) {
    b.active = beat.active;
    Object.assign(shown.party[beat.active], { hp: beat.own.hp, status: beat.own.status });
  }
  if (beat.foe) {
    if (beat.kind === 'send' && beat.side === 'foe') {
      b.enemy = { ...b.enemy, ...beat.foe };
      b.defeated = (b.defeated || 0) + 1;
    } else Object.assign(b.enemy, { hp: beat.foe.hp, status: beat.foe.status });
  }
  return shown;
}
