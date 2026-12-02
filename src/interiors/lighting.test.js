import { expect, test } from 'bun:test';
import * as T from 'three';
import { Room, sheer } from './kit.js';
import { dye, ink } from './shell.js';
import { Hall } from './hall.js';
import { made } from '../setpieces.js';
import { hallAir } from '../arena.js';
import { roomMaterial, SURF } from '../render/surfaces.js';

const rgb = (hex) => new T.Color(hex).toArray();
test('a room swatch is linear sRGB exactly once, independent of its normal, finish and scene', () => {
  for (const swatch of [
    '#000000',
    '#031307',
    '#767676',
    '#b6413e',
    '#2d4ca6',
    '#fafafa',
    '#ffffff',
  ]) {
    const want = rgb(swatch);
    for (const facing of ['up', 'south', 'west', 'east', 'mid', 'raw']) {
      expect(ink(swatch, facing).slice(0, 3)).toEqual(want);
      const dyed = dye('enamel', swatch, facing);
      expect(dyed.slice(0, 3)).toEqual(want);
      expect(dyed.stock).toBe('enamel');
    }
    expect(dye('board', want, 'up').slice(0, 3)).toEqual(want);
  }
  expect(ink('#ffffff', 'raw', 2)).toEqual([2, 2, 2]);
});

function contents(r) {
  const c = dye('board', '#977351');
  r.rect(c, 0, 0, 3, 3, 0.04);
  r.box(c, 0, 0.32, 0, 1.4, 0.18, 1.1, { r: 0 });
  r.rect(c, 0, 0, 3, 3, 2.8, { castShadow: false });
  r.panel(sheer('#ccd8d6', 0.19), 1.2, 1, 0.6, 1.1, 0.8, { m: 'glass' });
  r.panel(ink('#c47859', 'raw', 1.4), 0, 1.6, 0.04, 0.08, -1.1, { m: 'glow' });
}
const allNear = (attr, want, tolerance) => {
  for (let i = 0; i < attr.count; i++)
    for (let j = 0; j < 3; j++)
      if (Math.abs(attr.getComponent(i, j) - want[j]) > tolerance)
        throw Error(`Reflectance changed at corner ${i}, channel ${j}`);
};

test('ambient visibility and the key map are separate from reflectance; the ceiling cannot shadow the floor', () => {
  const r = new Room();
  r.envelope = { hw: 2, north: -2, south: 2, h: 3 };
  contents(r);
  const root = r.build(),
    m = root.getObjectByName('room:matte'),
    g = m.geometry;
  allNear(g.attributes.color, rgb('#977351'), 1e-6);
  expect(m.material.aoMap?.format).toBe(T.RedFormat);
  const [f, s] = [root.getObjectByName('room:glass'), root.getObjectByName('room:glow')];
  expect([m.castShadow, m.receiveShadow, f.castShadow, f.receiveShadow, s.castShadow]).toEqual([
    true,
    true,
    false,
    true,
    false,
  ]);
  const lamp = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 12),
    all = Array.from(g.index.array).sort((a, b) => a - b);
  const silhouette = (x) => {
    lamp.position.set(x, 4, 3);
    lamp.lookAt(0, 0, 0);
    lamp.updateMatrixWorld(true);
    m.onBeforeShadow(null, m, null, lamp);
    const kept = Array.from(g.index.array.slice(0, g.drawRange.count));
    expect(kept.length).toBeGreaterThan(0);
    for (const i of kept) {
      const y = g.attributes.position.getY(i);
      expect(y).toBeGreaterThan(0.31);
      expect(y).toBeLessThan(0.51);
    }
    m.onAfterShadow();
    expect(g.drawRange.count).toBe(Infinity);
    expect(Array.from(g.index.array).sort((a, b) => a - b)).toEqual(all);
    return kept.sort((a, b) => a - b);
  };
  expect(silhouette(-3)).not.toEqual(silhouette(3));
});

test('the battle bake leaves its deck swatch alone and transmits light through the glass, not the frame', () => {
  const h = new Hall(),
    group = new T.Group();
  contents(h);
  h.shadow(0, 0, 1.4, 1.1);
  h.glow([2, 0.3, 0.1], 0, 0.07, 0, 1, { face: 'up' });
  const overlay = h.into(group),
    baked = made(group, roomMaterial()),
    g = baked.geometry;
  expect(baked.castShadow && baked.receiveShadow).toBe(true);
  const s = g.attributes.surf,
    c = g.attributes.color,
    want = rgb('#977351');
  for (let i = 0; i < s.count; i++)
    if (s.getX(i) === SURF.wood)
      for (let j = 0; j < 3; j++)
        expect(Math.abs(c.getComponent(i, j) - want[j])).toBeLessThan(1 / 255 + 0.000001);
  expect(overlay.castShadow).toBe(false);
  expect(overlay.receiveShadow).toBe(true);
  expect(overlay.geometry.groups.length).toBe(2);
  const panes = overlay.geometry.groups.find((g) => overlay.material[g.materialIndex].transparent);
  expect(panes.count).toBe(6);
  const colors = overlay.geometry.attributes.color,
    paneIndex = overlay.geometry.index.getX(panes.start);
  expect(colors.getW(paneIndex)).toBeCloseTo(0.19, 6);
  // The pane plane at z=.8 is not in the opaque shadow bake, nor is its burner mask lost.
  expect(
    Array.from(g.attributes.position.array)
      .filter((_, i) => i % 3 === 2)
      .some((z) => Math.abs(z - 0.8) < 1e-6),
  ).toBe(false);
  expect(g.attributes.glow.array.some((n) => n > 0)).toBe(true);
  expect(hallAir('indigo', { room: 'league', trainer: 'agatha' })).toEqual({
    background: '#c6b6e6',
    fog: '#c6b6e6',
    near: 5,
    far: 46,
  });
});
