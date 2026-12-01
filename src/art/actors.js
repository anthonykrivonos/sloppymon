import * as THREE from 'three';
import {
  buildActor,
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
function instantiate(kind, name, fn) {
  const id = kind + ':' + name;
  let base = cache.get(id);
  if (!base) {
    base = buildActor(kind, name, fn);
    cache.set(id, base);
  }
  const g = base.clone(true);
  g.userData.phase = (++stamp * 2.3999632) % 6.2831853;
  return g;
}
/** Independent articulated instance; geometry and paint are shared across matching models. */
export function makeCreature(name) {
  const key = norm(name) || 'unknown';
  if (Object.hasOwn(models, key)) return instantiate('creature', key, (g) => models[key](g, key));
  const g = instantiate('creature', 'field sprite', trailSprite);
  g.name = key;
  g.userData.species = key;
  g.userData.fallback = true;
  return g;
}
/** A trainer/NPC standing on the XZ plane, looking toward +Z. */
export function makePerson(role = 'red') {
  const key = personKey(norm(role));
  return instantiate('person', key, (g) => buildPerson(g, key));
}
function pose(g) {
  let p = poses.get(g);
  if (p) return p;
  p = [];
  g.traverse((j) => {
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
  poses.set(g, p);
  return p;
}
/** Time in seconds. Motion 0 = standing, 1 = walk, 2 = run. Never writes the caller's root transform. */
export function animateActor(g, timeSeconds, motion = 0, mood = 'idle') {
  if (!g?.userData?.actor) return g;
  const t = Number.isFinite(timeSeconds) ? timeSeconds : 0,
    phase = g.userData.phase || 0,
    ga = g.userData.gait,
    human = ga === 'human',
    fly = ga === 'fly' || ga === 'hover',
    still = ga === 'still',
    quad = ga === 'quad',
    crawl = ga === 'crawl';
  const m = THREE.MathUtils.clamp(Math.abs(Number(motion) || 0), 0, 2),
    walking = Math.min(1, m),
    fast = Math.max(0, m - 1),
    moodKey = typeof mood === 'string' ? mood.toLowerCase() : 'idle',
    hit = /hurt|damage|hit|recoil|flinch/.test(moodKey),
    atk = /attack|strike|tackle|cast/.test(moodKey),
    happy = /happy|win|cheer|excited|celebrate|victory/.test(moodKey),
    faint = /faint|sleep|down/.test(moodKey),
    battle = /battle|ready/.test(moodKey);
  const tt = t + phase * 0.13,
    step = tt * (7.8 + fast * 3.5),
    stride = Math.sin(step),
    breath = Math.sin(tt * (faint ? 1.35 : 2.22)),
    pounce = atk ? Math.pow(Math.max(0, Math.sin(tt * 8)), 2) : 0,
    recoil = hit ? Math.sin(tt * 28) * 0.032 : 0,
    wag = Math.sin(tt * (happy ? 9.5 : 3.2)),
    twitch = Math.pow(Math.max(0, Math.sin(tt * 0.97 + phase)), 14) * Math.sin(tt * 21),
    p = pose(g);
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
      const lift =
        (fly ? 0.021 : still ? 0.002 : human ? 0.004 : 0.009) * breath +
        (fly && !faint ? 0.074 : 0);
      if (crawl) ay += walking * 0.065 * Math.sin(tt * 4);
      py +=
        lift +
        (still
          ? 0
          : walking *
            (Math.abs(Math.cos(step)) * (human ? 0.04 : quad ? 0.032 : fly ? 0.012 : 0.037))) +
        (happy ? 0.026 * (1 + Math.sin(tt * 6.8)) : 0);
      pz += pounce * 0.14;
      ax += pounce * 0.12 + (battle && !human ? 0.032 : 0) + (faint ? 0.24 : 0);
      az += recoil + (human ? 0.015 : 0.023) * stride * walking;
      px += recoil * 0.58;
      ys *= 1 + breath * (faint ? 0.009 : human ? 0.004 : 0.011);
    } else if (k.startsWith('head')) {
      ax += breath * 0.019 - stride * walking * 0.032 - pounce * 0.16 + (faint ? 0.2 : 0);
      ay += Math.sin(tt * 0.73) * 0.024 + (happy ? wag * 0.047 : 0);
      az += twitch * 0.016 + recoil;
    } else if (k.startsWith('leg')) {
      const diagonal = quad && k[3] === 'B' ? -1 : 1;
      ax +=
        dir *
        diagonal *
        stride *
        walking *
        (human ? 0.56 : fly ? 0.13 : crawl ? 0.17 : 0.51) *
        (1 + fast * 0.24);
      if (!human) ay += dir * breath * 0.012;
    } else if (k.startsWith('arm')) {
      ax -= dir * stride * walking * (human ? 0.49 : 0.32);
      ax += breath * 0.013 - pounce * (dir > 0 ? 0.95 : 0.46);
      az += dir * (happy ? 0.25 + 0.12 * wag : 0);
    } else if (k.startsWith('ear')) {
      ax +=
        0.025 * breath + 0.034 * walking * Math.cos(step) + 0.11 * twitch * (dir < 0 ? 1 : 0.61);
      az += dir * (0.025 * breath + 0.105 * twitch * (dir > 0 ? 1 : 0.4) - pounce * 0.16);
    } else if (k.startsWith('tail')) {
      ay += wag * (happy ? 0.29 : 0.11) + stride * walking * 0.12;
      ax += breath * 0.04 + walking * 0.051 * Math.cos(step) - pounce * 0.13;
    } else if (k.startsWith('wing')) {
      const butterfly =
        g.userData.species === 'butterfree' ||
        g.userData.species === 'venomoth' ||
        g.userData.species === 'beedrill';
      const a = fly
        ? Math.sin(tt * (ga === 'hover' ? 9 : 5.9)) * (ga === 'hover' ? 0.42 : 0.27)
        : breath * 0.038 + walking * (0.075 + 0.065 * Math.cos(step));
      az += dir * a * (butterfly ? 0.36 : 1);
      ay -= dir * (butterfly ? 0.21 + 1.52 * a : a * (fly ? 0.74 : 0.26));
    } else if (k.startsWith('crest') || k === 'cape') {
      ax += breath * 0.033 + walking * 0.095 * Math.sin(step - 0.45);
      az += k === 'cape' ? 0 : twitch * 0.032;
    } else if (k.startsWith('coil')) {
      const k0 = Number(k.slice(4)) || 0;
      ax += 0.009 * Math.sin(tt * 2.2 - k0 * 0.3);
      ay += 0.022 * Math.sin(tt * 2 - k0 * 0.47) + pounce * 0.023;
    }
    j.position.set(px, py, pz);
    j.rotation.set(ax, ay, az, 'YXZ');
    j.scale.y = ys;
  }
  return g;
}
