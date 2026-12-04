import { test, expect } from 'bun:test';
import * as THREE from 'three';
import { actorMaterial, SURF } from '../../render/surfaces.js';
import { buildActor, ell, frame, paint, warp } from './kit.js';
import {
  makeCreature,
  makePerson,
  animateActor,
  gaitSpeed,
  gaitFor,
  gaitPeriod,
} from '../actors.js';

const dex =
  `Bulbasaur Ivysaur Venusaur Charmander Charmeleon Charizard Squirtle Wartortle Blastoise Caterpie Metapod Butterfree Weedle Kakuna Beedrill Pidgey Pidgeotto Pidgeot Rattata Raticate Spearow Fearow Ekans Arbok Pikachu Raichu Sandshrew Sandslash Nidoran♀ Nidorina Nidoqueen Nidoran♂ Nidorino Nidoking Clefairy Clefable Vulpix Ninetales Jigglypuff Wigglytuff Zubat Golbat Oddish Gloom Vileplume Paras Parasect Venonat Venomoth Diglett Dugtrio Meowth Persian Psyduck Golduck Mankey Primeape Growlithe Arcanine Poliwag Poliwhirl Poliwrath Abra Kadabra Alakazam Machop Machoke Machamp Bellsprout Weepinbell Victreebel Tentacool Tentacruel Geodude Graveler Golem Ponyta Rapidash Slowpoke Slowbro Magnemite Magneton Farfetch’d Doduo Dodrio Seel Dewgong Grimer Muk Shellder Cloyster Gastly Haunter Gengar Onix Drowzee Hypno Krabby Kingler Voltorb Electrode Exeggcute Exeggutor Cubone Marowak Hitmonlee Hitmonchan Lickitung Koffing Weezing Rhyhorn Rhydon Chansey Tangela Kangaskhan Horsea Seadra Goldeen Seaking Staryu Starmie Mr.Mime Scyther Jynx Electabuzz Magmar Pinsir Tauros Magikarp Gyarados Lapras Ditto Eevee Vaporeon Jolteon Flareon Porygon Omanyte Omastar Kabuto Kabutops Aerodactyl Snorlax Articuno Zapdos Moltres Dratini Dragonair Dragonite Mewtwo Mew`.split(
    ' ',
  );
const roles =
  'red blue oak brock misty surge erika koga sabrina blaine giovanni nurse hiker lass bugcatcher rocket jessie james lance lorelei bruno agatha youngster fisher sailor swimmer beauty gentleman scientist blackbelt psychic channeler ace guard clerk mom fuji'.split(
    ' ',
  );
const box = (g) => new THREE.Box3().setFromObject(g, true);
const meshes = (g) => {
  const out = [];
  g.traverse((m) => {
    if (m.isMesh && !m.userData.actorCoat) out.push(m);
  });
  return out;
};

test('each of the original 151 species has fitted geometry, finite bounds, paint and a grounded pose', () => {
  expect(dex.length).toBe(151);
  for (const name of dex) {
    const g = makeCreature(name),
      b = box(g);
    expect(g).toBeInstanceOf(THREE.Group);
    expect(g.userData.fallback).not.toBe(true);
    expect(b.min.y).toBeCloseTo(0, 5);
    expect(b.max.y).toBeCloseTo(g.userData.height, 5);
    expect(b.max.y).toBeGreaterThanOrEqual(0.64999);
    expect(b.max.y).toBeLessThanOrEqual(2.401);
    const rigid = meshes(g);
    expect(rigid.length).toBeGreaterThan(0);
    expect(rigid.length).toBeLessThan(25);
    expect(rigid.reduce((v, m) => v + m.geometry.index.count / 3, 0)).toBeLessThanOrEqual(60000);
    for (const m of rigid) {
      const { surf, flow, glow, position } = m.geometry.attributes;
      expect([surf.count, flow.count, glow.count]).toEqual(Array(3).fill(position.count));
      let clay = 0;
      for (let i = 0; i < surf.count; i++) if (surf.getX(i) === SURF.clay) clay++;
      expect(clay, `${name} / ${m.name}: unassigned material`).toBe(0);
      expect(m.geometry.attributes.position.count).toBe(m.geometry.attributes.color.count);
      expect(m.geometry.attributes.position.count).toBe(m.geometry.attributes.normal.count);
      expect(m.geometry.index.count % 3).toBe(0);
      expect(m.geometry.boundingSphere.radius).toBeGreaterThan(0);
    }
  }
});
test('surface data survives fusion, mirrors, thinning and instancing', () => {
  for (const detail of [1, 0.6, 0.35]) {
    const g = makeCreature('Pikachu', { detail }),
      kinds = new Set(),
      lengths = new Set();
    for (const mesh of meshes(g)) {
      const { surf, flow, normal, position, glow } = mesh.geometry.attributes;
      expect([surf.itemSize, flow.itemSize, glow.itemSize]).toEqual([4, 3, 1]);
      expect([surf.count, flow.count, glow.count]).toEqual(Array(3).fill(position.count));
      expect(mesh.material).toBe(actorMaterial());
      let worstLength = 0,
        worstNormal = 0;
      for (let i = 0; i < surf.count; i++) {
        const k = surf.getX(i),
          v = new THREE.Vector3().fromBufferAttribute(flow, i);
        worstLength = Math.max(
          worstLength,
          Math.abs(v.length() - ([SURF.fur, SURF.hair].includes(k) ? 1 : 0)),
        );
        worstNormal = Math.max(
          worstNormal,
          Math.abs(v.dot(new THREE.Vector3().fromBufferAttribute(normal, i))),
        );
        kinds.add(k);
        if (k === SURF.fur) lengths.add(Math.round(surf.getY(i) * 10000));
      }
      expect(worstLength).toBeLessThan(0.00001);
      expect(worstNormal).toBeLessThan(0.00001);
    }
    expect(kinds).toEqual(
      new Set([SURF.fur, SURF.skin, SURF.eye, SURF.horn, SURF.hair]), // the tongue is wet flesh
    );
    expect(lengths.has(120) && lengths.has(18)).toBe(true);
    expect(Array.isArray(g.userData.coats)).toBe(true);
    const other = g.clone(true);
    expect(other.userData.coats).not.toBe(g.userData.coats);
    for (const shell of other.userData.coats) {
      expect(other.getObjectById(shell.id)).toBe(shell);
      expect(g.getObjectById(shell.id)).toBeUndefined();
    }
    if (detail < 0.4) expect(g.userData.coats.length).toBe(0);
  }
  const sample = buildActor('creature', 'sample', (body) => {
    warp(body, (x, y, z) => [x, y + 0.4 * x, z]);
    ell(
      frame(body, 0, 0, 0, 0, 0, 0, -1, 1, 1),
      0,
      0,
      0,
      1,
      1,
      1,
      paint('#ffffff', 'cloth', { flow: [1, 0, 0] }),
    );
    ell(body, 0, 2, 0, 1, 1, 1, '#948575');
  });
  const { surf, flow, normal } = meshes(sample)[0].geometry.attributes;
  let found = false,
    clay = false;
  for (let i = 0; i < surf.count; i++) {
    if (surf.getX(i) === SURF.clay) {
      clay = true;
      continue;
    }
    if (normal.getZ(i) > 0.98 && flow.getX(i) < -0.9 && flow.getY(i) < -0.25) found = true;
  }
  expect(found && clay).toBe(true);
});
test('a real eyelid eclipses the cornea and a cry opens the jaw without extra meshes', () => {
  const g = makeCreature('Pikachu'),
    m = g.getObjectByName('head paint'),
    idx = m.morphTargetDictionary,
    weights = m.morphTargetInfluences,
    { surf, normal, position } = m.geometry.attributes,
    n = new THREE.Vector3(),
    a = new THREE.Vector3(),
    v = new THREE.Vector3();
  let count = 0;
  for (let i = 0; i < surf.count; i++)
    if (surf.getX(i) === SURF.eye && position.getX(i) > 0) {
      a.add(v.fromBufferAttribute(position, i));
      n.add(v.fromBufferAttribute(normal, i));
      count++;
    }
  g.updateMatrixWorld(true);
  a.multiplyScalar(1 / count).applyMatrix4(m.matrixWorld);
  n.transformDirection(m.matrixWorld);
  const ray = new THREE.Raycaster(a.clone().addScaledVector(n, 0.2), n.clone().negate()),
    seen = () => surf.getX(ray.intersectObject(m, false)[0].face.a);
  expect(seen()).toBe(SURF.eye);
  weights[idx.lid] = 1;
  expect(seen()).toBe(SURF.skin);
  animateActor(g, 4, 0, 'cry');
  animateActor(g, 4.34, 0, 'cry');
  expect(weights[idx.jaw]).toBeGreaterThan(0.9);
  animateActor(g, 6, 0, 'battle');
  expect(weights[idx.lid]).toBeGreaterThanOrEqual(0.2);
  animateActor(g, 7, 0, 'hurt');
  expect(weights[idx.lid]).toBeLessThan(0);
  animateActor(g, 8, 0, 'faint');
  animateActor(g, 8.62, 0, 'faint');
  expect(weights[idx.lid]).toBe(1);
  const exceptions = new Set([
    'Butterfree',
    'Venomoth',
    'Venonat',
    'Beedrill',
    'Zubat',
    'Staryu',
    'Starmie',
  ]);
  for (const name of dex) {
    const body = makeCreature(name, { detail: 0.6 });
    expect(
      meshes(body).some((m) => m.morphTargetDictionary?.lid !== undefined),
      name,
    ).toBe(!exceptions.has(name));
  }
});
test('all 151 have a quiet habit; two Pikachu blink and charge on independent clocks', () => {
  for (const name of dex) expect(makeCreature(name).userData.habit, name).toMatch(/\w+ \/ \w+/);
  const a = makeCreature('Pikachu'),
    b = makeCreature('Pikachu');
  a.userData.phase = 0.45;
  b.userData.phase = 2.85;
  const A = a.getObjectByName('head paint'),
    B = b.getObjectByName('head paint'),
    C = a.getObjectByName('body paint');
  const read = (m, key) => m.morphTargetInfluences[m.morphTargetDictionary[key]];
  let independent = 0,
    blink = 0,
    still = 0,
    peak = 0,
    lo = Infinity,
    hi = -Infinity;
  for (let i = 0; i < 1080; i++) {
    const t = i / 60;
    animateActor(a, t, 0, 'idle');
    animateActor(b, t, 0, 'idle');
    const ca = read(A, 'cheek'),
      cb = read(B, 'cheek'),
      rib = read(C, 'breath');
    peak = Math.max(peak, ca);
    if (ca > 0.35 && cb < 0.05) independent++;
    if (read(A, 'lid') > 0.9 && read(B, 'lid') < 0.2) blink++;
    if (ca < 0.01 && cb < 0.01) still++;
    lo = Math.min(lo, rib);
    hi = Math.max(hi, rib);
  }
  expect(peak).toBeGreaterThan(0.7);
  expect(independent).toBeGreaterThan(5);
  expect(blink).toBeGreaterThan(0);
  expect(still).toBeGreaterThan(500);
  expect(hi - lo).toBeGreaterThan(0.85);
  expect(a.position.lengthSq() + b.position.lengthSq()).toBe(0);
  animateActor(a, 19, 0, 'faint');
  animateActor(a, 20, 0, 'faint');
  expect(read(A, 'cheek')).toBe(0);
  expect(read(C, 'breath')).toBe(0);
});
test('trainers stand on the floor and have independent articulated arms and heads', () => {
  for (const name of roles) {
    let g = makePerson(name);
    expect(g.userData.role).toBe(name);
    expect(box(g).min.y).toBeCloseTo(0, 5);
    expect(g.getObjectByName('head')).toBeDefined();
    expect(g.getObjectByName('armL')).toBeDefined();
  }
  expect(makePerson().name).toBe('red');
  expect(makePerson('Lt. Surge').name).toBe('surge');
});
test('identical species share paint and meshes, not joints or world transforms', () => {
  const a = makeCreature('PIKACHU'),
    b = makeCreature('Pikachu');
  const A = meshes(a),
    B = meshes(b);
  expect(A[0].geometry).toBe(B[0].geometry);
  expect(A[0].material).toBe(B[0].material);
  const ah = a.getObjectByName('head'),
    bh = b.getObjectByName('head');
  expect(ah).not.toBe(bh);
  const rest = bh.rotation.toArray();
  a.position.set(7, 3, -8);
  a.rotation.set(0.1, 1.32, 0.2);
  a.scale.setScalar(1.4);
  for (const mood of ['idle', 'run', 'battle', 'attack', 'hurt', 'happy', 'faint']) {
    animateActor(a, 1.07, 1.15, mood);
    expect(a.position.toArray()).toEqual([7, 3, -8]);
    expect(a.rotation.y).toBe(1.32);
    expect(a.scale.y).toBe(1.4);
    expect(ah.rotation.x).not.toBe(0);
    expect(bh.rotation.toArray()).toEqual(rest);
  }
  expect(box(b).max.y).toBeCloseTo(1.05, 5);
});
test('unknown names have a designed fallback, including object-prototype names', () => {
  for (const s of ['Uncharted', 'constructor', '__proto__', null]) {
    const g = makeCreature(s);
    expect(g.userData.fallback).toBe(true);
    expect(Number.isFinite(box(g).max.y)).toBe(true);
  }
  expect(makePerson('constructor').userData.role).toBe('clerk');
});
test('expedition legends and fossil families are dedicated sculpts with their signature parts', () => {
  const parts = {
    Articuno: ['wingL', 'wingR', 'crest', 'tail'],
    Zapdos: ['wingL', 'wingR', 'crest', 'tail'],
    Moltres: ['wingL', 'wingR', 'crest', 'tail'],
    Mewtwo: ['earL', 'earR', 'armL', 'armR', 'legL', 'legR', 'tail'],
    Mew: ['earL', 'earR', 'tail'],
    Omanyte: ['head', 'armL', 'legBR'],
    Omastar: ['head', 'armL', 'legBR'],
    Kabuto: ['head', 'legFL', 'legBR'],
    Kabutops: ['head', 'armL', 'armR', 'tail'],
    Aerodactyl: ['head', 'wingL', 'wingR', 'tail'],
  };
  const seen = new Set();
  for (const [name, names] of Object.entries(parts)) {
    const g = makeCreature(name);
    expect(g.userData.fallback).not.toBe(true);
    for (const n of names) expect(g.getObjectByName(n)).toBeDefined();
    // No two of them are one sculpt in different paint.
    const print = meshes(g)
      .map((m) => m.geometry.attributes.position.count)
      .join('/');
    expect(seen.has(print)).toBe(false);
    seen.add(print);
    // The film art brief allows 60k base triangles, excluding coat shells.
    expect(meshes(g).reduce((n, m) => n + m.geometry.index.count / 3, 0)).toBeLessThanOrEqual(
      60000,
    );
    for (const [t, motion, mood] of [
      [0.3, 0, 'idle'],
      [1.7, 1, 'battle'],
      [2.9, 2, 'attack'],
      [4.1, 0, 'faint'],
    ]) {
      animateActor(g, t, motion, mood);
      const b = box(g);
      expect(Number.isFinite(b.min.x + b.min.y + b.max.y + b.max.z)).toBe(true);
    }
  }
  // The birds and Aerodactyl beat their wings in place; Mewtwo and Mew hover.
  for (const name of ['Articuno', 'Zapdos', 'Moltres', 'Aerodactyl']) {
    const g = makeCreature(name),
      wing = g.getObjectByName('wingL');
    expect(g.userData.gait).toBe('fly');
    animateActor(g, 0.1, 0, 'idle');
    const up = wing.rotation.z;
    animateActor(g, 0.35, 0, 'idle');
    expect(wing.rotation.z).not.toBe(up);
  }
  expect(makeCreature('Mewtwo').userData.gait).toBe('hover');
  expect(makeCreature('Mew').userData.gait).toBe('hover');
});
test('signature species keep their canon colours', () => {
  // The area-weighted mean pigment of the whole model, as a hue in degrees.
  const hue = (name) => {
    const sum = new THREE.Color(0, 0, 0),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3(),
      hsl = { h: 0, s: 0, l: 0 };
    let total = 0;
    for (const m of meshes(makeCreature(name))) {
      const p = m.geometry.attributes.position,
        col = m.geometry.attributes.color,
        ix = m.geometry.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        a.fromBufferAttribute(p, ix[i]);
        b.fromBufferAttribute(p, ix[i + 1]);
        c.fromBufferAttribute(p, ix[i + 2]);
        const area = b.sub(a).cross(c.sub(a)).length();
        for (const k of [ix[i], ix[i + 1], ix[i + 2]]) {
          sum.r += col.getX(k) * area;
          sum.g += col.getY(k) * area;
          sum.b += col.getZ(k) * area;
        }
        total += area * 3;
      }
    }
    sum.multiplyScalar(1 / total).getHSL(hsl, THREE.SRGBColorSpace);
    return hsl.h * 360;
  };
  for (const [name, lo, hi] of [
    ['Pikachu', 40, 62],
    ['Charmander', 18, 45],
    ['Bulbasaur', 140, 180],
    ['Vulpix', 10, 35],
    ['Eevee', 24, 42],
    ['Gengar', 250, 290],
    ['Jigglypuff', 320, 355],
    ['Caterpie', 60, 125],
    ['Dragonite', 25, 45],
    ['Golduck', 200, 225],
    ['Psyduck', 30, 55],
    ['Koffing', 255, 285],
    ['Poliwag', 205, 235],
    ['Magikarp', 5, 28],
    ['Tangela', 210, 240],
    ['Machamp', 200, 230],
    ['Charizard', 15, 40],
    ['Mewtwo', 255, 295],
  ]) {
    const h = hue(name);
    expect(h).toBeGreaterThan(lo);
    expect(h).toBeLessThan(hi);
  }
});
test('trainers have natural proportions: long legs and a small head set high', () => {
  for (const [role, minHead, minHip] of [
    ['oak', 0.9, 0.46],
    ['giovanni', 0.9, 0.46],
    ['misty', 0.86, 0.44],
    ['red', 0.86, 0.44],
  ]) {
    const g = makePerson(role),
      top = box(g).max.y,
      at = (name) => g.getObjectByName(name).getWorldPosition(new THREE.Vector3()).y / top;
    g.updateMatrixWorld(true);
    expect(at('head')).toBeGreaterThan(minHead);
    expect(at('legL')).toBeGreaterThan(minHip);
    expect(at('legL')).toBeLessThan(0.6);
  }
});
test('canon builds: Machamp shows four arms, the fire horses are longer than tall', () => {
  const m = makeCreature('Machamp');
  m.updateMatrixWorld(true);
  const part = (name) => box(m.getObjectByName(name)),
    body = m.userData.height;
  for (const s of ['L', 'R']) {
    // the upper pair is flexed above the shoulders, the lower pair holds its fists out in front
    const up = part('arm' + s),
      low = part('armBack' + s);
    expect(up.max.y).toBeGreaterThan(body * 0.9);
    expect(low.max.y).toBeLessThan(body * 0.7);
    expect(low.max.z).toBeGreaterThan(up.max.z + body * 0.08);
  }
  expect(Math.abs(part('armL').min.x)).toBeGreaterThan(body * 0.36);
  for (const name of ['Ponyta', 'Rapidash']) {
    const g = makeCreature(name),
      size = box(g).getSize(new THREE.Vector3());
    expect(size.z).toBeGreaterThan(size.y);
    for (const j of ['legFL', 'legFR', 'legBL', 'legBR', 'crest', 'tail', 'earL', 'earR'])
      expect(g.getObjectByName(j)).toBeTruthy();
  }
});
test('every actor reports a stature: its height without raised limbs, wings, flames or feelers', () => {
  const ratio = (name) => {
    const { stature, height } = makeCreature(name).userData;
    expect(Number.isFinite(stature)).toBe(true);
    expect(stature).toBeLessThanOrEqual(height);
    expect(stature).toBeGreaterThanOrEqual(0.4 * height);
    return stature / height;
  };
  for (const name of dex) ratio(name);
  // the head of a body that stands under wings, flames, claws or feelers is lower than its box
  for (const name of [
    'Butterfree',
    'Kingler',
    'Ponyta',
    'Rapidash',
    'Psyduck',
    'Moltres',
    'Zapdos',
  ])
    expect(ratio(name)).toBeLessThan(0.96);
  // and nothing is taken off a body whose head, ears, horn or crest is its top
  for (const name of ['Pikachu', 'Machamp', 'Onix', 'Snorlax', 'Rhydon', 'Pidgeot', 'Exeggutor'])
    expect(ratio(name)).toBeGreaterThan(0.999);
  for (const role of ['red', 'oak', 'bugcatcher', 'lance']) {
    const { stature, height } = makePerson(role).userData;
    expect(stature).toBeLessThanOrEqual(height);
    expect(stature).toBeGreaterThan(0.85 * height);
  }
  // the bug catcher's net is held, so it does not count
  expect(makePerson('bugcatcher').userData.stature).toBeLessThan(1.55);
});
test('the detail option thins the mesh and leaves the shape, joints and userData alone', () => {
  const tris = (g) => meshes(g).reduce((n, m) => n + m.geometry.index.count / 3, 0),
    rig = (g) => {
      const out = [];
      g.traverse((o) => {
        if (o.userData.rigJoint || o.name === 'model')
          out.push([
            o.name,
            ...o.position.toArray(),
            ...o.quaternion.toArray(),
            ...o.scale.toArray(),
          ]);
      });
      return out;
    },
    data = (g) => ({ ...g.userData, phase: 0 }),
    make = (name, options) =>
      name.startsWith('@') ? makePerson(name.slice(1), options) : makeCreature(name, options);
  for (const name of [...dex, ...roles.map((r) => '@' + r)]) {
    const full = make(name),
      low = make(name, { detail: 0.35 }),
      a = box(full),
      b = box(low),
      h = a.max.y - a.min.y;
    expect(rig(low)).toEqual(rig(full));
    expect(data(low)).toEqual(data(full));
    expect(tris(low)).toBeLessThan(tris(full) * 0.7);
    // the outline and the ground contact stay within a few hundredths of the height
    for (const k of ['x', 'y', 'z']) {
      expect(Math.abs(b.max[k] - a.max[k])).toBeLessThan(h * 0.04);
      expect(Math.abs(b.min[k] - a.min[k])).toBeLessThan(h * 0.04);
    }
    expect(Math.abs(b.min.y)).toBeLessThan(h * 0.02);
    if (!name.startsWith('@')) {
      expect(b.min.y).toBeCloseTo(0, 5);
      expect(b.max.y).toBeCloseTo(full.userData.height, 5);
    }
    animateActor(low, 1.3, 1.5, 'attack');
    expect(Number.isFinite(box(low).max.y)).toBe(true);
  }
  // the four that are on screen most
  for (const name of ['@red', 'Pikachu', '@oak', 'Pidgey']) {
    const n = [1, 0.6, 0.35].map((detail) => tris(make(name, { detail })));
    expect(n[1]).toBeLessThan(n[0] * 0.5);
    expect(n[2]).toBeLessThan(n[0] * 0.25);
    expect(n[2]).toBeGreaterThan(1000);
  }
  // a call without the option, or with full detail or nonsense, gives the full model
  const first = (g) => meshes(g)[0].geometry;
  for (const options of [undefined, null, {}, { detail: 1 }, { detail: 5 }, { detail: 'x' }])
    expect(first(makeCreature('Pikachu', options))).toBe(first(makeCreature('Pikachu')));
  // instances at one level share their geometry, and levels are rounded to steps
  expect(first(makeCreature('Pikachu', { detail: 0.6 }))).toBe(
    first(makeCreature('Pikachu', { detail: 0.62 })),
  );
  expect(first(makeCreature('Pikachu', { detail: 0.6 }))).not.toBe(first(makeCreature('Pikachu')));
  expect(tris(makeCreature('Pikachu', { detail: 0.01 }))).toBe(
    tris(makeCreature('Pikachu', { detail: 0.3 })),
  );
  // an unknown species keeps its fallback at every level
  expect(makeCreature('missingno', { detail: 0.5 }).userData.fallback).toBe(true);
});
test('a person walks on planted feet with bending knees, and runs with a lean and a flight', () => {
  const red = makePerson('red'),
    floor = () => {
      red.updateMatrixWorld(true);
      return ['footL', 'footR'].map((n) => box(red.getObjectByName(n)).min.y);
    },
    part = (n) => red.getObjectByName(n);
  let knee = 0,
    elbowWalk = 0,
    elbowRun = 0,
    flight = 0,
    lift = 0;
  for (let i = 0; i < 48; i++) {
    const t = 10 + (i * 0.805) / 48;
    animateActor(red, t, 1, 'idle');
    // at every moment of a walk one foot is on the floor, and neither is under it
    const [a, b] = floor();
    expect(Math.min(a, b)).toBeGreaterThan(-0.012);
    expect(Math.min(a, b)).toBeLessThan(0.02);
    lift = Math.max(lift, a, b);
    knee = Math.max(knee, part('shinL').rotation.x);
    elbowWalk = Math.max(elbowWalk, -part('forearmL').rotation.x);
  }
  expect(knee).toBeGreaterThan(0.75);
  expect(lift).toBeGreaterThan(0.04);
  expect(elbowWalk).toBeGreaterThan(0.2);
  const leanWalk = part('torso').rotation.x;
  for (let i = 0; i < 48; i++) {
    animateActor(red, 10 + (i * 0.556) / 48, 2, 'idle');
    const [a, b] = floor();
    expect(Math.min(a, b)).toBeGreaterThan(-0.012);
    flight = Math.max(flight, Math.min(a, b));
    elbowRun = Math.max(elbowRun, -part('forearmL').rotation.x);
  }
  // a run leaves the ground, bends the elbows and leans into it
  expect(flight).toBeGreaterThan(0.03);
  expect(elbowRun).toBeGreaterThan(1.1);
  expect(part('torso').rotation.x).toBeGreaterThan(leanWalk + 0.1);
  // standing, both feet stay down while the weight shifts from one leg to the other
  const sway = [];
  for (let i = 0; i < 40; i++) {
    animateActor(red, 20 + i * 0.5, 0, 'idle');
    const [a, b] = floor();
    expect(Math.abs(a)).toBeLessThan(0.03);
    expect(Math.abs(b)).toBeLessThan(0.03);
    sway.push(part('body').position.x);
  }
  expect(Math.max(...sway) - Math.min(...sway)).toBeGreaterThan(0.04);
  expect(gaitSpeed(red, 2)).toBeGreaterThan(gaitSpeed(red, 1) * 3);
  expect(gaitSpeed(red, 1)).toBeGreaterThan(1);
});
test('moods run from their start: a strike winds up and lunges, a blow knocks back, a faint stays down', () => {
  const at = (g, mood, since) => {
      // idle first, so that the mood begins at 100
      animateActor(g, 99, 0, 'idle');
      animateActor(g, 100, 0, mood);
      animateActor(g, 100 + since, 0, mood);
      g.updateMatrixWorld(true);
      return g.getObjectByName('body');
    },
    cast = {
      '@red': 'human',
      Charmander: 'walk',
      Pikachu: 'scamper',
      Rattata: 'quad',
      Pidgey: 'bird',
      Zubat: 'hover',
      Articuno: 'fly',
      Gyarados: 'crawl',
      Grimer: 'crawl',
      Voltorb: 'still',
      Diglett: 'still',
    };
  for (const [name, gait] of Object.entries(cast)) {
    const g = name[0] === '@' ? makePerson(name.slice(1)) : makeCreature(name),
      h = g.userData.height,
      rest = g.getObjectByName('body').position.clone();
    // An actor's phase is its number among all actors made so far (src/art/actors.js), and
    // its idle habits run on it. Pinned here, so that this test reads the same however many
    // actors the tests before it happened to make.
    g.userData.phase = 0;
    expect(g.userData.gait).toBe(gait);
    if (gait !== 'human') {
      // the wind-up draws the body back, the strike throws it forward of where it stood
      expect(at(g, 'attack', 0.09).position.z).toBeLessThan(rest.z - 0.03 * h);
      expect(at(g, 'attack', 0.2).position.z).toBeGreaterThan(rest.z + 0.1 * h);
      // and it is over within the four tenths of a second a battle gives it
      expect(Math.abs(at(g, 'attack', 0.4).position.z - rest.z)).toBeLessThan(0.01 * h);
    }
    // a blow tells at once and is over within a second and a half
    const struck = at(g, 'hurt', 0.03);
    expect(gait === 'human' ? struck.position.z : struck.position.z).toBeLessThan(
      rest.z - 0.02 * h,
    );
    expect(Math.abs(at(g, 'hurt', 1.5).position.z - rest.z)).toBeLessThan(0.01 * h);
    // joy leaves the ground
    expect(at(g, 'happy', 0.27).position.y).toBeGreaterThan(rest.y + 0.05 * h);
    // a faint turns the body over or slumps it, lays it on the floor and keeps it there
    const tops = [];
    for (const since of [1.5, 6]) {
      const body = at(g, 'faint', since),
        b = box(g);
      expect(
        Math.abs(body.rotation.z) > 1.3 || Math.abs(body.rotation.x) > 1.3 || body.scale.y < 0.7,
      ).toBe(true);
      expect(b.min.y).toBeGreaterThan(-0.06 * h);
      expect(b.min.y).toBeLessThan(0.08 * h);
      tops.push(b.max.y);
      // what stood upright is now low
      if (['human', 'walk', 'bird', 'scamper', 'fly'].includes(gait))
        expect(b.max.y).toBeLessThan(h * 0.72);
    }
    expect(Math.abs(tops[0] - tops[1])).toBeLessThan(0.02 * h);
    // and it gets up again when the mood passes
    animateActor(g, 110, 0, 'idle');
    g.updateMatrixWorld(true);
    expect(box(g).max.y).toBeGreaterThan(h * 0.93);
    expect(g.position.lengthSq() + g.rotation.x ** 2 + g.rotation.y ** 2 + g.rotation.z ** 2).toBe(
      0,
    );
  }
  // Pikachu runs on all fours
  const pika = makeCreature('Pikachu');
  const headY = () => {
    pika.updateMatrixWorld(true);
    return pika.getObjectByName('head').getWorldPosition(new THREE.Vector3()).y;
  };
  animateActor(pika, 3, 0, 'idle');
  expect(pika.getObjectByName('body').rotation.x).toBeLessThan(0.1);
  const upright = headY();
  animateActor(pika, 3, 1, 'idle');
  expect(pika.getObjectByName('body').rotation.x).toBeGreaterThan(0.8);
  expect(headY()).toBeLessThan(upright * 0.82);
});
test('creatures walk, strike and reel with their feet on the floor', () => {
  const low = (g) => {
    g.updateMatrixWorld(true);
    return box(g).min.y / g.userData.height;
  };
  // gait, whether a foot is on the ground at every moment of a walk
  const cast = {
    Charmander: ['walk', true],
    Snorlax: ['walk', true],
    Machop: ['walk', true],
    Bulbasaur: ['quad', true],
    Rattata: ['quad', true],
    Ponyta: ['quad', true],
    Pidgey: ['bird', true],
    Dodrio: ['bird', true],
    Caterpie: ['crawl', true],
    Ekans: ['crawl', true],
    Jynx: ['walk', false],
    Pikachu: ['scamper', false],
  };
  for (const [name, [gait, planted]] of Object.entries(cast)) {
    const g = makeCreature(name);
    expect(g.userData.gait).toBe(gait);
    for (const motion of [0.34, 1, 1.52]) {
      let deepest = Infinity,
        highest = -Infinity;
      for (let i = 0; i < 32; i++) {
        animateActor(g, 7 + i / 40, motion, 'walk');
        const y = low(g);
        deepest = Math.min(deepest, y);
        highest = Math.max(highest, y);
      }
      // never under the floor, and on it at some moment of every stride
      expect(deepest).toBeGreaterThan(-0.012);
      expect(deepest).toBeLessThan(0.012);
      // a body without legs hops and Pikachu bounds; the others never leave the ground
      if (planted) expect(highest).toBeLessThan(0.012);
      else expect(highest).toBeGreaterThan(0.008);
    }
    // the lean of a strike and the tilt of a blow do not push the feet through the floor
    for (const mood of ['attack', 'hurt', 'battle']) {
      animateActor(g, 20, 0, 'idle');
      for (let i = 0; i <= 20; i++) {
        animateActor(g, 21 + i * 0.025, 0, mood);
        expect(low(g)).toBeGreaterThan(-0.02);
      }
    }
    // standing, nothing moves the feet
    for (let i = 0; i < 12; i++) {
      animateActor(g, 40 + i * 0.37, 0, 'idle');
      expect(Math.abs(low(g))).toBeLessThan(0.004);
    }
  }
});
test('both pairs of paws in a bound touch the floor rather than the belly taking their weight', () => {
  for (const [name, h] of [
    ['Pikachu', 0.4],
    ['Raichu', 0.8],
  ])
    for (const [motion, contact] of [
      [1, 0.36],
      [2, 0.1],
      [3, 0.06],
    ]) {
      const g = makeCreature(name);
      g.userData.phase = 0;
      g.scale.setScalar(h / g.userData.stature);
      const period = gaitPeriod(g, motion);
      for (const [joint, offset] of [
        ['legR', 0],
        ['armR', 0.56],
      ])
        for (const u of [0.2, 0.45, 0.75]) {
          animateActor(g, (5 + offset + u * contact) * period, motion);
          g.updateMatrixWorld(true);
          expect(
            Math.abs(box(g.getObjectByName(joint)).min.y),
            `${name} ${joint} stance at ${motion}`,
          ).toBeLessThan(0.004 * h);
        }
    }
});
test('a pace is matched to a speed over the ground and may change without a jump', () => {
  const red = makePerson('red'),
    erika = makePerson('erika');
  // walk, run and sprint cover more and more ground, and a long skirt less
  const speeds = [0.34, 1, 2, 3].map((m) => gaitSpeed(red, m));
  for (let i = 1; i < speeds.length; i++) expect(speeds[i]).toBeGreaterThan(speeds[i - 1] * 1.5);
  expect(speeds[1]).toBeGreaterThan(1);
  expect(speeds[3]).toBeGreaterThan(7);
  expect(gaitSpeed(erika, 1)).toBeLessThan(speeds[1] * 0.6);
  // the pace for a speed is the inverse
  for (const m of [0.3, 0.9, 1.52, 2.4]) expect(gaitFor(red, gaitSpeed(red, m))).toBeCloseTo(m, 3);
  expect(gaitFor(red, 0)).toBe(0);
  expect(gaitFor(red, 99)).toBe(3);
  expect(gaitFor(erika, speeds[1])).toBeGreaterThan(1);
  // the speed is measured in the space the actor stands in
  red.scale.setScalar(2);
  expect(gaitSpeed(red, 1)).toBeCloseTo(speeds[1] * 2, 6);
  red.scale.setScalar(1);
  // at that speed the planted foot stays where it was put: it moves back under the body as fast
  // as the body moves forward
  for (const m of [1, 2, 3]) {
    const v = gaitSpeed(red, m),
      foot = red.getObjectByName('footL'),
      at = new THREE.Vector3(),
      seen = [];
    for (let i = 0; i < 240; i++) {
      const t = 30 + i / 240;
      animateActor(red, t, m, 'idle');
      red.updateMatrixWorld(true);
      foot.getWorldPosition(at);
      seen.push([at.y, at.z + v * t]);
    }
    // each time the ankle is down, it stands still over the ground until it lifts
    const floor = Math.min(...seen.map((e) => e[0]));
    let run = [],
      plants = 0;
    for (const [y, z] of [...seen, [Infinity, 0]]) {
      if (y < floor + 0.004) run.push(z);
      else {
        if (run.length > 5) {
          plants++;
          expect(Math.max(...run) - Math.min(...run)).toBeLessThan(0.03 * v + 0.02);
        }
        run = [];
      }
    }
    expect(plants).toBeGreaterThan(0);
  }
  // quickening from a walk to a run carries the step on: no joint moves further from one frame
  // to the next than it does in a steady run
  const hip = red.getObjectByName('legL'),
    quickest = (pace, from) => {
      let last = null,
        worst = 0;
      for (let i = 0; i < 120; i++) {
        animateActor(red, from + i / 60, pace(i), 'idle');
        if (last !== null) worst = Math.max(worst, Math.abs(hip.rotation.x - last));
        last = hip.rotation.x;
      }
      return worst;
    };
  expect(
    quickest((i) => (i < 20 ? 0.9 : i < 50 ? 0.9 + ((i - 20) / 30) * 0.62 : 1.52), 50),
  ).toBeLessThan(quickest(() => 1.52, 60) * 1.2);
});
test('creatures have measured strides: a foot that bears stays where it was put', () => {
  // every species covers ground, more of it the quicker its pace, and the pace for a speed is
  // the inverse
  for (const name of dex) {
    const g = makeCreature(name),
      v = [0.34, 1, 2, 3].map((m) => gaitSpeed(g, m));
    expect(v[0]).toBeGreaterThan(0);
    for (let i = 1; i < v.length; i++) expect(v[i]).toBeGreaterThan(v[i - 1] * 1.15);
    for (const m of [0.5, 1.4, 2.6]) expect(gaitFor(g, gaitSpeed(g, m))).toBeCloseTo(m, 3);
    expect(gaitFor(g, 0)).toBe(0);
    expect(gaitFor(g, 999)).toBe(3);
    expect(gaitPeriod(g, 1)).toBeGreaterThan(0.1);
    expect(gaitPeriod(g, 1)).toBeLessThan(6);
  }
  // The limbs that stand on the ground at rest, each with the point it stands on. Moved at the
  // speed of its pace, that point stays where it was set down for as long as it is down.
  const cast = {
    Charmander: 'walk',
    Snorlax: 'walk',
    Machop: 'walk',
    Bulbasaur: 'quad',
    Ponyta: 'quad',
    Lapras: 'quad',
    Pidgey: 'bird',
    Dodrio: 'bird',
    Caterpie: 'crawl',
    Krabby: 'crawl',
    Omanyte: 'crawl',
    Pikachu: 'scamper',
  };
  for (const [name, gait] of Object.entries(cast)) {
    const g = makeCreature(name),
      h = g.userData.height,
      limbs = [];
    expect(g.userData.gait).toBe(gait);
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (!o.userData.rigJoint || !/^(leg|arm)/.test(o.name)) return;
      const lowest = new THREE.Vector3(0, Infinity, 0),
        v = new THREE.Vector3();
      for (const m of meshes(o)) {
        const pos = m.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++)
          if (v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).y < lowest.y)
            lowest.copy(v);
      }
      // (Pikachu's arms come down to the ground when it bounds)
      if (lowest.y < (o.name.startsWith('leg') ? 0.06 : 0.025) * h || gait === 'scamper')
        limbs.push({ o, at: o.worldToLocal(lowest.clone()), rest: lowest.y, seen: [] });
    });
    expect(limbs.length).toBeGreaterThan(1);
    for (const m of [0.6, 1, 2]) {
      const v = gaitSpeed(g, m),
        cycle = gaitPeriod(g, m),
        n = 900,
        w = new THREE.Vector3();
      for (const l of limbs) l.seen.length = 0;
      for (let i = 0; i < n; i++) {
        const t = 30 + (i / n) * cycle * 2.5;
        animateActor(g, t, m, 'walk');
        g.updateMatrixWorld(true);
        for (const l of limbs) {
          l.o.localToWorld(w.copy(l.at));
          l.seen.push([w.y, w.z + v * t]);
        }
      }
      for (const l of limbs) {
        const floor = Math.min(...l.seen.map((e) => e[0]));
        let run = [],
          plants = 0;
        for (const [y, z] of [...l.seen, [Infinity, 0]]) {
          if (y < floor + 0.004 * h) run.push(z);
          else {
            if (run.length > 6) {
              plants++;
              // (a paw that turns as fast as a bound turns it rocks a little on its toes)
              expect(Math.max(...run) - Math.min(...run)).toBeLessThan(
                (gait === 'scamper' ? 0.035 : 0.02) * h,
              );
            }
            run = [];
          }
        }
        // it comes down in every cycle, to the height it stands at when at rest (the floor, or
        // for Pikachu's arms the ground they come down to)
        expect(plants).toBeGreaterThan(0);
        if (gait !== 'scamper') expect(Math.abs(floor - l.rest)).toBeLessThan(0.02 * h);
        else expect(Math.abs(floor)).toBeLessThan(0.06 * h);
      }
    }
  }
  // a small body steps quicker than a large one of the same build, so its speed is not simply
  // in proportion to its size
  const small = makeCreature('Rattata'),
    large = makeCreature('Rattata');
  small.scale.setScalar(0.4);
  large.scale.setScalar(4);
  expect(gaitPeriod(small, 1)).toBeLessThan(gaitPeriod(large, 1) * 0.7);
  expect(gaitSpeed(large, 1)).toBeGreaterThan(gaitSpeed(small, 1) * 2);
  expect(gaitSpeed(large, 1)).toBeLessThan(gaitSpeed(small, 1) * 10);
  // Pikachu, at the size the field shows it, keeps up with a trainer's jog and sprint
  const pika = makeCreature('Pikachu');
  pika.scale.setScalar(0.4 / pika.userData.stature);
  expect(gaitSpeed(pika, 3)).toBeGreaterThan(7);
  expect(gaitFor(pika, 4.4)).toBeGreaterThan(1.5);
  expect(gaitFor(pika, 4.4)).toBeLessThan(2.6);
  // a ball rolls: once round for once its girth, and it rights itself when it stops
  const ball = makeCreature('Voltorb'),
    shell = ball.getObjectByName('body'),
    speed = gaitSpeed(ball, 1),
    radius = ball.userData.height / 2;
  let turned = 0,
    last = 0;
  for (let i = 0; i <= 200; i++) {
    animateActor(ball, 50 + i * 0.01, 1, 'walk');
    if (i) turned += shell.rotation.x - last;
    last = shell.rotation.x;
    expect(Math.abs(box(ball).min.y)).toBeLessThan(0.02);
  }
  expect(turned).toBeCloseTo((speed * 2) / radius, 1);
  for (let i = 1; i <= 150; i++) animateActor(ball, 52 + i * 0.01, 0, 'idle');
  expect(Math.abs(Math.sin(shell.rotation.x / 2))).toBeLessThan(0.01);
  expect(Math.abs(box(ball).min.y)).toBeLessThan(0.01);
  // a body without legs hops: on the ground it stays where it landed, and in the air it
  // catches up with the place it is moved to
  const jynx = makeCreature('Jynx'),
    gown = jynx.getObjectByName('body'),
    pace = gaitSpeed(jynx, 1),
    sat = [],
    flown = [];
  for (let i = 0; i < 400; i++) {
    const t = 60 + i * 0.005;
    animateActor(jynx, t, 1, 'walk');
    jynx.updateMatrixWorld(true);
    const z = gown.getWorldPosition(new THREE.Vector3()).z;
    (box(jynx).min.y < 0.003 ? sat : flown).push([z + pace * t, z]);
  }
  expect(sat.length).toBeGreaterThan(50);
  expect(flown.length).toBeGreaterThan(50);
  // (between two landings it sits still: the places it sat at are a few, a hop apart)
  const places = [...new Set(sat.map((e) => Math.round(e[0] / 0.02)))];
  expect(places.length).toBeLessThan(12);
  expect(Math.max(...flown.map((e) => e[1])) - Math.min(...flown.map((e) => e[1]))).toBeLessThan(
    0.2 * jynx.userData.height,
  );
});
test('trainers have builds that fit their roles', () => {
  const measure = (role) => {
    const g = makePerson(role);
    g.updateMatrixWorld(true);
    const span = (o, k) => {
        const b = box(o);
        return b.max[k] - b.min[k];
      },
      joint = (n) => g.getObjectByName(n),
      at = (n) => joint(n).getWorldPosition(new THREE.Vector3()),
      // the mesh of a joint itself, without the joints that hang from it
      own = (n) => joint(n).children.find((o) => o.isMesh);
    return {
      g,
      tall: g.userData.stature,
      // the skull, without the hair or a hat
      head: span(own('head'), 'y') / g.userData.stature,
      // from shoulder to shoulder, and the trunk from back to front
      wide: at('armR').x - at('armL').x,
      deep: span(own('torso'), 'z'),
      arm: span(own('armL'), 'z'),
      leg: span(own('legL'), 'z'),
      forward: at('head').z - at('legL').z,
    };
  };
  const clerk = measure('clerk'),
    red = measure('red'),
    surge = measure('surge'),
    bruno = measure('bruno'),
    hiker = measure('hiker'),
    agatha = measure('agatha');
  expect(red.g.userData.height).toBe(1.61);
  // Lt. Surge towers and Bruno is heavily muscled: taller, far broader, with much thicker arms
  for (const big of [surge, bruno]) {
    expect(big.tall).toBeGreaterThan(clerk.tall + 0.15);
    expect(big.wide).toBeGreaterThan(clerk.wide * 1.2);
    expect(big.arm).toBeGreaterThan(clerk.arm * 1.45);
    expect(big.leg).toBeGreaterThan(clerk.leg * 1.15);
    // a big man is not a scaled-up one: his head is smaller against his height
    expect(big.head).toBeLessThan(clerk.head * 0.97);
  }
  expect(bruno.arm).toBeGreaterThan(surge.arm);
  // the hiker is stout: deep in the belly and thick in the limb
  expect(hiker.deep).toBeGreaterThan(clerk.deep * 1.35);
  expect(hiker.wide).toBeGreaterThan(clerk.wide * 1.15);
  expect(hiker.arm).toBeGreaterThan(clerk.arm * 1.2);
  // Agatha is small and bent: her head is carried well before her hips
  expect(agatha.tall).toBeLessThan(1.5);
  expect(agatha.forward).toBeGreaterThan(0.15);
  expect(agatha.forward).toBeGreaterThan(clerk.forward + 0.12);
  // the youngster, the lass and the bug catcher are children: smaller than Red, with a child's
  // large head
  for (const role of ['youngster', 'lass', 'bugcatcher']) {
    const child = measure(role);
    expect(child.tall).toBeLessThan(red.tall - 0.12);
    expect(child.tall).toBeGreaterThan(1.25);
    expect(child.head).toBeGreaterThan(clerk.head * 1.35);
    expect(child.head).toBeGreaterThan(red.head);
    expect(child.wide).toBeLessThan(clerk.wide * 0.95);
  }
  // every adult is taller than Red, and none is a giant
  for (const role of roles) {
    const { tall } = measure(role);
    expect(tall).toBeGreaterThan(1.3);
    expect(tall).toBeLessThan(2);
  }
});
test('trainers stand naturally: weight on one leg, a give in the knee, the arms hanging bent', () => {
  for (const role of roles) {
    const g = makePerson(role),
      joint = (n) => g.getObjectByName(n),
      stance = joint('body').userData.stance,
      draped = joint('body').userData.drape;
    g.updateMatrixWorld(true);
    // both feet are on the floor: the one that bears the weight flat on it
    const feet = ['footL', 'footR'].map((n) => box(joint(n)).min.y),
      bearing = stance.side > 0 ? feet[1] : feet[0],
      resting = stance.side > 0 ? feet[0] : feet[1];
    expect(Math.abs(bearing)).toBeLessThan(0.004);
    expect(resting).toBeGreaterThan(-0.004);
    expect(resting).toBeLessThan(0.02);
    // the hips are over the leg that bears the weight
    expect(joint('body').position.x * stance.side).toBeGreaterThan(0.01);
    // the knees give, and the resting leg more than the other unless a coat or a skirt covers it
    const knees = ['shinL', 'shinR'].map((n) => joint(n).rotation.x);
    expect(Math.min(...knees)).toBeGreaterThan(0.02);
    expect(Math.max(...knees)).toBeLessThan(0.9);
    if (!draped) expect(Math.abs(knees[0] - knees[1])).toBeGreaterThan(0.1);
    // the elbows are bent and the arms hang a little away from the sides
    for (const side of ['L', 'R']) {
      expect(joint('forearm' + side).rotation.x).toBeLessThan(-0.1);
      expect(Math.abs(joint('arm' + side).rotation.z)).toBeGreaterThan(0.06);
    }
    // the feet turn out
    expect(joint('footR').rotation.y).toBeGreaterThan(0.05);
    expect(joint('footL').rotation.y).toBeLessThan(-0.05);
    // the skeleton under the stance is kept, and animating does not change it
    const kept = JSON.stringify(joint('body').userData.skeleton);
    expect(joint('body').userData.skeleton.legL.slice(3, 6)).toEqual([0, 0, 0]);
    animateActor(g, 3.1, 1, 'idle');
    animateActor(g, 3.2, 0, 'faint');
    expect(JSON.stringify(joint('body').userData.skeleton)).toBe(kept);
    // standing again, it comes back to a stance on both feet
    animateActor(g, 9, 0, 'idle');
    g.updateMatrixWorld(true);
    for (const n of ['footL', 'footR']) expect(Math.abs(box(joint(n)).min.y)).toBeLessThan(0.03);
  }
  // a cane stands on the ground, before the feet of one who leans on it, and stays there
  for (const role of ['agatha', 'gentleman']) {
    const g = makePerson(role),
      tip = () => {
        g.updateMatrixWorld(true);
        const hand = g.getObjectByName('forearmL').children.find((o) => o.isMesh),
          pos = hand.geometry.attributes.position,
          v = new THREE.Vector3(),
          low = new THREE.Vector3(0, Infinity, 0);
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(hand.matrixWorld);
          if (v.y < low.y) low.copy(v);
        }
        return low;
      };
    const set = tip();
    expect(Math.abs(set.y)).toBeLessThan(0.012);
    // (to the left, and for Agatha, who leans on it, a hand's breadth before her toes)
    expect(set.x).toBeLessThan(-0.2);
    if (role === 'agatha')
      expect(set.z).toBeGreaterThan(box(g.getObjectByName('footL')).max.z + 0.1);
    for (let i = 0; i < 12; i++) {
      animateActor(g, 4 + i * 0.83, 0, 'idle');
      expect(Math.abs(tip().y)).toBeLessThan(0.02);
    }
    // on a walk it is lifted and set down again, and never goes under
    let lifted = 0;
    for (let i = 0; i < 32; i++) {
      animateActor(g, 20 + i / 40, 1, 'idle');
      const y = tip().y;
      expect(y).toBeGreaterThan(-0.02);
      lifted = Math.max(lifted, y);
    }
    expect(lifted).toBeGreaterThan(0.01);
  }
});
test('a shoulder is round about its joint, so a raised or swung arm does not lift its top', () => {
  for (const role of ['clerk', 'misty', 'lass', 'bruno', 'oak']) {
    const arm = makePerson(role)
        .getObjectByName('armR')
        .children.find((o) => o.isMesh),
      pos = arm.geometry.attributes.position,
      // how high the arm's own surface stands over the joint when the arm is turned by `a`
      top = (a) => {
        let high = -Infinity;
        for (let i = 0; i < pos.count; i++)
          high = Math.max(high, pos.getY(i) * Math.cos(a) - pos.getZ(i) * Math.sin(a));
        return high;
      },
      tops = [-1.2, -0.8, -0.4, 0, 0.4, 0.8].map(top);
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(0.012);
    expect(tops[3]).toBeGreaterThan(0.045);
  }
});
test('the icons keep their canon builds', () => {
  const measure = (name) => {
    const g = makeCreature(name);
    g.updateMatrixWorld(true);
    const size = box(g).getSize(new THREE.Vector3()),
      part = (n) => box(g.getObjectByName(n)),
      own = (n) => box(g.getObjectByName(n).children.find((o) => o.isMesh));
    return { g, size, part, own, tall: g.userData.stature };
  };
  // Charizard: a heavy body under wings longer than it is tall, which rise over its head
  const zard = measure('Charizard'),
    mander = measure('Charmander');
  expect(zard.size.x).toBeGreaterThan(zard.tall * 1.25);
  expect(zard.tall).toBeLessThan(zard.g.userData.height * 0.95);
  for (const s of ['L', 'R']) {
    const wing = zard.part('wing' + s).getSize(new THREE.Vector3());
    expect(Math.hypot(wing.x, wing.y, wing.z)).toBeGreaterThan(zard.tall * 0.9);
  }
  const trunk = zard.own('body').getSize(new THREE.Vector3());
  expect(trunk.x).toBeGreaterThan(zard.tall * 0.38);
  expect(zard.part('tail').min.z).toBeLessThan(-zard.tall * 0.5);
  // its head is a long snout: deeper from back to front than the hatchling's round one
  const snout = (m) => m.own('head').getSize(new THREE.Vector3());
  expect(snout(zard).z / snout(zard).y).toBeGreaterThan(1.45);
  expect(snout(mander).z / snout(mander).y).toBeLessThan(1.4);
  // Blastoise: a barrel with thick arms, its cannons out over the shoulders beside the head
  const blast = measure('Blastoise'),
    squirt = measure('Squirtle'),
    shell = blast.own('body');
  expect(shell.max.x - shell.min.x).toBeGreaterThan(blast.tall * 0.55);
  expect(shell.max.z).toBeGreaterThan(blast.part('head').getCenter(new THREE.Vector3()).z);
  expect(shell.max.y).toBeGreaterThan(blast.tall * 0.68);
  const armOf = (m) => m.own('armL').getSize(new THREE.Vector3()).z / m.tall;
  expect(armOf(blast)).toBeGreaterThan(armOf(squirt) * 1.15);
  // Snorlax is as wide as it is tall; Dragonite is a pear with small wings
  const lax = measure('Snorlax');
  expect(lax.size.x).toBeGreaterThan(lax.tall * 0.95);
  const nite = measure('Dragonite'),
    belly = nite.own('body').getSize(new THREE.Vector3());
  expect(belly.x).toBeGreaterThan(nite.tall * 0.42);
  const small = nite.part('wingL').getSize(new THREE.Vector3());
  expect(Math.hypot(small.x, small.y, small.z)).toBeLessThan(nite.tall * 0.6);
  // Eevee: a large head on a compact body with short legs and a tail as big as the body
  const eevee = measure('Eevee'),
    head = eevee.own('head').getSize(new THREE.Vector3()),
    leg = eevee.own('legFL').getSize(new THREE.Vector3()),
    tail = eevee.part('tail').getSize(new THREE.Vector3()),
    body = eevee.own('body').getSize(new THREE.Vector3());
  expect(head.y).toBeGreaterThan(eevee.tall * 0.3);
  expect(leg.y).toBeLessThan(eevee.tall * 0.34);
  expect(tail.y).toBeGreaterThan(body.y * 0.9);
  // Mewtwo: the chest is a breastplate far wider than the waist, on great thighs; the tail
  // thins and ends in a bulb
  const two = measure('Mewtwo'),
    thigh = two.own('legL').getSize(new THREE.Vector3()),
    chest = two.own('body');
  expect(chest.max.x - chest.min.x).toBeGreaterThan(two.tall * 0.22);
  expect(thigh.z).toBeGreaterThan(two.tall * 0.2);
  // Bulbasaur and Venusaur stand on four thick legs, wider than tall with the flower
  expect(measure('Venusaur').size.x).toBeGreaterThan(measure('Venusaur').tall);
  for (const name of ['Bulbasaur', 'Venusaur'])
    for (const j of ['legFL', 'legFR', 'legBL', 'legBR', 'crest'])
      expect(measure(name).g.getObjectByName(j)).toBeTruthy();
});
// The art pass (docs/characters/PIKACHU.md): what was a leaf, a board and one comb is a cup,
// a limb and a groomed face, at every detail level.
test('the partner: cupped ears with a bare pinna, a tail of one closed pelt, a face combed from the nose', () => {
  for (const detail of [1, 0.6, 0.35]) {
    const g = makeCreature('Pikachu', { detail });
    // an ear: fur outside and over the rims, bare skin in the hollow, black pigment at the tip
    for (const name of ['earL', 'earR']) {
      const { surf, color, position } = g.getObjectByName(name + ' paint').geometry.attributes,
        kinds = new Set();
      let dark = 0,
        top = -Infinity,
        topDark = false;
      for (let i = 0; i < surf.count; i++) {
        kinds.add(surf.getX(i));
        const black = color.getX(i) < 0.08 && color.getY(i) < 0.08;
        if (black) dark++;
        if (position.getY(i) > top) {
          top = position.getY(i);
          topDark = black;
        }
      }
      expect(kinds).toEqual(new Set([SURF.fur, SURF.skin]));
      expect(dark).toBeGreaterThan(8);
      expect(topDark).toBe(true);
    }
    // the tail: one watertight skin in two pigments, never two boards laid on each other
    const tail = g.getObjectByName('tail paint').geometry,
      ix = tail.index.array,
      edges = new Map(),
      weld = new Map(),
      p = tail.attributes.position,
      id = (i) => {
        const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join();
        if (!weld.has(key)) weld.set(key, weld.size);
        return weld.get(key);
      };
    // the stalk that joins it to the back is a tube with its own ends; the bolt is what follows
    let brown = 0,
      yellow = 0;
    for (let i = 0; i < p.count; i++) {
      expect(tail.attributes.surf.getX(i)).toBe(SURF.fur);
      if (tail.attributes.color.getY(i) < 0.2) brown++;
      else yellow++;
    }
    expect(brown).toBeGreaterThan(20);
    expect(yellow).toBeGreaterThan(brown);
    for (let i = 0; i < ix.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const a = id(ix[i + k]),
          b = id(ix[i + ((k + 1) % 3)]),
          key = a < b ? a * 1e6 + b : b * 1e6 + a;
        edges.set(key, (edges.get(key) || 0) + 1);
      }
    expect([...edges.values()].every((n) => n === 2)).toBe(true);
    // the face: above the nose the coat runs up and back, below it down, on a cheek outwards
    const head = g.getObjectByName('head paint').geometry,
      { position, flow, surf, normal } = head.attributes,
      box = new THREE.Box3().setFromBufferAttribute(position),
      nearest = (x, y) => {
        let best = -1,
          d = Infinity;
        for (let i = 0; i < position.count; i++) {
          if (surf.getX(i) !== SURF.fur || normal.getZ(i) < 0.3) continue;
          const e = Math.hypot(position.getX(i) - x, position.getY(i) - y);
          if (e < d) {
            d = e;
            best = i;
          }
        }
        return best;
      },
      w = box.max.x,
      up = nearest(0, box.max.y * 0.55),
      down = nearest(0, box.min.y * 0.8),
      out = nearest(w * 0.6, box.min.y * 0.2);
    expect(flow.getY(up)).toBeGreaterThan(0.5);
    expect(flow.getY(down)).toBeLessThan(-0.5);
    expect(flow.getX(out)).toBeGreaterThan(0.5);
  }
});
test('the partner close up: guard hairs over the shells, a cheek with an edge, lashes that shut with the lid', () => {
  const g = makeCreature('Pikachu'),
    head = g.getObjectByName('head paint'),
    geo = head.geometry;
  // the red of a cheek is pigment in the same pelt; what it adds is kept apart, so the
  // picture can draw its edge as fine as a hair wherever the mesh put it
  const { dye, color, surf } = geo.attributes;
  expect(dye.itemSize).toBe(4);
  let edge = 0,
    whole = 0;
  for (let i = 0; i < dye.count; i++) {
    const share = dye.getW(i);
    if (share > 0.02 && share < 0.98) edge++;
    if (share >= 0.98) {
      whole++;
      expect(color.getX(i)).toBeGreaterThan(2 * color.getY(i)); // red
      expect(surf.getX(i)).toBe(SURF.fur);
    }
  }
  expect(edge).toBeGreaterThan(30);
  expect(whole).toBeGreaterThan(30);
  // strands: one more coat on the head, drawn by the shells' own child and never measured
  const shells = head.children.find((o) => o.userData.actorCoat),
    strands = shells.children.find((o) => o.name === 'Surface strands');
  expect(strands.userData.actorCoat).toBe(true);
  expect(strands.geometry.userData.strands).toBeGreaterThan(4000);
  expect(strands.count).toBe(0); // none until a camera is near enough for a hair to show
  expect(strands.boundingBox.isEmpty()).toBe(true);
  const roots = strands.geometry.attributes.sfRoot,
    eyes = [];
  for (let i = 0; i < surf.count; i++)
    if (surf.getX(i) === SURF.eye) eyes.push(new THREE.Vector3().fromBufferAttribute(geo.attributes.position, i));
  const centre = (s) =>
      eyes.filter((e) => e.x * s > 0).reduce((a, e, _, all) => a.addScaledVector(e, 1 / all.length), new THREE.Vector3()),
    spots = [centre(-1), centre(1)],
    at = new THREE.Vector3();
  // none is rooted in the skin under a globe
  for (let i = 0; i < roots.count; i++) {
    at.fromBufferAttribute(roots, i);
    for (const c of spots) expect(at.distanceTo(c)).toBeGreaterThan(0.03);
  }
  // lashes ride the upper lid: they move by what its edge moves
  const lid = geo.morphAttributes.position[head.morphTargetDictionary.lid];
  let lashes = 0;
  for (let i = 0; i < surf.count; i++)
    if (surf.getX(i) === SURF.hair && color.getX(i) < 0.03 && Math.abs(lid.getY(i)) > 0.01) lashes++;
  expect(lashes).toBeGreaterThanOrEqual(2 * 34 * 3);
  // a phone and the smaller meshes grow no strands
  expect(makeCreature('Pikachu', { detail: 0.35 }).getObjectByName('head paint').children).toHaveLength(0);
});
test('a mouth with a crease: the seam is cut into the head, the lower lip set back under the upper, and it opens there', () => {
  for (const name of ['Charmander', 'Squirtle', 'Geodude'])
    for (const detail of [1, 0.6, 0.35]) {
      const head = makeCreature(name, { detail }).getObjectByName('head paint'),
        geo = head.geometry,
        jaw = geo.morphAttributes.position[head.morphTargetDictionary.jaw],
        { position, normal } = geo.attributes;
      expect(jaw).toBeDefined();
      // points of the seam come in pairs, one for each lip: the lower one opens with the jaw
      // and at rest lies behind the upper (inwards along the skin's own facing) and in shade
      const at = new Map();
      for (let i = 0; i < position.count; i++) {
        const key = [position.getX(i), position.getY(i)].map((v) => Math.round(v * 30)).join();
        (at.get(key) || at.set(key, []).get(key)).push(i);
      }
      let pairs = 0;
      const a = new THREE.Vector3(),
        b = new THREE.Vector3(),
        n = new THREE.Vector3();
      for (let i = 0; i < position.count; i++) {
        if (jaw.getY(i) > -1e-4) continue;
        a.fromBufferAttribute(position, i);
        for (const j of at.get([a.x, a.y].map((v) => Math.round(v * 30)).join()) || []) {
          if (j === i || Math.abs(jaw.getY(j)) > 1e-6) continue;
          b.fromBufferAttribute(position, j);
          n.fromBufferAttribute(normal, j);
          const gap = b.clone().sub(a);
          // the same place on the seam, the upper one standing out from the lower
          if (gap.length() < 0.07 && gap.length() > 0.004 && gap.dot(n) > 0.6 * gap.length()) pairs++;
        }
      }
      expect(pairs).toBeGreaterThanOrEqual(detail < 0.5 ? 2 : 7);
      for (let i = 0; i < normal.count; i++)
        expect(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))).toBeCloseTo(1, 3);
    }
});
