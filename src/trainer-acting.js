import { Vector3 } from 'three';
import { animateActor } from './art/actors.js';
import { HUMAN_CUES } from './art/actors/human.js';

const takes = new WeakMap(),
  palms = new WeakMap();
/** Direct the person on one side, not both people for every command. */
export function trainerCue(beat, side, reduced = false) {
  if (!beat || reduced) return 'battle';
  if (beat.kind === 'cheer') return side === 'own' ? 'win' : 'lose';
  if (beat.kind === 'defeat') return side === 'own' ? 'lose' : 'win';
  if (beat.kind === 'arrive')
    return beat.age < HUMAN_CUES.throw && (side === 'own' || beat.trainer) ? 'throw' : 'battle';
  if ((beat.side || 'own') !== side) return 'battle';
  if (beat.kind === 'move' && beat.age < HUMAN_CUES.command) return 'command';
  if (['ball', 'send', 'switch'].includes(beat.kind) && beat.age < HUMAN_CUES.throw) return 'throw';
  return 'battle';
}
/** Set the cue clock from the beat, rather than from whichever frame happened to draw first. */
export function actTrainer(actor, t, beat, side, reduced) {
  const cue = trainerCue(beat, side, reduced);
  if (beat && cue !== 'battle' && takes.get(actor) !== beat) {
    animateActor(actor, t - beat.age, 0, 'battle');
    animateActor(actor, t - beat.age, 0, cue);
  }
  takes.set(actor, beat);
  animateActor(actor, t, 0, cue);
  return cue;
}
/** The centre of the throwing hand in world coordinates. The hand that carries a cane or net
 * is not the one that throws. The finger-flex vertices provide a socket on earlier rigs. */
export function ballHand(actor, out = new Vector3()) {
  let hand = palms.get(actor);
  if (!hand) {
    const left = actor.getObjectByName('body')?.userData.carry === 1;
    const fore = actor.getObjectByName(left ? 'forearmL' : 'forearmR');
    const mesh = fore?.children.find((o) => o.morphTargetDictionary?.grasp !== undefined);
    const p = new Vector3();
    if (fore?.userData.ballSocket) hand = { node: fore, at: p.fromArray(fore.userData.ballSocket) };
    else if (mesh) {
      const base = mesh.geometry.attributes.position,
        delta = mesh.geometry.morphAttributes.position[mesh.morphTargetDictionary.grasp],
        v = new Vector3();
      let n = 0;
      for (let i = 0; i < base.count; i++)
        if (v.fromBufferAttribute(delta, i).lengthSq() > 0.000001) {
          p.add(v.fromBufferAttribute(base, i));
          n++;
        }
      hand = { node: mesh, at: p.multiplyScalar(1 / Math.max(1, n)) };
    } else hand = { node: fore || actor, at: fore ? p.set(0, -0.23, 0.02) : p.set(0.2, 1.1, 0.1) };
    palms.set(actor, hand);
  }
  return hand.node.localToWorld(out.copy(hand.at));
}
