// The builder of a battle hall. A fight indoors is fought in a hall of its own, which the battle
// view bakes into one lit mesh (made() in src/setpieces.js): one paint, nothing see-through,
// nothing that glows or moves. A Hall takes the drawing calls of a Room and turns them into that:
//   matte, gloss   the one paint
//   glow           the brightest paint the lamps allow, evened out so that it reads as lit
//   glass          left out (a pane cannot be seen through here)
//   shade, halo    worked into the colours of the floor and of the far wall
// A soft shadow or a pool of light cannot be laid over the picture in a baked mesh. So the floor
// and the far wall are cut finer where one falls and take it into their own vertex colours.
import * as T from 'three';
import { Room, lit, tone } from './kit.js';
import { lamps, FLOOR } from './shell.js';

/** The lamps of the battle view: `lightHall` in src/render/light.js. Change them together. */
export const LAMPS = lamps('hall', {
  sky: ['#e1edf0', 1.68],
  ground: ['#9ba990', 1.68],
  key: ['#fff1d7', 2.05],
  from: [-4.7, 7, 6],
  hue: true,
});
/**
 * The battle view sets the hall down 0.058 m below its stage, as it did the old court, whose
 * inlays rose that far. The floor of a hall is built at FLOOR, like a room's, and lifted by this
 * much, so that its top is the ground the fighters stand on.
 */
export const LIFT = 0.058 - FLOOR;

/**
 * The air of the battle view: a fog towards grey-green, thicker with distance, made for the
 * open country. Indoors it would dull the far wall and turn cool colours muddy, so the paint of
 * a hall is corrected for most of it, as seen from the usual place of the camera.
 */
const AIR = { col: tone('#b7baa8'), density: 0.026, eye: [-0.8, 1.56, 5.75], undo: 0.8 };
const E_UP = LAMPS.on([0, 1, 0]),
  E_SOUTH = LAMPS.on([0, 0, 1]),
  TINT = [0.07, 0.045, 0.05],
  STILL = { color: { setScalar() {} }, opacity: 1 },
  PLAIN = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
  // drawn just before the painted copy of the same shapes, which it lies on
  GLOW = new T.MeshBasicMaterial({
    vertexColors: true,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  }),
  smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)),
  _v = new T.Vector3();

// What the lamps give a surface that faces nx, ny, nz. Flat floors and walls are most of a hall.
const lights = new Map();
function lightOn(nx, ny, nz) {
  if (ny > 0.999) return E_UP;
  if (nz > 0.999) return E_SOUTH;
  const key = Math.round(nx * 40) * 6561 + Math.round(ny * 40) * 81 + Math.round(nz * 40);
  let E = lights.get(key);
  if (!E) lights.set(key, (E = LAMPS.on([nx, ny, nz])));
  return E;
}
// How strongly a mark tells at the point u, v of its board: 0 outside, 1 at its heart.
function weight(m, pu, pv) {
  const du = pu - m.u,
    dv = pv - m.v,
    lu = du * m.cos - dv * m.sin,
    lv = du * m.sin + dv * m.cos;
  if (m.shape === 'box') {
    const qu = Math.abs(lu) - (m.hu - m.r),
      qv = Math.abs(lv) - (m.hv - m.r),
      sd = Math.hypot(Math.max(qu, 0), Math.max(qv, 0)) + Math.min(Math.max(qu, qv), 0) - m.r;
    return sd <= 0 ? 1 : smooth(1 - sd / m.fade);
  }
  const rho = Math.hypot(lu / m.hu, lv / m.hv);
  if (m.shape === 'blot') return smooth(1.55 - rho);
  // a halo: full at its heart, 0.42 at half its radius, nothing at its rim, and no creases
  return rho >= 1 ? 0 : (1 - rho * rho) ** 3;
}
// Finds out whether a point of a board lies under another piece of it. Much of a floor is
// inlay upon inlay; what is covered need not be cut finer.
function cover(l, [iu, iv, iw]) {
  const P = l.p,
    I = l.i,
    cell = 0.6,
    grid = new Map(),
    key = (i, j) => i * 4096 + j;
  for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3,
      b = I[k + 1] * 3,
      c = I[k + 2] * 3,
      i0 = Math.floor(Math.min(P[a + iu], P[b + iu], P[c + iu]) / cell),
      i1 = Math.floor(Math.max(P[a + iu], P[b + iu], P[c + iu]) / cell),
      j0 = Math.floor(Math.min(P[a + iv], P[b + iv], P[c + iv]) / cell),
      j1 = Math.floor(Math.max(P[a + iv], P[b + iv], P[c + iv]) / cell);
    // a sheet that spans the hall covers nothing that matters: it is the ground itself
    if ((i1 - i0 + 1) * (j1 - j0 + 1) > 400) continue;
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const id = key(i, j);
        let list = grid.get(id);
        if (!list) grid.set(id, (list = []));
        list.push(k);
      }
  }
  return (u, v, w) => {
    const list = grid.get(key(Math.floor(u / cell), Math.floor(v / cell)));
    if (!list) return false;
    for (const k of list) {
      const a = I[k] * 3,
        b = I[k + 1] * 3,
        c = I[k + 2] * 3;
      if (Math.min(P[a + iw], P[b + iw], P[c + iw]) <= w + 0.0003) continue;
      const d1 =
          (u - P[b + iu]) * (P[a + iv] - P[b + iv]) - (P[a + iu] - P[b + iu]) * (v - P[b + iv]),
        d2 = (u - P[c + iu]) * (P[b + iv] - P[c + iv]) - (P[b + iu] - P[c + iu]) * (v - P[c + iv]),
        d3 = (u - P[a + iu]) * (P[c + iv] - P[a + iv]) - (P[c + iu] - P[a + iu]) * (v - P[a + iv]);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
    }
    return false;
  };
}
// Cuts the triangles of a board finer wherever a mark falls on them, and gives every corner the
// shade and the light of the marks around it. axes: [u, v, w] as indices into x, y, z.
function refine(l, marks, [iu, iv, iw], E, normal) {
  const lit = iw === 1; // the floor
  const out = { p: [], n: [], c: [] },
    P = l.p,
    C = l.c,
    kTint = TINT.map((v, i) => v / E[i]),
    under = cover(l, [iu, iv, iw]),
    // A triangle is taken for hidden when points all over it are: its corners (a little
    // inside), and a lattice across it that is as fine as the marks on it are small.
    hidden = (a, b, c, edge, size) => {
      const cu = (a.p[iu] + b.p[iu] + c.p[iu]) / 3,
        cv = (a.p[iv] + b.p[iv] + c.p[iv]) / 3,
        w = Math.max(a.p[iw], b.p[iw], c.p[iw]);
      if (!under(cu, cv, w)) return false;
      for (const q of [a, b, c])
        if (!under(q.p[iu] * 0.86 + cu * 0.14, q.p[iv] * 0.86 + cv * 0.14, w)) return false;
      const n = Math.min(7, Math.ceil(edge / (size * 0.6)));
      for (let i = 0; i < n; i++)
        for (let j = 0; i + j < n; j++) {
          const s = (i + 1 / 3) / n,
            t = (j + 1 / 3) / n;
          if (
            !under(
              a.p[iu] + (b.p[iu] - a.p[iu]) * s + (c.p[iu] - a.p[iu]) * t,
              a.p[iv] + (b.p[iv] - a.p[iv]) * s + (c.p[iv] - a.p[iv]) * t,
              w,
            )
          )
            return false;
        }
      return true;
    };
  let budget = 24000;
  const corner = (k) => ({
      p: [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]],
      c: [C[k * 3], C[k * 3 + 1], C[k * 3 + 2]],
    }),
    mid = (a, b) => ({
      p: [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2, (a.p[2] + b.p[2]) / 2],
      c: [(a.c[0] + b.c[0]) / 2, (a.c[1] + b.c[1]) / 2, (a.c[2] + b.c[2]) / 2],
    }),
    emit = (tri, live) => {
      for (const q of tri) {
        let [r, g, b] = q.c;
        // shadows first, then light, as the layers of a room are drawn
        for (const m of live)
          if (m.a) {
            const w = m.a * weight(m, q.p[iu], q.p[iv]);
            r = r * (1 - w) + kTint[0] * w;
            g = g * (1 - w) + kTint[1] * w;
            b = b * (1 - w) + kTint[2] * w;
          }
        for (const m of live)
          if (m.gain) {
            const w = weight(m, q.p[iu], q.p[iv]);
            r *= 1 + m.gain[0] * w;
            g *= 1 + m.gain[1] * w;
            b *= 1 + m.gain[2] * w;
          }
        // A halo is haze in the air; but light on a floor shows the less, the less of its
        // colour the floor has. So on the floor it is taken partly as the one, partly the other.
        for (const m of live)
          if (m.col) {
            const w = weight(m, q.p[iu], q.p[iv]),
              on = (c) => (lit ? 0.4 + Math.min(0.8, c) : 1);
            r += (m.col[0] * w * on(q.c[0])) / E[0];
            g += (m.col[1] * w * on(q.c[1])) / E[1];
            b += (m.col[2] * w * on(q.c[2])) / E[2];
          }
        out.p.push(q.p[0], q.p[1], q.p[2]);
        out.n.push(normal[0], normal[1], normal[2]);
        out.c.push(Math.min(1, r), Math.min(1, g), Math.min(1, b));
      }
      budget--;
    },
    // How far the colour half-way between two corners is from what the marks give there.
    miss = (p, q, m, live) => {
      let e = 0;
      for (const k of live)
        e +=
          k.tell *
          Math.abs(
            weight(k, m.p[iu], m.p[iv]) -
              (weight(k, p.p[iu], p.p[iv]) + weight(k, q.p[iu], q.p[iv])) / 2,
          );
      return e;
    },
    // A triangle is cut in two across one side: across its longest while it is larger than the
    // marks on it, then across the side where its colours fit the marks least, until they fit.
    split = (a, b, c, hits, depth) => {
      const u0 = Math.min(a.p[iu], b.p[iu], c.p[iu]),
        u1 = Math.max(a.p[iu], b.p[iu], c.p[iu]),
        v0 = Math.min(a.p[iv], b.p[iv], c.p[iv]),
        v1 = Math.max(a.p[iv], b.p[iv], c.p[iv]),
        w = Math.max(a.p[iw], b.p[iw], c.p[iw]),
        live = hits.filter((m) => m.u1 > u0 && m.u0 < u1 && m.v1 > v0 && m.v0 < v1 && w <= m.level);
      if (!live.length || depth >= 30 || budget < 0) return emit([a, b, c], live);
      let size = Infinity;
      for (const m of live) size = Math.min(size, m.res);
      const ab = Math.hypot(a.p[iu] - b.p[iu], a.p[iv] - b.p[iv]),
        bc = Math.hypot(b.p[iu] - c.p[iu], b.p[iv] - c.p[iv]),
        ca = Math.hypot(c.p[iu] - a.p[iu], c.p[iv] - a.p[iv]),
        mab = mid(a, b),
        mbc = mid(b, c),
        mca = mid(c, a);
      const edge = Math.max(ab, bc, ca);
      if (hidden(a, b, c, edge, size)) return emit([a, b, c], live);
      let cut = ab >= bc && ab >= ca ? 0 : bc >= ca ? 1 : 2;
      if (edge <= size) {
        const e = [miss(a, b, mab, live), miss(b, c, mbc, live), miss(c, a, mca, live)],
          worst = Math.max(e[0], e[1], e[2]);
        if (worst <= 0.035 || edge < 0.1) return emit([a, b, c], live);
        cut = e.indexOf(worst);
      }
      if (cut === 0) {
        split(a, mab, c, live, depth + 1);
        split(mab, b, c, live, depth + 1);
      } else if (cut === 1) {
        split(a, b, mbc, live, depth + 1);
        split(a, mbc, c, live, depth + 1);
      } else {
        split(a, b, mca, live, depth + 1);
        split(mca, b, c, live, depth + 1);
      }
    };
  for (let k = 0; k < l.i.length; k += 3)
    split(corner(l.i[k]), corner(l.i[k + 1]), corner(l.i[k + 2]), marks, 0);
  return out;
}

export class Hall extends Room {
  /** o: north (z of the far wall's face), deck (flat tops up to this height count as floor). */
  constructor(o = {}) {
    super();
    this.north = o.north ?? -8.2;
    this.deck = o.deck ?? 0.24;
    this.marks = { floor: [], far: [] };
  }
  // A hall is only looked at: nobody walks in it, and it has no company, nothing to use and
  // nothing that moves.
  solid() {
    return this;
  }
  company() {
    return this;
  }
  use() {
    return this;
  }
  warp() {
    return this;
  }
  tick() {}
  own() {
    return STILL;
  }
  put(kind, P, N, C, I, L) {
    const base = (kind || 'matte').split(':')[0];
    if (base === 'shade' || base === 'halo' || base === 'glass') return this;
    // What glows is kept a second time as it is drawn in a room, for a caller that can show it.
    if (base === 'glow') super.put('aglow', P, N, C, I, L);
    super.put('scratch', P, N, C, I, L);
    const s = this.layer('scratch'),
      nv = s.p.length / 3,
      north = this.north;
    if (base === 'glow')
      for (let k = 0; k < nv; k++) {
        // as bright as paint can be under the lamps, and of the same hue
        const E = LAMPS.on([s.n[k * 3], s.n[k * 3 + 1], s.n[k * 3 + 2]]),
          c = [0, 1, 2].map((i) => s.c[k * 3 + i] / E[i]),
          over = Math.max(1, c[0], c[1], c[2]);
        for (let i = 0; i < 3; i++) s.c[k * 3 + i] = c[i] / over;
      }
    const seen = {};
    for (let k = 0; k < s.i.length; k += 3) {
      const a = s.i[k] * 3,
        b = s.i[k + 1] * 3,
        c = s.i[k + 2] * 3,
        to =
          Math.min(s.n[a + 1], s.n[b + 1], s.n[c + 1]) > 0.999 &&
          Math.max(s.p[a + 1], s.p[b + 1], s.p[c + 1]) <= this.deck
            ? 'floor'
            : Math.min(s.n[a + 2], s.n[b + 2], s.n[c + 2]) > 0.999 &&
                Math.max(
                  Math.abs(s.p[a + 2] - north),
                  Math.abs(s.p[b + 2] - north),
                  Math.abs(s.p[c + 2] - north),
                ) <= 0.2
              ? 'far'
              : 'matte',
        l = this.layer(to),
        map = (seen[to] ||= new Int32Array(nv).fill(-1));
      for (const q of [a, b, c]) {
        let at = map[q / 3];
        if (at < 0) {
          at = map[q / 3] = l.p.length / 3;
          l.p.push(s.p[q], s.p[q + 1], s.p[q + 2]);
          l.n.push(s.n[q], s.n[q + 1], s.n[q + 2]);
          l.c.push(s.c[q], s.c[q + 1], s.c[q + 2]);
        }
        l.i.push(at);
      }
    }
    s.p.length = s.n.length = s.c.length = s.i.length = 0;
    return this;
  }
  // A shadow or a light on the floor ('floor': u, v are x, z) or on the far wall ('far': x, y).
  mark(board, m) {
    const e = this.m.elements,
      scale = Math.hypot(e[0], e[1], e[2]),
      turn = Math.atan2(e[8], e[10]);
    _v.set(m.x, m.y, m.z).applyMatrix4(this.m);
    const far = board === 'far',
      hu = m.hu * scale,
      hv = m.hv * scale,
      fade = (m.fade || 0) * scale,
      cos = far ? 1 : Math.cos(turn),
      sin = far ? 0 : Math.sin(turn),
      // how far it reaches along its own two axes, and from that along those of the board
      ou = m.shape === 'box' ? hu + fade : hu * (m.shape === 'blot' ? 1.55 : 1),
      ov = m.shape === 'box' ? hv + fade : hv * (m.shape === 'blot' ? 1.55 : 1),
      ru = Math.abs(cos) * ou + Math.abs(sin) * ov,
      rv = Math.abs(sin) * ou + Math.abs(cos) * ov,
      u = _v.x,
      v = far ? _v.y : _v.z;
    this.marks[board].push({
      shape: m.shape,
      a: m.a,
      col: m.col,
      gain: m.gain,
      u,
      v,
      hu,
      hv,
      r: Math.min((m.r || 0) * scale, hu, hv),
      fade,
      cos,
      sin,
      // On the far wall a mark tells on what lies behind it; on the floor on everything, or
      // (top) only on what lies no higher than that.
      level: far ? _v.z + 0.001 : (m.top ?? Infinity),
      // the size below which a triangle cannot hold the whole mark unseen between its corners
      res: Math.max(0.12, m.res * scale),
      // how much it can change a colour
      tell:
        m.a ||
        (m.gain
          ? Math.max(...m.gain)
          : Math.max(m.col[0] / E_UP[0], m.col[1] / E_UP[1], m.col[2] / E_UP[2])),
      u0: u - ru,
      u1: u + ru,
      v0: v - rv,
      v1: v + rv,
    });
    return this;
  }
  shadow(x, z, w, d, o = {}) {
    const soft = o.soft ?? 0.34;
    return this.mark('floor', {
      shape: 'box',
      a: o.a ?? 0.3,
      x,
      y: 0,
      z,
      hu: Math.max(0.05, w - soft * 0.5) / 2,
      hv: Math.max(0.05, d - soft * 0.5) / 2,
      r: Math.max(0.01, o.r ?? Math.min(w, d) * 0.3),
      fade: soft * 1.25,
      res: soft * 1.25,
    });
  }
  blot(x, z, r, o = {}) {
    return this.mark('floor', {
      shape: 'blot',
      a: o.a ?? 0.3,
      x,
      y: 0,
      z,
      hu: r,
      hv: o.rz ?? r,
      res: Math.min(r, o.rz ?? r),
    });
  }
  /** Light as a room's halo: kept where it lies on the floor or on the far wall, else left out. */
  glow(col, x, y, z, r, o = {}) {
    const face = o.face || 'south',
      rz = o.rz ?? r,
      m = {
        shape: 'glow',
        col: lit(col, o.k ?? 1),
        x,
        y,
        z,
        hu: r,
        hv: rz,
        res: Math.min(r, rz) * 0.5,
      };
    _v.set(x, y, z).applyMatrix4(this.m);
    if (face === 'up' && _v.y <= this.deck + 0.2) return this.mark('floor', m);
    if (face === 'south' && Math.abs(_v.z - this.north) <= 0.5) return this.mark('far', m);
    return this;
  }
  /**
   * Light that falls on the floor ('up') or on the far wall ('south') and brightens what is
   * there by up to k, in the tint given: the lamps of the hall itself. Unlike a halo it keeps
   * the colours under it as strong as they are.
   */
  light(face, x, y, z, r, o = {}) {
    const t = tone(o.tint || '#ffffff'),
      top = Math.max(t[0], t[1], t[2]),
      k = o.k ?? 0.12;
    return this.mark(face === 'up' ? 'floor' : 'far', {
      shape: 'glow',
      gain: [(t[0] / top) * k, (t[1] / top) * k, (t[2] / top) * k],
      x,
      y,
      z,
      hu: r,
      hv: o.rz ?? r,
      res: Math.min(r, o.rz ?? r) * 0.5,
      top: o.top,
    });
  }
  /**
   * Adds the hall to the group that the battle view bakes. Returns what cannot be baked: one
   * unlit mesh of everything in the hall that glows (lamps, flames, lightning, screens), to be
   * added to the scene as it is, or null. It lies over the painted copy of the same shapes and
   * is brighter than paint can be, so the finishing pass makes it bloom. A hall is whole
   * without it.
   */
  into(group) {
    const lifted = new T.Group();
    lifted.position.y = LIFT;
    let triangles = 0,
      aglow = null;
    for (const l of this.layers.values()) {
      if (!l.i.length) continue;
      if (l.kind === 'aglow') {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(l.p), 3));
        g.setAttribute('color', new T.BufferAttribute(new Float32Array(l.c), 3));
        g.setIndex(l.i);
        aglow = new T.Mesh(g, GLOW);
        aglow.name = 'hall:glow';
        // where the baked hall ends up: lifted here, set down by the battle view
        aglow.position.y = LIFT - 0.058;
        aglow.frustumCulled = false;
        continue;
      }
      const done =
          l.kind === 'floor'
            ? refine(l, this.marks.floor, [0, 2, 1], E_UP, [0, 1, 0])
            : l.kind === 'far'
              ? refine(l, this.marks.far, [0, 1, 2], E_SOUTH, [0, 0, 1])
              : l,
        g = new T.BufferGeometry(),
        c = new Float32Array(done.c.length);
      for (let k = 0; k < c.length; k += 3) {
        const d = Math.hypot(
            done.p[k] - AIR.eye[0],
            done.p[k + 1] + LIFT - AIR.eye[1],
            done.p[k + 2] - AIR.eye[2],
          ),
          f = (1 - Math.exp(-((AIR.density * d) ** 2))) * AIR.undo,
          E = lightOn(done.n[k], done.n[k + 1], done.n[k + 2]);
        for (let i = 0; i < 3; i++) {
          const seen = Math.max(0, done.c[k + i]) * E[i],
            paint = Math.max(0, (seen - AIR.col[i] * f) / (1 - f)) / E[i];
          // the baker keeps eight bits of each colour and cuts the rest off: round instead
          c[k + i] = Math.min(1, paint + 0.5 / 255);
        }
      }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(done.p), 3));
      g.setAttribute('normal', new T.BufferAttribute(new Float32Array(done.n), 3));
      g.setAttribute('color', new T.BufferAttribute(c, 3));
      if (done.i) g.setIndex(done.i);
      triangles += (done.i ? done.i.length : done.p.length / 3) / 3;
      const mesh = new T.Mesh(g, PLAIN);
      mesh.name = 'hall:' + l.kind;
      lifted.add(mesh);
    }
    group.add(lifted);
    this.triangles = triangles;
    return aglow;
  }
}
