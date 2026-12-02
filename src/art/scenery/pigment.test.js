import { expect, test } from 'bun:test';
import { BoxGeometry, Color, Group } from 'three';
import { pigment, tint } from './pigment.js';
import { ramp } from './soft.js';
import { mesh, stock } from './kit.js';
import { finishScenery } from './stock.js';
import { bake } from '../../setpieces.js';
import { courses } from './roofing.js';
import { SURF } from '../../render/surfaces.js';
import { makeProp } from '../scenery.js';

// Independent expected value, including the linear toe of the sRGB transfer function.
const channel = (byte) => {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const near = (rgb, wanted) => rgb.forEach((v, i) => expect(v).toBeCloseTo(wanted[i], 6));

test('CSS and numeric swatches are decoded once; linear inputs are not decoded at all', () => {
  const expected = [9, 127, 205].map(channel);
  near(pigment('#097fcd').toArray(), expected);
  near(pigment(0x097fcd).toArray(), expected);
  const linear = new Color(...expected);
  expect(pigment(linear)).toBe(linear);
  expect(pigment(stock('wood', linear))).toBe(linear);
});

test('tints and ramps mix reflectance without an intermediate 8-bit or display-space step', () => {
  const a = [109, 127, 133].map(channel),
    b = [194, 171, 146].map(channel),
    t = 0.377;
  const want = a.map((x, i) => x + (b[i] - x) * t);
  near(tint('#6d7f85', '#c2ab92', t).toArray(), want);
  near(ramp('#6d7f85', '#c2ab92')(t), want);
  near(ramp(tint('#6d7f85', '#c2ab92', t), '#fff')(0), want);
});

test('a neutral swatch survives the mesh and field bake; two mixed finishes on shared topology stay distinct', () => {
  const g = new Group(),
    geo = new BoxGeometry(),
    samples = ['#808080', tint('#503e30', '#b09c80', 0.3), tint('#503e30', '#b09c80', 0.73)];
  // Above the splash band: compare raw pigment, not the intentional dirt on a post's foot.
  for (const [i, c] of samples.entries()) mesh(g, geo, stock('wood', c), i * 2, 2, 0);
  finishScenery(g);
  const baked = bake(g).attributes.color;
  for (const [i, c] of samples.entries()) {
    const attr = g.children[i].geometry.attributes.color,
      wanted = pigment(c).toArray();
    near([attr.getX(0), attr.getY(0), attr.getZ(0)], wanted);
    for (let j = 0; j < 3; j++)
      expect(
        Math.abs(baked.getComponent(i * geo.attributes.position.count, j) - wanted[j]),
      ).toBeLessThanOrEqual(1 / 255);
  }
  expect(g.children[1].geometry).not.toBe(g.children[2].geometry);
  expect(baked.getX(0)).toBeCloseTo(55 / 255, 6);
});

test('tile courses carry variable glaze but keep one material and one physical tile width', () => {
  const f = courses(26, 12).attributes.surf,
    gloss = new Set();
  for (let i = 0; i < f.count; i++) {
    expect(f.getX(i)).toBe(SURF.tile);
    expect(f.getY(i)).toBeCloseTo(0.255, 6);
    expect(f.getW(i)).toBe(1);
    gloss.add(Math.round(f.getZ(i) * 100));
  }
  expect(Math.max(...gloss) - Math.min(...gloss)).toBeGreaterThan(20);
});

test('simplifying an oak preserves its planted envelope and thin, directionally tagged leaves', () => {
  for (let variant = 0; variant < 4; variant++) {
    const [close, far] = [false, true].map((far) => bake(makeProp('oak', { variant, far })));
    expect(far.index.count).toBeLessThan(close.index.count * 0.25);
    for (const end of ['min', 'max'])
      for (const axis of ['x', 'z'])
        expect(far.boundingBox[end][axis]).toBeCloseTo(close.boundingBox[end][axis], 4);
    expect(far.boundingBox.max.y).toBeCloseTo(close.boundingBox.max.y, 4);
    for (const g of [close, far]) {
      const { surf, flow } = g.attributes;
      let leaves = 0;
      for (let i = 0; i < surf.count; i++)
        if (surf.getX(i) === SURF.leaf) {
          leaves++;
          if (i % 29) continue;
          expect(surf.getW(i)).toBeLessThan(0.38);
          expect(Math.hypot(flow.getX(i), flow.getY(i), flow.getZ(i))).toBeCloseTo(1, 4);
        }
      expect(leaves).toBeGreaterThan(30);
    }
  }
});
