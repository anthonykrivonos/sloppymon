// These two expedition exhibits are static, but they are the same people as the film cast,
// not figures built from decorative balls. Pose an independent low-detail actor once, freeze
// it in the exhibit frame, and simplify it to the exhibit's share of the 4,000-triangle cap.
import * as T from 'three';
import { buildActor, usePalette, paint } from '../actors/kit.js';
import { buildPerson } from '../actors/people.js';
import { surface, SURF } from '../../render/surfaces.js';
import { cache, mesh } from './kit.js';
const cloth = surface('cloth', { size: 0.0014, thin: 0.19 });
const usual = {
  [SURF.skin]: 0.007,
  [SURF.hair]: 0.024,
  [SURF.cloth]: 0.0014,
  [SURF.eye]: 0.01,
  [SURF.leather]: 0.007,
  [SURF.metal]: 0.014,
  [SURF.paint]: 0.003,
  [SURF.plastic]: 0.004,
};
function frozen(role, limit, height) {
  // Construct a private drawing rather than instantiating a live actor: static exhibits
  // must not advance the live cast's allocation/animation phase counter.
  const stockOf = (joint, color) => {
    const name = joint.toLowerCase(),
      bare = color === '#c69570' || color === '#d9b69b';
    if (name === 'head' || bare) return paint(color, 'skin', { size: 0.007, finish: 0.39 });
    if (name === 'hair' && color !== '#e4dccc' && color !== '#fff9e7')
      return paint(color, 'hair', { size: 0.022, finish: 0.45 });
    if (name.startsWith('foot')) return paint(color, 'leather', { size: 0.006, finish: 0.43 });
    return paint(color, 'cloth', { size: 0.0014, finish: 0.33 });
  };
  const actor = buildActor(
      'person',
      role,
      (body) => buildPerson(usePalette(body, stockOf), role),
      0.35,
    ),
    joint = (n) => actor.getObjectByName(n);
  for (const s of ['L', 'R']) {
    if (role === 'fuji') {
      joint('leg' + s).rotation.x -= 1.22;
      joint('shin' + s).rotation.x += 1.33;
      joint('foot' + s).rotation.x -= 0.13;
      joint('forearm' + s).rotation.x -= 0.74;
    } else {
      joint('arm' + s).rotation.x -= s === 'L' ? 0.29 : 0.47;
      joint('forearm' + s).rotation.x -= s === 'L' ? 0.56 : 0.83;
    }
  }
  actor.updateMatrixWorld(true);
  const parts = [],
    pt = new T.Vector3(),
    nm = new T.Matrix3(),
    norm = new T.Vector3(),
    flow = new T.Vector3();
  actor.traverse((o) => {
    if (!o.isMesh || !o.visible || o.isInstancedMesh) return;
    const a = o.geometry.attributes,
      p = a.position,
      vs = [];
    nm.getNormalMatrix(o.matrixWorld);
    let head = false;
    for (let par = o; par; par = par.parent) if (par === joint('head')) head = true;
    // The sculpted orbit, lids, iris, lips and skin are distinct patches. Do not
    // weld them through one another even when the whole figure is only two thousand faces.
    const face = o.parent?.name === 'head',
      parent = Array.from({ length: face ? p.count : 0 }, (_, i) => i),
      indices = o.geometry.index?.array;
    const find = (i) => {
      while (parent[i] !== i) {
        parent[i] = parent[parent[i]];
        i = parent[i];
      }
      return i;
    };
    if (face && indices)
      for (let j = 0; j < indices.length; j += 3) {
        const i = find(indices[j]);
        parent[find(indices[j + 1])] = i;
        parent[find(indices[j + 2])] = i;
      }
    for (let i = 0; i < p.count; i++) {
      pt.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      norm.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize();
      if (a.flow) flow.fromBufferAttribute(a.flow, i).transformDirection(o.matrixWorld);
      else flow.set(0, 1, 0);
      const sf =
          a.surf && a.surf.getX(i) !== 0
            ? [a.surf.getX(i), a.surf.getY(i), a.surf.getZ(i), a.surf.getW(i)]
            : cloth.slice(),
        co = a.color ? [a.color.getX(i), a.color.getY(i), a.color.getZ(i)] : [1, 1, 1];
      const closeFace = face && p.getZ(i) > 0.05 && p.getY(i) < 0.095 && p.getY(i) > -0.15,
        tone = 0.27 * co[0] + 0.57 * co[1] + 0.16 * co[2];
      if (
        closeFace &&
        Math.abs(p.getY(i)) < 0.032 &&
        Math.abs(p.getX(i)) > 0.032 &&
        (tone < 0.065 || tone > 0.68)
      ) {
        sf[0] = SURF.eye;
        sf[1] = 0.009;
        sf[2] = 0.94;
      }
      if (
        role === 'captain' &&
        face &&
        p.getY(i) < -0.088 &&
        p.getZ(i) > 0.028 &&
        Math.abs(p.getX(i)) > 0.017
      ) {
        const t = Math.min(0.82, (-p.getY(i) - 0.088) * 14);
        for (let j = 0; j < 3; j++) co[j] = co[j] * (1 - t) + [0.4, 0.35, 0.29][j] * t;
      }
      vs.push([
        pt.toArray(),
        norm.toArray(),
        co,
        [sf[0], sf[1] || usual[sf[0]] || 0.008, sf[2], sf[3]],
        flow.toArray(),
        face ? find(i) : 0,
        closeFace,
        tone < 0.1 ? 1 : tone > 0.61 ? 2 : 0,
      ]);
    }
    parts.push({
      vs,
      head,
      ix: o.geometry.index?.array ?? Array.from({ length: p.count }, (_, j) => j),
    });
  });
  function compact(cell) {
    const bins = new Map(),
      vertices = [],
      index = [],
      tris = new Set();
    for (const { vs, head, ix } of parts) {
      const remap = [];
      for (const [pos, no, col, su, fl, part, closeFace, tone] of vs) {
        const feature = su[0] === SURF.eye ? 0.18 : closeFace ? 0.39 : head ? 0.76 : 1,
          step = cell * feature;
        const key = [
          su[0],
          part,
          closeFace ? tone : 0,
          ...pos.map((x) => Math.round(x / step)),
        ].join(':');
        let k = bins.get(key);
        if (k === undefined) {
          k = vertices.length;
          bins.set(key, k);
          vertices.push([0, [0, 0, 0], [0, 0, 0], [0, 0, 0], su, [0, 0, 0]]);
        }
        const v = vertices[k];
        v[0]++;
        for (let j = 0; j < 3; j++) {
          v[1][j] += pos[j];
          v[2][j] += no[j];
          v[3][j] += col[j];
          v[5][j] += fl[j];
        }
        remap.push(k);
      }
      for (let j = 0; j < ix.length; j += 3) {
        const a = remap[ix[j]],
          b = remap[ix[j + 1]],
          c = remap[ix[j + 2]];
        if (a === b || b === c || a === c) continue;
        const key = [a, b, c].sort((u, v) => u - v).join(',');
        if (tris.has(key)) continue;
        tris.add(key);
        index.push(a, b, c);
      }
    }
    return { vertices, index };
  }
  let cell = 0.018,
    out = compact(cell);
  while (out.index.length > limit * 3) {
    if (cell > 1) throw new Error(`Static figure ${role} exceeds its display budget`);
    cell *= 1.16;
    out = compact(cell);
  }
  const P = [],
    N = [],
    C = [],
    F = [],
    D = [],
    inds = [],
    map = new Map();
  for (const i of out.index) {
    if (!map.has(i)) {
      const [n, pos, no, col, su, fl] = out.vertices[i];
      map.set(i, P.length / 3);
      P.push(...pos.map((x) => x / n));
      N.push(...norm.fromArray(no).normalize().toArray());
      C.push(...col.map((x) => x / n));
      F.push(...su);
      D.push(...flow.fromArray(fl).normalize().toArray());
    }
    inds.push(map.get(i));
  }
  const g = new T.BufferGeometry();
  for (const [k, buf, n] of [
    ['position', P, 3],
    ['normal', N, 3],
    ['color', C, 3],
    ['surf', F, 4],
    ['flow', D, 3],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(buf, n));
  g.setIndex(inds);
  g.computeBoundingBox();
  const b = g.boundingBox,
    s = height / (b.max.y - b.min.y);
  g.translate(0, -b.min.y, 0);
  g.scale(s, s, s);
  return g;
}
export function fieldFigure(g, role, x, z, h, budget) {
  const geo = cache(`exhibit-cast:${role}:${budget}:${h}`, () => frozen(role, budget, h));
  return mesh(g, geo, '#ffffff', x, 0, z);
}
