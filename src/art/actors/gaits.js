// How creatures get over the ground. Each body is measured once from its rest pose: what it
// travels on (legs that step, four limbs that bound, a body that hops, rolls, slides or flies) and
// how far one cycle of that carries it. From the measure come the speed of a pace and the pose of
// every foot, so that a foot that bears stays where it was put while the body passes over it.
import * as THREE from 'three';
import { TURN, mix, clamp, wrap } from './human.js';

const M = new THREE.Matrix4(),
  V = new THREE.Vector3();
/**
 * The measure of how a creature travels. `p` are its joints at rest (as `rigOf` gives them, with
 * `p.box` the box of the rest pose and `p.body` the body joint); `outermost(geometry)` gives the
 * points of a mesh that can ever be its lowest. The lengths are in the body's own units.
 *
 * `kind` is `step` (limbs that bear by turns), `bound` (hind and fore pairs, on all fours),
 * `hop` (no legs: the whole body leaves the ground), `roll` (a ball), `glide` (a body that
 * slides: snakes, slimes, burrowers) or `air`. `feet[i]` is the bearing limb at joint `i` of `p`.
 */
export function travelOf(g, p, outermost) {
  const gait = g.userData.gait || 'walk',
    box = p.box,
    H = box[4] - box[1],
    body = p.body,
    T = {
      kind: 'glide',
      H,
      // the ball a roller turns about: its middle is over the point it rests on
      radius: H / 2,
      centre: [(box[1] + box[4]) / 2, (box[2] + box[5]) / 2],
      feet: null,
      limbs: null,
      reach: 0,
      many: false,
      wave: false,
      // whether a limb that bears hangs from the head: the head is then kept still on the way
      carried: false,
    };
  if (gait === 'fly' || gait === 'hover' || !body) {
    T.kind = 'air';
    // A wingbeat advances a fraction of its span; a swimming or freely hovering body uses
    // its fore-aft chord. Neither has a fictitious planted foot.
    const span = box[3] - box[0],
      chord = box[5] - box[2];
    T.reach = Math.max(
      0.05,
      p.some((e) => e[1].startsWith('wing'))
        ? 0.57 * span + 0.31 * chord
        : 0.7 * chord + 0.3 * span,
    );
    return T;
  }
  // where each joint is at rest, in the body's parent
  const placed = new Map(),
    inModel = (o) => {
      let m = placed.get(o);
      if (!m) {
        o.updateMatrix();
        m =
          o === body
            ? o.matrix.clone()
            : new THREE.Matrix4().multiplyMatrices(inModel(o.parent), o.matrix);
        placed.set(o, m);
      }
      return m;
    },
    origin = inModel(body).elements,
    bound = gait === 'scamper',
    feet = [];
  for (let i = 0; i < p.length; i++) {
    const name = p[i][1],
      leg = name.startsWith('leg'),
      arm = name.startsWith('arm') && !/^arm(Back|Low)/.test(name);
    if (!leg && !arm) continue;
    // the lowest of the limb, and the middle of what it stands on
    let low = Infinity;
    const pts = [];
    p[i][0].traverse((o) => {
      if (!o.isMesh || o.userData.actorCoat) return;
      M.copy(inModel(o));
      const a = outermost(o.geometry);
      for (let k = 0; k < a.length; k += 3) {
        V.set(a[k], a[k + 1], a[k + 2]).applyMatrix4(M);
        pts.push(V.y, V.z);
        if (V.y < low) low = V.y;
      }
    });
    if (!pts.length) continue;
    // an arm bears only if it rests on the ground (a flipper, a tentacle), or in a bound
    if (!bound && low - box[1] > (leg ? 0.06 : 0.025) * H) continue;
    if (p[i][0].parent !== body) T.carried = true;
    const e = inModel(p[i][0]).elements;
    let z = 0,
      n = 0;
    for (let k = 0; k < pts.length; k += 2)
      if (pts[k] < low + 0.03 * H) {
        z += pts[k + 1];
        n++;
      }
    const hy = e[13] - origin[13],
      hz = e[14] - origin[14],
      fy = Math.min(-0.01 * H, low - e[13]),
      fz = z / n - e[14],
      rho = Math.hypot(fy, fz),
      a0 = Math.atan2(fz, -fy),
      // the points of the limb that are its lowest at some turn of it, seen from the hip
      sole = [],
      seen = new Set();
    for (let turn = -1.2; turn <= 1.21; turn += 0.1) {
      const sin = Math.sin(turn),
        cos = Math.cos(turn);
      let best = Infinity,
        at = 0;
      for (let k = 0; k < pts.length; k += 2) {
        const y = (pts[k] - e[13]) * cos - (pts[k + 1] - e[14]) * sin;
        if (y < best) {
          best = y;
          at = k;
        }
      }
      if (!seen.has(at)) {
        seen.add(at);
        sole.push(pts[at] - e[13], pts[at + 1] - e[14]);
      }
    }
    feet.push({
      i,
      // the hip, seen from the body's origin, and the foot, seen from the hip: the middle of
      // what it stands on, and what it stands on as it turns
      hy,
      hz,
      fy,
      fz,
      rho,
      a0,
      sole,
      side: e[12] < 0 ? 1 : 0,
      fore: arm,
      // when in the cycle it bears, how much further before the hip than behind it treads,
      // how far it turns forward and back (the rest of its reach its root slides along the
      // body), and how much of a slide backward it is allowed
      c: 0,
      bias: 0,
      fwd: 0,
      aft: 0,
      back: 1,
    });
  }
  // A limb turns about its root as far as is comfortable, forward (toes up) and back (heel up).
  // One that stands out from its root at an angle (a flipper, a tentacle) would rise and fall
  // as it turned, so it turns less.
  const comfort = (f, forward, backward) => {
    const k = Math.cos(f.a0) ** 2;
    f.fwd = f.rho * (Math.sin(Math.min(f.a0 + forward * k, 1.3)) - Math.sin(f.a0));
    f.aft = f.rho * (Math.sin(f.a0) - Math.sin(Math.max(f.a0 - backward * k, -1.3)));
  };
  if (bound) {
    // the hind feet land together well under the body and drive it off; the fore paws follow
    for (const f of feet) {
      f.c = f.fore ? 0.56 : 0;
      f.bias = f.fore ? 0 : 0.34;
      f.back = 1;
      // (a paw swings freely; a long flat foot is not thrown up against the belly)
      if (f.fore) comfort(f, 0.9, 0.9);
      else comfort(f, 0.3, 0.8);
    }
    T.kind = 'bound';
    T.feet = feet;
    // Measure the underside that must clear a planted paw. A deeper-bellied Raichu otherwise
    // rests on its belly while the fore paws go through their stance in mid-air.
    T.keel = [];
    for (const [j, name] of p) {
      if (name !== 'body' && name !== 'head') continue;
      const pivot = inModel(j).elements,
        yz = [];
      for (const mesh of j.children) {
        if (!mesh.isMesh || mesh.userData.actorCoat) continue;
        const pts = outermost(mesh.geometry),
          transform = inModel(mesh);
        for (let k = 0; k < pts.length; k += 3) {
          V.fromArray(pts, k).applyMatrix4(transform);
          yz.push(V.y - pivot[13], V.z - pivot[14]);
        }
      }
      T.keel.push({
        hy: pivot[13] - origin[13],
        hz: pivot[14] - origin[14],
        ratio: name === 'head' ? 0.14 : 1,
        yz,
      });
    }
    const front = feet.find((f) => f.fore),
      hind = feet.find((f) => !f.fore);
    // Distance between the two girdles projected onto the ground in the all-fours pose.
    T.reach =
      front && hind
        ? Math.max(
            0.01,
            0.69 * ((front.hy - hind.hy) * Math.sin(1) + (front.hz - hind.hz) * Math.cos(1)),
          )
        : 0.2 * H;
  } else if (feet.length) {
    // Limbs along a side bear by turns, and so do the two of a pair: a walk on two legs, a trot
    // on four. Where three or more follow each other along a side, a wave runs up them from
    // the rear, the two of a pair together, as a caterpillar goes.
    const rows = [0, 1].map((s) => feet.filter((f) => f.side === s).sort((a, b) => b.hz - a.hz)),
      wave = Math.max(rows[0].length, rows[1].length) >= 3;
    rows.forEach((row, s) =>
      row.forEach((f, rank) => {
        f.c = wave ? wrap((row.length - 1 - rank) * 0.21) : ((rank + s) % 2) * 0.5;
      }),
    );
    let rho = 0;
    for (const f of feet) {
      rho += f.rho / feet.length;
      comfort(f, 0.42, 0.42);
    }
    T.kind = 'step';
    T.feet = feet;
    T.many = wave || gait === 'crawl';
    T.wave = wave;
    T.reach = clamp(1.05 * rho, (wave ? 0.12 : T.many ? 0.08 : 0.15) * H, 0.5 * H);
  } else {
    const way = g.userData.way;
    T.kind = way || (gait === 'crawl' ? 'glide' : 'hop');
    T.reach =
      T.kind === 'hop'
        ? 0.64 * H + 0.36 * (box[5] - box[2])
        : 0.72 * (box[5] - box[2]) + 0.28 * (box[3] - box[0]);
    if (T.kind === 'roll') {
      let low = Infinity;
      body.traverse((o) => {
        if (!o.isMesh || o.userData.actorCoat) return;
        M.copy(inModel(o));
        const a = outermost(o.geometry);
        for (let k = 0; k < a.length; k += 3) {
          V.set(a[k], a[k + 1], a[k + 2]).applyMatrix4(M);
          if (V.y < low) {
            low = V.y;
            T.centre[1] = V.z;
          }
        }
      });
    }
  }
  if (T.feet) {
    // (the bearing limbs in a row, and each at the place of its joint)
    T.limbs = T.feet;
    T.feet = new Array(p.length);
    for (const f of T.limbs) T.feet[f.i] = f;
  }
  return T;
}
export function boundFloor(T, pitch, level) {
  let floor = level;
  for (const { hy, hz, ratio, yz } of T.keel) {
    const pivot = hy * Math.cos(pitch) - hz * Math.sin(pitch),
      c = Math.cos(pitch * ratio),
      s = Math.sin(pitch * ratio);
    for (let k = 0; k < yz.length; k += 2)
      floor = Math.min(floor, pivot + yz[k] * c - yz[k + 1] * s - 0.013 * T.H);
  }
  return floor;
}
/** How much quicker than a body of a man's height a body of this height steps: small ones patter. */
export const quickOf = (height) => clamp((1.6 / Math.max(0.05, height)) ** 0.4, 0.75, 2.4);
/**
 * The measures of a creature's pace for a `motion` of 0..3 (stand, walk, run, sprint): how fast
 * the cycle turns, how far one cycle carries the body (`stride`, in the body's units), how far a
 * foot travels under the body while it bears (`sweep`) and the share of the cycle it bears
 * (`duty`; for one that hops, the share it is on the ground). `quick` is `quickOf` its height.
 */
export function paceOf(T, motion, quick = 1) {
  const m = clamp(Math.abs(Number(motion) || 0), 0, 3),
    amp = Math.min(1, m),
    run = clamp(m - 1, 0, 1),
    dash = clamp(m - 2, 0, 1),
    G = { m, amp, run, dash, rate: 0, stride: 0, sweep: 0, duty: 1, kind: T.kind };
  switch (T.kind) {
    case 'step':
      // (many small legs ripple quickly, and always leave some on the ground)
      G.rate = quick * (4.4 + 2.4 * amp + 2.6 * run + 1.8 * dash) * (T.wave ? 1.8 : 1);
      G.sweep = T.reach * mix(mix(amp, 1.25, run), 1.4, dash);
      G.duty = T.many ? mix(0.66, 0.52, run) : mix(mix(0.64, 0.42, run), 0.3, dash);
      G.stride = G.sweep / G.duty;
      break;
    case 'bound':
      // a bound is quick and mostly flight: the feet touch for an instant
      G.rate = quick * (7.6 + 3.2 * amp + 4.3 * run + 2.2 * dash);
      G.sweep = T.reach * mix(mix(amp, 1.1, run), 1.15, dash);
      G.duty = mix(mix(0.36, 0.1, run), 0.06, dash);
      G.stride = G.sweep / G.duty;
      break;
    case 'hop':
      G.rate = quick * (5.2 + 2.6 * amp + 2.4 * run + 1.6 * dash);
      G.stride = T.reach * mix(mix(0.3 * amp, 0.7, run), 1.05, dash);
      G.duty = mix(mix(0.56, 0.42, run), 0.32, dash);
      break;
    case 'roll':
      // once round is once the girth
      G.rate = quick * (1.5 * amp + 4 * run + 6 * dash);
      G.stride = TURN * T.radius;
      break;
    case 'air':
      G.rate = quick * (5 + 2 * amp + 2 * run + 2 * dash);
      G.stride = T.reach * mix(mix(0.9 * amp, 2.2, run), 3.6, dash);
      break;
    default:
      G.rate = quick * (3.6 + 2.2 * amp + 2.4 * run + 2 * dash);
      G.stride = T.reach * mix(mix(0.42 * amp, 1, run), 1.6, dash);
  }
  return G;
}
/** What `tread` found: the turn of the limb, the shift of its root up and forward in the body's
 * frame, how far it is lifted (0..1) and whether it bears. */
export const STEP = [0, 0, 0, 0, 0];
/**
 * Where a bearing limb `L` is at the turn `cycle` (0..1) of the pace `G`. While it bears, its
 * foot stays on the floor and goes back under the body as fast as the body goes forward; then it
 * lifts, swings through and reaches out. The limb turns as far as is comfortable and its root
 * slides along the body for the rest, so the foot is exactly where the pace puts it.
 *
 * `pitch` is how far the gait has tipped the body forward at this moment, `level` how far it
 * tips it on average, `rise` how far it has lifted the body, and `floor` the height all the feet
 * of a bound tread at (`all` 0..1 is how far the body is down on all fours). The result is left
 * in `STEP`.
 */
export function tread(L, G, cycle, H, pitch = 0, level = 0, rise = 0, floor = 0, all = 0) {
  const duty = G.duty,
    bound = G.kind === 'bound',
    q = wrap(cycle - L.c + (bound ? 0 : duty / 2));
  let at,
    up = 0;
  if (q < duty) at = 1 - (2 * q) / duty;
  else {
    // it leaves the ground still going back and meets it again going back, so it does not skid
    const u = (q - duty) / (1 - duty),
      s = Math.min(1.6, (2 * (1 - duty)) / duty);
    at = -1 + 6 * u * u - 4 * u * u * u - s * u * (2 * u - 1) * (u - 1);
    up = Math.sin(Math.PI * u);
  }
  const half = G.sweep / 2,
    sin = Math.sin(pitch),
    cos = Math.cos(pitch),
    sinL = Math.sin(level),
    cosL = Math.cos(level),
    // where the foot is to be, seen from its hip as the body is tipped and lifted now: forward,
    // and up (a lifted foot clears the ground by a little of its own length)
    stand = L.hy * cosL - L.hz * sinL + L.fy,
    wz = L.hy * (sinL - sin) + L.hz * (cosL - cos) + L.fz + (at + L.bias) * half,
    wy =
      stand +
      all * (floor - stand) -
      (L.hy * cos - L.hz * sin) -
      rise +
      up * G.amp * Math.max(0.03 * H, 0.13 * L.rho) * (bound ? 2 : 1 + 0.6 * G.run),
    // how much of that the limb does by turning
    far = Math.max(1e-6, half * (1 + Math.abs(L.bias))),
    reach = wz - L.fz,
    turned = L.fz + clamp(reach * Math.min(1, (reach > 0 ? L.fwd : L.aft) / far), -L.aft, L.fwd),
    turn = L.a0 - Math.asin(clamp(turned / L.rho, -0.97, 0.97)),
    s = Math.sin(turn),
    c = Math.cos(turn),
    sole = L.sole;
  // the lowest of the limb as it is turned: its heel, the middle of its sole, its toe
  let low = L.fy * c - L.fz * s;
  for (let k = 0; k < sole.length; k += 2) low = Math.min(low, sole[k] * c - sole[k + 1] * s);
  const dy = wy - low;
  let dz = wz - (L.fy * s + L.fz * c);
  if (dz < 0) dz *= L.back;
  STEP[0] = turn - pitch;
  STEP[1] = dy * cos + dz * sin;
  STEP[2] = dz * cos - dy * sin;
  STEP[3] = up;
  STEP[4] = q < duty ? 1 : 0;
  return STEP;
}
