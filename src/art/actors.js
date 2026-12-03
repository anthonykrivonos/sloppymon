import * as THREE from 'three';
import {
  buildActor,
  usePalette,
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
import { hides } from './actors/hides.js';
import { habits, lifeRig, restLife } from './actors/life.js';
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
  wrap,
  through,
  bump,
  gaitOf,
  rigOf,
  humanRig,
  poseHuman,
} from './actors/human.js';
import { travelOf, paceOf, quickOf, tread, STEP, boundFloor } from './actors/gaits.js';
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
function template(kind, name, fn, detail) {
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
  return base;
}
function instantiate(base, kind, name) {
  const g = base.clone(true);
  g.userData.phase = (++stamp * 2.3999632) % 6.2831853;
  if (kind === 'creature' && habits[name]) g.userData.habit = habits[name].join(' / ');
  return g;
}
function creatureTemplate(key, detail) {
  return Object.hasOwn(models, key)
    ? template('creature', key, (g) => models[key](usePalette(g, hides[key]), key), detail)
    : template('creature', 'field sprite', trailSprite, detail);
}
function personTemplate(key, detail) {
  return template('person', key, (g, d) => buildPerson(g, key, d), detail);
}
// Read-only masters for the loading screen. Never parent, pose, scale or assign a live phase
// to one of these; actual instances still clone and get their phases in gameplay order.
export function fieldActorTemplate(name, isPerson, detail) {
  return isPerson
    ? personTemplate(personKey(norm(name)), level({ detail }))
    : creatureTemplate(norm(name) || 'unknown', level({ detail }));
}
/**
 * Independent articulated instance; geometry and paint are shared across matching models.
 * `options.detail` (1 down to about 0.35) thins the mesh for actors that are small on screen; the
 * shape, colours, joints and userData stay the same.
 */
export function makeCreature(name, options) {
  const key = norm(name) || 'unknown',
    detail = level(options);
  const known = Object.hasOwn(models, key),
    g = instantiate(creatureTemplate(key, detail), 'creature', known ? key : 'field sprite');
  if (known) return g;
  g.name = key;
  g.userData.species = key;
  g.userData.fallback = true;
  return g;
}
/** A trainer/NPC standing on the XZ plane, looking toward +Z. `options.detail` as for creatures. */
export function makePerson(role = 'red', options) {
  const key = personKey(norm(role));
  return instantiate(personTemplate(key, level(options)), 'person', key);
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
  p.swimmer = /^(magikarp|goldeen|seaking|seadra|horsea|gyarados|dratini|dragonair)$/.test(
    g.userData.species,
  );
  p.faces = [];
  p.vitals = [];
  p.life = p.rig ? null : lifeRig(p, g.userData.species, g.userData.phase || 0);
  if (!p.rig)
    for (const e of p) {
      const m = e[0].children.find((o) => o.isMesh && o.morphTargetDictionary?.flex !== undefined);
      if (m) e.flex = [m.morphTargetInfluences, m.morphTargetDictionary.flex];
    }
  if (!p.rig)
    g.traverse((o) => {
      const d = o.morphTargetDictionary;
      if (!o.isMesh || o.userData.actorCoat || !d) return;
      // Size staging: Golbat's lower jaw can extend below its feet in a dive. Its neutral
      // hull omits the animated lip; retain just the vertices displaced by this morph.
      if (g.userData.species === 'golbat' && d.jaw !== undefined && !gapeFloor.has(o.geometry)) {
        const delta = o.geometry.morphAttributes.position[d.jaw],
          moved = [];
        for (let i = 0; i < delta.count; i++)
          if (Math.abs(delta.getX(i)) + Math.abs(delta.getY(i)) + Math.abs(delta.getZ(i)) > 1e-5)
            moved.push(i);
        gapeFloor.set(o.geometry, { jaw: d.jaw, indices: new Uint32Array(moved) });
      }
      if (d.lid !== undefined || d.jaw !== undefined)
        p.faces.push([o.morphTargetInfluences, d.lid, d.lidArc, d.jaw, o.userData.sleepy]);
      if (d.breath !== undefined || d.cheek !== undefined)
        p.vitals.push([o.morphTargetInfluences, d.breath, d.cheek]);
    });
  // what a creature travels on, and how far a cycle of it carries the body
  p.go = p.rig ? null : travelOf(g, p, outermost);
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
  // all the way round in the upright plane, for a body that tips far forward or rolls
  for (let i = 0; i < 32; i++) {
    const a = ((i + 0.5) / 32) * Math.PI * 2;
    out.push(0, -Math.cos(a), Math.sin(a));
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
const ROWS = new Float64Array(4 * 24),
  gapeFloor = new WeakMap(),
  lipPoint = new THREE.Vector3();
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
    const lip = gapeFloor.get(o.geometry);
    if (lip && o.morphTargetInfluences[lip.jaw] > 0.01)
      for (const i of lip.indices) {
        const q = o.getVertexPosition(i, lipPoint);
        low = Math.min(low, ra * q.x + rb * q.y + rc * q.z + rd);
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
function gaitTurn(g, t, rate, settle) {
  const s = paces.get(g),
    dt = s ? t - s.t : -1;
  if (dt >= 0 && dt < 0.25) {
    s.turn += dt * rate;
    // a ball that has come to rest rights itself
    if (settle) s.turn += (Math.round(s.turn / TURN) * TURN - s.turn) * (1 - Math.exp(-dt * 7));
    s.t = t;
    return s.turn;
  }
  paces.set(g, { t, turn: settle ? 0 : t * rate });
  return settle ? 0 : t * rate;
}
// The pace of a creature: small bodies step quicker than large ones, by the size they are shown.
const paceFor = (g, p, motion) =>
  paceOf(p.go, motion, quickOf((g.userData.height || 1) * Math.abs(g.scale.y)));
/**
 * The ground speed at which an actor's feet do not slide for a given `motion`, in units of the
 * space the actor stands in per second. At Red's size a walk (motion 1) covers 1.2, a run
 * (motion 2) 4.5 and a sprint (motion 3) 7.6. A creature's speed comes from its own measure: the
 * reach of its legs, the length of its bound or hop, the girth of a body that rolls; a small one
 * steps quicker than a large one, so the speed does not simply grow with the actor's scale.
 */
export function gaitSpeed(g, motion = 1) {
  if (!g?.userData?.actor) return 0;
  const p = pose(g),
    R = p.rig,
    scale = (g.children[0]?.scale.y ?? 1) * g.scale.y,
    G = R ? gaitOf(motion) : paceFor(g, p, motion);
  return ((R ? G.reach * R.leg * G.amp * R.stride : G.stride) * G.rate * scale) / TURN;
}
/**
 * The time in seconds one cycle of the gait takes at `motion`: two steps of a walk or a run, one
 * bound, one hop, one turn of a body that rolls. Zero for a gait that does not turn.
 */
export function gaitPeriod(g, motion = 1) {
  if (!g?.userData?.actor) return 0;
  const p = pose(g),
    G = p.rig ? gaitOf(motion) : paceFor(g, p, motion);
  return G.rate > 0 ? TURN / G.rate : 0;
}
/**
 * The `motion` to give `animateActor` so that an actor who is moved over the ground at `speed`
 * plants each foot without sliding: 0..1 a walk of growing step, 1..2 a run, 2..3 a sprint. A
 * speed beyond the sprint gives 3.
 */
export function gaitFor(g, speed) {
  const v = Math.abs(Number(speed) || 0);
  if (!g?.userData?.actor || !v) return 0;
  pose(g);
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
export function animateActor(g, timeSeconds, motion = 0, mood = 'idle', moveCue = null) {
  if (!g?.userData?.actor) return g;
  const t = Number.isFinite(timeSeconds) ? timeSeconds : 0,
    phase = g.userData.phase || 0,
    ga = g.userData.gait,
    human = ga === 'human',
    fly = ga === 'fly' || ga === 'hover',
    quad = ga === 'quad',
    p = pose(g),
    go = p.go,
    kind = go ? go.kind : '',
    feet = go ? go.feet : null;
  const G = p.rig ? gaitOf(motion) : paceFor(g, p, motion),
    walking = G.amp,
    run = G.run,
    fast = run + G.dash,
    moodKey = typeof mood === 'string' ? mood.toLowerCase() : 'idle',
    hit = /hurt|damage|hit|recoil|flinch/.test(moodKey),
    atk = /attack|strike|tackle|cast/.test(moodKey),
    happy = /happy|win|cheer|excited|celebrate|victory/.test(moodKey),
    faint = /faint|sleep|down/.test(moodKey),
    battle = /battle|ready/.test(moodKey),
    cry = /cry|call|roar/.test(moodKey),
    alias = hit
      ? 'hit'
      : atk
        ? 'atk'
        : happy
          ? 'happy'
          : faint
            ? 'faint'
            : battle
              ? 'battle'
              : cry
                ? 'cry'
                : '',
    // Direction for a human take must reach its own clock (especially win, not the happy jump).
    key = human && /^(talk|throw|command|win|lose)$/.test(moodKey) ? moodKey : alias,
    since = moodTime(g, key, t);
  const tt = t + phase * 0.13,
    step = gaitTurn(g, tt, G.rate, kind === 'roll' && !walking),
    cycle = wrap(step / TURN),
    stride = Math.sin(step),
    breath = Math.sin(
      tt * (faint ? 1.35 : (p.life?.breathRate ?? 2.22)) +
        (!human && !faint ? 0.12 * Math.sin(tt * 0.51 + phase) : 0),
    ),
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
    // a faint takes six tenths of a second, so that it is over before a battle moves on, and then
    // holds
    fall = faint ? smooth((since - 0.05) / 0.55) : 0,
    // joy is two jumps and then a bounce
    joy = happy
      ? since < 1.1
        ? Math.abs(Math.sin((Math.PI * since) / 0.55))
        : 0.1 * (1 + Math.sin(since * 9))
      : 0,
    wag = Math.sin(tt * (happy ? 9.5 : 3.2)),
    twitch = Math.pow(Math.max(0, Math.sin(tt * 0.97 + phase)), 14) * Math.sin(tt * 21),
    prone = p.fall === 'prone',
    box = p.box,
    H = box[4] - box[1],
    // how much of its travelling a body does: none of it once it is down
    going = walking * (1 - fall),
    // Pikachu drops to all fours to keep up: the body lies forward and rocks with each bound, up
    // in front as the hind feet drive it off, down as the fore paws land
    four = kind === 'bound' ? smooth(walking * 2.4) * (1 - fall) : 0,
    level = four,
    tip = four * (1 - (0.1 + 0.08 * run) * Math.cos(TURN * (cycle - 0.08)));
  // What the gait itself does to the body: how high its flight carries it, how far it rises
  // and sinks over its feet, how far it is before or behind the place it is moved to, and how
  // it is squeezed.
  let air = 0,
    rise = 0,
    floor = 0,
    ahead = 0,
    squeeze = 1,
    rolled = 0;
  if (going && kind === 'bound') {
    // two flights to a bound: a long one stretched out, off the hind feet, and a short one
    // gathered up, off the fore paws
    const d = G.duty,
      sin = Math.sin(level),
      cos = Math.cos(level);
    air =
      four *
      (0.16 * (0.56 - d) * bump(cycle, (d + 0.56) / 2, (0.56 - d) / 2) +
        (d < 0.44 ? 0.1 * (0.44 - d) * bump(cycle, (1.56 + d) / 2, (0.44 - d) / 2) : 0));
    // (all four feet tread at one height)
    for (const L of go.limbs) floor += (L.hy * cos - L.hz * sin + L.fy) / go.limbs.length;
    floor = boundFloor(go, tip, floor);
  } else if (going && kind === 'step') {
    const d = G.duty;
    if (!go.many) {
      // the body rises over each leg as it passes it and sinks between two; in a run neither
      // pair of feet is down between two steps
      rise = going * (0.01 + 0.008 * run) * H * Math.cos(2 * step);
      if (d < 0.5)
        air =
          going *
          0.14 *
          (0.5 - d) *
          (bump(cycle, 0.25, (0.5 - d) / 2) + bump(cycle, 0.75, (0.5 - d) / 2));
    }
  } else if (going && kind === 'hop') {
    // A body without legs hops: it sits where it landed while the place it is moved to goes on
    // ahead, gathers itself, and catches up in the air.
    const d = G.duty;
    if (cycle < d) {
      ahead = G.stride * (d / 2 - cycle);
      squeeze = 1 - 0.07 * going * Math.sin((Math.PI * cycle) / d);
    } else {
      const u = (cycle - d) / (1 - d),
        up = Math.sin(Math.PI * u);
      ahead = G.stride * d * (u - 0.5);
      squeeze = 1 + 0.04 * going * up;
      air = going * (0.045 + 0.05 * run + 0.04 * G.dash) * up;
    }
    ahead *= 1 - fall;
  } else if (kind === 'roll') rolled = step * (1 - fall);
  // how high off the ground a leap carries one that walks it: joy, the spring of a strike, and
  // the flight of its gait
  const leap = human || fly ? 0 : (joy * 0.16 + pounce * 0.03 + air) * H * (1 - fall);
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
      // (one that slides along winds as it goes)
      if (kind === 'glide') ay += walking * 0.065 * Math.sin(step);
      // a flyer rides the air: it bobs, leans into its way, rises to strike and comes down as
      // it faints
      if (fly) {
        py +=
          (0.074 + 0.021 * breath + walking * 0.012 * Math.abs(Math.cos(step))) * (1 - fall) +
          (joy * 0.16 + wind * 0.1 - pounce * 0.05) * H;
        ax += going * (0.07 + 0.08 * fast);
      }
      // a strike: back, then forward
      pz += (pounce * 0.26 - wind * 0.1) * H - reel * 0.13 * H + ahead;
      py += rise;
      ax += pounce * 0.24 - wind * 0.16 - reel * 0.2 + (battle && !human ? 0.032 : 0);
      az += recoil + (human ? 0.015 : 0.023) * stride * walking * (1 - four);
      px += recoil * 0.58;
      // breath swells the body from the ground up; one on the ground gathers itself down to
      // strike and stretches out with the blow; a legless crawler pulses along
      ys *=
        (1 + breath * (human ? 0.004 : 0)) *
        (fly ? 1 : 1 - 0.07 * wind + 0.03 * pounce) *
        (kind === 'glide' ? 1 + 0.03 * walking * Math.sin(step) : 1) *
        squeeze;
      if (four) {
        ax += tip;
        pz -= four * 0.36 * H;
      }
      if (rolled) {
        // a ball rolls about its middle, once round for once its girth
        const cy = go.centre[0] - y,
          cz = go.centre[1] - z,
          sin = Math.sin(rolled),
          cos = Math.cos(rolled);
        ax += rolled;
        py += cy - (cy * cos - cz * sin);
        pz += cz - (cy * sin + cz * cos);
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
      // (a head that the feet hang from is kept still on the way)
      const free = go && go.carried ? 1 - going : 1;
      ax +=
        breath * 0.019 * free -
        stride * walking * 0.032 * (1 - four) * free -
        wind * 0.14 +
        pounce * 0.2 -
        reel * 0.25 -
        // (it looks ahead however the body is tipped)
        0.86 * tip -
        // one that lies on its front rests on its chin
        (prone ? 0.4 * fall : 0) +
        (p.fall === 'slump' ? p.droop * fall : 0);
      ay += Math.sin(tt * 0.73) * 0.024 * (1 - fall) * free + (happy ? wag * 0.047 : 0);
      az += twitch * 0.016 * free + recoil;
    } else if (k.startsWith('leg')) {
      const L = feet && feet[i];
      if (L) {
        // a leg that bears: its foot stays where it was put while the body passes over it
        if (going) {
          tread(L, G, cycle, H, tip, level, rise, floor, four);
          ax += STEP[0];
          py += STEP[1] * (1 - fall);
          pz += STEP[2] * (1 - fall);
        }
      } else if (human) ax += dir * stride * walking * 0.56 * (1 + fast * 0.24);
      // the legs of one in the air trail behind it; a leg that does not reach the ground waves
      else if (fly) ax += going * (0.2 + 0.05 * fast + 0.04 * stride);
      else ax += dir * (quad && k[3] === 'B' ? -1 : 1) * stride * going * 0.3;
      if (!human) ay += dir * breath * 0.012;
      // the limbs of a body on its side go slack forward, along the floor
      ax += wind * 0.25 - pounce * 0.3 - (prone ? 0 : fall * 0.15);
    } else if (k.startsWith('arm')) {
      const L = feet && feet[i];
      if (L) {
        // a fore limb that bears: a paw in a bound, a flipper, a tentacle
        if (going) {
          tread(L, G, cycle, H, tip, level, rise, floor, four);
          ax += STEP[0];
          py += STEP[1] * (1 - fall);
          pz += STEP[2] * (1 - fall);
        }
      } else ax -= dir * stride * walking * (human ? 0.49 : 0.32);
      ax += breath * 0.013 + wind * 0.5 - pounce * (dir > 0 ? 1 : 0.55);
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
      ay += wag * (happy ? 0.29 : 0.11) * (1 - fall) + (p.swimmer ? 0.45 : 0.12) * stride * going;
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
          ? mix(Math.sin(tt * (ga === 'hover' ? 9 : 5.9)), Math.sin(step), walking) *
            (p.swimmer ? 0.12 : ga === 'hover' ? 0.42 : 0.27)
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
      ay +=
        0.022 * Math.sin(tt * 2 - k0 * 0.47) +
        going * 0.07 * Math.sin(step - k0 * 0.62) +
        pounce * 0.023;
    }
    if (moveCue) {
      // Not every species has fists or even legs. The body take works on all rigs; use the
      // available paired limbs, numbered heads or coils as well, before solving the floor.
      const joints = moveCue.joints,
        d =
          joints[k] ||
          (k.startsWith('head')
            ? joints.head
            : k.startsWith('coil')
              ? joints.coil
              : k.startsWith('leg')
                ? joints['leg' + k.slice(-1)]
                : null);
      if (d) {
        ax += d[0] * moveCue.amount;
        ay += d[1] * moveCue.amount;
        az += d[2] * moveCue.amount;
      }
      if (moveCue.kicks && (k === 'legL' || k === 'legR' || k.startsWith('legB')))
        ax += moveCue.kicks[k.endsWith('L') ? 0 : 1];
    }
    j.position.set(px, py, pz);
    j.rotation.set(ax, ay, az, 'YXZ');
    j.scale.y = ys;
    if (k === 'body') j.scale.x = j.scale.z = spread;
    const tissue = p[i].flex;
    if (tissue) {
      const bearing = feet && feet[i];
      tissue[0][tissue[1]] = bearing
        ? going
          ? going * STEP[3]
          : 0
        : clamp(going * (0.36 - 0.32 * dir * stride) + 0.55 * wind + 0.3 * pounce, 0, 1);
    }
  }
  if (p.life) {
    restLife(p.life, t, walking, key, g.rotation.y);
    for (const [weights, chest, pouch] of p.vitals) {
      if (chest !== undefined)
        weights[chest] =
          fall > 0.98 ? 0 : clamp(0.14 + 0.55 * breath + p.life.breath + 0.1 * walking, -1, 1);
      if (pouch !== undefined)
        weights[pouch] = clamp(p.life.cheek + 0.72 * wind + 0.24 * pounce, 0, 1);
    }
  }
  if (p.faces.length) {
    const clock = t + phase * 7.23,
      interval = 3.78,
      slot = Math.floor(clock / interval),
      seed = wrap(Math.sin(slot * 2.317 + phase * 12.37) * 419.71),
      sinceBlink = wrap(clock / interval) * interval - (0.32 + seed * 2.89),
      close = (t) =>
        t < 0 || t > 0.175 ? 0 : t < 0.055 ? smooth(t / 0.055) : 1 - smooth((t - 0.055) / 0.12),
      blink = Math.max(close(sinceBlink), seed > 0.79 ? close(sinceBlink - 0.283) : 0),
      lids = faint
        ? smooth(since / 0.43)
        : hit
          ? -0.18 * reel
          : Math.max(
              blink,
              p.life?.lid || 0,
              battle ? 0.25 : atk ? 0.42 * wind + 0.2 * pounce : happy ? 0.16 * joy : 0,
            ),
      mouth = faint
        ? 0
        : hit
          ? 0.57 * reel
          : atk
            ? 0.21 * wind + 0.91 * pounce
            : happy
              ? 0.36 * joy
              : cry
                ? Math.sin(Math.PI * (Math.min(0.69, since % 1.5) / 0.69)) ** 2
                : 0;
    for (const [weights, lid, arc, jaw, sleepy] of p.faces) {
      const k = sleepy ? (hit ? 1 - 0.38 * reel : 1) : lids;
      if (lid !== undefined) weights[lid] = k;
      if (arc !== undefined) weights[arc] = 4 * k * (1 - k);
      if (jaw !== undefined) weights[jaw] = Math.max(mouth, p.life?.jaw || 0, moveCue?.jaw || 0);
    }
  }
  if (p.rig)
    poseHuman(p, {
      tt,
      G,
      key,
      since,
      turn: step,
      phase: g.userData.phase || 0,
      // the stance of the stream (src/stream), for the one actor that is given it
      relief: g.userData.relief,
      shake: g.userData.shake,
    });
  // On the ground the floor decides the height: whatever the legs and the lean do, the lowest
  // foot stands on it, and a body that has fallen lies on it. A leap is added on top. A person's
  // legs are placed by their own reckoning and a flyer is in the air, until they fall.
  const grounded = human || fly ? fall : walking || key || moveCue || p.life?.active ? 1 : 0,
    // a flyer that dives to strike or reels from a blow is kept off the floor too
    swoop = fly && !human && (atk || hit || moveCue || p.life.active);
  if (p.body && (grounded || leap || swoop)) {
    // in a strike or a recoil the tail and the wings count as well: nothing goes under
    const whole = Math.max(fall, atk || hit || moveCue || p.life?.active ? 1 : 0),
      low = grounded || swoop ? floorUnder(g, p, whole) / (g.children[0]?.scale.y || 1) : 0;
    // (one that is coming down out of the air settles as it falls, but never goes under)
    p.body.position.y += leap - (low < 0 ? 1 : grounded) * low;
  }
  return g;
}
