// Parametric soft tissue. These are small indexed pieces fused with the head, not extra draws.
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
const F = (a, n = 3) => new Float32BufferAttribute(a, n),
  pi = Math.PI,
  unit = (x) => Math.min(1, Math.max(0, x)),
  lerp = (a, b, t) => a + (b - a) * t;
function geometry(p, n, i, c) {
  const g = new BufferGeometry();
  g.setAttribute('position', F(p));
  if (n) g.setAttribute('normal', F(n));
  g.setIndex(i);
  if (!n) g.computeVertexNormals();
  if (c) g.setAttribute('color', F(c));
  return g;
}
export function delta(g, key, values) {
  const a = F(values);
  a.name = key;
  (g.morphAttributes.position ||= []).push(a);
  g.morphTargetsRelative = true;
  return g;
}
/** A cornea that recedes into the orbit. The iris is coloured *in* this globe; layered lids
 * sweep across its curvature to a common seal. `lidArc` is the outward arc at mid-blink, which
 * keeps a half-closed lid from interpolating straight through the eyeball. */
export function orbit(w, h, d, iris, pupil, sclera, N, options = {}) {
  const irisR = options.irisRadius ?? (sclera ? 0.61 : 0.91),
    pupR = options.pupilRadius ?? 0.59,
    slit = !!options.slit,
    blank = !!options.blank,
    p = [],
    ns = [],
    c = [],
    ix = [],
    edges = [0, 0.18, pupR - 0.025, pupR, pupR + 0.008, 0.76, 0.89, 0.975, 1]
      .filter((r) => r >= 0 && r <= 1)
      .map((r) => r * irisR),
    rings = [...new Set([...edges, Math.min(1, irisR + 0.013), (1 + irisR) / 2, 0.986, 1])].sort(
      (a, b) => a - b,
    ),
    norm = new Vector3();
  const depth = (x, y, z) => [w * x, h * y, d * (z - 0.27)],
    hue = [iris.r, iris.g, iris.b],
    dark = [pupil.r, pupil.g, pupil.b];
  for (let j = 0; j < rings.length; j++)
    for (let i = 0; i < N; i++) {
      const r = rings[j],
        a = (2 * pi * i) / N,
        x = r * Math.cos(a),
        y = r * Math.sin(a),
        z = Math.sqrt(Math.max(0, 1 - r * r));
      p.push(...depth(x, y, z));
      ns.push(
        ...norm
          .set(x / w, y / h, z / d)
          .normalize()
          .toArray(),
      );
      const fibre = 0.72 + 0.14 * Math.sin(17 * a + 4 * r) + 0.095 * Math.sin(9 * a - r),
        q = r / irisR,
        lens = slit ? Math.hypot(x * 4.2, y) / irisR : q,
        pupilMix = blank ? 0 : unit((lens - pupR) * 65),
        limbus = unit((q - 0.88) * 8),
        outside = unit((r - irisR) * 75);
      for (let k = 0; k < 3; k++) {
        const sc = sclera ? [sclera.r, sclera.g, sclera.b][k] : hue[k] * 0.25;
        const ring = lerp(dark[k], hue[k] * fibre * (1 - 0.61 * limbus), pupilMix);
        c.push(blank ? sc : lerp(ring, sc, outside));
      }
      if (j) {
        const b = j * N + i,
          t = j * N + ((i + 1) % N);
        ix.push(b - N, b, t, b - N, t, t - N);
      }
    }
  const globe = geometry(p, ns, ix, c),
    lids = [],
    lashes = [],
    // `options.rim`: how wide the bare edge of a lid is, in radians of the globe
    brim = options.rim ?? 0.064;
  // Theta follows the optic meridian at each x; the upper tarsus travels farther than the lower.
  for (const side of [-1, 1]) {
    const pos = [],
      nor = [],
      idx = [],
      shut = [],
      arc = [],
      rim = [],
      rimN = [],
      rimI = [],
      rimS = [],
      rimA = [],
      steps = Math.max(5, Math.round(N * 0.55)),
      rows = Math.max(3, Math.round(N * 0.125));
    const edge = side * (options.alert ? 1.24 : side > 0 ? 0.88 : 1.02),
      outer = side * 1.7,
      sealed = -0.105 - (side > 0 ? 0.012 : 0),
      at = (x, R, t, rad) => {
        const y = R * Math.sin(t),
          z = R * Math.cos(t);
        return [w * x * rad, h * y * rad, d * (rad * z - 0.27) + w * 0.017];
      },
      strip = (positions, normals, indices, close, mid, rows, edgeOnly) => {
        for (let row = 0; row <= rows; row++)
          for (let col = 0; col <= steps; col++) {
            const x = Math.cos((pi * col) / steps),
              R = Math.sin((pi * col) / steps),
              u = row / rows,
              t0 = edgeOnly ? edge + side * (u - 0.5) * brim : lerp(edge, outer, u),
              t1 = edgeOnly ? sealed + side * (u - 0.5) * brim : lerp(sealed, outer, u),
              rad = edgeOnly ? 1.025 : 1.01,
              o = at(x, R, t0, rad),
              s = at(x, R, t1, rad),
              m = at(x, R, (t1 + t0) * 0.5, rad);
            positions.push(...o);
            normals.push(
              ...norm
                .set(x / w, (R * Math.sin(t0)) / h, (R * Math.cos(t0)) / d)
                .normalize()
                .toArray(),
            );
            for (let k = 0; k < 3; k++) {
              close.push(s[k] - o[k]);
              mid.push(m[k] - 0.5 * (s[k] + o[k]));
            }
            if (row && col) {
              const id = row * (steps + 1) + col,
                a = id - steps - 2,
                b = id - steps - 1,
                c = id - 1;
              if (side > 0) indices.push(a, c, b, b, c, id);
              else indices.push(a, b, c, b, id, c);
            }
          }
      };
    strip(pos, nor, idx, shut, arc, rows, false);
    strip(rim, rimN, rimI, rimS, rimA, 1, true);
    const make = (p, n, i, s, a) => delta(delta(geometry(p, n, i), 'lid', s), 'lidArc', a);
    lids.push(make(pos, nor, idx, shut, arc), make(rim, rimN, rimI, rimS, rimA));
    // `options.lashes`: that many lashes along the upper lid, each rooted in its edge and
    // carried by it when the eye shuts. Flat, tapered, standing out and up from the globe.
    const count = side > 0 ? Math.round(options.lashes || 0) : 0;
    if (count) {
      const lp = [],
        ln = [],
        li = [],
        ls = [],
        la = [],
        length = (options.lashLength ?? 0.3) * w;
      for (let k = 0; k < count; k++) {
        const f = (k + 0.5) / count,
          // more of them, and longer, towards the outer corner; none in the corners themselves
          phi = pi * (0.14 + 0.72 * f + 0.02 * Math.sin(k * 7.3)),
          x = Math.cos(phi),
          R = Math.sin(phi),
          o = at(x, R, edge, 1.03),
          sh = at(x, R, sealed, 1.03),
          mid = at(x, R, (edge + sealed) * 0.5, 1.03),
          out = norm.set(x / w, (R * Math.sin(edge)) / h, (R * Math.cos(edge)) / d).normalize(),
          L = length * (0.6 + 0.4 * R) * (0.8 + 0.4 * ((k * 0.618) % 1)),
          tip = [
            o[0] + L * (0.6 * out.x + 0.5 * x),
            o[1] + L * (0.6 * out.y + 0.3),
            o[2] + L * (0.6 * out.z + 0.55),
          ],
          half = 0.009 * w;
        const b = lp.length / 3;
        lp.push(o[0] - half, o[1], o[2], o[0] + half, o[1], o[2], ...tip);
        for (let j = 0; j < 3; j++) {
          ln.push(out.x, out.y, out.z);
          for (let c = 0; c < 3; c++) {
            ls.push(sh[c] - o[c]);
            la.push(mid[c] - 0.5 * (sh[c] + o[c]));
          }
        }
        li.push(b, b + 1, b + 2, b, b + 2, b + 1);
      }
      lashes.push(make(lp, ln, li, ls, la));
    }
  }
  return { globe, lids, lashes };
}
/** An oral vestibule following the authored lip seam. At rest the wet inner surfaces fold into
 * the crease. Opening exposes a recessed vault and tongue between a fixed upper and mobile lower
 * lip; the corners do not tear. Points are [position, outward normal] in the drawing frame. */
export function oralLining(samples, drop) {
  const all = [],
    v = new Vector3();
  // Bands from dorsal to ventral: gum, dark oral vault, tongue, lower lip.
  // (mostly the dark of the mouth, the tongue low in it, and a thin lower lip)
  const keys = [0, 0.1, 0.6, 0.9, 1],
    shades = ['gum', 'vault', 'tongue', 'lip'];
  for (let row = 0; row < 4; row++) {
    const p = [],
      nor = [],
      ix = [],
      gap = [];
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < samples.length; i++) {
        const [a, n] = samples[i],
          u = unit((a.x - samples[0][0].x) / (samples.at(-1)[0].x - samples[0][0].x)),
          t = keys[row + j],
          s = Math.sin(pi * u) ** 0.8,
          open = drop * s,
          cushion = 0.12 * open * Math.sin(pi * t),
          embed = (0.005 + 0.022 * Math.sin(pi * t)) * drop;
        v.copy(a).addScaledVector(n, embed);
        v.y += (0.5 - t) * drop * 0.032 * s;
        p.push(v.x, v.y, v.z);
        // Folded into the seam at rest, the lining has no face to take a normal from. Open, it
        // looks out of the mouth: with any other normal it was lit edge-on, as bright as the sky.
        nor.push(n.x, n.y, n.z);
        gap.push(n.x * -cushion, -open * t - n.y * cushion, n.z * -cushion);
        if (j && i) {
          const a0 = i - 1,
            b = i,
            c = samples.length + i - 1,
            d = c + 1;
          ix.push(a0, c, b, b, c, d);
        }
      }
    const mesh = delta(geometry(p, nor, ix), 'jaw', gap);
    all.push([mesh, shades[row]]);
  }
  return all;
}
/** Split the front skin along the authored lip seam. Duplicate the shared edges, not the head:
 * the top stays on the cranium, the lower half descends over the lining. It tapers into the
 * cheeks and chin so there is no rectangular sliding patch and no exposed hollow shell. */
export function carveJaw(geo, mouths, protectedRanges) {
  for (const { path, drop } of mouths) {
    const pos = geo.attributes.position,
      count = pos.count,
      mask = new Uint8Array(count);
    for (const [a, b] of protectedRanges) mask.fill(1, a, b);
    const left = path[0].x,
      right = path.at(-1).x,
      width = right - left;
    if (width < 1e-5) continue;
    const classify = (x, y, z) => {
      const u = unit((x - left) / width);
      let i = 1;
      while (i < path.length - 1 && path[i].x < x) i++;
      const a = path[i - 1],
        b = path[i],
        t = unit((x - a.x) / (b.x - a.x || 0.00001)),
        seam = lerp(a.y, b.y, t),
        d = y - seam,
        front = unit((z - lerp(a.z, b.z, t) + 0.24 * width) / (0.19 * width)),
        w = Math.sin(pi * u) ** 0.8 * front * unit(1 + d / (width * 0.66));
      return [d, w];
    };
    const labels = Array.from({ length: count }, (_, i) =>
        classify(pos.getX(i), pos.getY(i), pos.getZ(i)),
      ),
      morphs = geo.morphAttributes.position || [],
      jaw = morphs.find((a) => a.name === 'jaw');
    if (!jaw) throw Error('Missing folded oral lining');
    const original = geo.index.array,
      next = [],
      channels = [...Object.entries(geo.attributes), ...morphs.map((a) => ['@' + a.name, a])],
      data = channels.map(([, a]) => Array.from(a.array)),
      jch = channels.findIndex(([key]) => key === '@jaw'),
      cuts = new Map();
    for (let i = 0; i < count; i++) {
      const [d, w] = labels[i];
      if (!mask[i] && d < 0) data[jch][3 * i + 1] = -drop * w;
    }
    function cross(a, b, lower) {
      const first = Math.min(a, b),
        second = Math.max(a, b),
        key = first + ':' + second + ':' + lower;
      if (cuts.has(key)) return cuts.get(key);
      const id = data[0].length / 3,
        t = labels[a][0] / (labels[a][0] - labels[b][0]);
      for (let k = 0; k < channels.length; k++) {
        const [name, attr] = channels[k],
          s = attr.itemSize,
          store = data[k],
          at = store.length;
        for (let n = 0; n < s; n++) store.push(lerp(store[a * s + n], store[b * s + n], t));
        if (name === 'flow' || name === 'normal') {
          const len = Math.hypot(store[at], store[at + 1], store[at + 2]);
          if (len > 1e-7) for (let n = 0; n < 3; n++) store[at + n] /= len;
        }
      }
      const [x, y, z] = [data[0][3 * id], data[0][3 * id + 1], data[0][3 * id + 2]],
        w = classify(x, y, z)[1];
      data[jch][3 * id + 1] = lower ? -drop * w : 0;
      cuts.set(key, id);
      return id;
    }
    for (let i = 0; i < original.length; i += 3) {
      const tri = [original[i], original[i + 1], original[i + 2]],
        signs = tri.map((k) => labels[k][0] < 0);
      if (
        signs.every((v) => v === signs[0]) ||
        tri.some((k) => mask[k]) ||
        tri.every((k) => labels[k][1] < 0.001)
      ) {
        next.push(...tri);
        continue;
      }
      for (const lower of [false, true]) {
        const polygon = [];
        for (let k = 0; k < 3; k++) {
          const q = (k + 1) % 3;
          if (signs[k] === lower) polygon.push(tri[k]);
          if (signs[k] !== signs[q]) polygon.push(cross(tri[k], tri[q], lower));
        }
        for (let j = 1; j < polygon.length - 1; j++)
          next.push(polygon[0], polygon[j], polygon[j + 1]);
      }
    }
    geo.morphAttributes.position = [];
    channels.forEach(([key, a], i) => {
      const attr = F(data[i], a.itemSize);
      if (key[0] === '@') {
        attr.name = key.slice(1);
        geo.morphAttributes.position.push(attr);
      } else geo.setAttribute(key, attr);
    });
    // Normalizing two interpolated vectors separately does not preserve their right angle.
    const fn = geo.attributes.normal,
      flow = geo.attributes.flow,
      a = new Vector3(),
      b = new Vector3();
    for (let i = count; i < flow.count; i++) {
      a.fromBufferAttribute(flow, i);
      b.fromBufferAttribute(fn, i);
      a.addScaledVector(b, -a.dot(b)).normalize();
      flow.setXYZ(i, a.x, a.y, a.z);
    }
    geo.setIndex(next);
  }
}
