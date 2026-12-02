import * as T from 'three';
import { expect, test } from 'bun:test';
import { groundPoolBatch } from './lamp-bank.js';
import { makeGroundPool } from './lamp-pool.js';
import { props } from '../atlas.js';
test('every visible projected lamp keeps its local terrain, UV, view-space translation and sorted indices on turns and reversal', () => {
  const m = new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    pools = props.filter((p) => p.kind === 'lamp').map((p) => makeGroundPool(p.x, p.z, 4.2, m)),
    bank = groundPoolBatch(pools, m),
    g = bank.mesh.geometry;
  for (const p of pools) p.updateMatrixWorld();
  const shader = { uniforms: {}, vertexShader: '#include <project_vertex>' };
  m.onBeforeCompile(shader);
  expect(shader.vertexShader).toContain('poolMV[3]');
  const c = new T.PerspectiveCamera(51, 16 / 9, 0.12, 1000),
    clip = new T.Matrix4(),
    sphere = new T.Vector4(),
    frustum = new T.Frustum(),
    point = new T.Vector3();
  let base = 0;
  const starts = pools.map((p) => {
    const n = base;
    base += p.geometry.attributes.position.count;
    return n;
  });
  let maximum = 0,
    minimum = 1e5;
  for (const yaw of [0, 0.5, 1.3, 2.3, 3.4, 5.4, 0]) {
    c.position.set(11 * Math.sin(yaw), 9, 103 + 11 * Math.cos(yaw));
    c.lookAt(0, 4, 103);
    c.updateMatrixWorld();
    clip.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    const ref = pools
      .map((p, i) => ({
        p,
        i,
        z: sphere
          .copy(p.geometry.boundingSphere.center)
          .applyMatrix4(p.matrixWorld)
          .applyMatrix4(clip).z,
      }))
      .filter(({ p }) => frustum.intersectsObject(p))
      .sort((a, b) => b.z - a.z || a.i - b.i);
    bank.select(c);
    maximum = Math.max(maximum, ref.length);
    minimum = Math.min(minimum, ref.length);
    const expected = [];
    for (const { p, i } of ref) {
      const a = p.geometry.attributes,
        off = starts[i];
      const mv = new T.Matrix4().multiplyMatrices(c.matrixWorldInverse, p.matrixWorld);
      expect(Array.from(shader.uniforms.poolOrigins.value.slice(3 * i, 3 * i + 3))).toEqual(
        mv.elements.slice(12, 15).map(Math.fround),
      );
      for (const k of p.geometry.index.array) expected.push(k + off);
      for (let v = 0; v < a.position.count; v += 11) {
        expect(point.fromBufferAttribute(a.position, v).toArray()).toEqual(
          point.fromBufferAttribute(g.attributes.position, off + v).toArray(),
        );
        expect(g.attributes.poolIndex.getX(off + v)).toBe(i);
        expect(g.attributes.uv.getY(off + v)).toBe(a.uv.getY(v));
      }
    }
    expect(Array.from(g.index.array.slice(0, g.drawRange.count))).toEqual(expected);
    const revision = g.index.version;
    bank.select(c);
    expect(g.index.version).toBe(revision);
  }
  expect(maximum).toBeGreaterThan(20);
  expect(minimum).toBeLessThan(maximum);
});
