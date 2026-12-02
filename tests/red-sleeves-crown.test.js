import { expect, test } from 'bun:test';
import { Matrix4, Vector3 } from 'three';
import { animateActor, gaitFor, makePerson } from '../src/art/actors.js';
import { redClothPose } from '../src/art/actors/hero/cloth-load.js';
import { sackPanel, sackLoad } from '../src/art/actors/hero/rucksack.js';

test('the unsupported roof hangs below its two shoulders; the fitted back stays up and the zip does not fold through itself', () => {
  const loose = sackPanel(0.60, 1), prop = sackPanel(0.25, 1), back = sackPanel(0.60, 1, 0.85);
  expect(back[1] - loose[1]).toBeGreaterThan(0.025);
  expect(prop[1] - loose[1]).toBeGreaterThan(0.027);
  expect(loose[2] - prop[2]).toBeGreaterThan(0.022);
  const settled = sackLoad(...loose);
  expect(settled[1]).toBeLessThan(-0.003);
  expect(settled[2]).toBeGreaterThan(0.002);
  expect(sackLoad(...sackPanel(0.5, 0.36))[2]).toBeLessThan(0); // heavier cargo moves outward
  expect(Math.hypot(...sackLoad(...back))).toBe(0);
  for (const u of [0.05, 0.25, 0.45, 0.60, 0.75, 0.95]) {
    for (const v of [0.56, 0.75, 0.83, 0.92, 1]) {
      for (const weight of [0, 1]) {
        let prev = -Infinity;
        for (let i = 0; i <= 20; i++) {
          const p = sackPanel(u, v, i / 20), z = p[2] + weight * sackLoad(...p)[2];
          expect(z).toBeGreaterThan(prev);
          prev = z;
        }
      }
    }
  }
});

test('the broad fold crosses the cloth diagonally: high on the back and low on the outside, not a ring around the sleeve', () => {
  for (const detail of [1, 0.35]) {
    const red = makePerson('red', { detail });
    for (const side of ['L', 'R']) {
      const p = red.getObjectByName('arm' + side + ' paint').geometry.attributes.position,
        stride = p.count / 20;
      const extent = (row, turn) => {
        const j = turn * (stride - 1), k = row * stride + Math.floor(j), t = j % 1,
          x = p.getX(k) * (1 - t) + p.getX(k + 1) * t,
          z = p.getZ(k) * (1 - t) + p.getZ(k + 1) * t;
        return x * Math.sin(turn * 2 * Math.PI) + z * Math.cos(turn * 2 * Math.PI);
      };
      const out = side === 'R' ? 0.25 : 0.75;
      expect(extent(6, out) - extent(8, out)).toBeGreaterThan(0.016);
      expect(extent(10, 0.5) - extent(12, 0.5)).toBeGreaterThan(0.016);
      expect(extent(10, 0.5) - extent(8, 0.5)).toBeGreaterThan(0.007);
    }
  }
});

test('at the same shoulder swing, the solved elbow lifts its front turn-up and draws out the rear; neither armhole nor opposite sleeve moves', () => {
  for (const detail of [1, 0.35]) {
    const a = makePerson('red', { detail }), get = (s) => a.getObjectByName(s),
      left = get('armL paint'), right = get('armR paint'), hinge = get('forearmL'),
      pose = redClothPose(get('torso paint'), left, right), cloth = left.geometry,
      target = cloth.morphAttributes.position[left.morphTargetDictionary.redCuffBias];
    const weight = (mesh) => mesh.morphTargetInfluences[mesh.morphTargetDictionary.redCuffBias];
    hinge.rotation.x = -0.15;
    pose(0, 0.12, 0.12, 0, 0, 0.6);
    const open = weight(left), other = weight(right);
    hinge.rotation.x = -1.5;
    pose(0, 0.12, 0.12, 0, 0, 0.6);
    const shift = weight(left) - open;
    expect(shift).toBeGreaterThan(0.7);
    expect(weight(right)).toBe(other);
    // Bottom-up cut: row 2 is the solid edge of the doubled hem; angle 0 points forwards.
    const stride = target.count / 20, front = 2 * stride, rear = front + (stride - 1) / 2;
    expect(shift * target.getY(front)).toBeGreaterThan(0.018);
    expect(shift * target.getY(rear)).toBeLessThan(-0.018);
    expect(cloth.morphAttributes.position.length).toBe(1);
    for (let i = 14 * stride; i < target.count; i++)
      expect(Math.hypot(target.getX(i), target.getY(i), target.getZ(i))).toBe(0);
  }
});

// Horizontal section through the real forearm triangles, including each quad's diagonal.
// A point strictly inside the skin polygon would leave a patch of naked elbow through the cloth.
function elbowSection(g) {
  const p = g.attributes.position, kind = g.attributes.surf;
  let stride = 1, end = 1;
  while (p.getY(stride) === p.getY(0)) stride++;
  while (end < p.count && kind.getX(end) === kind.getX(0)) end++;
  expect(end % stride).toBe(0);
  return ({ x, y, z }) => {
    if (y <= p.getY(0) || y >= p.getY(end - 1)) return false;
    let base = 0;
    while (p.getY(base + stride) < y) base += stride;
    const t = (y - p.getY(base)) / (p.getY(base + stride) - p.getY(base));
    const point = (a, b, get) => get.call(p, a) * (1 - t) + get.call(p, b) * t;
    let inside = false;
    const cross = (a, b, c, d) => {
      const za = point(a, b, p.getZ), zb = point(c, d, p.getZ);
      if ((za > z) === (zb > z)) return;
      const xa = point(a, b, p.getX), xb = point(c, d, p.getX);
      if (x < xa + (xb - xa) * (z - za) / (zb - za)) inside = !inside;
    };
    for (let i = 0; i + 1 < stride; i++) {
      const a = base + i, b = a + 1, c = a + stride, d = c + 1;
      cross(a, c, a, d); cross(a, d, b, d);
    }
    return inside;
  };
}

test('both sewn outer cuffs clear the animated bare elbows from stand to sprint, including the interiors of their triangles', () => {
  for (const detail of [1, 0.35]) {
    const a = makePerson('red', { detail });
    for (const side of ['L', 'R']) {
      const cloth = a.getObjectByName('arm' + side + ' paint'), fore = a.getObjectByName('forearm' + side),
        inside = elbowSection(a.getObjectByName('forearm' + side + ' paint').geometry),
        p = cloth.geometry.attributes.position, m = cloth.geometry.morphAttributes.position[0],
        row = p.count / 20, pose = new Matrix4(), move = new Vector3(), sample = new Vector3(),
        pts = Array.from({ length: p.count }, () => new Vector3());
      for (const speed of [0, 1.5, 3, 4.4, 6]) {
        const gait = gaitFor(a, speed);
        for (let tick = 0; tick < 32; tick += 2) {
          animateActor(a, 2 * speed + (tick + 1) / 60, gait);
          fore.updateMatrix(); pose.copy(fore.matrix).invert();
          for (let k = 2 * row; k < 14 * row; k++)
            pts[k].fromBufferAttribute(p, k).addScaledVector(move.fromBufferAttribute(m, k), cloth.morphTargetInfluences[0]).applyMatrix4(pose);
          let breaches = 0;
          for (let j = 2; j < 13; j++) for (let i = 0; i < row - 1; i++) {
            const k = j * row + i, A = pts[k], B = pts[k + 1], C = pts[k + row], D = pts[k + row + 1];
            breaches += inside(A) + inside(sample.copy(A).lerp(D, 0.5));
            breaches += inside(sample.copy(A).add(B).add(D).multiplyScalar(1 / 3));
            breaches += inside(sample.copy(A).add(C).add(D).multiplyScalar(1 / 3));
          }
          expect(breaches).toBe(0);
        }
      }
    }
  }
});
