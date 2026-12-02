import { expect, test } from 'bun:test';
import * as T from 'three';
import { makeProp } from '../scenery.js';
import { bake } from '../../setpieces.js';
import { SURF } from '../../render/surfaces.js';
import { barkUV, canopyAtlas, canopyCover, sprigFootprint } from '../../render/canopy-atlas.js';
import { crownMaterial } from '../../render/canopy-material.js';

test('each botanical print keeps leaf-sized openings, stable coverage through the useful mips, and a separate opaque trunk swatch', () => {
  const tex = canopyAtlas();
  expect(tex).toBe(canopyAtlas());
  expect(tex.generateMipmaps).toBe(false);
  expect(tex.mipmaps.at(-1).width).toBe(1);
  expect(canopyCover(barkUV, barkUV)).toBe(1);
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 4; col++) {
      const fractions = tex.mipmaps.slice(0, 5).map(({ width, data }) => {
        const tile = width / 4;
        let on = 0;
        for (let y = 0; y < tile; y++)
          for (let x = 0; x < tile; x++)
            on += +(data[4 * ((row * tile + y) * width + col * tile + x) + 3] >= 128);
        return on / (tile * tile);
      });
      expect(fractions[0]).toBeGreaterThan(0.17);
      expect(fractions[0]).toBeLessThan(0.4);
      for (const f of fractions.slice(1)) expect(Math.abs(f - fractions[0])).toBeLessThan(0.045);
      expect(canopyCover((col + 0.02) / 4, (row + 0.98) / 4)).toBe(0);
      // At least some actual small gaps between leaflets, not merely a cutout round the tree.
      let innerGaps = 0;
      for (let y = 32; y < 96; y++)
        for (let x = 40; x < 88; x++)
          innerGaps += +(
            canopyCover((col + (x + 0.5) / 128) / 4, (row + (y + 0.5) / 128) / 4) < 0.2
          );
      expect(innerGaps).toBeGreaterThan(140);
    }
});
test('tighter raster hulls reject empty area without trimming any opaque stem or leaf', () => {
  let cut = 0;
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 4; col++) {
      const h = sprigFootprint(row, col);
      let lost = 0;
      for (let y = 0; y < 128; y++)
        for (let x = 0; x < 128; x++) {
          const v = (y + 0.5) / 128,
            t = Math.max(0, Math.min(1, (v - 0.007) / 0.986)),
            u = ((x + 0.5) / 128 - 0.5) / 0.493,
            s = +(u > 0),
            half = t > 0.47 ? 1 : 0,
            f = half ? (t - 0.47) / 0.53 : t / 0.47;
          const extent = h[half][s] * (1 - f) + h[half + 1][s] * f;
          if (Math.abs(u) > extent) {
            cut++;
            if (canopyCover((col + (x + 0.5) / 128) / 4, (row + v) / 4) > 0.5) lost++;
          }
        }
      expect(lost).toBe(0);
    }
  expect(cut).toBeGreaterThan(196608 * 0.18);
});
test('close and far broadleaves bake the chart and keep the same envelope; other stock stays untextured', () => {
  for (const kind of ['oak', 'birch', 'forest'])
    for (let variant = 0; variant < 4; variant++) {
      const both = [false, true].map((far) => bake(makeProp(kind, { variant, far })));
      for (const g of both) {
        const { uv, crownUv, position, surf } = g.attributes;
        expect(uv).toBe(crownUv);
        expect(uv.count).toBe(position.count);
        for (let i = 0; i < uv.count; i += 31) {
          if (surf.getX(i) === SURF.bark) {
            expect(uv.getX(i)).toBe(barkUV);
            expect(uv.getY(i)).toBe(barkUV);
          } else {
            expect(surf.getX(i)).toBe(SURF.leaf);
            expect(uv.getY(i)).toBeLessThan(0.75);
          }
        }
      }
      for (const lim of ['min', 'max'])
        for (const axis of ['x', 'z'])
          expect(both[1].boundingBox[lim][axis]).toBeCloseTo(both[0].boundingBox[lim][axis], 4);
      expect(both[1].boundingBox.max.y).toBeCloseTo(both[0].boundingBox.max.y, 4);
      expect(both[1].index.count).toBeLessThan(both[0].index.count * 0.31);
    }
  for (const kind of ['rock', 'pine', 'sakura', 'fern'])
    expect(bake(makeProp(kind)).attributes.crownUv).toBeUndefined();
  const root = new T.Group(),
    tree = makeProp('oak'),
    rock = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
  root.add(tree, rock);
  const merged = bake(root),
    uv = merged.attributes.uv;
  expect(uv.getX(uv.count - 1)).toBe(barkUV);
  expect(uv.getY(uv.count - 1)).toBe(barkUV);
});
test('native depth and beauty have one opaque cutout map; only printed leaves use the custom shading variant', () => {
  for (const sight of [false, true]) {
    const m = crownMaterial(sight);
    expect(m).toBe(crownMaterial(sight));
    expect(m.map).toBe(canopyAtlas());
    expect(m.transparent).toBe(false);
    expect(m.depthWrite).toBe(true);
    expect(m.alphaTest).toBe(0.5);
    expect(m.defines.SF_CROWN_PRINT).toBe(1);
    const shader = { ...T.ShaderLib.standard, uniforms: { ...T.ShaderLib.standard.uniforms } };
    m.onBeforeCompile(shader);
    expect(shader.fragmentShader).toContain('texture2D(map,vMapUv)');
    expect(shader.fragmentShader).toContain('if(sfKind==S_leaf)');
  }
  expect(makeProp('pine').children[0].material.defines.SF_CROWN_PRINT).toBeUndefined();
});
