// Red's mandible and perioral soft tissue. Coordinates below are in the fitted face's radii,
// not in screen space. Nothing moves in the binding pose and nothing drives his eyes or head.
import { BufferAttribute, Mesh, Quaternion, Vector3 } from 'three';
import { SURF } from '../../../render/surfaces.js';
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
const bell = (x, y) => Math.exp(-(x * x + y * y));
// A single fixed condylar axis, with an anterior glide. The chin descends more than it retreats;
// the inner lower arcade and the outer mandible have the SAME hinge, including in profile.
export function jawTravel(y, z, r) {
  const a = 0.239,
    Y = (y + 0.166) * r[1],
    Z = (z + 0.128) * r[2];
  return [
    (Math.cos(a) - 1) * Y - Math.sin(a) * Z - r[1] * 0.0055,
    Math.sin(a) * Y + (Math.cos(a) - 1) * Z + r[2] * 0.062,
  ];
}
// This is secondary articulation, not a second clock. The existing actor supplies the jaw and
// exact time since entering talk. Positive = pursed/rounded, negative = spread. Anticipation can
// differ on two syllables with the same jaw opening; at bilabial contact the extra shape is zero.
const consonants = [
  [0, 0],
  [0.075, 0.32],
  [0.15, 0.18],
  [0.245, -0.71],
  [0.36, -0.38],
  [0.43, 0.34],
  [0.54, 0.92],
  [0.685, 0.74],
  [0.79, -0.41],
  [0.94, -0.07],
  [1.06, 0],
  [1.23, -0.21],
  [1.32, -0.8],
  [1.41, 0.42],
  [1.51, 0.82],
  [1.615, 0.16],
  [1.73, -0.53],
  [1.84, -0.23],
  [1.975, 0.56],
  [2.11, 0],
  [2.46, 0],
];
export class RedSpeechMesh extends Mesh {
  poseRedSpeech(key, seconds, jaw) {
    const d = this.morphTargetDictionary,
      w = this.morphTargetInfluences;
    if (!d || d.vowel === undefined) return;
    if (key !== 'talk' || !jaw) {
      w[d.vowel] = 0;
      return;
    }
    const t = seconds % 2.46;
    let i = 1;
    while (i < consonants.length - 1 && t > consonants[i][0]) i++;
    const [a, x] = consonants[i - 1],
      [b, y] = consonants[i];
    w[d.vowel] = (x + (y - x) * smooth((t - a) / (b - a))) * smooth(jaw / 0.38);
  }
}
export function articulateFace(g, r, detail) {
  const a = g.attributes,
    n = a.position.count,
    m = g.morphAttributes,
    si = m.position.findIndex((x) => x.name === 'speech'),
    s = m.position[si];
  const pos = new BufferAttribute(new Float32Array(n * 3), 3),
    nor = new BufferAttribute(new Float32Array(n * 3), 3);
  pos.name = nor.name = 'vowel';
  m.position.push(pos);
  m.normal.push(nor);
  for (let i = 0; i < n; i++) {
    if (a.surf.getX(i) !== SURF.skin) continue;
    const x = a.position.getX(i) / r[0],
      y = a.position.getY(i) / r[1],
      z = a.position.getZ(i) / r[2],
      ax = Math.abs(x),
      sx = Math.sign(x),
      front = smooth((z + 0.12) / 0.67),
      neck = smooth((y + 1.16) / 0.23);
    if (y > -0.235 || y < -1.19 || !front) continue;
    const ox = s.getX(i) / r[0],
      oy = s.getY(i) / r[1],
      oz = s.getZ(i) / r[2],
      // The two wet lips overlap in the rest mesh: their y values alone cannot distinguish
      // them. The original anatomical muscle weights distinguish the upper/lower insertions.
      mandible = Math.max(
        smooth((-oy - 0.01) / 0.105),
        smooth((-0.698 - y) / 0.115) * front * neck,
      ),
      [jy, jz] = jawTravel(y, z, r),
      cheek = front * bell((ax - 0.452) / 0.244, (y + 0.47) / 0.15),
      corner = front * bell((ax - 0.257) / 0.119, (y + 0.6) / 0.071),
      lips = front * bell(x / 0.273, (y + 0.606) / 0.079),
      upper = lips * (1 - mandible),
      lower = lips * mandible,
      chin = front * bell(x / 0.34, (y + 0.849) / 0.094),
      asym = 1 + 0.083 * sx,
      shell = smooth((z - (0.64 - 0.39 * ax * ax)) / 0.17),
      // Fibres from both rims interlace in the modiolus. It descends as one node: the
      // corners are NOT ends of two independent sliding plates. The lower lip also blankets
      // the mandibular incisors, even as the chin continues to descend beneath it.
      anchor = smooth((ax - 0.14) / 0.148) * bell((ax - 0.28) / 0.177, (y + 0.601) / 0.084) * shell,
      jaw = (1 - 0.88 * anchor) * mandible * neck * (1 - 0.34 * lips * shell) + 0.34 * anchor;
    s.setXYZ(
      i,
      r[0] * (ox * 0.29 + sx * (0.006 * corner - 0.033 * cheek) * shell * asym),
      jy * jaw +
        r[1] *
          (oy * 0.19 * (1 - jaw) +
            shell *
              (0.014 * upper + 0.014 * lower - 0.024 * cheek - 0.004 * corner + 0.005 * chin)),
      jz * jaw +
        r[2] *
          (oz * 0.3 * (1 - jaw) +
            shell * (0.011 * upper - 0.023 * cheek - 0.01 * corner + 0.029 * lower + 0.019 * chin)),
    );
    if (detail < 0.48 && ax < 0.365 && z > 0.75) {
      // The distance simplifier collapses one row near the lateral incisor. Restore the
      // submillimetre lip overlap on this mesh only; open teeth and the full-size rest face
      // are untouched. Both sides of the UV seam use the same anatomical jaw weight.
      const seal =
        r[1] *
        0.0105 *
        (mandible - 0.42) *
        bell((ax - 0.17) / 0.18, (y + 0.603) / 0.045) *
        smooth((z - 0.75) / 0.13);
      a.position.setY(i, a.position.getY(i) + seal);
      s.setY(i, s.getY(i) - seal);
    }
    // Orbicularis draws the lip rims forward and in, the buccinator tensions the cheek under
    // the zygoma. The anatomical seam receives the same displacement on both of its UV charts.
    const lipField = front * bell(x / 0.315, (y + 0.604) / 0.095);
    pos.setXYZ(
      i,
      r[0] * sx * shell * (-0.037 * corner - 0.018 * cheek - 0.006 * lipField),
      r[1] * shell * (0.013 * lower - 0.012 * upper + 0.011 * corner - 0.005 * cheek),
      r[2] * shell * (0.052 * lipField + 0.022 * corner + 0.019 * cheek - 0.006 * chin),
    );
  }
}
// Preserve the donor's smooth normals at rest and its UV seams. Turn those normals WITH the
// posed surface, including the inside cheek and the mental pad. No per-frame geometry updates.
export function speechNormals(g) {
  const { position: p, normal: n } = g.attributes,
    ix = g.index.array,
    ms = g.morphAttributes;
  const keys = new Map(),
    bins = [],
    vertex = [];
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > -0.025) continue;
    const key = [p.getX(i), p.getY(i), p.getZ(i), g.attributes.surf.getX(i)]
      .map((q, j) => (j === 3 ? q : Math.round(q * 1e7)))
      .join('/');
    if (!keys.has(key)) {
      keys.set(key, bins.length);
      bins.push([]);
    }
    const b = keys.get(key);
    bins[b].push(i);
    vertex[i] = b;
  }
  const v = [new Vector3(), new Vector3(), new Vector3()],
    e = new Vector3(),
    f = new Vector3(),
    d = new Vector3(),
    aa = new Vector3(),
    bb = new Vector3(),
    old = new Vector3(),
    turn = new Quaternion();
  function area(shape) {
    const sum = new Float32Array(bins.length * 3);
    for (let j = 0; j < ix.length; j += 3) {
      if (
        vertex[ix[j]] === undefined &&
        vertex[ix[j + 1]] === undefined &&
        vertex[ix[j + 2]] === undefined
      )
        continue;
      for (let h = 0; h < 3; h++) {
        const i = ix[j + h];
        v[h].fromBufferAttribute(p, i);
        if (shape) v[h].add(d.fromBufferAttribute(shape, i));
      }
      e.subVectors(v[1], v[0]).cross(f.subVectors(v[2], v[0]));
      for (let h = 0; h < 3; h++) {
        const b = vertex[ix[j + h]];
        if (b === undefined) continue;
        const k = b * 3;
        sum[k] += e.x;
        sum[k + 1] += e.y;
        sum[k + 2] += e.z;
      }
    }
    return sum;
  }
  const base = area(null);
  for (const name of ['speech', 'vowel']) {
    const j = ms.position.findIndex((v) => v.name === name),
      target = ms.normal[j];
    const end = area(ms.position[j]);
    for (let b = 0; b < bins.length; b++) {
      aa.fromArray(base, b * 3).normalize();
      bb.fromArray(end, b * 3).normalize();
      if (aa.lengthSq() < 0.5 || bb.lengthSq() < 0.5 || aa.dot(bb) > 0.9999999) continue;
      turn.setFromUnitVectors(aa, bb);
      for (const i of bins[b]) {
        old.fromBufferAttribute(n, i);
        d.copy(old)
          .applyQuaternion(turn)
          .sub(old)
          .toArray(target.array, i * 3);
      }
    }
  }
}
