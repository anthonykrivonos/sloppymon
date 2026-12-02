import { expect, test } from 'bun:test';
import * as T from 'three';
import { bake, made } from '../src/setpieces.js';
import { makeBuilding } from '../src/art/scenery.js';
import { roomMaterial, sceneryMaterial, surface, SURF } from '../src/render/surfaces.js';

const plank = () => {
  const g = new T.BoxGeometry(1, 0.1, 0.2),
    n = g.attributes.position.count,
    wood = surface('wood', { size: 0.12, finish: 0.3 });
  g.setAttribute(
    'surf',
    new T.Float32BufferAttribute(Array.from({ length: n }, () => wood).flat(), 4),
  );
  // The grain runs along the plank.
  g.setAttribute(
    'flow',
    new T.Float32BufferAttribute(Array.from({ length: n }, () => [1, 0, 0]).flat(), 3),
  );
  g.setAttribute('glow', new T.Float32BufferAttribute(new Array(n).fill(0.7), 1));
  return g;
};

test('baking keeps what every vertex is made of, and turns its grain with the part', () => {
  const group = new T.Group(),
    turned = new T.Mesh(plank(), new T.MeshStandardMaterial({ color: '#ffffff' })),
    plain = new T.Mesh(
      new T.BoxGeometry(1, 1, 1),
      new T.MeshStandardMaterial({ color: '#808080' }),
    );
  // A quarter turn about the vertical, and twice the size: the grain now runs along -z.
  turned.rotation.y = Math.PI / 2;
  turned.scale.setScalar(2);
  plain.position.x = 5;
  group.add(turned, plain);
  const geo = bake(group),
    first = turned.geometry.attributes.position.count,
    all = geo.attributes.position.count,
    { surf, flow, glow } = geo.attributes;
  expect(surf.itemSize).toBe(4);
  expect(flow.itemSize).toBe(3);
  expect(glow.itemSize).toBe(1);
  expect(surf.count).toBe(all);
  for (let i = 0; i < first; i++) {
    expect(surf.getX(i)).toBe(SURF.wood);
    expect(surf.getY(i)).toBeCloseTo(0.12, 6);
    expect(surf.getZ(i)).toBeCloseTo(0.3, 6);
    expect(surf.getW(i)).toBe(1);
    expect(flow.getX(i)).toBeCloseTo(0, 6);
    expect(flow.getY(i)).toBeCloseTo(0, 6);
    expect(flow.getZ(i)).toBeCloseTo(-1, 6);
    expect(glow.getX(i)).toBeCloseTo(0.7, 6);
  }
  // The part that said nothing is plain paint: no direction, no light of its own, solid.
  for (let i = first; i < all; i++) {
    expect([surf.getX(i), surf.getY(i), surf.getZ(i), surf.getW(i)]).toEqual(surface('clay'));
    expect([flow.getX(i), flow.getY(i), flow.getZ(i)]).toEqual([0, 0, 0]);
    expect(glow.getX(i)).toBe(0);
  }
});

test('the Sloppymon Center draws its window mask, and the abandoned Mansion stays dark', () => {
  const center = made(makeBuilding('center', { town: 'viridian' }));
  expect(center.material).toBe(sceneryMaterial());
  const mask = center.geometry.getAttribute('glow');
  expect(mask.count).toBe(center.geometry.getAttribute('position').count);
  expect(mask.array.some((x) => x === 0)).toBe(true);
  expect(mask.array.some((x) => x > 0)).toBe(true);
  const mansion = made(makeBuilding('mansion', { town: 'cinnabar' }));
  expect(mansion.geometry.getAttribute('glow')?.array.some((x) => x > 0) ?? false).toBe(false);
  expect(made(new T.Group(), roomMaterial()).material).toBe(roomMaterial());
});

test('a prototype that says nothing about its surface is baked as before', () => {
  const group = new T.Group();
  group.add(
    new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: '#ff0000' })),
  );
  const geo = bake(group);
  expect(Object.keys(geo.attributes).sort()).toEqual(['color', 'normal', 'position']);
});
