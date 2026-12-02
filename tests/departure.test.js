import { test, expect } from 'bun:test';
import * as T from 'three';
import { fieldActorTemplate, makeCreature, makePerson } from '../src/art/actors.js';
import { departureModels, prepareDeparture } from '../src/render/departure.js';
import { sceneryMaterial } from '../src/render/surfaces.js';

test('regional loading plans the actual residents and LODs, not the town name or the whole Sloppydex', () => {
  const w = {
    npcs: [
      { role: 'lass', x: 0, z: 0 },
      { role: 'lass', x: 18, z: 0 },
      { species: 'Pikachu', x: 43.9, z: 0 },
      { role: 'never', x: 44.1, z: 0 },
    ],
    wild: [
      { species: 'Weedle', x: 34.9, z: 0 },
      { species: 'remote', x: 35.1, z: 0 },
    ],
  };
  for (const low of [true, false]) {
    w.low = low;
    const far = low ? 0.3 : 0.35;
    expect(departureModels(w, 0, 0)).toEqual([
      { name: 'lass', person: true, detail: 0.6 },
      { name: 'lass', person: true, detail: far },
      { name: 'Pikachu', person: false, detail: far },
      { name: 'Weedle', person: false, detail: far },
    ]);
  }
});
test('warming a master neither consumes a live animation phase nor mounts or fits an actor', () => {
  const twoPi = 6.2831853,
    a = makeCreature('Pidgey', { detail: 0.35 });
  const t = fieldActorTemplate('Pidgey', false, 0.35),
    h = fieldActorTemplate('lass', true, 0.6);
  expect(t).toBe(fieldActorTemplate('Pidgey', false, 0.35));
  expect(t.userData.phase).toBeUndefined();
  expect(h.parent).toBe(null);
  expect(t.parent).toBe(null);
  const b = makePerson('lass', { detail: 0.6 });
  expect((b.userData.phase - a.userData.phase + twoPi) % twoPi).toBeCloseTo(2.3999632, 6);
  expect(a).not.toBe(t);
  expect(b).not.toBe(h);
  for (const [instance, master] of [
    [a, t],
    [b, h],
  ]) {
    const geos = (x) => {
      const v = [];
      x.traverse((o) => {
        if (o.isMesh) v.push(o.geometry);
      });
      return v;
    };
    const p = geos(instance),
      q = geos(master);
    expect(p.length).toBe(q.length);
    for (let i = 0; i < p.length; i++) expect(p[i]).toBe(q[i]);
  }
});
test('compile prepares actual field programs once, restores render state even on failure, and never draws', () => {
  const prev = {},
    hdr = {},
    sc = new T.Scene(),
    cam = new T.PerspectiveCamera(),
    calls = [],
    targets = [];
  sc.add(new T.Mesh(new T.BoxGeometry(), sceneryMaterial()));
  const resident = { species: 'Weedle', x: 25, z: 0 },
    w = {
      scene: sc,
      cam,
      low: false,
      finish: { enabled: true, target: hdr },
      npcs: [],
      wild: [resident],
      renderer: {
        getRenderTarget: () => prev,
        getActiveCubeFace: () => 3,
        getActiveMipmapLevel: () => 2,
        setRenderTarget: (...v) => targets.push(v),
        compile: (...v) => calls.push(v),
      },
    };
  prepareDeparture(w, null);
  prepareDeparture(w, { x: 0, z: 0 });
  expect(calls.length).toBe(2);
  expect(calls.every(([o, c, s]) => c === cam && s === sc)).toBe(true);
  expect(targets).toEqual([[hdr], [prev, 3, 2]]);
  expect(sc.children.length).toBe(1);
  expect(resident.obj).toBeUndefined();
  prepareDeparture(w, { x: 0, z: 0 });
  expect(calls.length).toBe(2);
  w.wild.push({ species: 'Rattata', x: 1, z: 0 });
  w.renderer.compile = () => {
    throw Error('test failure');
  };
  expect(() => prepareDeparture(w, { x: 0, z: 0 })).toThrow('test failure');
  expect(targets.at(-1)).toEqual([prev, 3, 2]);
  w.renderer.compile = (...v) => calls.push(v);
  prepareDeparture(w, { x: 0, z: 0 });
  expect(calls.length).toBeGreaterThan(2);
  const narrow = { ...w, low: true, finish: { enabled: false } };
  prepareDeparture(narrow, { x: 0, z: 0 });
  expect(targets.at(-2)).toEqual([null]);
});
