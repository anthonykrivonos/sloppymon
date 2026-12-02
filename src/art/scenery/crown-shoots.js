// Broadleaf sprays occupy the real branch frame, never the camera frame. Both LODs keep
// the same rooted shoot, size, tilt and botanical print. Only its bend is simplified.
import * as T from 'three';
import { between, unit } from './foliage.js';
import { barkUV, sprigFootprint } from '../../render/canopy-atlas.js';
const charts = new WeakMap();
export function crownSprays(S, kind, joint, tip, heading, reach, random, paint, tone, far) {
  let chart = charts.get(S);
  if (!chart) charts.set(S, (chart = []));
  const row = kind === 'birch' ? 1 : kind === 'forest' ? 2 : 0;
  S.use('leaf', { size: row === 1 ? 0.07 : 0.105, finish: 0.43, thin: 0.84 });
  for (let i = 0; i < 3; i++) {
    const o = between(joint, tip, [0.07, 0.49, 0.9][i]),
      a = heading + [-1.02, 1.09, 0.09][i] + (random() - 0.5) * 1.14,
      dx = Math.cos(a),
      dz = Math.sin(a),
      l = reach * (0.91 + random() * 0.46),
      w = l * (0.34 + random() * 0.12),
      young = Math.min(1, Math.max(0, (o[1] - 2.5) / 3.6)),
      rise = (random() - 0.42) * 0.87 + 0.14 + 0.47 * young + (i === 2 ? 0.14 : 0),
      sag = 0.14 + 0.31 * random() + (1 - young) * 0.12,
      roll = (random() - 0.5) * 1.99,
      turn = (random() - 0.5) * 0.78,
      col = Math.floor(random() * 4),
      shade = tone + (random() - 0.42) * 0.35 + (i === 2 ? 0.06 : 0),
      hull = sprigFootprint(row, col);
    function point(u, t) {
      const b = rise - 2 * sag * t,
        axis = unit([dx, b, dz]),
        base = unit([-dx * b, 1, -dz * b]),
        ang = roll + turn * (t - 0.5),
        co = Math.cos(ang),
        si = Math.sin(ang),
        side = [-dz * co + base[0] * si, base[1] * si, dx * co + base[2] * si],
        n = unit([base[0] * co + dz * si, base[1] * co, base[2] * co - dx * si]),
        fold = w * (0.08 * Math.sin(Math.PI * t) - 0.13 * u * u),
        p = [o[0] + dx * l * t, o[1] + l * (rise * t - sag * t * t), o[2] + dz * l * t],
        xyz = p.map((v, k) => v + w * u * side[k] + fold * n[k]),
        normal = unit(n.map((v, k) => v + 0.25 * u * side[k])),
        idx = S.point(xyz, normal, paint(shade + 0.17 * t + 0.025 * u), axis);
      // Stay inside the botanical tile even at grazing angles. Gutter texels are empty.
      chart[idx] = [(col + 0.5 + u * 0.493) / 4, (row + 0.007 + 0.986 * t) / 4];
      return idx;
    }
    if (far) {
      const [l, r] = hull[1];
      const a = point(-l, 0),
        b = point(r, 0),
        c = point(r, 1),
        d = point(-l, 1);
      S.quad(a, b, c, d);
    } else {
      let last;
      for (const [i, t] of [0, 0.47, 1].entries()) {
        const r = [point(-hull[i][0], t), point(0, t), point(hull[i][1], t)];
        if (last) {
          S.quad(last[0], last[1], r[1], r[0]);
          S.quad(last[1], last[2], r[2], r[1]);
        }
        last = r;
      }
    }
  }
}
// Far forks keep a three-dimensional taper in two faces, not a line tied to the view.
export function slenderFork(S, p, j, q, r, bark) {
  S.use('bark', { size: 0.022 });
  const d = unit(q.map((v, k) => v - p[k])),
    s = unit([-d[2], 0, d[0]]),
    v = [d[1] * s[2], d[2] * s[0] - d[0] * s[2], -d[1] * s[0]];
  const put = (pos, dir, val) => S.point(pos, dir, bark(val), d),
    a = put(p, v, 0.42),
    b = put(q, v, 0.51),
    l = put(
      j.map((x, k) => x + r * s[k]),
      s,
      0.48,
    ),
    h = put(
      j.map((x, k) => x - r * s[k]),
      s.map((x) => -x),
      0.38,
    );
  S.tri(a, l, h);
  S.tri(l, b, h);
}
export function crownGeometry(S) {
  const g = S.geometry(),
    chart = charts.get(S);
  if (!chart) return g;
  const uv = new Float32Array(g.attributes.position.count * 2).fill(barkUV);
  chart.forEach((p, i) => uv.set(p, i * 2));
  const a = new T.BufferAttribute(uv, 2);
  g.setAttribute('uv', a);
  g.setAttribute('crownUv', a);
  return g;
}
