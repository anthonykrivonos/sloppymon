// Bake the rotation of each eyelid's smooth normal into its existing blink channels. The
// original anatomical normals are kept at rest (including across UV seams). A lowered lid
// then catches the light like skin stretched over a globe, not like the underside of a shelf.
import { Quaternion, Vector3 } from 'three';
export function bendLidNormals(g, triangles, blink, arc) {
  const position = g.attributes.position,
    normal = g.attributes.normal,
    n = position.count;
  const delta = g.morphAttributes.position,
    target = g.morphAttributes.normal;
  const dirty = new Set(triangles.flatMap((t) => t.ids));
  const edgeA = new Vector3(),
    edgeB = new Vector3(),
    v0 = new Vector3(),
    v1 = new Vector3(),
    v2 = new Vector3(),
    p = new Vector3(),
    rot = new Quaternion(),
    basis = new Vector3(),
    end = new Vector3();
  // Evaluate the open, fully closed and half-closed faces. The arc basis peaks at half blink.
  function measure(t) {
    const sum = new Float32Array(n * 3),
      arcWeight = 4 * t * (1 - t);
    function sample(out, i) {
      out.fromBufferAttribute(position, i);
      if (t) {
        out.addScaledVector(p.fromBufferAttribute(delta[blink], i), t);
        out.addScaledVector(p.fromBufferAttribute(delta[arc], i), arcWeight);
      }
      return out;
    }
    for (const {
      ids: [a, b, c],
    } of triangles) {
      sample(v0, a);
      sample(v1, b);
      sample(v2, c);
      edgeA.subVectors(v1, v0).cross(edgeB.subVectors(v2, v0));
      for (const j of [a, b, c]) {
        sum[3 * j] += edgeA.x;
        sum[3 * j + 1] += edgeA.y;
        sum[3 * j + 2] += edgeA.z;
      }
    }
    return sum;
  }
  const start = measure(0),
    shut = measure(1),
    mid = measure(0.5);
  for (const i of dirty) {
    if (delta[blink].getY(i) === 0 && delta[arc].getZ(i) === 0) continue;
    const from = v0.fromArray(start, i * 3).normalize();
    if (from.lengthSq() < 0.5) continue;
    basis.fromBufferAttribute(normal, i);
    function apply(arr) {
      const to = v1.fromArray(arr, i * 3).normalize();
      if (to.lengthSq() < 0.5) return end.set(0, 0, 0);
      rot.setFromUnitVectors(from, to);
      return end.copy(basis).applyQuaternion(rot).sub(basis);
    }
    const closed = apply(shut);
    closed.toArray(target[blink].array, 3 * i);
    v2.copy(closed);
    apply(mid)
      .addScaledVector(v2, -0.5)
      .toArray(target[arc].array, 3 * i);
  }
}
