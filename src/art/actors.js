import * as THREE from 'three';
import {
  buildActor,
  FALL,
  norm,
  joint,
  ell,
  leaf,
  eyes,
  foot,
  smile,
  patch,
  sides,
} from './actors/kit.js';
import { mammalModels } from './actors/mammals.js';
import { airModels } from './actors/air.js';
import { bugModels } from './actors/bugs.js';
import { buildPerson, personKey } from './actors/people.js';
import {
  DEG,
  TURN,
  mix,
  clamp,
  smooth,
  through,
  gaitOf,
  rigOf,
  humanRig,
  poseHuman,
} from './actors/human.js';
import { stoneModels } from './actors/stone.js';
import { starterModels } from './actors/starters.js';
import { tideModels } from './actors/tide.js';
import { marshModels } from './actors/marsh.js';
import { arcaneModels } from './actors/arcane.js';
import { fighterModels } from './actors/fighters.js';
import { rareModels } from './actors/rarities.js';
import { legendModels } from './actors/legends.js';

const models = {
  ...mammalModels,
  ...airModels,
  ...bugModels,
  ...stoneModels,
  ...starterModels,
  ...tideModels,
  ...marshModels,
  ...arcaneModels,
  ...fighterModels,
  ...rareModels,
  ...legendModels,
};
const cache = new Map(),
  poses = new WeakMap();
let stamp = 0;
function trailSprite(g) {
  const r = [0.253, 0.243, 0.22],
    h = joint(g, 'head', 0, 0.359, 0);
  ell(h, 0, 0, 0, ...r, '#88b6a0');
  patch(h, [0, 0, 0], r, 0, -0.42, 1.05, 0.58, '#decfa4');
  eyes(h, [0, 0, 0], r, { lon: 0.55, lat: 0.11, w: 0.034, h: 0.049, iris: '#657959' });
  smile(h, 0, -0.066, 0.214, 0.049, 0.012);
  for (const s of sides) {
    const j = joint(h, s > 0 ? 'earR' : 'earL', s * 0.131, 0.153, -0.031);
    leaf(j, [0, 0, 0], [s * 0.141, 0.205, -0.055], 0.068, 0.034, s > 0 ? '#789e7a' : '#91ab76');
    foot(g, s * 0.119, 0.12, 0.026, 0.071, 0.049, 0.087, '#9f9870');
  }
  return { h: 0.76 };
}
// The mesh density asked for: 1 is the full model, lower values a thinner mesh of the same shape.
// It is rounded to steps of 0.05 so that few variants of a model are ever built.
function level(options) {
  const d = Number(options?.detail);
  return Number.isFinite(d) ? Math.round(Math.min(1, Math.max(0.3, d)) * 20) / 20 : 1;
}
function instantiate(kind, name, fn, detail = 1) {
  const id = kind + ':' + name;
  let base = cache.get(id);
  if (!base) {
    base = buildActor(kind, name, fn);
    cache.set(id, base);
  }
  if (detail < 1) {
    // a thinned model stands and measures exactly like the full one it is made after
    let low = cache.get(id + '@' + detail);
    if (!low) {
      low = buildActor(kind, name, fn, detail, base);
      cache.set(id + '@' + detail, low);
    }
    base = low;
  }
  const g = base.clone(true);
  g.userData.phase = (++stamp * 2.3999632) % 6.2831853;
  return g;
}
/**
 * Independent articulated instance; geometry and paint are shared across matching models.
 * `options.detail` (1 down to about 0.35) thins the mesh for actors that are small on screen; the
 * shape, colours, joints and userData stay the same.
 */
export function makeCreature(name, options) {
  const key = norm(name) || 'unknown',
    detail = level(options);
  if (Object.hasOwn(models, key))
    return instantiate('creature', key, (g) => models[key](g, key), detail);
  const g = instantiate('creature', 'field sprite', trailSprite, detail);
  g.name = key;
  g.userData.species = key;
  g.userData.fallback = true;
  return g;
}
/** A trainer/NPC standing on the XZ plane, looking toward +Z. `options.detail` as for creatures. */
export function makePerson(role = 'red', options) {
  const key = personKey(norm(role));
  return instantiate('person', key, (g) => buildPerson(g, key), level(options));
}
function pose(g) {
  let p = poses.get(g);
  if (p) return p;
  p = rigOf(g);
  // A person is built standing naturally. What the animation turns is the neutral skeleton under
  // that stance, which the builder kept.
  const neutral = p.find((e) => e[1] === 'body')?.[0].userData.skeleton;
  if (neutral)
    for (const e of p) {
      const n = neutral[e[1]];
      if (n) for (let i = 0; i < 7; i++) e[2 + i] = n[i];
    }
  // The box of the rest pose in the body's own measure, and how this body goes down in a faint.
  // It lies the way that leaves it lowest: toppled onto its side, or fallen on its front (as
  // one with spread wings or arms does, and the wings lie out flat). A low crawler, a thing
  // rooted to the ground, and a body that no way of lying would lower, slump where they are.
  const body = p.find((e) => e[1] === 'body'),
    box = body?.[0].userData.rest || [-0.3, 0, -0.3, 0.3, 1, 0.3],
    gait = g.userData.gait,
    tall = box[4] - box[1],
    high = tall / Math.max(box[3] - box[0], box[5] - box[2]),
    [onSide, onFront] = body?.[0].userData.lying || [1, 1];
  p.box = box;
  p.body = body?.[0];
  // what hangs or waves from the body does not hold it up while it stands and walks
  p.loose = new Set(
    p.filter((e) => /^(tail|wing|ear|crest|cape|hair)/.test(e[1])).map((e) => e[0]),
  );
  p.legless = !p.some((e) => e[1].startsWith('leg'));
  p.fall =
    gait === 'crawl'
      ? // a long jointed body topples; a coiled or low one sinks where it is
        high > 1.2 && p.some((e) => e[1].startsWith('coil'))
        ? 'lie'
        : 'slump'
      : (gait === 'still' && high < 0.9) || Math.min(onSide, onFront) > tall * 1.08
        ? 'slump'
        : gait === 'quad'
          ? // four legs go over sideways
            onSide < tall * 0.95
            ? 'lie'
            : 'slump'
          : onFront < onSide * 0.92
            ? 'prone'
            : 'lie';
  // (the head of one that slumps hangs, the more the higher it is carried)
  const head = p.find((e) => e[1] === 'head');
  p.droop = head ? 0.55 * smooth(((head[3] - box[1]) / tall - 0.4) / 0.3) : 0;
  // The tail of a body that lies on its front trails behind it along the floor: this is the
  // turn that brings the tail, whichever way it points at rest, to point at the feet.
  const tail = p.find((e) => e[1] === 'tail'),
    c = tail?.[0].children
      .find((o) => o.isMesh)
      ?.geometry.boundingBox?.getCenter(new THREE.Vector3());
  p.trail = c
    ? Math.atan2(
        Math.sin(Math.PI - Math.atan2(c.z, c.y) - tail[5]),
        Math.cos(Math.PI - Math.atan2(c.z, c.y) - tail[5]),
      )
    : 0;
  p.rig = gait === 'human' ? humanRig(p) : null;
  // Where a hanging part rests on the ground, lower than what bears the body, it goes on
  // resting there: the body is never set down further than that.
  p.slack = 0;
  if (!p.rig && p.loose.size) {
    floorUnder(g, p, 1);
    p.slack = Math.min(0, lowAll - lowBearing);
  }
  poses.set(g, p);
  return p;
}
// What the mood of an actor is and when it began, so that a strike, a recoil or a fall runs once
// from its start instead of on the wall clock.
const moods = new WeakMap();
// --- The floor. A posed body is set down on it: each mesh keeps the few points that can ever be
// its lowest, however it is turned (the farthest one in each of many directions), and those are
// followed through the joints every frame, which costs a few hundred multiplications.
const AROUND = (() => {
  const out = [],
    golden = Math.PI * (3 - Math.sqrt(5)),
    n = 64;
  // all round, evenly
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n,
      r = Math.sqrt(1 - y * y);
    out.push(r * Math.cos(i * golden), y, r * Math.sin(i * golden));
  }
  // closely about straight down, where a foot that swings or a body that leans meets the floor
  out.push(0, -1, 0);
  for (let ring = 1; ring <= 5; ring++) {
    const tilt = ring * 0.14,
      count = 4 + ring * 2;
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5 * (ring % 2)) / count) * Math.PI * 2;
      out.push(Math.sin(tilt) * Math.cos(a), -Math.cos(tilt), Math.sin(tilt) * Math.sin(a));
    }
  }
  // and exactly what is undermost when a body lies on its side, on its front or on its back
  out.push(-Math.sin(FALL[0]), -Math.cos(FALL[0]), 0);
  out.push(0, -Math.cos(FALL[1]), Math.sin(FALL[1]));
  out.push(0, -Math.cos(FALL[2]), -Math.sin(FALL[2]));
  return new Float32Array(out);
})();
function outermost(geometry) {
  let pts = geometry.userData.outermost;
  if (pts) return pts;
  const a = geometry.attributes.position.array,
    n = geometry.attributes.position.count * 3,
    picked = new Set();
  for (let d = 0; d < AROUND.length; d += 3) {
    const dx = AROUND[d],
      dy = AROUND[d + 1],
      dz = AROUND[d + 2];
    let best = -Infinity,
      at = 0;
    for (let k = 0; k < n; k += 3) {
      const reach = a[k] * dx + a[k + 1] * dy + a[k + 2] * dz;
      if (reach > best) {
        best = reach;
        at = k;
      }
    }
    picked.add(at);
  }
  pts = new Float32Array(picked.size * 3);
  let j = 0;
  for (const k of picked) {
    pts[j++] = a[k];
    pts[j++] = a[k + 1];
    pts[j++] = a[k + 2];
  }
  return (geometry.userData.outermost = pts);
}
// The height row of each node's matrix in the root's space, by depth; and the lowest points found:
// of what bears the body, and of all of it.
const ROWS = new Float64Array(4 * 24);
let lowBearing = 0,
  lowAll = 0,
  hanging = null,
  wholly = false;
function under(o, depth, loose) {
  const at = depth * 4,
    a = ROWS[at - 4],
    b = ROWS[at - 3],
    c = ROWS[at - 2],
    d = ROWS[at - 1];
  o.updateMatrix();
  const e = o.matrix.elements,
    ra = a * e[0] + b * e[1] + c * e[2],
    rb = a * e[4] + b * e[5] + c * e[6],
    rc = a * e[8] + b * e[9] + c * e[10],
    rd = a * e[12] + b * e[13] + c * e[14] + d;
  if (o.isMesh) {
    if (loose && !wholly) return;
    const pts = outermost(o.geometry);
    let low = Infinity;
    for (let i = 0; i < pts.length; i += 3) {
      const y = ra * pts[i] + rb * pts[i + 1] + rc * pts[i + 2] + rd;
      if (y < low) low = y;
    }
    if (low < lowAll) lowAll = low;
    if (!loose && low < lowBearing) lowBearing = low;
    return;
  }
  ROWS[at] = ra;
  ROWS[at + 1] = rb;
  ROWS[at + 2] = rc;
  ROWS[at + 3] = rd;
  const l = loose || hanging.has(o);
  for (let i = 0; i < o.children.length; i++) under(o.children[i], depth + 1, l);
}
// How far under the floor (negative) or over it the actor is as it is posed now, in its own
// space: the caller's transform of the root does not count. `whole` 0..1 is how much the parts
// that hang from the body count: not at all while it stands, wholly when it lies.
function floorUnder(g, p, whole) {
  ROWS[0] = 0;
  ROWS[1] = 1;
  ROWS[2] = 0;
  ROWS[3] = 0;
  lowBearing = lowAll = Infinity;
  hanging = p.loose;
  wholly = whole > 0;
  for (let i = 0; i < g.children.length; i++) under(g.children[i], 1, false);
  if (!Number.isFinite(lowBearing)) lowBearing = Number.isFinite(lowAll) ? lowAll : 0;
  return wholly ? mix(lowBearing + (p.slack || 0), lowAll, whole) : lowBearing + (p.slack || 0);
}
function moodTime(g, key, t) {
  let m = moods.get(g);
  if (!m || m.key !== key || t < m.since) moods.set(g, (m = { key, since: t }));
  return t - m.since;
}
// The turn of the gait cycle, in radians. It is carried on from call to call, so that a change of
// pace quickens the step without making it jump; a first call, or one after a gap, starts on the clock.
const paces = new WeakMap();
function gaitTurn(g, t, rate) {
  const s = paces.get(g),
    dt = s ? t - s.t : -1;
  if (dt >= 0 && dt < 0.25) {
    s.turn += dt * rate;
    s.t = t;
    return s.turn;
  }
  paces.set(g, { t, turn: t * rate });
  return t * rate;
}
/**
 * The ground speed at which a person's feet do not slide for a given `motion`, in units of the
 * space the actor stands in per second. At Red's size a walk (motion 1) covers 1.2, a run
 * (motion 2) 4.5 and a sprint (motion 3) 7.6. Zero for creatures, whose steps are not measured.
 */
export function gaitSpeed(g, motion = 1) {
  const R = g?.userData?.actor ? pose(g).rig : null;
  if (!R) return 0;
  const G = gaitOf(motion),
    scale = (g.children[0]?.scale.y ?? 1) * g.scale.y;
  return ((G.reach * R.leg * G.amp * R.stride * G.rate) / TURN) * scale;
}
/**
 * The `motion` to give `animateActor` so that a person who is moved over the ground at `speed`
 * plants each foot without sliding: 0..1 a walk of growing step, 1..2 a run, 2..3 a sprint. A
 * speed beyond the sprint gives 3. For a creature it is a guess from its height.
 */
export function gaitFor(g, speed) {
  const v = Math.abs(Number(speed) || 0);
  if (!g?.userData?.actor || !v) return 0;
  if (!pose(g).rig) return clamp(v / (1.6 * (g.userData.height || 1) * g.scale.y), 0, 2);
  let lo = 0,
    hi = 3;
  if (gaitSpeed(g, hi) <= v) return hi;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (gaitSpeed(g, mid) < v) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
/**
 * Time in seconds. Motion 0 = standing, 1 = walk, 2 = run, 3 = sprint. Never writes the caller's
 * root transform. The step is carried on from one call to the next, so the pace may change freely.
 * A mood runs from the moment it is first given: `attack` gathers and strikes, `hurt` is knocked
 * back and steadies, `happy` jumps, and `faint` goes down and stays down until the mood changes.
 */
export function animateActor(g, timeSeconds, motion = 0, mood = 'idle') {
  if (!g?.userData?.actor) return g;
  const t = Number.isFinite(timeSeconds) ? timeSeconds : 0,
    phase = g.userData.phase || 0,
    ga = g.userData.gait,
    human = ga === 'human',
    fly = ga === 'fly' || ga === 'hover',
    still = ga === 'still',
    quad = ga === 'quad',
    crawl = ga === 'crawl',
    scamper = ga === 'scamper';
  const G = gaitOf(motion),
    m = G.m,
    walking = G.amp,
    fast = Math.min(2, m - 1 > 0 ? m - 1 : 0),
    moodKey = typeof mood === 'string' ? mood.toLowerCase() : 'idle',
    hit = /hurt|damage|hit|recoil|flinch/.test(moodKey),
    atk = /attack|strike|tackle|cast/.test(moodKey),
    happy = /happy|win|cheer|excited|celebrate|victory/.test(moodKey),
    faint = /faint|sleep|down/.test(moodKey),
    battle = /battle|ready/.test(moodKey),
    key = hit ? 'hit' : atk ? 'atk' : happy ? 'happy' : faint ? 'faint' : battle ? 'battle' : '',
    since = moodTime(g, key, t);
  const tt = t + phase * 0.13,
    step = gaitTurn(g, tt, G.rate),
    stride = Math.sin(step),
    breath = Math.sin(tt * (faint ? 1.35 : 2.22)),
    // a strike is quick, to fit the moment a battle gives it: it gathers back for a tenth of a
    // second, lands at two tenths and is over at four; one every 1.2 s while the mood lasts
    beat = atk ? since % 1.2 : 0,
    wind = atk
      ? through(beat, [
          [0, 0],
          [0.09, 1],
          [0.17, 0],
          [1.2, 0],
        ])
      : 0,
    pounce = atk
      ? through(beat, [
          [0, 0],
          [0.09, 0],
          [0.2, 1],
          [0.28, 0.8],
          [0.4, 0],
          [1.2, 0],
        ])
      : 0,
    // a blow knocks the body back at once; it steadies in half a second
    reel = hit ? Math.exp(-since * 4.5) : 0,
    recoil = hit ? Math.sin(since * 38) * 0.03 * reel : 0,
    // a faint takes most of a second and then holds
    fall = faint ? smooth((since - 0.08) / 0.7) : 0,
    // joy is two jumps and then a bounce
    joy = happy
      ? since < 1.1
        ? Math.abs(Math.sin((Math.PI * since) / 0.55))
        : 0.1 * (1 + Math.sin(since * 9))
      : 0,
    wag = Math.sin(tt * (happy ? 9.5 : 3.2)),
    twitch = Math.pow(Math.max(0, Math.sin(tt * 0.97 + phase)), 14) * Math.sin(tt * 21),
    p = pose(g),
    prone = p.fall === 'prone',
    box = p.box,
    H = box[4] - box[1],
    // Pikachu drops to all fours to keep up
    four = scamper ? smooth(walking * 2.4) * (1 - fall) : 0,
    bound = scamper ? step : 0;
  // how high off the ground a leap carries one that walks it: joy, the spring of a strike, the
  // flight of a bound, and the hop of a body that has no legs to step with
  const leap =
    human || fly
      ? 0
      : (joy * 0.16 +
          pounce * 0.03 +
          four * 0.1 * Math.max(0, Math.sin(bound + 0.9)) +
          (p.legless && !crawl && !still ? walking * 0.03 * Math.abs(Math.sin(step)) : 0)) *
        H *
        (1 - fall);
  let spread = 1;
  for (let i = 0; i < p.length; i++) {
    const [j, k, x, y, z, rx, ry, rz, sy] = p[i];
    let px = x,
      py = y,
      pz = z,
      ax = rx,
      ay = ry,
      az = rz,
      ys = sy;
    const dir = k.endsWith('L') ? -1 : 1;
    if (k === 'body') {
      if (crawl) ay += walking * 0.065 * Math.sin(tt * 4);
      // a flyer rides the air: it bobs, rises to strike and comes down as it faints
      if (fly)
        py +=
          (0.074 + 0.021 * breath + walking * 0.012 * Math.abs(Math.cos(step))) * (1 - fall) +
          (joy * 0.16 + wind * 0.1 - pounce * 0.05) * H;
      // a strike: back, then forward
      pz += (pounce * 0.26 - wind * 0.1) * H - reel * 0.13 * H;
      ax += pounce * 0.24 - wind * 0.16 - reel * 0.2 + (battle && !human ? 0.032 : 0);
      az += recoil + (human ? 0.015 : 0.023) * stride * walking * (1 - four);
      px += recoil * 0.58;
      // breath swells the body from the ground up; one on the ground gathers itself down to
      // strike and stretches out with the blow; a legless crawler pulses along
      ys *=
        (1 + breath * (faint ? 0.006 : human ? 0.004 : 0.011)) *
        (fly ? 1 : 1 - 0.07 * wind + 0.03 * pounce) *
        (crawl && p.legless ? 1 + 0.03 * walking * Math.sin(step) : 1);
      if (four) {
        // on all fours the body lies forward and rocks with each bound
        ax += four * (1.0 + 0.13 * Math.sin(bound + 0.5));
        pz -= four * 0.36 * H;
      }
      if (fall && !human) {
        if (p.fall === 'lie') {
          // it topples onto its side and lies there
          az += fall * FALL[0];
          px += fall * 0.42 * H;
        } else if (prone) {
          // it comes down on its front
          ax += fall * FALL[1];
          pz -= fall * 0.4 * H;
        } else {
          // a low or soft body slumps where it is
          ys *= 1 - 0.42 * fall;
          spread = 1 + 0.14 * fall;
        }
      }
    } else if (k.startsWith('head')) {
      ax +=
        breath * 0.019 -
        stride * walking * 0.032 * (1 - four) -
        wind * 0.14 +
        pounce * 0.2 -
        reel * 0.25 -
        four * 0.86 -
        // one that lies on its front rests on its chin
        (prone ? 0.4 * fall : 0) +
        (p.fall === 'slump' ? p.droop * fall : 0);
      ay += Math.sin(tt * 0.73) * 0.024 * (1 - fall) + (happy ? wag * 0.047 : 0);
      az += twitch * 0.016 + recoil;
    } else if (k.startsWith('leg')) {
      const diagonal = quad && k[3] === 'B' ? -1 : 1;
      ax +=
        dir *
        diagonal *
        stride *
        walking *
        (1 - four) *
        (human ? 0.56 : fly ? 0.13 : crawl ? 0.17 : 0.51) *
        (1 + fast * 0.24);
      // the leg that swings forward draws up to clear the ground
      if (!human && !fly)
        ys *= 1 - 0.1 * walking * (1 - four) * Math.max(0, -dir * diagonal * Math.cos(step));
      // the hind legs of a bound push off together
      ax += four * (0.15 - 0.75 * Math.sin(bound + 2.5));
      if (!human) ay += dir * breath * 0.012;
      // the limbs of a body on its side go slack forward, along the floor
      ax += wind * 0.25 - pounce * 0.3 - (prone ? 0 : fall * 0.15);
    } else if (k.startsWith('arm')) {
      ax -= dir * stride * walking * (1 - four) * (human ? 0.49 : 0.32);
      ax += breath * 0.013 + wind * 0.5 - pounce * (dir > 0 ? 1 : 0.55);
      // the fore legs of a bound reach out together
      ax += four * (-0.35 + 0.8 * Math.sin(bound));
      az += dir * (happy ? 0.9 * smooth(since / 0.18) + 0.12 * wag : 0.5 * reel);
      // (and those of one on its front sprawl out to the sides)
      if (prone) az += dir * 0.35 * fall;
      else ax -= fall * 0.25;
    } else if (k.startsWith('ear')) {
      ax +=
        0.025 * breath +
        0.034 * walking * Math.cos(step) +
        0.11 * twitch * (dir < 0 ? 1 : 0.61) +
        four * 0.5;
      az +=
        dir * (0.025 * breath + 0.105 * twitch * (dir > 0 ? 1 : 0.4) - pounce * 0.16 + 0.3 * reel);
    } else if (k.startsWith('tail')) {
      ay += wag * (happy ? 0.29 : 0.11) * (1 - fall) + stride * walking * 0.12;
      ax +=
        breath * 0.04 +
        walking * 0.051 * Math.cos(step) -
        pounce * 0.13 +
        0.25 * reel -
        four * 0.75 -
        // the tail of a body that lies on its front trails behind it
        (prone ? -p.trail * fall : 0);
    } else if (k.startsWith('wing')) {
      const butterfly =
        g.userData.species === 'butterfree' ||
        g.userData.species === 'venomoth' ||
        g.userData.species === 'beedrill';
      const a =
        (fly
          ? Math.sin(tt * (ga === 'hover' ? 9 : 5.9)) * (ga === 'hover' ? 0.42 : 0.27)
          : breath * 0.038 + walking * (0.075 + 0.065 * Math.cos(step))) *
          (1 - fall) +
        // wings lift for the strike; on a body that is down they lie as they were
        (wind * 0.35 - pounce * 0.2);
      az += dir * a * (butterfly ? 0.36 : 1);
      ay -= dir * (butterfly ? 0.21 + 1.52 * a : a * (fly ? 0.74 : 0.26));
      // on a body that has fallen on its front spread wings lie out flat
      if (prone && ga !== 'bird') {
        ax *= 1 - fall;
        ay *= 1 - fall;
        az *= 1 - fall;
      }
    } else if (k.startsWith('crest') || k === 'cape') {
      ax += (breath * 0.033 + walking * 0.095 * Math.sin(step - 0.45)) * (1 - fall);
      az += k === 'cape' ? 0 : twitch * 0.032;
    } else if (k.startsWith('coil')) {
      const k0 = Number(k.slice(4)) || 0;
      ax += 0.009 * Math.sin(tt * 2.2 - k0 * 0.3);
      ay += 0.022 * Math.sin(tt * 2 - k0 * 0.47) + pounce * 0.023;
    }
    j.position.set(px, py, pz);
    j.rotation.set(ax, ay, az, 'YXZ');
    j.scale.y = ys;
    if (k === 'body') j.scale.x = j.scale.z = spread;
  }
  if (p.rig) poseHuman(p, { tt, G, key, since, turn: step, phase: g.userData.phase || 0 });
  // On the ground the floor decides the height: whatever the legs and the lean do, the lowest
  // foot stands on it, and a body that has fallen lies on it. A leap is added on top. A person's
  // legs are placed by their own reckoning and a flyer is in the air, until they fall.
  const grounded = human || fly ? fall : walking || key ? 1 : 0,
    // a flyer that dives to strike or reels from a blow is kept off the floor too
    swoop = fly && !human && (atk || hit);
  if (p.body && (grounded || leap || swoop)) {
    // in a strike or a recoil the tail and the wings count as well: nothing goes under
    const whole = Math.max(fall, atk || hit ? 1 : 0),
      low = grounded || swoop ? floorUnder(g, p, whole) / (g.children[0]?.scale.y || 1) : 0;
    // (one that is coming down out of the air settles as it falls, but never goes under)
    p.body.position.y += leap - (low < 0 ? 1 : grounded) * low;
  }
  return g;
}
