// Cut and pose data only for Red's sewn clothing. There is no extra draw or per-frame vertex loop.
import { BufferGeometry, BufferAttribute, Vector3, Quaternion } from 'three';
const sat = (x) => Math.max(0, Math.min(1, x));
const smooth = (t) => ((t = sat(t)), t * t * (3 - 2 * t));

// Pattern coordinates match the left/right front and back halves at the shoulder seam.
export function strapU(front, v, u) {
  const down = smooth((0.88 - v) / 0.64),
    centre = 0.48 + 0.35 * down,
    half = 0.137 - 0.069 * down,
    x = centre + (2 * u - 1) * half;
  return front ? x : x + (0.3 + 0.7 * x - x) * smooth((v - 0.67) / 0.32);
}
export function patternShape(g, name, displacement) {
  const p = g.attributes.position,
    a = new Float32Array(p.count * 3);
  let active = false;
  for (let i = 0; i < p.count; i++) {
    const v = displacement(p.getX(i), p.getY(i), p.getZ(i), i);
    a.set(v, i * 3);
    if (v[0] || v[1] || v[2]) active = true;
  }
  if (active) {
    const t = new BufferAttribute(a, 3);
    t.name = name;
    g.morphTargetsRelative = true;
    (g.morphAttributes.position ||= []).push(t);
  }
  return g;
}
// The waist pulls at the side on the forward hip. Centre-back is pinned against the bag;
// the facing, outer, stitching and zipper foot all take exactly the same displacement.
export function biasHem(geo) {
  return patternShape(geo, 'redHemBias', (x, y, z) => {
    const loose = smooth((0.803 - y) / 0.119),
      side = Math.max(-1, Math.min(1, x / 0.165)),
      space = 0.16 + 0.84 * smooth((Math.abs(x) - 0.066) / 0.082),
      w = loose * space;
    return [0.0032 * w, 0.014 * side * w, 0.008 * side * w * sat((Math.abs(z) + 0.02) / 0.11)];
  });
}
// The joint baker carries positional shapes through its tapered frame. Measure the change of
// surface orientation *in that finished frame* once. Rotate the authored textile normals by
// the same change so the light travels over a buckling cuff, rather than staying painted on it.
function clothBinding(mesh, key) {
  if (!mesh) return null;
  const g = mesh.geometry,
    i = mesh.morphTargetDictionary[key];
  if (!g.morphAttributes.normal) {
    const p = g.attributes.position,
      n = g.attributes.normal,
      temp = new BufferGeometry();
    temp.setIndex(g.index);
    temp.setAttribute('position', p);
    temp.computeVertexNormals();
    const base = temp.attributes.normal.clone(),
      p1 = p.clone(),
      a = new Vector3(),
      b = new Vector3(),
      normal = new Vector3(),
      bent = new Vector3(),
      rot = new Quaternion();
    temp.setAttribute('position', p1);
    g.morphAttributes.normal = g.morphAttributes.position.map((shape) => {
      for (let k = 0; k < p.count; k++) {
        a.fromBufferAttribute(p, k).add(b.fromBufferAttribute(shape, k));
        p1.setXYZ(k, a.x, a.y, a.z);
      }
      temp.computeVertexNormals();
      const moved = temp.attributes.normal,
        out = new BufferAttribute(new Float32Array(p.count * 3), 3);
      for (let k = 0; k < p.count; k++) {
        a.fromBufferAttribute(base, k);
        b.fromBufferAttribute(moved, k);
        if (a.lengthSq() < 0.99 || b.lengthSq() < 0.99 || a.distanceToSquared(b) < 1e-11) continue;
        normal.fromBufferAttribute(n, k);
        rot.setFromUnitVectors(a, b);
        bent.copy(normal).applyQuaternion(rot).sub(normal);
        out.setXYZ(k, bent.x, bent.y, bent.z);
      }
      out.name = shape.name;
      return out;
    });
  }
  return { weights: mesh.morphTargetInfluences, i };
}
export function redClothPose(hem, left, right) {
  if (!hem || !left || !right) return null;
  const a = clothBinding(hem, 'redHemBias'),
    load = clothBinding(hem, 'redPackLoad'),
    b = clothBinding(left, 'redCuffBias'),
    c = clothBinding(right, 'redCuffBias'),
    elbowL = left.parent.getObjectByName('forearmL'), elbowR = right.parent.getObjectByName('forearmR'),
    limit = (v) => Math.max(-1, Math.min(1, v)),
    // Sample the solved sleeve-to-forearm hinge, not just the upper arm or a gait clock.
    // The pattern's neutral is a partly bent elbow; straightening lets its turn-up out.
    cuff = (swing, hinge) => limit(0.74 * swing + 0.68 * (-hinge.rotation.x - 1.02));
  return (twist, flexL, flexR, stride, cycle, stance) => {
    a.weights[a.i] = limit(twist / 0.205);
    // Pressure peaks shortly into each support phase, not at a free-running clock rate.
    load.weights[load.i] =
      Math.min(1, stride) * (0.5 + 0.5 * Math.cos(4 * Math.PI * (cycle - 0.23 * stance))) ** 1.45;
    b.weights[b.i] = cuff(flexL, elbowL);
    c.weights[c.i] = cuff(flexR, elbowR);
  };
}
