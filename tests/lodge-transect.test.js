import { expect, test } from 'bun:test';
import { Scene, Frustum, Matrix4, PerspectiveCamera, Vector3, Box3 } from 'three';
import { horizons } from '../src/landscape.js';
import { rangeCut, coarseAltitude } from '../src/render/range-relief.js';
import { lodgeMaps } from '../src/render/lodge-detail.js';
import { jointMap } from '../src/render/lodge-joints.js';

test('headwall relief, compass horizons and outcrop joints are static and non-degenerate', () => {
  const maps = lodgeMaps(coarseAltitude),
    j = jointMap();
  expect(lodgeMaps(coarseAltitude)).toBe(maps);
  expect(jointMap()).toBe(j);
  expect([maps.face.image.width, maps.face.image.height]).toEqual([608, 448]);
  expect([maps.horizon.image.width, maps.horizon.image.height]).toEqual([152, 112]);
  expect([j.image.width, j.image.height]).toEqual([128, 128]);
  for (const m of [maps.face, maps.horizon, j]) expect(m.generateMipmaps).toBe(true);
  const h = maps.horizon.image.data;
  let open = 0,
    west = 0,
    east = 0;
  for (let i = 0; i < h.length; i += 4) {
    open += h[i] === 0;
    west += h[i] > h[i + 3] + 16;
    east += h[i + 3] > h[i] + 16;
  }
  expect(open).toBeGreaterThan(300);
  expect(east).toBeGreaterThan(1000);
  expect(west).toBeGreaterThan(1000);
});

// Independent bilinear samples of the nested float TIFF (SHA in highland-detail.js).
// Both pieces of the original TIFF contribute to its residual reconstruction.
test('the lodge transect retains metric samples from both pieces of the original DEM', () => {
  for (const [bearing, r, metres] of [
    [204, 331, 80.8556],
    [204, 458, 53.2693],
    [217, 386, 72.8728],
    [217, 458, 108.2172],
    [217, 510, 90.2572],
    [228, 386, 58.7206],
    [238, 331, 90.8932],
  ]) {
    const t = (2 * (r - 276)) / 334,
      layer = Math.min(1, Math.floor(t));
    const [x, y, z] = rangeCut(layer, bearing / 360, t - layer);
    // Rounding the source to the nearest metre changes game height by at most .036 m.
    expect(Math.abs(y - metres)).toBeLessThan(0.037);
    expect(Math.hypot(x - 60, z - 45)).toBeCloseTo(r, 7);
  }
  for (let a = 198; a < 240; a += 0.31) {
    expect(rangeCut(0, a / 360, 0)[1]).toBe(-23);
    expect(rangeCut(1, a / 360, 1)[1]).toBe(-23);
  }
});

test('an ordinary field frustum retains every potentially visible triangle, including the azimuth wrap', () => {
  const scene = new Scene(),
    select = horizons(scene),
    cam = new PerspectiveCamera(51, 16 / 9, 0.12, 1000);
  const mat = new Matrix4(),
    frustum = new Frustum(),
    v = new Vector3(),
    b = new Box3();
  for (const angle of [1.34, -Math.PI / 2, -0.44, 2.9]) {
    cam.position.set(1.442, 5.957, -23.721);
    cam.lookAt(
      cam.position.x - Math.sin(angle),
      cam.position.y - 0.117,
      cam.position.z - Math.cos(angle),
    );
    cam.updateMatrixWorld(true);
    frustum.setFromProjectionMatrix(
      mat.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    );
    select(frustum);
    let triangles = 0,
      missed = 0;
    for (const m of scene.children) {
      const g = m.geometry,
        idx = g.index.array,
        p = g.attributes.position,
        total = g.userData.uniqueIndices,
        { start, count } = g.drawRange;
      if (idx.length !== 2 * total) throw Error('index wrap');
      triangles += count / 3;
      for (let k = 0; k < total; k += 3) {
        if ((k - start + total) % total < count) continue;
        b.makeEmpty();
        for (let j = 0; j < 3; j++) b.expandByPoint(v.fromBufferAttribute(p, idx[k + j]));
        if (frustum.intersectsBox(b)) missed++;
      }
    }
    expect(missed).toBe(0);
    expect(triangles).toBeGreaterThan(0);
    expect(triangles).toBeLessThanOrEqual(10240);
  }
});
