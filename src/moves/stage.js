import { moveStarts } from '../turn.js';
import { scoreFor, moveTiming } from './scores.js';
import { performanceAt, putCue } from './acting.js';

export const scoredBeat = (b) =>
  b &&
  (b.kind === 'move' ||
    b.kind === 'stuck' ||
    (b.kind === 'heal' && b.cause === 'drain') ||
    (b.kind === 'hurt' && ['recoil', 'poison'].includes(b.cause)));
/** Both positions are the existing stage's measured body sockets. Never infer an HP change,
 * replay a guessed number of hits, scale a fighter or modify the lens/game in this director. */
export function directMove(view, beat, prev, reduced, base, mid, tall, mood, cues, once) {
  const me = beat.side === 'foe' ? 'b' : 'a',
    you = me === 'a' ? 'b' : 'a',
    moving = beat.kind === 'move',
    condition = beat.kind === 'stuck' || beat.cause === 'poison',
    start = moving ? moveStarts(beat, reduced) : 0;
  once('score', start, () => {
    if (!condition && !scoreFor(beat.move)) return; // a missing recipe is not a default attack
    view.effects.play(condition ? 'move-condition' : 'move-score', {
      beat,
      from: mid(me),
      to: mid(you),
      size: tall(you),
      fromSize: tall(me),
      ground: base[you].y,
      fromGround: base[me].y,
      reduced,
      low: view.lowMoveDetail,
      offset: start - prev,
    });
  });
  if (!moving) {
    if (beat.kind === 'hurt' && !reduced && beat.age < 0.34 && !view.down[me]) mood[me] = 'hurt';
    return;
  }
  if (beat.result === 'copy' && beat.copied)
    once('copied', start + moveTiming(beat, reduced).land, () => {
      const facing = view[me].rotation.y;
      view.setActor(me, beat.copied, true); // a size-aware stage can keep its already reserved framing
      view[me].position.copy(base[me]);
      view[me].rotation.y = facing;
    });
  const act = performanceAt(beat, beat.age - start, reduced);
  if (!act) return;
  for (const [w, opp, cue] of [
    [me, you, act.user],
    [you, me, act.foe],
  ])
    if (cue && !view.down[w]) {
      cues[w] = cue;
      mood[w] = 'battle';
      putCue(view, w, opp, base, cue, tall);
    }
}
