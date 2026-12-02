// Offline only. Pass scratch dir from bake-red.py, output .json, then optional meshoptimizer JS module path.
// The game itself needs only Three; neither the simplifier nor the source atlas is shipped as a dependency.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [dir, out, library] = process.argv.slice(2);
const { MeshoptSimplifier: S } = await import(
  library ? pathToFileURL(path.resolve(library)).href : 'meshoptimizer'
);
await S.ready;
function typed(f, K) {
  const b = fs.readFileSync(path.join(dir, f));
  return new K(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
const p = typed('p.bin', Float32Array),
  n = typed('n.bin', Float32Array),
  uv = typed('uv.bin', Float32Array),
  m = typed('m.bin', Float32Array),
  k = typed('k.bin', Uint8Array),
  indices = typed('i.bin', Uint32Array),
  attr = new Float32Array(k.length * 11);
for (let v = 0; v < k.length; v++) {
  attr.set(
    [
      ...n.subarray(v * 3, v * 3 + 3),
      ...uv.subarray(v * 2, v * 2 + 2),
      ...m.subarray(v * 12, v * 12 + 3),
      ...m.subarray(v * 12 + 6, v * 12 + 9),
    ],
    v * 11,
  );
}
const weights = [0.045, 0.045, 0.045, 0.8, 0.8, 2, 2, 2, 1, 1, 1];
const levels = [12500, 4550, 1600].map(
  (num) =>
    S.simplifyWithAttributes(indices, p, 3, attr, 11, weights, null, num * 3, 0.1, [
      'Permissive',
    ])[0],
);
const unique = [],
  remap = new Map();
for (const ix of levels)
  for (const i of ix)
    if (!remap.has(i)) {
      remap.set(i, unique.length);
      unique.push(i);
    }
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'),
  pack = (field, d, K, scale) => {
    const a = new K(unique.length * d);
    for (let j = 0; j < unique.length; j++)
      for (let q = 0; q < d; q++) a[j * d + q] = Math.round(field[unique[j] * d + q] * scale);
    return b64(a);
  };
if (unique.length > 65535) throw Error('Face mesh exceeds Uint16 indices');
const data = {
  schema: 1,
  position: pack(p, 3, Int16Array, 16000),
  normal: pack(n, 3, Int8Array, 127),
  uv: pack(uv, 2, Uint16Array, 65535),
  tissue: pack(k, 1, Uint8Array, 1),
  moves: {},
  levels: levels.map((ix) => b64(Uint16Array.from(ix, (i) => remap.get(i)))),
  albedo: fs.readFileSync(path.join(dir, 'face-atlas.jpg')).toString('base64'),
};
for (const [j, s] of ['blink', 'blinkArc', 'speech', 'smile'].entries()) {
  const index = [],
    delta = [];
  for (let i = 0; i < unique.length; i++) {
    const q = unique[i] * 12 + j * 3;
    const v = Array.from(m.slice(q, q + 3), (x) => Math.round(x * 48000));
    if (Math.max(...v.map(Math.abs)) > 32767) throw Error('shape overflow');
    if (v.some((x) => x !== 0)) {
      index.push(i);
      delta.push(...v);
    }
  }
  data.moves[s] = [b64(Uint16Array.from(index)), b64(Int16Array.from(delta))];
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(data) + '\n');
console.log(
  'Packed face:',
  unique.length,
  'shared verts;',
  levels.map((i) => i.length / 3),
  'triangles;',
  fs.statSync(out).size,
  'bytes',
);
const hair = JSON.parse(fs.readFileSync(path.join(dir, 'hair.json'), 'utf8')),
  un = (s, K) => {
    const a = Buffer.from(s, 'base64');
    return new K(a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength));
  };
const hp = Float32Array.from(un(hair.position, Int16Array), (p) => p / 16000),
  hu = Float32Array.from(un(hair.uv, Uint16Array), (u) => u / 65535),
  hi = Uint32Array.from(un(hair.index, Uint16Array));
hair.levels = [2000, 840].map((tri) =>
  b64(
    Uint16Array.from(
      S.simplifyWithAttributes(hi, hp, 3, hu, 2, [0.5, 0.5], null, tri * 3, 0.12, [
        'Permissive',
      ])[0],
    ),
  ),
);
fs.writeFileSync(path.join(path.dirname(out), 'red-hair.json'), JSON.stringify(hair) + '\n');
