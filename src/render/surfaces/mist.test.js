import { expect, test } from 'bun:test';
import * as T from 'three';
import { surface, actorMaterial, coat, setSurfaceQuality, getSurfaceQuality } from '../surfaces.js';

function sample(kind = 'mist', indexed = true) {
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, -1, 0], 3),
  );
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      [0, 0, 1, 0.05, 0, 0.999, 0, 0.05, 0.999, 0, 0, 1, 0, 0, 1, 0, 0, 1],
      3,
    ),
  );
  g.setAttribute(
    'surf',
    new T.Float32BufferAttribute(
      [
        ...Array.from({ length: 3 }, () => surface(kind)),
        ...Array.from({ length: 3 }, () => surface('eye')),
      ].flat(),
      4,
    ),
  );
  if (indexed) g.setIndex([0, 1, 2, 3, 4, 5]);
  const blink = new T.Float32BufferAttribute(new Float32Array(18), 3);
  blink.name = 'lid';
  g.morphTargetsRelative = true;
  g.morphAttributes.position = [blink];
  const mesh = new T.Mesh(g, actorMaterial());
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const renderer = { getContext: () => ({ getExtension: () => null }) };
test('a mixed joint keeps the opaque mesh, and only explicitly tagged gas is drawn in the veil', () => {
  for (const indexed of [true, false]) {
    const mesh = sample('mist', indexed),
      source = mesh.geometry,
      other = mesh.clone();
    expect(coat(mesh, 12)).toBeNull();
    expect(coat(mesh, 12)).toBeNull();
    expect(mesh.children).toHaveLength(1);
    const v = mesh.children[0];
    expect(v.userData.surfaceMist).toBe(true);
    expect(Array.from(v.geometry.index.array)).toEqual([0, 1, 2]);
    expect(mesh.geometry.index).toBe(source.index);
    expect(mesh.geometry.attributes.position).toBe(source.attributes.position);
    expect(other.geometry.hasAttribute('sfMistRadius')).toBe(false);
    expect(mesh.material).toBe(actorMaterial());
    expect(mesh.material.depthWrite).toBe(true);
    expect(v.material.depthWrite).toBe(false);
    expect(v.material.depthTest).toBe(true);
    expect(v.material.blendSrcAlpha).toBe(T.ZeroFactor);
    expect(v.material.blendDstAlpha).toBe(T.OneFactor);
    expect(v.castShadow).toBe(false);
    expect(mesh.castShadow).toBe(true);
    expect(v.geometry.attributes.sfMistRadius.getX(0)).toBeGreaterThan(0);
    const clone = mesh.clone(),
      vc = clone.children[0];
    clone.morphTargetInfluences[0] = 0.62;
    vc.onBeforeRender(renderer);
    expect(vc.morphTargetInfluences).toBe(clone.morphTargetInfluences);
    expect(vc.morphTargetInfluences).not.toBe(mesh.morphTargetInfluences);
  }
});
test('unprepared, low, zero-detail and non-mist joints keep their original path', () => {
  const was = getSurfaceQuality();
  try {
    for (const [kind, layers, low] of [
      ['skin', 12, false],
      ['mist', 0, false],
      ['mist', 12, true],
    ]) {
      setSurfaceQuality({ low });
      const m = sample(kind),
        g = m.geometry;
      coat(m, layers);
      expect(m.geometry).toBe(g);
      expect(m.children.length).toBe(0);
    }
    setSurfaceQuality({ low: false });
    const m = sample();
    coat(m, 12);
    const v = m.children[0];
    setSurfaceQuality({ reducedMotion: true });
    v.onBeforeRender(renderer);
    expect(v.geometry.instanceCount).toBe(0);
    setSurfaceQuality({ reducedMotion: false });
    v.onBeforeRender(renderer);
    expect(v.geometry.instanceCount).toBe(1);
    const soft = {
      getContext: () => ({
        getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }),
        getParameter: () => 'SwiftShader',
      }),
    };
    v.onBeforeRender(soft);
    expect(v.geometry.instanceCount).toBe(0);
  } finally {
    setSurfaceQuality(was);
  }
});
