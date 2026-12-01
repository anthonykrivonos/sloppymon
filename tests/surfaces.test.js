import { expect, test } from 'bun:test';
import * as T from 'three';
import {
  SURF,
  surface,
  actorMaterial,
  sceneryMaterial,
  roomMaterial,
  coat,
} from '../src/render/surfaces.js';

// The names the models are written against (docs/ART-DIRECTION.md). More may be added; none of
// these may go or change its meaning.
const names = [
  'clay',
  'fur',
  'skin',
  'scales',
  'feathers',
  'horn',
  'eye',
  'hair',
  'leaf',
  'slime',
  'mist',
  'ember',
  'rock',
  'metal',
  'cloth',
  'leather',
  'plastic',
  'wood',
  'bark',
  'plaster',
  'tile',
  'brick',
  'stone',
  'glass',
  'paint',
  'soil',
];

test('every kind of surface has a name and a number of its own', () => {
  for (const name of names) expect(Number.isInteger(SURF[name]), name).toBe(true);
  expect(SURF.clay).toBe(0);
  const ids = Object.values(SURF);
  expect(new Set(ids).size).toBe(ids.length);
});

test('a surface is four numbers a vertex can carry', () => {
  expect(surface('fur', { size: 0.02 })).toEqual([SURF.fur, 0.02, 0.5, 1]);
  // A missing attribute reads as 1 in its last place, so solid is stored and thin is given.
  expect(surface('leaf', { thin: 1, finish: 2 })).toEqual([SURF.leaf, 0, 1, 0]);
  expect(surface()).toEqual([0, 0, 0.5, 1]);
  expect(() => surface('velvet')).toThrow();
});

test('one material draws all actors, and the others are shared too', () => {
  for (const make of [
    actorMaterial,
    roomMaterial,
    () => sceneryMaterial(),
    () => sceneryMaterial({ sight: true }),
  ]) {
    const m = make();
    expect(m.isMaterial).toBe(true);
    expect(m.vertexColors).toBe(true);
    expect(make()).toBe(m);
  }
  expect(sceneryMaterial({ sight: true })).not.toBe(sceneryMaterial());
});

test('a mesh with nothing to coat gets no shells', () => {
  const mesh = new T.Mesh(new T.BoxGeometry(1, 1, 1), actorMaterial());
  expect(coat(mesh, 12)).toBeNull();
  expect(coat(mesh, 0)).toBeNull();
  expect(mesh.children.length).toBe(0);
});
