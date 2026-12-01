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
