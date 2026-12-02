// Small, original styling pieces in the existing generic head joint's coordinates. These
// do not rebuild a face or touch a protected story character. Everything here fuses to one
// inexpensive mesh; no per-frame work, lights, alpha sorting or personal textures.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { actorMaterial, surface } from '../render/surfaces.js';
const cache = new Map(),
  V = (...x) => new T.Vector3(...x),
  Y = V(0, 1, 0);
const year = new Set(['elder', 'gentleman', 'supernerd', 'scientist', 'curator']);
const cap = new Set([
  'bugcatcher',
  'camper',
  'youngster',
  'hiker',
  'rocket',
  'fisher',
  'jenny',
  'guard',
  'sailor',
  'engineer',
  'gardener',
  'warden',
]);
const tones = ['#bc8d8d', '#b4aa80', '#839a9b', '#9b8170', '#8d8096', '#c8a994', '#b19b79'];
const fibers = {
  nurse: '#bb8493',
  jenny: '#427676',
  elder: '#a49c8c',
  gentleman: '#95897a',
  channeler: '#81756c',
  householder: '#86685c',
  lass: '#785145',
  beauty: '#966b52',
};
export function groomPiece(role, look) {
  const k = look.groom,
    id = role + ':' + k + ':' + look.accent;
  if (!cache.has(id)) {
    const list = [],
      dark = role === 'nurse' ? '#866474' : '#55585c',
      hair = fibers[role] || '#5b4840',
      accent = tones[look.accent];
    const add = (g, at, sc, c, kind = 'cloth', q = new T.Quaternion()) => {
      if (g.index) g = g.toNonIndexed();
      g.deleteAttribute('uv');
      const mat = new T.Matrix4().compose(V(...at), q, V(...sc));
      g.applyMatrix4(mat);
      const n = g.attributes.position.count,
        col = new T.Color(c),
        ink = new Float32Array(3 * n),
        s = new Float32Array(4 * n),
        flow = new Float32Array(3 * n),
        sf = surface(kind, {
          size: kind === 'hair' ? 0.012 : 0.0013,
          finish: kind === 'metal' ? 0.66 : 0.33,
        });
      for (let j = 0; j < n; j++) {
        ink.set([col.r, col.g, col.b], 3 * j);
        s.set(sf, 4 * j);
        flow[3 * j + 1] = -1;
      }
      g.setAttribute('color', new T.BufferAttribute(ink, 3));
      g.setAttribute('surf', new T.BufferAttribute(s, 4));
      g.setAttribute('flow', new T.BufferAttribute(flow, 3));
      g.setAttribute('glow', new T.BufferAttribute(new Float32Array(n), 1));
      list.push(g);
    };
    const orb = (p, sc, c, kind = 'hair') => add(new T.SphereGeometry(1, 10, 7), p, sc, c, kind);
    const link = (a, b, r, c, kind = 'metal') => {
      const ax = V(...a),
        bx = V(...b),
        d = bx.clone().sub(ax),
        q = new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
      add(
        new T.CylinderGeometry(r, r, d.length(), 6),
        ax.lerp(bx, 0.5).toArray(),
        [1, 1, 1],
        c,
        kind,
        q,
      );
    };
    const side = look.accent % 2 ? 1 : -1;
    if (k === 0 && !year.has(role) && role !== 'jenny') {
      for (const sign of [-1, 1]) {
        add(
          new T.TorusGeometry(1, 0.085, 5, 22),
          [sign * 0.034, 0.002, 0.101],
          [0.025, 0.019, 0.024],
          dark,
          'metal',
        );
        link([sign * 0.058, 0.004, 0.095], [sign * 0.092, 0.011, 0.004], 0.0018, dark);
      }
      link([-0.009, 0.006, 0.101], [0.009, 0.006, 0.101], 0.0017, dark);
    } else if (role === 'nurse') {
      // Same cap and loops; binding a loop high, low, or doubling the bow changes its
      // outline at counter distance. A ribbon, not a new medical insignia.
      const x = side * 0.102,
        y = -0.015 + (k % 3) * 0.011;
      for (const sign of [-1, 1])
        orb(
          [x + sign * 0.02, y, -0.01],
          [0.028, 0.014, 0.012],
          k % 2 ? accent : '#dfc9be',
          'cloth',
        );
      orb([x, y, -0.002], [0.012, 0.014, 0.013], dark, 'cloth');
      if (k >= 3)
        link([x, y - 0.003, -0.01], [x + side * 0.008, y - 0.036, -0.008], 0.006, accent, 'cloth');
    } else if (cap.has(role)) {
      // Keep the net/cap/nurse/bowler primary silhouette: use the brim and band, not a
      // bright replacement hat. Shape and side vary as well as the fabric.
      const x = side * 0.084,
        y = 0.049 + 0.004 * (k % 3);
      link([x, y, 0.056], [x + side * 0.011, y + 0.021, 0.037], 0.005, accent, 'cloth');
      if (k % 2) orb([x + side * 0.008, y + 0.017, 0.043], [0.008, 0.009, 0.006], dark, 'metal');
      if (k >= 4)
        link([side * 0.06, 0.041, 0.08], [side * 0.082, 0.047, 0.056], 0.004, accent, 'cloth');
    } else {
      // Plait, nape knot, or side-sweep; keep existing sockets, face and lash geometry.
      if (k === 2 || k === 3 || k === 5) {
        const s = k === 3 ? 0 : side,
          x = 0.075 * s;
        orb([x, -0.018, -0.081], [k === 5 ? 0.042 : 0.031, 0.036, 0.039], hair);
        orb([x, -0.041, -0.091], [0.027, 0.013, 0.026], accent, 'cloth');
        if (k !== 5) {
          orb([x + s * 0.009, -0.064, -0.093], [0.029, 0.032, 0.026], hair);
          orb([x + s * 0.014, -0.102, -0.078], [0.021, 0.029, 0.021], hair);
        }
      } else {
        const x = side * 0.078;
        orb([x, 0.029, 0.029], [0.022, 0.049, 0.039], hair);
        link([x, 0.023, 0.052], [x + side * 0.006, 0.04, 0.041], 0.0038, accent, 'cloth');
      }
    }
    const g = mergeGeometries(list, false);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    cache.set(id, g);
  }
  const out = new T.Mesh(cache.get(id), actorMaterial());
  out.name = 'cast: everyday grooming';
  out.castShadow = false;
  out.receiveShadow = true;
  return out;
}
