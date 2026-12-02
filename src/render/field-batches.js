// Select each plant from its own bounds rather than the middle of its 42 m planting cell. The
// seedlings remain at their surveyed coordinates. Selection changes only which authored mesh
// is drawn; it must never be used to reject an occluder from the sun's separate view.
import * as T from 'three';
import { shadowMesh, shadowShape } from './caster-mesh.js';
import { crownDepth } from './crown-depth.js';
const cell = 28;
export function foliageView(scene, groups, low) {
  const frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    eye = new T.Vector3(),
    registry = [];
  for (const { near, far, material, rows, key } of groups.values()) {
    near.boundingSphere ?? near.computeBoundingSphere();
    far.boundingSphere ?? far.computeBoundingSphere();
    const bounds = near.boundingSphere.clone().union(far.boundingSphere),
      lods = [];
    for (const geom of [near, far]) {
      const m = new T.InstancedMesh(geom, material, rows.length);
      m.name = 'Planting ' + key;
      m.receiveShadow = true;
      m.castShadow = false;
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      // Before the first picture the shelter survey reads every full-detail crown exactly once.
      m.count = lods.length ? 0 : rows.length;
      if (!lods.length) rows.forEach((row, i) => m.setMatrixAt(i, row.matrix));
      scene.add(m);
      lods.push({ m, ids: new Int32Array(rows.length).fill(-1), n: 0, dirty: false });
    }
    for (const r of rows) {
      r.sphere = bounds.clone().applyMatrix4(r.matrix);
      r.near = true;
    }
    registry.push({ rows, lods });
  }
  let px = 0,
    pz = 0;
  const prior = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, camera, ...args) {
    prior.call(this, r, s, camera, ...args);
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth);
    eye.setFromMatrixPosition(camera.matrixWorld);
    const focal = camera.isPerspectiveCamera ? camera.projectionMatrix.elements[5] / 2.1 : 1;
    for (const { rows, lods } of registry) {
      for (const l of lods) {
        l.n = 0;
        l.dirty = false;
      }
      for (let i = 0; i < rows.length; i++) {
        const a = rows[i];
        if (
          (a.cx - px) ** 2 + (a.cz - pz) ** 2 > a.range ** 2 ||
          !frustum.intersectsSphere(a.sphere)
        )
          continue;
        const d = eye.distanceTo(a.sphere.center) - a.sphere.radius,
          reach = (low ? 14 : 24) * focal;
        a.near = d < reach + (a.near ? 2 : -2);
        const l = lods[a.near ? 0 : 1],
          n = l.n++;
        if (l.ids[n] !== i) {
          l.ids[n] = i;
          l.m.setMatrixAt(n, a.matrix);
          l.dirty = true;
        }
      }
      for (const l of lods) {
        l.m.count = l.n;
        l.m.visible = l.n > 0;
        if (l.dirty) {
          const a = l.m.instanceMatrix;
          a.clearUpdateRanges();
          a.addUpdateRange(0, 16 * l.n);
          a.needsUpdate = true;
        }
      }
    }
  };
  return (x, z) => {
    px = x;
    pz = z;
  };
}
// Position-only depth, batched by location so both sun maps cull against their own frusta.
// Near foliage keeps leaf geometry; the wide map uses the distant branching silhouette.
// A 132 m-wide atlas has 6.4 cm texels: fine seams on distant buildings do not need their
// own depth triangles. Colour, the exact collision solid and the shelter survey do not change.
export function fieldDepth(scene, low) {
  const tiles = new Map(),
    crowns = crownDepth(scene, low),
    packets = [];
  let px = 0,
    pz = 0;
  function add(near, far, matrix) {
    // A position-only weld would fill every hole in a printed shoot. Exactly one owner per tree.
    if (near.attributes.crownUv) return crowns.add(near, far, matrix);
    const e = matrix.elements,
      ix = Math.floor(e[12] / cell),
      iz = Math.floor(e[14] / cell),
      key = ix + ',' + iz;
    let tile = tiles.get(key);
    if (!tile)
      tiles.set(key, (tile = { x: (ix + 0.5) * cell, z: (iz + 0.5) * cell, lists: [[], []] }));
    tile.lists[0].push([shadowShape(near, far ? (low ? 0.16 : 0.12) : 0.06), matrix]);
    tile.lists[1].push([shadowShape(far || near, far ? 0.205 : 0.19), matrix]);
  }
  // Pack at most 3x3 small culling tiles into one submission, separately for each cascade.
  // Rebuild its index only when the 2-bit choices change. No multidraw extension is needed.
  function packet(group) {
    const size = (list, k) => list.reduce((a, [s]) => a + s[k].length, 0),
      n = group.reduce((a, t) => a + size(t.lists[0], 'p') + size(t.lists[1], 'p'), 0),
      pos = new Float32Array(n),
      Index = n / 3 > 65535 ? Uint32Array : Uint16Array,
      box = new T.Box3(),
      point = new T.Vector3(),
      span = new T.Vector3();
    let v = 0,
      maxIndices = 0;
    for (const t of group) {
      t.box = new T.Box3();
      t.fine = true;
      t.ids = t.lists.map((list) => {
        const indices = new Index(size(list, 'i'));
        let j = 0;
        for (const [s, m] of list) {
          const off = v / 3;
          for (const i of s.i) indices[j++] = off + i;
          for (let i = 0; i < s.p.length; i += 3) {
            point.fromArray(s.p, i).applyMatrix4(m);
            point.toArray(pos, v);
            v += 3;
            t.box.expandByPoint(point);
          }
        }
        return indices;
      });
      t.lists.length = 0;
      t.box.expandByScalar(0.01);
      box.union(t.box);
      maxIndices += Math.max(t.ids[0].length, t.ids[1].length);
    }
    box.getSize(span);
    const bytes = new Uint16Array(n),
      lo = box.min.toArray(),
      length = span.toArray();
    for (let i = 0; i < n; i++)
      bytes[i] = Math.round((65535 * (pos[i] - lo[i % 3])) / length[i % 3]);
    const attribute = new T.BufferAttribute(bytes, 3, true),
      sheets = [];
    for (let j = 0; j < (low ? 1 : 2); j++) {
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', attribute);
      g.setIndex(new T.BufferAttribute(new Index(maxIndices), 1).setUsage(T.DynamicDrawUsage));
      g.boundingBox = new T.Box3(new T.Vector3(), new T.Vector3(1, 1, 1));
      g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
      const sheet = { mask: -1, lamp: null },
        m = shadowMesh(g, (_eye, lamp) => sheet.lamp === lamp);
      m.name = 'Field cell • depth only';
      m.position.copy(box.min);
      m.scale.copy(span);
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      m.visible = false;
      scene.add(m);
      sheet.m = m;
      sheets.push(sheet);
    }
    packets.push({ group, sheets });
  }
  function finish() {
    const clusters = new Map();
    for (const t of tiles.values()) {
      const k = Math.floor(t.x / (3 * cell)) + ',' + Math.floor(t.z / (3 * cell));
      if (!clusters.has(k)) clusters.set(k, []);
      clusters.get(k).push(t);
    }
    for (const group of clusters.values()) packet(group);
    crowns.finish();
    tiles.clear();
    const prior = scene.onBeforeRender;
    scene.onBeforeRender = function (r, s, eye, ...args) {
      prior.call(this, r, s, eye, ...args);
      for (const l of scene.children) {
        if (!l.isDirectionalLight || !l.castShadow) continue;
        const sh = l.shadow,
          wide = sh.radius < 0;
        if (wide && !sh.needsUpdate && sh.map) continue;
        sh.updateMatrices(l);
        const frustum = sh.getFrustum();
        crowns.select(sh.camera, wide, eye, frustum);
        for (const { group, sheets } of packets) {
          const sheet = sheets[wide ? 1 : 0];
          if (!sheet) continue;
          sheet.lamp = sh.camera;
          let mask = 0;
          for (let i = 0; i < group.length; i++) {
            const t = group[i];
            if ((t.x - px) ** 2 + (t.z - pz) ** 2 >= 84 ** 2 || !frustum.intersectsBox(t.box))
              continue;
            const d = Math.hypot(eye.position.x - t.x, eye.position.z - t.z);
            t.fine = d < (low ? 18 : 26) + (t.fine ? 2 : -2);
            mask |= (!wide && t.fine ? 1 : 2) << (2 * i);
          }
          if (mask === sheet.mask) continue;
          sheet.mask = mask;
          sheet.m.visible = mask !== 0;
          if (!mask) continue;
          const g = sheet.m.geometry,
            index = g.index;
          let n = 0;
          for (let i = 0; i < group.length; i++) {
            const choice = (mask >> (2 * i)) & 3;
            if (choice) {
              const ids = group[i].ids[choice - 1];
              index.array.set(ids, n);
              n += ids.length;
            }
          }
          index.clearUpdateRanges();
          index.addUpdateRange(0, n);
          index.needsUpdate = true;
          g.setDrawRange(0, n);
        }
      }
    };
  }
  function update(x, z) {
    px = x;
    pz = z;
  }
  return { add, finish, update };
}
