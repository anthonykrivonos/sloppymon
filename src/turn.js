// How a turn of a fight is shown: the rules report it as beats (src/core/battle.js), and each
// beat is acted out in order, with time enough to see it and to read its line.
import { ROCK_FROM, ROCK_EACH } from './render/effect-kit.js';

/** Seconds from wind-up to release, in flight, and from contact to a settled ball. */
export const BALL = { release: 0.3, fly: 0.5, shut: 1.7 };
export const ballLands = (reduced = false) => BALL.fly + (reduced ? 0 : BALL.release);
/** Seconds after it lands at which a ball that does not hold bursts open again. */
export const breakout = (shakes) => (ROCK_FROM + ROCK_EACH * shakes) * BALL.shut;
/** A move: seconds from its start to its landing, and how long the strike itself lasts. */
export const STRIKE = { command: 0.27, lasts: 0.39, lands: 0.195 };
/** A wild Sloppymon needs no command. A trainer points before their partner moves. */
export const moveStarts = (beat, reduced = false) =>
  !reduced && (beat.side !== 'foe' || beat.trainer) ? STRIKE.command : 0;

const lands = (beat) => ['hit', 'status', 'stat', 'heal', 'copy'].includes(beat.result);
const acting = {
  stuck: 0.8,
  faint: 1.0,
  send: 0.9,
  switch: 1.25,
  item: 1.0,
  hurt: 0.75,
  heal: 0.8,
  text: 0,
};
/** How long a beat stays on screen: long enough to act it out and to read its line. */
export function beatSeconds(beat, reduced = false) {
  const read = Math.min(1.7, 0.4 + 0.014 * (beat.text?.length || 0));
  let act = acting[beat.kind] ?? 0;
  if (beat.kind === 'move') act = lands(beat) ? 1.05 : 0.9;
  if (beat.kind === 'ball')
    return ballLands(reduced) + (beat.caught ? BALL.shut + 0.75 : breakout(beat.shakes) + 0.6);
  const seconds = Math.max(act, read);
  // Reduced motion keeps the order and the words, and gives up the spectacle.
  return reduced ? Math.max(0.45, seconds * 0.6) : seconds;
}
/** Seconds into a beat at which its result shows: the bars move, a ball gives its answer. */
export function impact(beat, reduced = false) {
  if (beat.kind === 'move')
    return moveStarts(beat, reduced) + (beat.result === 'hit' ? STRIKE.lands : 0.1);
  if (beat.kind === 'ball')
    return ballLands(reduced) + (beat.caught ? BALL.shut : breakout(beat.shakes));
  if (beat.kind === 'send' || beat.kind === 'switch') return beat.kind === 'switch' ? 0.5 : 0.12;
  if (beat.kind === 'item') return 0.3;
  return 0;
}
/** What the text box says while a beat's own line would give its ending away. */
export const lead = (beat) => (beat.kind === 'ball' ? 'You threw a Sloppy Ball!' : null);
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
