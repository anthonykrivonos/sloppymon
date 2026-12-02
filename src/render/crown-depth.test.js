import * as T from 'three';
import { test, expect } from 'bun:test';
import { bake } from '../setpieces.js';
import { makeProp } from '../art/scenery.js';
import { fieldDepth, foliageView } from './field-batches.js';
import { canopyAtlas } from './canopy-atlas.js';
import { crownMaterial } from './canopy-material.js';

// Compare every submitted UV and transformed position, not just the number of triangles.
const identity = new T.Matrix4(),
  point = new T.Vector3();
function faces(g, m = identity) {
  const list = [],
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let j = 0; j < Math.min(g.index.count, g.drawRange.count); j++) {
    const i = g.index.getX(j);
    point.fromBufferAttribute(p, i).applyMatrix4(m);
    list.push(
      [
        Math.fround(point.x),
        Math.fround(point.y),
        Math.fround(point.z),
        uv.getX(i),
        uv.getY(i),
      ].join('/'),
    );
  }
  return list;
}
for (const low of [false, true])
  test(`printed trees are counted once for shelter; both suns and the eye get the intended geometry and chart (low=${low})`, () => {
    const scene = new T.Scene(),
      near = bake(makeProp('oak')),
      far = bake(makeProp('oak', { far: true })),
      rows = [-6, -48, 8].map((z) => ({
        matrix: new T.Matrix4().makeTranslation(0, 0, z),
        cx: 0,
        cz: 0,
        range: 113,
      })),
      depth = fieldDepth(scene, low);
    for (const row of rows) depth.add(near, far, row.matrix);
    depth.finish();
    depth.update(0, 0);
    foliageView(
      scene,
      new Map([[0, { near, far, key: 'oak', material: crownMaterial(true), rows }]]),
      low,
    )(0, 0);
    expect(scene.children.filter((m) => m.isInstancedMesh).reduce((n, m) => n + m.count, 0)).toBe(
      3,
    );
    const eye = new T.PerspectiveCamera(51, 16 / 9, 0.1, 100),
      lamps = [];
    eye.position.set(0, 2, 0);
    eye.lookAt(0, 2, -1);
    eye.updateMatrixWorld();
    for (const wide of low ? [false] : [false, true]) {
      const sun = new T.DirectionalLight();
      sun.castShadow = true;
      sun.position.set(0, 70, 45);
      sun.target.position.set(0, 0, -16);
      Object.assign(sun.shadow.camera, {
        left: -60,
        right: 60,
        bottom: -64,
        top: 64,
        near: 0.1,
        far: 200,
      });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.radius = wide ? -1 : 1;
      scene.add(sun, sun.target);
      lamps.push(sun.shadow.camera);
    }
    scene.updateMatrixWorld(true);
    scene.onBeforeRender(null, scene, eye);
    expect(scene.children.some((m) => m.name === 'Field cell • depth only')).toBe(false);
    const plants = scene.children.filter((m) => m.name.startsWith('Planting')),
      casters = scene.children.filter((m) => m.castShadow && m.isMesh);
    const mat = new T.Matrix4();
    expect(
      plants.map((m) =>
        Array.from({ length: m.count }, (_, i) => {
          m.getMatrixAt(i, mat);
          return mat.elements[14];
        }),
      ),
    ).toEqual([[-6], [-48]]);
    expect(plants.every((m) => !m.castShadow && m.material === crownMaterial(true))).toBe(true);
    for (const [j, lamp] of lamps.entries()) {
      const actual = [],
        expected = rows.flatMap((row, i) => faces(j || i === 1 ? far : near, row.matrix));
      for (const m of casters) {
        const count = () => (m.isInstancedMesh ? m.count : m.geometry.instanceCount);
        expect(count()).toBe(0);
        m.onBeforeShadow(null, m, eye, lamp);
        if (m.visible && count()) {
          expect(m.material.map).toBe(canopyAtlas());
          expect(m.material.alphaTest).toBe(0.5);
          for (let i = 0; i < count(); i++) {
            if (m.isInstancedMesh) m.getMatrixAt(i, mat);
            actual.push(...faces(m.geometry, m.isInstancedMesh ? mat : identity));
          }
        }
        m.onAfterShadow();
        expect(count()).toBe(0);
      }
      expect(actual.sort()).toEqual(expected.sort()); // includes tree behind the eye, but in the sun
    }
  });
