// The same opaque mesh supplies colour and the practical's depth draw. In the shadow map use
// the exit faces of solids: comparing a wall to its own visible face produces diagonal acne.
// Sheets with physical transmission (a leaf or curtain) have no back volume; keep both sides.
// Group the eligible indices once for the actual direction, not for a lamp assumed by the art.
import { Matrix4, Vector3 } from 'three';
const inv = new Matrix4(),
  toward = new Vector3();
export function roomShadow(mesh, candidates) {
  mesh.receiveShadow = true;
  mesh.castShadow = candidates !== 0;
  if (!mesh.castShadow) return;
  const g = mesh.geometry,
    index = g.index,
    I = index.array,
    P = g.attributes.position.array,
    stock = g.attributes.surf.array,
    last = new Vector3();
  let count = candidates;
  mesh.onBeforeShadow = (_r, _obj, _eye, lamp) => {
    if (!lamp?.isOrthographicCamera) {
      g.setDrawRange(0, candidates);
      return;
    }
    toward
      .setFromMatrixColumn(lamp.matrixWorld, 2)
      .transformDirection(inv.copy(mesh.matrixWorld).invert());
    if (last.dot(toward) < 0.9999999) {
      last.copy(toward);
      // Partition in place: the visible draw still contains every triangle, and no second
      // index/vertex buffer or per-frame rebuild is needed. The receiver-only tail is untouched.
      let read = 0,
        end = candidates;
      while (read < end) {
        const a = 3 * I[read],
          b = 3 * I[read + 1],
          c = 3 * I[read + 2],
          ux = P[b] - P[a],
          uy = P[b + 1] - P[a + 1],
          uz = P[b + 2] - P[a + 2],
          vx = P[c] - P[a],
          vy = P[c + 1] - P[a + 1],
          vz = P[c + 2] - P[a + 2];
        const back =
          (uy * vz - uz * vy) * toward.x +
            (uz * vx - ux * vz) * toward.y +
            (ux * vy - uy * vx) * toward.z <
          0;
        if (back || stock[I[read] * 4 + 3] < 0.85) {
          read += 3;
          continue;
        }
        end -= 3;
        for (let j = 0; j < 3; j++) {
          const t = I[end + j];
          I[end + j] = I[read + j];
          I[read + j] = t;
        }
      }
      count = end;
      index.needsUpdate = true;
    }
    g.setDrawRange(0, count);
  };
  mesh.onAfterShadow = () => g.setDrawRange(0, Infinity);
}
