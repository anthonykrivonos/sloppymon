// How people stand and move. One skeleton, measured from the model, is put through a stance, a
// walk, a run and the moods. The builder uses it to stand each person naturally; the animation
// uses it every frame.
import { FALL } from './kit.js';

export const DEG = Math.PI / 180,
  TURN = Math.PI * 2,
  mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x)),
  smooth = (x) => ((x = clamp(x, 0, 1)), x * x * (3 - 2 * x)),
  wrap = (x) => x - Math.floor(x),
  // a value through keys [[at, value], ...] on 0..1, eased from one to the next
  through = (p, keys) => {
    for (let i = 1; i < keys.length; i++)
      if (p <= keys[i][0]) {
        const [a, va] = keys[i - 1],
          [b, vb] = keys[i];
        return va + (vb - va) * smooth((p - a) / (b - a));
      }
    return keys[keys.length - 1][1];
  },
  // one rise and fall of half-width w about c, on a cycle that runs 0..1
  bump = (p, c, w) => {
    const d = Math.abs(wrap(p - c + 0.5) - 0.5);
    return d < w ? 0.5 + 0.5 * Math.cos((Math.PI * d) / w) : 0;
  };
/** The joints of an actor with their transforms as they are now:
 * [joint, name, x, y, z, rx, ry, rz, scaleY]. */
export function rigOf(root) {
  const p = [];
  root.traverse((j) => {
    if (j.isGroup && j.userData.rigJoint)
      p.push([
        j,
        j.name,
        j.position.x,
        j.position.y,
        j.position.z,
        j.rotation.x,
        j.rotation.y,
        j.rotation.z,
        j.scale.y,
      ]);
  });
  return p;
}
// How a person stands when nothing else is said: [lean of the trunk, arms out from the sides,
// bend of the elbow, hands forward, legs apart, toes out] in degrees, the give of the knees as a
// share of the leg, the tilt of the head in degrees, and the leg that bears the weight at rest.
// How far along the sole, from the ankle to the tip of the toe, a foot bears when its heel is up.
const TOE = 0.455;
const STANCE = {
  lean: 1,
  arms: 3,
  elbow: 11,
  reach: 2,
  wide: 1.6,
  toe: 9,
  knees: 0.005,
  head: 0,
  side: 1,
};
/** The measures of a person, read once from the neutral skeleton (entries as `rigOf` gives). */
export function humanRig(p) {
  const by = {};
  for (const e of p) by[e[1]] = e;
  const hip = by.legL,
    knee = by.shinL,
    ankle = by.footL,
    sole = ankle?.[0].userData.sole;
  if (!hip || !knee || !sole || !by.forearmL || !by.torso) return null;
  const thigh = Math.hypot(knee[3], knee[4]),
    shin = Math.hypot(ankle[3], ankle[4]),
    data = by.body[0].userData,
    held = data.carry ?? 0;
  return {
    by,
    thigh,
    shin,
    leg: thigh + shin,
    ankleH: -sole[0],
    heel: sole[1],
    toe: sole[2],
    hipY: hip[3],
    hipZ: hip[4],
    // the hip's height over the floor when the leg is straight
    stand: -(knee[3] + ankle[3] + sole[0]),
    // how far the body reaches behind the heels: what it lies on when it has fallen on its back
    back: data.rest?.[2] ?? -0.15,
    // the floor, in the body's own measure
    floor: data.rest?.[1] ?? 0,
    // the length of step the clothes allow, and the side of a hand that carries something
    stride: data.stride ?? 1,
    carry: held,
    // how far a coat or a skirt hangs over the thighs: the leg at rest then stays under it
    drape: data.drape ?? 0,
    stance: { ...STANCE, ...data.stance },
    // a cane in that hand: where its tip is, seen from the elbow, and how far ahead of the hips
    // it is set down
    cane: data.cane || null,
    elbow: held
      ? [by[held > 0 ? 'forearmR' : 'forearmL'][3], by[held > 0 ? 'forearmR' : 'forearmL'][4]]
      : null,
  };
}
// The measures of a gait for a `motion` of 0..3 (stand, walk, run, sprint): how fast the cycle
// turns, how long a stride is in leg lengths, and the share of the cycle a foot is on the ground.
export function gaitOf(motion) {
  const m = clamp(Math.abs(Number(motion) || 0), 0, 3),
    run = clamp(m - 1, 0, 1),
    dash = clamp(m - 2, 0, 1);
  return {
    m,
    amp: Math.min(1, m),
    run,
    dash,
    rate: 7.8 + run * 3.5 + dash * 2.2,
    reach: mix(mix(1.45, 3.7, run), 5.3, dash),
    stance: mix(mix(0.6, 0.36, run), 0.26, dash),
  };
}
// Where the ankle is over one cycle that begins as the foot strikes: [height over the floor,
// distance ahead of the hip, pitch of the foot]. On the ground the foot rolls from the heel to
// flat to the toe while the ground passes under it; in the air it lifts, comes through and
// reaches out. `G` is the gait; `amp` 0..1 shortens the step.
function footPath(p, G, amp, R) {
  const run = G.run,
    st = G.stance,
    reach = G.reach * R.leg * amp,
    front = mix(0.42, 0.38, run) * st * reach,
    onGround = (q) => {
      const gz = front - q * st * reach,
        a =
          amp *
          DEG *
          mix(
            through(q, [
              [0, -14],
              [0.16, 0],
              [0.72, 0],
              [1, 27],
            ]),
            through(q, [
              [0, -4],
              [0.14, 0],
              [0.5, 3],
              [1, 44],
            ]),
            run,
          ),
        // the foot turns about its toe when the heel is up and about its heel when the toe is up
        pz = a > 0 ? R.toe : R.heel,
        c = Math.cos(a),
        sn = Math.sin(a);
      return [R.ankleH * c + pz * sn, gz + pz + R.ankleH * sn - pz * c, a];
    };
  if (p < st) return onGround(p / st);
  const q = (p - st) / (1 - st),
    off = onGround(1),
    on = onGround(0),
    e = smooth(q),
    // a runner's heel kicks up behind before the knee drives forward
    lift =
      R.leg *
      amp *
      (mix(0.09, 0.36, run) + 0.1 * G.dash) *
      Math.sin(Math.PI * Math.pow(q, mix(1, 0.7, run)));
  return [
    mix(off[0], on[0], e) + lift,
    mix(off[1], on[1], mix(e, smooth(e), run * 0.6)),
    mix(off[2], on[2], Math.pow(e, mix(1, 1.6, run))),
  ];
}
// Hip and knee flexion that put the ankle at (ay, az) under a hip at (hy, hz); the knee bends forward.
function legIK(R, hy, hz, ay, az) {
  const dy = hy - ay,
    dz = az - hz,
    a = R.thigh,
    b = R.shin,
    d = Math.min(Math.hypot(dy, dz), (a + b) * 0.9995);
  return [
    Math.atan2(dz, dy) + Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)),
    Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)),
  ];
}
// The turn of the shoulder and the bend of the elbow, in radians, that set the tip of a cane held
// in the hand on a point (ty, tz), seen from a shoulder at (sy, sz). The upper arm and the forearm
// with the cane are two links; the elbow is found by halving, the shoulder then follows.
function caneIK(R, sy, sz, ty, tz) {
  const [ey, ez] = R.elbow,
    [cy, cz] = R.cane.tip,
    dy = ty - sy,
    dz = tz - sz,
    far = Math.hypot(dy, dz),
    tip = (e) => {
      const c = Math.cos(e),
        s = Math.sin(e);
      return [ey + cy * c + cz * s, ez - cy * s + cz * c];
    },
    span = (e) => Math.hypot(...tip(e));
  let lo = 0.03,
    hi = 2;
  if (span(lo) <= far) hi = lo;
  else if (span(hi) >= far) lo = hi;
  else
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (span(mid) > far) lo = mid;
      else hi = mid;
    }
  const bend = (lo + hi) / 2,
    v = tip(bend);
  let turn = Math.atan2(dz, dy) - Math.atan2(v[1], v[0]);
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  return [turn, bend];
}
/** What a person does when they simply stand: the state for `poseHuman` that the builder uses
 * for the rest pose. The weight is on one leg. */
export const standing = (R) => ({
  tt: 0,
  G: gaitOf(0),
  key: '',
  since: 0,
  turn: 0,
  phase: 0,
  shift: R.stance.side,
  breath: 0,
});
/**
 * Poses a person. `p` is the neutral skeleton (`rigOf`) with `p.rig` (`humanRig`); `state` is
 * { tt: seconds, G: gaitOf(motion), key: the mood, since: seconds since it began, turn: the gait
 * cycle in radians, phase: this person's own offset } and may fix `shift` (-1..1, the leg that
 * bears the weight) and `breath` (-1..1).
 */
export function poseHuman(p, state) {
  const R = p.rig,
    by = R.by,
    S = R.stance,
    G = state.G,
    tt = state.tt,
    key = state.key,
    since = state.since,
    amp = G.amp * R.stride,
    run = G.run,
    dash = G.dash,
    still = 1 - smooth(amp * 2.5),
    cycle = wrap(state.turn / TURN),
    breath = state.breath ?? Math.sin(tt * 1.75),
    // an idle shifts its weight from one leg to the other and rests there a while
    shift = still * (state.shift ?? Math.tanh(2.6 * Math.sin(tt * 0.66 + (state.phase || 0)))),
    set = (e, x, y, z, rx, ry, rz) => {
      e[0].position.set(x, y, z);
      e[0].rotation.set(rx, ry, rz, 'YXZ');
    };
  // --- how the mood moves the body ---
  let lean = (S.lean + 2.5 * amp + 9.5 * run + 7 * dash) * DEG,
    twist = -(5 * amp + 4 * run + 3 * dash) * DEG * Math.cos(TURN * cycle),
    // the hips go over the leg that bears the weight and the trunk comes back a little the other way
    roll = 1.5 * DEG * shift,
    hop = 0,
    back = 0,
    fall = 0,
    crouch = 0,
    nod = 0,
    // how firmly a cane is kept on the ground
    hold = R.cane ? 1 : 0;
  // [flexion of the shoulder forward, lift to the side, flexion of the elbow] for the left and right arm
  const arms = [-1, 1].map((s) => {
    // a hand that holds a cane or a net stays where it is
    const c = Math.cos(TURN * (cycle + (s > 0 ? 0.5 : 0))) * (s === R.carry ? 0.2 : 1);
    return [
      -(25 * amp + 21 * run + 14 * dash) * c -
        3 * amp +
        10 * run +
        (S.reach + 1.2 * breath) * still,
      S.arms + 1.5 * still * s * shift,
      S.elbow + 2 * amp + 62 * run + 14 * dash - (7 * amp + 12 * run) * c,
    ];
  });
  if (key === 'battle') {
    // ready: knees just unlocked, a little forward, the free hands half raised
    crouch = 0.012;
    lean += 3 * DEG;
    arms.forEach((a, i) => {
      if ((i ? 1 : -1) === R.carry) return;
      a[0] += i ? 14 : 4;
      a[2] += i ? 48 : 22;
    });
  } else if (key === 'atk') {
    // wind the right arm back, then throw it forward and follow through: the hand lets go three
    // tenths of a second after the mood begins; once every 1.4 s
    const u = since % 1.4,
      wind = through(u, [
        [0, 0],
        [0.17, 1],
        [0.27, 0],
        [1.4, 0],
      ]),
      thrown = through(u, [
        [0, 0],
        [0.17, 0],
        [0.3, 1],
        [0.5, 0.8],
        [0.85, 0],
        [1.4, 0],
      ]);
    twist += (20 * wind - 16 * thrown) * DEG;
    lean += (-4 * wind + 9 * thrown) * DEG;
    crouch = 0.02 + 0.03 * wind;
    arms[1][0] += -62 * wind + 96 * thrown;
    arms[1][2] += 70 * wind - 30 * thrown;
    arms[0][0] += 20 * wind - 18 * thrown;
    arms[0][2] += 30;
  } else if (key === 'hit') {
    // knocked back on the instant, then steadying
    const k = Math.exp(-since * 4.2),
      tremor = Math.sin(since * 38) * k;
    lean += (-15 * k + 1.5 * tremor) * DEG;
    back = -0.07 * R.leg * k;
    crouch = 0.05 * k;
    nod = -10 * DEG * k;
    hold *= 1 - k;
    for (const a of arms) {
      a[0] += 26 * k;
      a[1] += 22 * k;
      a[2] += 45 * k;
    }
  } else if (key === 'happy') {
    // two jumps with the arms thrown up, then a bounce on the toes
    const jump = since < 1.1 ? Math.abs(Math.sin((Math.PI * since) / 0.55)) : 0,
      up = smooth(since / 0.18);
    hop = 0.16 * R.leg * jump + (since >= 1.1 ? 0.012 * (1 + Math.sin(since * 9)) : 0);
    crouch = 0.04 * (1 - jump) * (since < 1.1 ? 1 : 0.3);
    lean -= 3 * DEG * up;
    hold *= 1 - up;
    for (const [i, a] of arms.entries()) {
      a[0] += (i ? 150 : 128) * up;
      a[1] += 14 * up;
      a[2] += (i ? 18 : 42) * up;
    }
  } else if (key === 'faint') {
    // the knees give, then the body goes over backwards and lies still
    crouch = 0.1 * bump(clamp(since / 0.9, 0, 1) * 0.5, 0.18, 0.2);
    fall = smooth((since - 0.12) / 0.75);
    hold *= 1 - smooth(since / 0.3);
    for (const a of arms) {
      a[1] += 24 * fall;
      a[2] += 10 * fall;
    }
    nod = -6 * DEG * fall;
  }
  // --- legs: each ankle is put on its path and the hip and knee follow ---
  const feet = [-1, 1].map((s) =>
      footPath(wrap(cycle + (s > 0 ? 0.5 : 0)), G, amp * (1 - fall), R),
    ),
    stance = G.stance,
    // the legs stand a little apart, less so in a stride
    apart = S.wide * DEG * (1 - 0.6 * Math.min(1, amp)) * (1 - fall),
    sway =
      0.045 * (1 - 0.4 * R.drape) * R.leg * shift - 0.016 * R.leg * amp * Math.sin(TURN * cycle),
    lie = [-1, 1].map((s) => {
      // the unloaded leg of an idle rests with its knee forward and its foot a little out
      const rest = still * Math.max(0, -s * shift) * R.stride;
      return [
        rest,
        -Math.asin(clamp(sway / R.leg, -0.3, 0.3)) + s * (apart + rest * 2.5 * (1 - R.drape) * DEG),
      ];
    });
  let hy =
    R.stand -
    amp * (mix(0.012, 0.07, run) + 0.02 * dash) * R.leg +
    amp *
      (mix(0.012, 0.05, run) + 0.02 * dash) *
      R.leg *
      Math.cos(2 * TURN * (cycle - mix(0.3, 0.43, run))) -
    crouch * R.leg * 2.2 * R.stride -
    still * (S.knees + 0.004 * breath) * R.leg;
  // a leg on the ground cannot be longer than it is: the hips come down to it
  feet.forEach(([ay, az], i) => {
    const ph = wrap(cycle + (i ? 0.5 : 0));
    if (amp > 0 && ph > stance) return;
    const reach = (R.leg * 0.997) ** 2 - az * az;
    if (reach > 0) hy = Math.min(hy, ay + Math.sqrt(reach) * Math.cos(lie[i][1]));
  });
  hy += hop;
  const body = by.body;
  // a body that has fallen lies on its back: it turns about the heels and is lifted to rest on the floor
  set(
    body,
    body[2] + sway,
    body[3] + (hy - R.stand) * (1 - fall) + fall * (R.floor - R.back),
    body[4] + back - fall * 0.1 * R.leg,
    -fall * FALL[2],
    0,
    0,
  );
  [-1, 1].forEach((s, i) => {
    const side = s > 0 ? 'R' : 'L',
      [ay, az, pitch] = feet[i],
      [rest, tilt] = lie[i],
      // the resting foot stands before the other one on its toe, with the heel a little up and
      // the knee forward; under a coat or a skirt it stays flat and a little behind, so that the
      // knee keeps inside the cloth
      heel = rest * 14 * (1 - R.drape) * DEG,
      // (and a hair off the ground, so that the leg which bears the weight is the one that stands)
      up =
        ay + R.ankleH * (Math.cos(heel) - 1) + TOE * R.toe * Math.sin(heel) + rest * 0.007 * R.leg,
      // (the leg leans, so it reaches a little less far down)
      [hipA, kneeA] = legIK(
        R,
        up + (hy - hop - up) / Math.cos(tilt),
        0,
        up,
        az + rest * (0.1 - 0.14 * R.drape) * R.leg,
      ),
      hip = by['leg' + side],
      knee = by['shin' + side],
      ankle = by['foot' + side],
      limp = fall * 9 * DEG;
    set(hip, hip[2], hip[3], hip[4], -hipA, 0, tilt + s * 0.07 * fall);
    set(knee, knee[2], knee[3], knee[4], kneeA + limp, 0, 0);
    set(
      ankle,
      ankle[2],
      ankle[3],
      ankle[4],
      pitch + heel + hipA - kneeA + fall * 30 * DEG,
      s * (S.toe + rest * 7) * DEG * (1 - fall),
      -tilt,
    );
  });
  // --- the body above the hips leans, twists and tilts about the hip line; the arms hang from it ---
  const cx = Math.cos(lean),
    sx = Math.sin(lean),
    cy = Math.cos(twist),
    sy = Math.sin(twist),
    cz = Math.cos(roll),
    sz = Math.sin(roll),
    carry = (e) => {
      // the rest position of a joint, turned with the trunk about the hip line
      let x = e[2],
        y = e[3] - R.hipY,
        z = e[4] - R.hipZ;
      [x, y] = [x * cz - y * sz, x * sz + y * cz];
      [y, z] = [y * cx - z * sx, y * sx + z * cx];
      [x, z] = [x * cy + z * sy, -x * sy + z * cy];
      return [x, y + R.hipY, z + R.hipZ];
    },
    torso = by.torso,
    head = by.head;
  set(torso, ...carry(torso), lean, twist, roll);
  torso[0].scale.y = torso[8] * (1 + 0.006 * breath * (0.4 + 0.6 * still));
  set(
    head,
    ...carry(head),
    S.head * DEG +
      (lean - S.lean * DEG) * 0.45 +
      nod +
      0.012 * breath -
      0.03 * amp * Math.cos(2 * TURN * cycle),
    twist * 0.25 + still * 0.05 * Math.sin(tt * 0.41 + 1.3),
    roll * -0.6,
  );
  [-1, 1].forEach((s, i) => {
    const side = s > 0 ? 'R' : 'L',
      arm = by['arm' + side],
      fore = by['forearm' + side],
      [flex, out, elbow] = arms[i],
      at = carry(arm),
      // (the arms hang by their own weight, whichever way the trunk tilts)
      aside = arm[7] + s * out * DEG;
    let turn = lean - flex * DEG,
      bend = elbow * DEG;
    if (hold && s === R.carry) {
      // the cane goes forward with the opposite foot and stands on the ground while that foot does
      const [fy, fz] = feet[i ? 0 : 1],
        floor = R.hipY - hy + (R.cane.foot || 0),
        ty = floor + Math.max(0, fy - R.ankleH) * 0.6,
        [a, b] = caneIK(
          R,
          at[1] / Math.cos(aside) + ty * (1 - 1 / Math.cos(aside)),
          at[2],
          ty,
          R.cane.at + fz * 0.9,
        );
      turn = mix(turn, a, hold);
      bend = mix(bend, b, hold);
    }
    set(arm, at[0], at[1] + 0.004 * breath * still, at[2], turn, twist, aside);
    set(fore, fore[2], fore[3], fore[4], -bend, 0, 0);
  });
}
