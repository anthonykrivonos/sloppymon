// What a fight sounds like: the original's effects (docs/SOUND-EFFECTS.md) at the moments this
// game shows each beat of a turn (src/turn.js). Nothing here decides a fight or keeps time of
// its own: `later(seconds, fn)` is the caller's clock for the turn that is being told.
import { BALL, ballLands, impact, moveStarts } from '../turn.js';
import { ROCK_EACH, ROCK_FROM } from '../render/effect-kit.js';
import { MOVE_SCORES, moveTiming } from '../moves/scores.js';
import { ANIMATIONS } from '../music/yellow/effects.js';
import { hpValues } from '../ui/handheld.js';

/** The share of a health bar at or under which it is red (the original's: under 10 of 48 dots). */
export const RED_AT = 20;
/**
 * `sound` is the FieldSound, `later` queues a function some seconds into the turn, `dexOf`
 * gives a species' number in the register. Returns { opening, beat, lowHealth }.
 */
export function fightSounds({ sound, later, dexOf }) {
  /** The alarm of a red health bar: on while the one in the fight is in the red and standing. */
  function lowHealth(mon, allowed = true) {
    const red = !!mon && mon.hp > 0 && hpValues(mon).pct <= RED_AT;
    sound.effects.alarm(red && allowed, 'health-bar');
  }
  /**
   * A new fight opens: a trainer's jingle, the call of whoever is met, then the player's own
   * ball and call. Each waits for the one before it, as the original's do; none comes before
   * what it belongs to is seen (the ball's release, the send-out light).
   */
  function opening(b, own) {
    if (b.trainer) sound.play('battle.trainer');
    sound.cry(dexOf(b.enemy.species), b.trainer ? 'cry.foe' : 'cry.wild', { after: true });
    later(BALL.release, () => sound.play('battle.poof', { after: true }));
    later(BALL.release + 0.5, () => own && sound.cry(dexOf(own.species), 'cry.own', { after: true }));
  }
  /** The sounds of a move's animation, fitted between its start and the moment it lands. */
  function moveSounds(beat, start, window) {
    const move = MOVE_SCORES[beat.move]?.id,
      user = (beat.side === 'foe' ? beat.foe : beat.own)?.species;
    if (!move) return;
    animationAt(move, dexOf(user), start, window, 'move:' + beat.move);
  }
  function animationAt(animation, user, start, window, why) {
    const sounds = sound.effects.animation(animation, user, why),
      span = sounds.at(-1)?.seconds || 0,
      // This game's moves are shorter than the original's: the gaps between an animation's
      // sounds shrink with them, so that the last one starts before the blow lands.
      scale = span > 0 ? Math.min(1, (0.7 * window) / span) : 1;
    for (const s of sounds) later(start + s.seconds * scale, s.play);
  }
  const SOUNDED = new Set(['hit', 'status', 'heal', 'done', 'charge', 'call', 'copy']);
  /** Queues what one beat of a turn sounds like. `at` is the second of the turn it begins at. */
  function beatSounds(beat, at, before, trainer) {
    const hit = at + impact(beat);
    if (beat.kind === 'move') {
      // A move that misses or fails is not shown in the original and has no sound.
      if (SOUNDED.has(beat.result)) moveSounds(beat, at + moveStarts(beat), moveTiming(beat).land);
      if (beat.result === 'hit' && beat.damage > 0 && beat.effect > 0)
        later(hit, () => sound.play(beat.effect > 1 ? 'battle.hit.super' : beat.effect < 1 ? 'battle.hit.weak' : 'battle.hit'));
    } else if (beat.kind === 'faint') {
      if (beat.side === 'own') {
        // The alarm stops first; the call is at its ordinary pitch.
        later(at, () => {
          sound.effects.alarm(false, 'fainted');
          sound.cry(dexOf(before.own), 'cry.faint', { after: true });
        });
      } else if (trainer)
        later(at, () => {
          sound.play('battle.fall');
          sound.play('battle.thud', { after: true });
        });
      // A wild one falls in silence: the victory song begins.
    } else if (beat.kind === 'hurt') {
      if (['poison', 'toxic', 'burn'].includes(beat.cause)) animationAt(ANIMATIONS.BURN_PSN_ANIM, 0, at, 0.6, 'burn-or-poison');
      else if (beat.cause === 'seed') animationAt(MOVE_SCORES.Absorb.id, 0, at, 0.6, 'seeded');
      else if (beat.cause === 'confusion') animationAt(MOVE_SCORES.Pound.id, 0, at, 0.6, 'self-hit');
    } else if (beat.kind === 'stuck') {
      if (beat.cause === 'sleep') animationAt(ANIMATIONS.SLP_ANIM, 0, at, 0.6, 'asleep');
    } else if (beat.kind === 'ail') {
      // "is confused!" at the start of its turn; becoming confused after a rampage has none.
      if (beat.cause === 'confusion' && !before.rampage) animationAt(ANIMATIONS.CONF_ANIM, 0, at, 0.6, 'confused');
    } else if (beat.kind === 'send' || beat.kind === 'switch') {
      const who = beat.side === 'foe' ? beat.foe?.species : beat.own?.species;
      later(hit, () => {
        if (beat.side !== 'foe') sound.play('battle.poof', { after: true });
        sound.cry(dexOf(who), beat.side === 'foe' ? 'cry.foe' : 'cry.own', { after: true });
      });
    } else if (beat.kind === 'item') later(at, () => sound.play('battle.heal'));
    else if (beat.kind === 'ball') {
      later(at + BALL.release, () => sound.play('battle.toss'));
      later(at + ballLands(), () => sound.play('battle.poof', { after: true }));
      for (let i = 0; i < beat.shakes; i++)
        later(at + ballLands() + (ROCK_FROM + ROCK_EACH * i) * BALL.shut, () => sound.play('battle.shake'));
      // (it bursts open when the last rock has sounded: the original leaves 40 frames there)
      if (!beat.caught) later(hit, () => sound.play('battle.poof', { after: true }));
    }
  }
  return { opening, beat: beatSounds, lowHealth };
}
