// Nothing in the opaque depth weld may stand in for a printed shoot. Each sun tests the
// planted union bounds, independent of eye culling. Near draws share the detailed prototype;
// all distant prints share one indexed draw per sun, not one draw per species and variation.
import * as T from 'three';
import { canopyAtlas } from './canopy-atlas.js';
import { shadowMesh } from './caster-mesh.js';
export function crownDepth(scene, low) {
  const groups = new Map(),
    rows = [],
    pages = [];
  let paint,
    vertexCount = 0,
    indexCount = 0;
  function add(near, far, matrix) {
    far ??= near;
    let group = groups.get(near);
    if (!group) {
      near.boundingSphere ?? near.computeBoundingSphere();
      far.boundingSphere ?? far.computeBoundingSphere();
      group = { near, far, bound: near.boundingSphere.clone().union(far.boundingSphere), count: 0 };
      groups.set(near, group);
    }
    group.count++;
    rows.push({ group, matrix, bound: group.bound.clone().applyMatrix4(matrix), fine: true });
    vertexCount += far.attributes.position.count;
    indexCount += far.index.count;
  }
  function finish() {
    if (!rows.length) return;
    // WebGLShadowMap carries this exact map and cutoff into its native depth material. The
    // camera's near-lens fade must not erase sun shadows. No CPU rebuilding of leaf pixels.
    paint = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      map: canopyAtlas(),
      alphaTest: 0.5,
      colorWrite: false,
      depthWrite: false,
    });
    for (const g of groups.values()) {
      const m = new T.InstancedMesh(g.near, paint, g.count);
      m.name = 'Printed crown • near sun';
      m.castShadow = true;
      m.frustumCulled = m.visible = false;
      m.count = 0; // neither a beauty draw nor a second tree for the pre-frame shelter survey
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      g.ids = new Int32Array(g.count).fill(-1);
      g.m = m;
      m.onBeforeShadow = (_r, _o, _eye, lamp) => {
        m.count = g.lamp === lamp ? g.n : 0;
      };
      m.onAfterShadow = () => {
        m.count = 0;
      };
      m.raycast = () => {};
      scene.add(m);
    }
    const p = new Float32Array(vertexCount * 3),
      chart = new Float32Array(vertexCount * 2),
      Index = vertexCount > 65535 ? Uint32Array : Uint16Array,
      at = new T.Vector3();
    let v = 0;
    for (const row of rows) {
      const g = row.group.far,
        pos = g.attributes.position,
        uv = g.attributes.crownUv;
      row.face = new Index(g.index.count);
      for (let j = 0; j < row.face.length; j++) row.face[j] = v + g.index.getX(j);
      chart.set(uv.array, 2 * v);
      for (let i = 0; i < pos.count; i++, v++)
        at.fromBufferAttribute(pos, i)
          .applyMatrix4(row.matrix)
          .toArray(p, 3 * v);
    }
    const pos = new T.BufferAttribute(p, 3),
      uv = new T.BufferAttribute(chart, 2);
    for (let j = 0; j < (low ? 1 : 2); j++) {
      const state = { ids: new Int32Array(rows.length).fill(-1), count: 0, lamp: null },
        g = new T.InstancedBufferGeometry();
      g.setAttribute('position', pos);
      g.setAttribute('uv', uv);
      g.setIndex(new T.BufferAttribute(new Index(indexCount), 1).setUsage(T.DynamicDrawUsage));
      g.setDrawRange(0, 0);
      const mesh = shadowMesh(g, (_eye, lamp) => lamp === state.lamp);
      mesh.name = 'Printed crown • far sun';
      mesh.material = paint;
      mesh.frustumCulled = mesh.visible = false;
      state.mesh = mesh;
      pages.push(state);
      scene.add(mesh);
    }
  }
  function select(lamp, wide, eye, frustum) {
    const page = pages[wide ? 1 : 0];
    if (!page) return;
    page.lamp = lamp;
    if (!wide)
      for (const g of groups.values()) {
        g.lamp = lamp;
        g.n = 0;
        g.dirty = false;
      }
    let n = 0,
      dirty = false;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!frustum.intersectsSphere(row.bound)) continue;
      if (!wide) {
        const reach = (low ? 14 : 24) + (row.fine ? 2 : -2) + row.bound.radius;
        row.fine = eye.position.distanceToSquared(row.bound.center) < reach * reach;
        if (row.fine) {
          const g = row.group,
            at = g.n++;
          if (g.ids[at] !== i) {
            g.ids[at] = i;
            g.m.setMatrixAt(at, row.matrix);
            g.dirty = true;
          }
          continue;
        }
      }
      if (page.ids[n] !== i) {
        page.ids[n] = i;
        dirty = true;
      }
      n++;
    }
    if (!wide)
      for (const g of groups.values()) {
        g.m.visible = g.n !== 0;
        if (g.dirty) upload(g.m.instanceMatrix, g.n * 16);
      }
    if (!dirty && n === page.count) return;
    page.count = n;
    page.mesh.visible = n !== 0;
    const g = page.mesh.geometry;
    let end = 0;
    for (let i = 0; i < n; i++) {
      const ids = rows[page.ids[i]].face;
      g.index.array.set(ids, end);
      end += ids.length;
    }
    g.setDrawRange(0, end);
    if (end) upload(g.index, end);
  }
  function upload(a, n) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n);
    a.needsUpdate = true;
  }
  return { add, finish, select };
}
