import { expect, test } from 'bun:test';
import * as T from 'three';
import { surface, actorMaterial, coat, setSurfaceQuality, getSurfaceQuality } from '../surfaces.js';

// One pelt triangle and one eye triangle in a fused joint. Test both forms of BufferGeometry.
function joint(indexed = true) {
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.1, 0, 0, 0.1, 0, 0, 0, 0.1, 0, -0.03, 0.01, 0.008, 0.03, 0.01, 0.008, 0, 0.08, 0.009],
      3,
    ),
  );
  if (indexed) g.setIndex([0, 1, 2, 3, 4, 5]);
  g.computeVertexNormals();
  const tags = [];
  for (let i = 0; i < 6; i++) tags.push(...surface(i < 3 ? 'fur' : 'eye', { size: 0.022 }));
  g.setAttribute('surf', new T.Float32BufferAttribute(tags, 4));
  const m = new T.Mesh(g, actorMaterial());
  m.castShadow = true;
  return m;
}
const renderer = (soft = false) => ({
  domElement: { height: 1080 },
  getRenderTarget: () => null,
  getContext: () => ({
    getExtension: () => (soft ? { UNMASKED_RENDERER_WEBGL: 1 } : null),
    getParameter: () => 'SwiftShader',
  }),
  info: { render: { frame: 1, calls: 5, triangles: 100 } },
});

test('only coated triangles are instanced, on indexed and plain fused meshes', () => {
  for (const indexed of [true, false]) {
    const m = joint(indexed),
      c = coat(m, 6),
      other = m.clone();
    expect(coat(m, 6)).toBe(c);
    expect(m.children).toHaveLength(1);
    expect(c.parent).toBe(m);
    expect(c.geometry.index.count).toBe(3);
    expect(c.geometry.attributes.position).toBe(m.geometry.attributes.position);
    expect(c.geometry.attributes.sfClear.count).toBe(6);
    expect(c.castShadow).toBe(false);
    expect(m.castShadow).toBe(true);
    expect(other.children[0]).not.toBe(c);
    expect(other.children[0].geometry).toBe(c.geometry);
    other.children[0].count = 2;
    expect(c.count).toBe(6);
    expect(other.children[0].count).toBe(2);
  }
});

test('cloned coats recover near layers after distance culling, and obey hard render headroom', () => {
  const m = joint(),
    c = coat(m, 8),
    r = renderer(),
    sc = new T.Scene(),
    cam = new T.PerspectiveCamera(48, 1, 0.02, 100);
  sc.add(m);
  sc.updateMatrixWorld(true);
  cam.position.z = 30;
  cam.updateMatrixWorld();
  c.onBeforeRender(r, sc, cam);
  expect(c.count).toBe(0);
  const other = c.clone();
  cam.position.z = 1;
  cam.updateMatrixWorld();
  r.info.render.frame++;
  other.onBeforeRender(r, sc, cam);
  expect(other.count).toBe(8);
  expect(c.count).toBe(0);
  sc.userData.coatBudget = { extraTriangles: 3 };
  r.info.render.frame++;
  c.onBeforeRender(r, sc, cam);
  expect(c.count).toBe(3);
  other.onBeforeRender(r, sc, cam);
  expect(other.count).toBe(0);
  sc.userData.coatBudget = { triangles: 100 };
  r.info.render.frame++;
  c.onBeforeRender(r, sc, cam);
  expect(c.count).toBe(0);
  sc.userData.coatBudget = { calls: 5 };
  r.info.render.frame++;
  c.onBeforeRender(r, sc, cam);
  expect(c.count).toBe(0);
});

test('low and software paths draw no shells and never change the underlying pigment; no motion setting does', () => {
  const was = getSurfaceQuality(),
    m = joint(),
    c = coat(m, 6),
    cam = new T.PerspectiveCamera(),
    sc = new T.Scene();
  try {
    setSurfaceQuality({ low: true });
    expect(coat(joint(), 6)).toBeNull();
    expect(c.count).toBe(0);
    // A motion setting is not part of quality any more: asking for one takes no coat away.
    setSurfaceQuality({ low: false, reducedMotion: true });
    expect(getSurfaceQuality().reducedMotion).toBeUndefined();
    expect(c.count).toBe(6);
    setSurfaceQuality({ maxLayers: 3 });
    expect(c.count).toBe(3);
    c.onBeforeRender(renderer(true), sc, cam);
    expect(c.count).toBe(0);
    expect(m.material).toBe(actorMaterial());
  } finally {
    setSurfaceQuality(was);
  }
});
