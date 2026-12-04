// One articulated depth draw for the company in the frame. Visible faces, clothing, morphs,
// coat layers, actions and collision keep using the original models. Even an actor outside the
// eye frustum goes in the shadow draw; window and hall lights can see around a corner.
import * as T from 'three';
import { shadowShape, shadowMesh } from './caster-mesh.js';
const scenes = new WeakMap(),
  parts = new WeakMap();
// A stand-in a twelfth of a part across is right for the field's map. A portrait's map is four
// times as fine, and there a face under a brim or a fringe needs the brim and the fringe
// themselves: a head and what is on it get a finer stand-in while the sun's map is drawn close.
const close = new WeakMap(),
  HEAD = /^(head|hair|crest|ear)/;
function paint(root, near) {
  const cache = near ? close : parts;
  let result = cache.get(root);
  if (result) return result;
  if (near) {
    const far = paint(root, false);
    result = far.map((entry) => {
      const m = entry.mesh;
      if (!HEAD.test(m.parent?.name || '')) return entry;
      const { min, max } = m.geometry.boundingBox,
        span = Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
      return { mesh: m, shape: shadowShape(m.geometry, Math.max(0.003, Math.min(0.012, span / 44))) };
    });
    close.set(root, result);
    return result;
  }
  result = [];
  root.traverse((m) => {
    if (m.isMesh && m.castShadow && !m.isInstancedMesh && m.geometry?.attributes.position) {
      const g = m.geometry;
      g.boundingBox ?? g.computeBoundingBox();
      const { min, max } = g.boundingBox,
        span = Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
      result.push({ mesh: m, shape: shadowShape(g, Math.max(0.004, Math.min(0.048, span / 12))) });
    }
  });
  parts.set(root, result);
  return result;
}
function make(scene) {
  const g = new T.InstancedBufferGeometry(),
    u = { value: null },
    depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  depth.onBeforeCompile = (s) => {
    s.uniforms.jointWorld = u;
    s.vertexShader =
      'attribute float jointRow;uniform highp sampler2D jointWorld;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `int j=int(jointRow);mat4 joint=mat4(texelFetch(jointWorld,ivec2(0,j),0),texelFetch(jointWorld,ivec2(1,j),0),texelFetch(jointWorld,ivec2(2,j),0),texelFetch(jointWorld,ivec2(3,j),0));vec3 transformed=(joint*vec4(position,1.)).xyz;`,
      );
  };
  depth.customProgramCacheKey = () => 'rigid-crowd-depth-v1';
  const mesh = shadowMesh(g, () => {
    // Object matrices have now been propagated by Three, including root scale on a send/faint.
    for (let i = 0; i < previous.length; i++)
      previous[i].mesh.matrixWorld.toArray(u.value.image.data, i * 16);
    u.value.needsUpdate = true;
  });
  mesh.name = 'Articulated cast • depth only';
  mesh.customDepthMaterial = depth;
  mesh.frustumCulled = false;
  scene.add(mesh);
  let previous = [],
    active = [],
    capacity = 0,
    near = false;
  const capacityFor = (n) => 2 ** Math.ceil(Math.log2(Math.max(1, n)));
  function rebuild() {
    let nv = 0,
      ni = 0;
    for (const { shape } of active) {
      nv += shape.p.length / 3;
      ni += shape.i.length;
    }
    if (!g.attributes.position || g.attributes.position.count < nv || g.index.count < ni) {
      g.dispose();
      g.setAttribute(
        'position',
        new T.BufferAttribute(new Float32Array(3 * capacityFor(nv)), 3).setUsage(
          T.DynamicDrawUsage,
        ),
      );
      g.setAttribute(
        'jointRow',
        new T.BufferAttribute(new Uint16Array(capacityFor(nv)), 1).setUsage(T.DynamicDrawUsage),
      );
      g.setIndex(
        new T.BufferAttribute(new Uint32Array(capacityFor(ni)), 1).setUsage(T.DynamicDrawUsage),
      );
    }
    if (active.length > capacity) {
      capacity = capacityFor(active.length);
      u.value?.dispose();
      u.value = new T.DataTexture(
        new Float32Array(16 * capacity),
        4,
        capacity,
        T.RGBAFormat,
        T.FloatType,
      );
    }
    const p = g.attributes.position,
      rows = g.attributes.jointRow,
      indices = g.index;
    let v = 0,
      t = 0;
    for (let j = 0; j < active.length; j++) {
      const s = active[j].shape,
        n = s.p.length / 3;
      p.array.set(s.p, v * 3);
      rows.array.fill(j, v, v + n);
      for (const k of s.i) indices.array[t++] = k + v;
      v += n;
    }
    for (const [a, n] of [
      [p, nv * 3],
      [rows, nv],
      [indices, ni],
    ]) {
      a.clearUpdateRanges();
      if (n) a.addUpdateRange(0, n);
      a.needsUpdate = true;
    }
    g.setDrawRange(0, ni);
    mesh.visible = ni > 0;
  }
  function gather(o) {
    if (!o.visible) return;
    if (o.userData.actor) {
      for (const entry of paint(o, near)) {
        const m = entry.mesh;
        if (!m.castShadow) continue;
        let p = m;
        while (p !== o && p.visible) p = p.parent;
        if (p === o) {
          active.push(entry);
          m.castShadow = false;
        }
      }
    } else if (o.isGroup || o.isScene) {
      for (const c of o.children) gather(c);
    }
  }
  const restore = () => {
    for (const { mesh: m } of previous) m.castShadow = true;
  };
  scene.addEventListener('dispose', () => {
    g.dispose();
    depth.dispose();
    u.value?.dispose();
    scenes.delete(scene);
  });
  return function prepare() {
    active.length = 0;
    // light.js says how far the sun's sharp map reaches; under 20 m it is drawn for a portrait
    near = (scene.userData.look?.shadowReach ?? 24) < 20;
    gather(scene);
    if (active.length !== previous.length || active.some((a, i) => a !== previous[i])) rebuild();
    mesh.visible = active.length > 0;
    [previous, active] = [active, previous];
    return restore;
  };
}
export function actorShadowPass(scene) {
  if (!scene.isScene) return null;
  let f = scenes.get(scene);
  if (!f) scenes.set(scene, (f = make(scene)));
  return f();
}
