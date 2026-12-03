// Small articulated takes over the existing rig. Angles are relative to neutral bones, not the
// frame before. The normal foot/wing clearance calculation runs AFTER these offsets.
import { scoreFor, moveTiming, resolution } from './scores.js';
const scores = `
palm .66 .03 .04|body .09,0,-.06 head .07,0,0 armR -.68,0,.15 armL -.18,0,-.1
chop .65 .04 .13|body .12,-.12,.06 head .13,0,0 armR -.83,.18,-.24 wingR .16,0,.22
box .71 .04 -.16|body .12,-.18,.05 head .09,0,0 armR -.84,-.20,.18 armL -.32,.19,-.13
flick .18 .04 .15|body .02,.14,0 armR -.44,.24,.18 head -.09,.14,0 tail .08,.19,0
rake .56 .04 -.19|body .09,-.22,0 head .08,.12,0 armR -.53,-.30,-.25 armL -.43,.28,.18
clamp .38 .02 .06|body .06,0,0 head -.06,0,0 armR -.42,-.36,-.20 armL -.42,.36,.20
wing .24 .26 .13|body -.08,.10,0 wingR .16,.27,.55 wingL .16,-.27,-.55 armR -.23,0,.15 armL -.23,0,-.15
turn .05 .13 .60|body -.04,.43,0 head -.08,.18,0 tail .1,.36,0 wingR 0,.12,.24 wingL 0,-.12,-.24
call .02 .05 .02|body -.08,0,0 head -.32,0,.03 earR .22,0,.13 earL .22,0,-.13
breathe .08 .06 0|body .08,0,0 head -.17,0,0 armR .15,0,.19 armL .15,0,-.19
spit .13 .04 .04|body .05,0,0 head .19,0,0 earR -.12,0,.1 earL -.12,0,-.1
cast .07 .08 .10|body -.04,.06,0 head -.15,0,.03 armR -.57,.2,.16 armL -.28,-.14,-.17
brace .16 .02 0|body .14,0,0 head .11,0,0 armR -.35,-.16,.16 armL -.35,.16,-.16 legR -.15,0,0 legL -.15,0,0
swell .04 .10 0|body -.10,0,0 head -.16,0,0 wingR -.12,0,.24 wingL -.12,0,-.24 armR -.1,0,.21 armL -.1,0,-.21
spark .08 .08 0|body -.09,0,0 head -.12,0,0 earR -.42,0,.23 earL -.42,0,-.23 tail -.27,.13,0
sow .03 .12 .15|body -.08,.15,.12 head -.22,0,.19 crest -.27,0,.14 armR -.31,0,.29 armL -.31,0,-.29
draw -.09 .05 .07|body -.09,0,0 head -.1,0,0 armR -.42,-.32,-.15 armL -.42,.32,.15
pitch .31 .12 -.22|body .13,-.21,-.07 head -.11,0,0 armR -.88,-.22,.19 armL .22,0,-.1
kick .62 .24 .19|body -.12,.17,-.13 head -.12,-.12,0 legR -.76,.09,.13 legL .18,0,-.07 armL -.28,0,-.24
spin .35 .16 .67|body -.06,.39,-.12 head -.12,.22,0 legR -.60,.31,.11 tail -.05,.51,0 wingR 0,.14,.24
stamp .36 .36 .04|body .15,0,0 head .1,0,0 legR -.52,.06,0 legL -.12,0,0 armR -.25,0,.2
head .79 .04 0|body .19,0,0 head .35,0,0 legR -.16,0,0 legL -.16,0,0
horn .69 .04 -.05|body .14,0,0 head -.29,-.06,0 crest -.19,0,0
rush .84 .06 .08|body .20,.08,0 head .13,0,0 legR .27,0,0 legL -.23,0,0 tail -.18,0,0
belly .53 .38 0|body -.16,0,.04 armR -.18,0,.36 armL -.18,0,-.36 legR -.30,0,.1 legL -.30,0,-.1
coil .12 .04 .32|body -.06,.09,.03 head .06,-.14,0 tail .19,.57,0 coil .08,.31,0
wag .02 .05 .78|body -.08,.43,0 head -.08,-.33,0 tail -.16,.81,.13
lash .30 .08 .40|body .06,-.27,.04 head -.1,.12,0 tail .22,.80,-.16 armR -.52,.24,-.21
jaw .41 .03 .03|body .10,0,0 head .24,.03,0 armR -.15,0,.07 armL -.15,0,-.07
sing -.04 .09 .11|body -.10,0,.04 head -.27,.11,.08 armR -.21,0,.14 armL -.21,0,-.14
stare .02 .01 .02|body .07,0,0 head .14,0,-.12 earR -.17,0,-.09 earL -.17,0,.09
focus 0 .07 0|body -.06,0,0 head .14,0,0 armR -.37,-.16,0 armL -.37,.16,0
fold -.13 .04 .13|body .14,.09,.09 head .28,0,0 armR -.14,-.32,0 armL -.14,.32,0
mend -.04 .07 0|body -.06,0,0 head .19,0,0 armR -.43,-.22,.18 armL -.43,.22,-.18
melt -.03 .03 .22|body .16,.18,.10 head .21,0,.16 armR .13,.16,0 armL .13,-.16,0
tuck -.13 .03 0|body .17,0,0 head .43,0,0 armR -.22,-.34,0 armL -.22,.34,0 tail .29,0,0
guard -.09 .02 .03|body .09,0,0 head .17,0,0 armR -.49,-.22,.21 armL -.49,.22,-.21
study .02 .04 -.08|body -.04,0,-.04 head -.14,-.09,-.20 armR -.31,0,.11
loom .19 .17 .04|body -.12,0,0 head .16,0,0 armR -.26,.16,.28 armL -.26,-.16,-.28
sting .51 .10 -.09|body .14,-.09,0 head .13,0,0 armR -.62,-.08,.08 armL -.33,.12,-.11 tail -.12,-.45,0
flail .24 .17 -.41|body -.09,-.17,-.19 head .12,.14,.19 armR -.52,0,.32 armL .33,0,-.22 legR -.27,0,0
tail .46 .08 .63|body .10,.32,0 head -.09,-.18,0 tail -.25,.86,0
hammer .46 .19 .12|body .19,-.12,.04 armR -.91,-.12,.26 armL -.21,0,-.16 head .12,0,0
hop .06 .51 0|body -.14,0,.09 head -.13,0,0 tail .28,0,0 legR -.33,0,0 legL -.33,0,0
grapple .41 .13 .47|body .13,-.23,.08 head .09,.07,0 armR -.72,-.32,.13 armL -.60,.32,-.13
dive .64 .49 .21|body .19,.14,.13 head .18,-.08,0 wingL .15,.18,.41 wingR .15,-.18,-.41
burrow .18 .03 .10|body .23,.07,0 head .35,-.10,0 armR .27,.15,0 armL .27,-.15,0
kiss .10 .06 .12|body -.04,.10,0 head -.10,.20,.18 armR -.31,0,.19
dash .89 .11 -.16|body .19,-.16,-.11 head .13,0,0 legR .28,0,0 legL -.29,0,0 tail -.25,0,0
tilt .02 .08 .14|body -.03,.08,.12 head -.05,.12,.30 armR -.28,0,.08
reel -.58 .12 -.12|body -.18,-.09,-.09 head -.18,.08,.12 armR -.23,0,.17 armL -.23,0,-.17
wilt -.03 .02 -.05|body .06,0,.06 head .25,0,.13 earR .18,0,.13 earL .18,0,-.13
`
  .trim()
  .split('\n');
const takes = {};
for (const row of scores) {
  const [f, j] = row.split('|'),
    [key, ...d] = f.split(' '),
    vals = j.split(' '),
    joints = {};
  for (let i = 0; i < vals.length; i += 2) joints[vals[i]] = vals[i + 1].split(',').map(Number);
  takes[key] = { key, reach: +d[0], lift: +d[1], yaw: +d[2], joints };
}
export const hasTake = (name) => !!takes[name];
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
const piUnit = (t) => Math.PI * clamp(t);
const mouths = {
  jaw: 0.89,
  call: 0.82,
  sing: 0.68,
  breathe: 0.74,
  spit: 0.54,
  sting: 0.2,
  kiss: 0.23,
};
function cue(take, amount, air, contact) {
  return {
    joints: take.joints,
    amount,
    jaw: Math.max(0, (mouths[take.key] || 0) * amount),
    step: take.reach * amount,
    up: take.lift * air,
    yaw: take.yaw * amount,
    contact,
  };
}
/** Sample the performer and receiver of THIS reported move, not the game RNG or wall clock. */
export function performanceAt(beat, seconds) {
  const s = scoreFor(beat.move);
  if (!s) return null;
  const { wind, flight, land, end, tail } = moveTiming(beat),
    result = resolution(beat);
  if (seconds < 0 || seconds >= end) return null;
  const q = clamp((seconds - wind) / flight),
    recovered = smooth((seconds - land) / tail),
    load = -0.43 * smooth(seconds / wind),
    drive = seconds < wind ? load : -0.43 + 1.43 * smooth(q),
    a = (result === 'held' || result === 'hold' ? -0.32 : 1) * drive * (1 - recovered),
    air = seconds < wind ? 0 : Math.sin(Math.PI * clamp((seconds - wind) / (flight + tail * 0.6))),
    user = cue(takes[s.take], a, air, seconds >= land);
  if (s.name === 'Double Kick') {
    // The rules report two blows: the left leg is the first, the right the second. A beat
    // that names no blow (a miss, a study) plays the whole alternating phrase.
    const left = -0.72 * Math.sin(piUnit(q / 0.77)) ** 2 * (1 - recovered),
      right = -0.7 * smooth((q - 0.34) / 0.66) * (1 - recovered);
    user.kicks = beat.hit === 1 ? [left, 0] : beat.hit === 2 ? [0, right] : [left, right];
  }
  if (s.target === 'self' || beat.on === 'self') user.step *= 0.24;
  let foe = null;
  if (
    seconds >= land &&
    result === 'land' &&
    beat.result !== 'study' &&
    s.target !== 'self' &&
    beat.on !== 'self'
  ) {
    const r = (seconds - land) / tail,
      pulse = Math.sin(Math.PI * Math.sqrt(clamp(r))) ** 1.4;
    const status = beat.result === 'stat' || beat.result === 'status';
    // A stat/sleep may settle the head, never the ordinary hurt animation or a damage thrust.
    foe = cue(
      takes[status ? 'wilt' : 'reel'],
      pulse * (status ? 0.66 : s.meter === 'weight' ? 0.95 : 0.66),
      status ? 0 : pulse,
      true,
    );
    if (status) foe.step = 0;
    if (s.landing === 'lift' && !status) foe.up += 0.19 * pulse;
  }
  return { user, foe };
}
/** Attached after placement, before animateActor solves the pose against the floor. */
export function putCue(view, w, opponent, base, cue, tall) {
  if (!cue) return;
  const delta = base[opponent].clone().sub(base[w]);
  delta.y = 0;
  const gap = delta.length(),
    h = Math.max(0.12, tall(w));
  // Keep the pair's existing scale-dependent separation budget, even for a large Onix.
  const step = cue.step * Math.min(0.16 * h, 0.22, gap * 0.055);
  if (gap > 0.001) view[w].position.addScaledVector(delta, step / gap);
  view[w].position.y += Math.max(0, cue.up) * Math.min(0.36 * h, 0.64);
  view[w].rotation.y += cue.yaw;
}
