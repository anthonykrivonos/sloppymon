import { expect, test } from 'bun:test';
import * as T from 'three';
import { terrainWindow } from './terrain-window.js';
import { foliageView, fieldDepth } from './field-batches.js';
import { actorShadowPass } from './actor-shadows.js';
const translate = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
function camera(x, y, z, tx, ty, tz) {
  const c = new T.PerspectiveCamera(46, 1.77, 0.1, 150);
  c.position.set(x, y, z);
  c.lookAt(tx, ty, tz);
  c.updateMatrixWorld();
  return c;
}
const frustum = (c) =>
  new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
  );
test('terrain clipping keeps every potentially visible original triangle on repeated camera reversals', () => {
  const N = 24,
    g = new T.PlaneGeometry(48, 48, N, N).rotateX(-Math.PI / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(i * 1.7) * 0.45);
  const original = g.index.array.slice(),
    select = terrainWindow(g, N, 4),
    box = new T.Box3(),
    v = new T.Vector3();
  let trimmed = false;
  for (const c of [
    camera(0, 2, 7, 0, 0, -8),
    camera(-5, 1, 1, 10, 0, 2),
    camera(0, 1, -7, 0, 0.4, 4),
    camera(0, 2, 7, 0, 0, -8),
  ]) {
    const f = frustum(c);
    select(f);
    const shown = new Set();
    for (let i = 0; i < g.drawRange.count; i += 3)
      shown.add(g.index.array.slice(i, i + 3).join(','));
    trimmed ||= shown.size < N * N * 2;
    for (let i = 0; i < original.length; i += 3) {
      box.makeEmpty();
      for (let j = 0; j < 3; j++) box.expandByPoint(v.fromBufferAttribute(p, original[i + j]));
      if (f.intersectsBox(box)) expect(shown.has(original.slice(i, i + 3).join(','))).toBe(true);
    }
  }
  expect(trimmed).toBe(true);
});
test('two plants in one old cell can resolve differently but each intersecting crown is submitted exactly once', () => {
  const sc = new T.Scene(),
    near = new T.SphereGeometry(2, 14, 10),
    far = new T.SphereGeometry(2, 8, 5),
    material = new T.MeshBasicMaterial(),
    rows = [-5, -36, 6].map((z) => ({ matrix: translate(0, 1, z), cx: 0, cz: 0, range: 110 }));
  foliageView(sc, new Map([['tree', { key: 'tree', near, far, material, rows }]]), false)(0, 0);
  expect(sc.children.map((m) => m.count)).toEqual([3, 0]);
  const initial = rows.map((r) => r.matrix.elements.slice());
  const collect = (c) => {
    sc.onBeforeRender(null, sc, c);
    const a = [];
    for (const m of sc.children)
      for (let i = 0; i < m.count; i++) {
        const matrix = new T.Matrix4();
        m.getMatrixAt(i, matrix);
        a.push([m.geometry === near ? 'near' : 'far', matrix.elements[14]]);
      }
    return a;
  };
  expect(collect(camera(0, 1, 0, 0, 1, -1))).toEqual([
    ['near', -5],
    ['far', -36],
  ]);
  expect(collect(camera(0, 1, 0, 0, 1, 1))).toEqual([['near', 6]]);
  expect(collect(camera(0, 1, 0, 0, 1, -1))).toEqual([
    ['near', -5],
    ['far', -36],
  ]);
  expect(rows.map((r) => r.matrix.elements)).toEqual(initial);
});
test('off-camera fixtures can cast, but depth batches submit zero colour instances', () => {
  const sc = new T.Scene(),
    build = fieldDepth(sc, false),
    g = new T.BoxGeometry(1, 3, 1);
  build.add(g, null, translate(0, 1.5, 4));
  build.finish();
  build.update(0, 0);
  const m = sc.children[0],
    eye = camera(0, 1, 0, 0, 1, -1),
    sun = new T.DirectionalLight();
  sun.position.set(0, 7, 7);
  sun.target.position.set(0, 1, 0);
  sun.castShadow = true;
  sc.add(sun, sun.target);
  sc.updateMatrixWorld(true);
  sc.onBeforeRender(null, sc, eye);
  expect(
    frustum(eye).intersectsBox(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)),
  ).toBe(false);
  expect(m.visible).toBe(true);
  m.onBeforeShadow(null, m, eye, sun.shadow.camera);
  expect(m.geometry.instanceCount).toBe(1);
  expect(m.geometry.drawRange.count).toBeGreaterThan(0);
  m.onAfterShadow();
  expect(m.geometry.instanceCount).toBe(0);
});
test('rigid shadow joints follow the current pose and restore original mesh ownership after each pass', () => {
  const sc = new T.Scene(),
    a = new T.Group(),
    b = new T.Group(),
    g = new T.BoxGeometry(0.2, 0.5, 0.1);
  a.userData.actor = b.userData.actor = true;
  const x = new T.Mesh(g),
    y = new T.Mesh(g);
  x.castShadow = y.castShadow = true;
  a.add(x);
  b.add(y);
  sc.add(a, b);
  y.position.x = 4;
  const restore = actorShadowPass(sc),
    proxy = sc.getObjectByName('Articulated cast • depth only');
  sc.updateMatrixWorld(true);
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>' };
  proxy.customDepthMaterial.onBeforeCompile(shader);
  proxy.onBeforeShadow();
  expect(shader.uniforms.jointWorld.value.image.data[28]).toBe(4);
  proxy.onAfterShadow();
  expect(x.castShadow).toBe(false);
  restore();
  expect(y.castShadow).toBe(true);
  b.position.x = -2;
  const done = actorShadowPass(sc);
  sc.updateMatrixWorld(true);
  proxy.onBeforeShadow();
  expect(shader.uniforms.jointWorld.value.image.data[28]).toBe(2);
  proxy.onAfterShadow();
  done();
  expect(x.geometry).toBe(g);
  expect(x.parent).toBe(a);
  b.visible = false;
  const finish = actorShadowPass(sc);
  expect(y.castShadow).toBe(true);
  expect(x.castShadow).toBe(false);
  finish();
  expect(x.castShadow).toBe(true);
});

test("the sun's filter follows a slope no steeper for a close map, and never far towards the light", async () => {
  const T = await import('three');
  await import('./shadows.js');
  const chunk = T.ShaderChunk.shadowmap_pars_fragment;
  // the steepest slope followed scales with the map's bias, which light.js scales with its reach
  expect(chunk).toContain('float most = min( 0.0012, - 14.1 * nearBias );');
  expect(chunk).toContain('float most = min( 0.0012, - 14.1 * shadowBias );');
  // every one of the sixteen taps and the four blocker taps is held to it
  expect(chunk.match(/max\(rise,dot\(slope,o-f\)\)/g)).toHaveLength(2);
  expect(chunk).toContain('rise=-1.5*most');
});
