// Hand-lettered enamel fascias, cut as simple strokes rather than per-object text textures.
// Coordinates of a sign painter's capitals on a five by seven grid, including the acute of É.
import { cache, forge, mesh, box, lit, stock } from './kit.js';
import { displayName } from '../../locales/names/index.js';
/** What is lettered on a building: its label is a place ID in the atlas, so show its name. */
export const titleOf = (o) => (o.label ? displayName(o.label) : '');
const strokes = {
  A: '00 26 40/13 33',
  B: '00 06 36 45 44 33 03/33 42 41 30 00',
  C: '45 36 16 05 01 10 30 41',
  D: '00 06 26 45 41 20 00',
  E: '46 06 00 40/03 33',
  F: '00 06 46/03 33',
  G: '45 36 16 05 01 10 30 41 43 23',
  H: '00 06/03 43/40 46',
  I: '06 46/26 20/00 40',
  J: '06 46 41 30 10 01',
  K: '00 06/46 03 40',
  L: '06 00 40',
  M: '00 06 23 46 40',
  N: '00 06 40 46',
  O: '16 36 45 41 30 10 01 05 16',
  P: '00 06 36 45 44 33 03',
  Q: '16 36 45 41 30 10 01 05 16/22 40',
  R: '00 06 36 45 44 33 03/23 40',
  S: '45 36 16 05 04 13 33 42 41 30 10 01',
  T: '06 46/26 20',
  U: '06 01 10 30 41 46',
  V: '06 20 46',
  W: '06 10 23 30 46',
  X: '06 40/00 46',
  Y: '06 23 46/23 20',
  Z: '06 46 00 40',
  0: '16 36 45 41 30 10 01 05 16',
  1: '04 26 20/00 40',
  2: '05 16 36 45 44 00 40',
  3: '06 36 45 34 23/34 42 41 30 00',
  4: '30 36 02 42',
  5: '46 06 03 33 42 41 30 00',
  6: '35 26 15 03 01 10 30 41 42 33 03',
  7: '06 46 10',
  8: '16 36 45 44 33 13 04 05 16/13 02 01 10 30 41 42 33',
  9: '03 04 05 16 36 45 42 20/03 33 44',
  "'": '26 25',
  ':': '25 24/22 21',
  '.': '20 21',
  '-': '03 43',
  '&': '41 10 01 02 35 26 15 14 40',
  É: '46 06 00 40/03 33/27 38',
};
function lettering(raw) {
  const text = String(raw).replace(/[’‘]/g, "'").toUpperCase().trim().slice(0, 48);
  return cache('inscription:' + text, () => {
    const o = forge();
    let x = 0;
    const words = [];
    for (const ch of text) {
      if (ch === ' ') {
        x += 2.8;
        continue;
      }
      const spec = strokes[ch] ?? strokes[ch.normalize('NFD')[0]];
      if (!spec) continue;
      for (const segment of spec.split('/')) {
        const pts = segment.split(' ').map((s) => [x + Number(s[0]), Number(s[1])]);
        for (let j = 1; j < pts.length; j++) words.push([pts[j - 1], pts[j]]);
      }
      x += 5.45;
    }
    const width = Math.max(1, x - 1.45);
    for (const [p, q] of words) {
      const dx = q[0] - p[0],
        dy = q[1] - p[1],
        l = Math.hypot(dx, dy);
      if (!l) continue;
      const u = (0.35 * dx) / l,
        v = (0.35 * dy) / l,
        at = (c, xx, yy) => [(c[0] + xx - width * 0.5) / width, (c[1] + yy - 3) / 6, 0];
      o.quad(
        at(p, -u * 0.33 - v, -v * 0.33 + u),
        at(p, -u * 0.33 + v, -v * 0.33 - u),
        at(q, u * 0.33 + v, v * 0.33 - u),
        at(q, u * 0.33 - v, v * 0.33 + u),
      );
    }
    const g = o.done();
    g.userData.aspect = width / 6;
    return g;
  });
}
export function letters(f, text, x, y, z, w, h, c = '#f3ecd9', glow = 0) {
  if (!text?.trim()) return;
  const geo = lettering(text);
  if (!geo.attributes.position.count) return;
  const height = Math.min(h, w / geo.userData.aspect),
    m = mesh(
      f,
      geo,
      stock('paint', c, { finish: 0.46 }),
      x,
      y,
      z,
      height * geo.userData.aspect,
      height,
      1,
    );
  m.name = 'Inscription: ' + text;
  if (glow) lit(m, glow);
  return m;
}
export function plaque(f, text, x, y, z, w, h, ground = '#34443e', glow = 0) {
  if (!text?.trim()) return;
  box(f, stock('paint', ground, { finish: 0.36 }), x, y, z, w, h, 0.038);
  return letters(f, text, x, y, z + 0.0215, w - 0.11, h * 0.61, '#f2ecd9', glow);
}
