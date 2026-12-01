import { test, expect } from 'bun:test';
import * as THREE from 'three';
import { makeCreature, makePerson, animateActor } from '../actors.js';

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
    if (m.isMesh) out.push(m);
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
    for (const m of rigid) {
      expect(m.geometry.attributes.position.count).toBe(m.geometry.attributes.color.count);
      expect(m.geometry.attributes.position.count).toBe(m.geometry.attributes.normal.count);
      expect(m.geometry.index.count % 3).toBe(0);
      expect(m.geometry.boundingSphere.radius).toBeGreaterThan(0);
    }
  }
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
    expect(meshes(g).reduce((n, m) => n + m.geometry.index.count / 3, 0)).toBeLessThan(20000);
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
