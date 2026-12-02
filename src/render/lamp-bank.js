// The ground pools all have the same additive paint in transparent order 2. Submit the same
// visible triangles in the same back-to-front order once. Halo sprites remain separate: unlike
// pools they share a transparency layer with other effects and must sort between them.
import * as T from 'three';
export function groundPoolBatch(pools, material) {
  const n = pools.length;
  if (!n) return null;
  const nv = pools.reduce((s, m) => s + m.geometry.attributes.position.count, 0),
    ni = pools.reduce((s, m) => s + m.geometry.index.count, 0),
    I = nv > 65535 ? Uint32Array : Uint16Array,
    pos = new Float32Array(nv * 3),
    uv = new Float32Array(nv * 2),
    ids = new (n > 256 ? Uint16Array : Uint8Array)(nv),
    offsets = new Float32Array(3 * n),
    rows = [];
  let v = 0;
  for (const [i, pool] of pools.entries()) {
    const g = pool.geometry,
      p = g.attributes.position;
    const faces = new I(g.index.count);
    for (let j = 0; j < faces.length; j++) faces[j] = v + g.index.getX(j);
    pos.set(p.array, v * 3);
    uv.set(g.attributes.uv.array, v * 2);
    ids.fill(i, v, v + p.count);
    v += p.count;
    g.boundingSphere ?? g.computeBoundingSphere();
    rows.push({
      origin: pool.position.clone(),
      sphere: g.boundingSphere.clone().translate(pool.position),
      faces,
      z: 0,
    });
  }
  // Do not pre-add a world-space origin to each float vertex. That would round differently
  // from the original model-view transform at the 12 mm ground offset. Use the very same
  // camera-space translation Three previously uploaded for each individual fixture.
  const oldCompile = material.onBeforeCompile,
    oldKey = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    oldCompile.call(this, shader, renderer);
    shader.uniforms.poolOrigins = { value: offsets };
    shader.vertexShader =
      `attribute float poolIndex; uniform vec3 poolOrigins[${n}];\n` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `mat4 poolMV=modelViewMatrix;
    poolMV[3]=vec4(poolOrigins[int(poolIndex)],1.);
    vec4 mvPosition=poolMV*vec4(transformed,1.); gl_Position=projectionMatrix*mvPosition;`,
      );
  };
  material.customProgramCacheKey = () => oldKey + '|ground-pools:' + n;
  const g = new T.BufferGeometry(),
    index = new T.BufferAttribute(new I(ni), 1).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setAttribute('poolIndex', new T.BufferAttribute(ids, 1));
  g.setIndex(index);
  g.setDrawRange(0, 0);
  const mesh = new T.Mesh(g, material);
  mesh.name = 'Grounded lamp pools';
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.raycast = () => {};
  const view = new T.Matrix4(),
    lastView = new T.Matrix4(),
    lastProjection = new T.Matrix4(),
    clip = new T.Matrix4(),
    frustum = new T.Frustum(),
    origin = new T.Vector3(),
    order = new Uint16Array(n),
    previous = new Uint16Array(n);
  let seen = false,
    count = -1,
    lastSystem,
    lastReverse;
  function select(camera) {
    view.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
    if (
      seen &&
      lastView.equals(view) &&
      lastProjection.equals(camera.projectionMatrix) &&
      lastSystem === camera.coordinateSystem &&
      lastReverse === camera.reversedDepth
    )
      return;
    seen = true;
    lastView.copy(view);
    lastProjection.copy(camera.projectionMatrix);
    lastSystem = camera.coordinateSystem;
    lastReverse = camera.reversedDepth;
    clip.multiplyMatrices(lastProjection, view);
    frustum.setFromProjectionMatrix(clip, lastSystem, lastReverse);
    let used = 0;
    const e = clip.elements;
    for (let i = 0; i < n; i++) {
      const row = rows[i];
      if (!frustum.intersectsSphere(row.sphere)) continue;
      origin
        .copy(row.origin)
        .applyMatrix4(view)
        .toArray(offsets, 3 * i);
      const c = row.sphere.center;
      row.z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14];
      // This is Three's transparent projected-Z sort; equal depths retain creation order.
      let j = used++;
      while (j && rows[order[j - 1]].z < row.z) {
        order[j] = order[j - 1];
        j--;
      }
      order[j] = i;
    }
    let dirty = count !== used;
    for (let i = 0; !dirty && i < used; i++) dirty = previous[i] !== order[i];
    if (!dirty) return;
    count = used;
    mesh.visible = used !== 0;
    let end = 0;
    for (let i = 0; i < used; i++) {
      const id = (previous[i] = order[i]),
        a = rows[id].faces;
      index.array.set(a, end);
      end += a.length;
    }
    g.setDrawRange(0, end);
    if (end) {
      index.clearUpdateRanges();
      index.addUpdateRange(0, end);
      index.needsUpdate = true;
    }
  }
  return { mesh, select };
}
