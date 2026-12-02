import { expect, test } from 'bun:test';
import {
  Scene,
  Vector3,
  RepeatWrapping,
  LinearMipmapLinearFilter,
  SRGBColorSpace,
  NoColorSpace,
} from 'three';
import { horizons } from '../src/landscape.js';
import { rangeMaps } from '../src/render/range-relief.js';
import { towns, routes } from '../src/atlas.js';
test('both range chunks close their seams and clear every route; one material and two draws', () => {
  const s = new Scene();
  horizons(s);
  expect(s.children.length).toBe(2);
  let triangles = 0;
  const outermost = Math.max(
    ...towns.map((t) => Math.hypot(t.x - 60, t.z - 45) + t.r),
    ...routes.flatMap((r) => r.points.map(([x, z]) => Math.hypot(x - 60, z - 45) + 4)),
  );
  for (const m of s.children) {
    const g = m.geometry,
      p = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv;
    triangles += g.userData.uniqueIndices / 3;
    let nearest = Infinity;
    for (let i = 0; i < p.count; i++)
      nearest = Math.min(nearest, Math.hypot(p.getX(i) - 60, p.getZ(i) - 45));
    expect(nearest).toBeGreaterThan(outermost);
    for (let j = 0; j <= 8; j++) {
      const last = p.count - 9 + j;
      for (const a of [p, n])
        expect(
          new Vector3()
            .fromBufferAttribute(a, j)
            .distanceTo(new Vector3().fromBufferAttribute(a, last)),
        ).toBeLessThan(1e-6);
      expect(uv.getX(last) - uv.getX(j)).toBeCloseTo(1, 5);
    }
    expect(m.castShadow).toBe(false);
  }
  // The adaptive polylines have unequal lengths but the two shared rim rows still match.
  function edge(geometry, end) {
    const { position: p, uv } = geometry.attributes,
      out = [];
    for (let i = 0; i < p.count; i++)
      if (
        end
          ? i === p.count - 1 || uv.getX(i) !== uv.getX(i + 1)
          : i === 0 || uv.getX(i) !== uv.getX(i - 1)
      )
        out.push(new Vector3().fromBufferAttribute(p, i));
    return out;
  }
  const a = edge(s.children[0].geometry, true),
    b = edge(s.children[1].geometry, false);
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i].distanceTo(b[i])).toBeLessThan(1e-6);
  // The complete asset contains offscreen geometry; the submitted view budget is tested separately.
  expect(triangles).toBeLessThanOrEqual(16384);
  expect(s.children[0].material).toBe(s.children[1].material);
});
test('far slopes carry static, mip-filtered reflectance and signed, normalized micro-relief, not a painted light direction', () => {
  const maps = rangeMaps();
  expect(maps).toBe(rangeMaps());
  expect(maps.map.colorSpace).toBe(SRGBColorSpace);
  expect(maps.normalMap.colorSpace).toBe(NoColorSpace);
  for (const t of Object.values(maps)) {
    expect(t.wrapS).toBe(RepeatWrapping);
    expect(t.minFilter).toBe(LinearMipmapLinearFilter);
    expect(t.generateMipmaps).toBe(true);
    expect(t.image.data.length).toBe(1024 * 192 * 4);
  }
  const n = maps.normalMap.image.data;
  let left = 0,
    right = 0,
    err = 0;
  for (let i = 0; i < n.length; i += 4) {
    const x = n[i] / 127.5 - 1,
      y = n[i + 1] / 127.5 - 1,
      z = n[i + 2] / 127.5 - 1;
    err = Math.max(err, Math.abs(Math.hypot(x, y, z) - 1));
    left += x < -0.15;
    right += x > 0.15;
  }
  expect(left).toBeGreaterThan(9000);
  expect(right).toBeGreaterThan(9000);
  expect(err).toBeLessThan(0.009);
});
