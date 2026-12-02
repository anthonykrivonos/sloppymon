// Single-line machine engraving. Letters are paths in a 4 × 6 em, not a texture, DOM canvas
// or borrowed font. A whole line is one packet of triangles in the existing physical material.
const ALPH = {
  A: '0015263540/1232',
  B: '00063645443303/033342413000',
  C: '4536160501103041',
  D: '0006264541312000',
  E: '46060040/0333',
  F: '000646/0333',
  G: '45361605011030414323',
  H: '0600/4640/0343',
  I: '0646/2620/0040',
  J: '0646/3631201001',
  K: '0006/0346/1340',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  O: '103041453616050110',
  P: '00063645443303',
  Q: '103041453616050110/2240',
  R: '00063645443303/2340',
  S: '453616050413334241301001',
  T: '0646/2620',
  U: '060110304146',
  V: '062046',
  W: '0610223046',
  X: '0640/0046',
  Y: '062346/2320',
  Z: '06460040',
  0: '1040414546361606010010/0145',
  1: '042620/1040',
  2: '051636454433001040',
  3: '06364544234342314000',
  4: '3641044340/3630',
  5: '460603334241300001',
  6: '4536160501103041433303',
  7: '064620',
  8: '163645443303040516/034342413010000103',
  9: '013040454636160604031343',
  '-': '0343',
  '.': '1011',
  '/': '0046',
  ':': '1213/1516',
};
export function etch(r, text, x, y, z, h, colour, o = {}) {
  const P = [],
    N = [],
    I = [],
    pitch = h * (o.spacing ?? 0.77),
    unit = h / 6,
    thin = (h * (o.weight ?? 0.092)) / 2,
    start = x - ((text.length - 1) * pitch) / 2;
  for (let k = 0; k < text.length; k++)
    for (const path of (ALPH[text[k]] || '').split('/')) {
      let old = null;
      for (let j = 0; j + 1 < path.length; j += 2) {
        const p = [
          start + k * pitch + (Number(path[j]) - 2) * unit,
          y + Number(path[j + 1]) * unit,
        ];
        if (old) {
          const a = p[0] - old[0],
            b = p[1] - old[1],
            d = Math.hypot(a, b);
          if (d > 0.00001) {
            const dx = (-b / d) * thin,
              dy = (a / d) * thin,
              v = P.length / 3;
            P.push(
              old[0] - dx,
              old[1] - dy,
              z,
              p[0] - dx,
              p[1] - dy,
              z,
              p[0] + dx,
              p[1] + dy,
              z,
              old[0] + dx,
              old[1] + dy,
              z,
            );
            N.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
            I.push(v, v + 1, v + 2, v, v + 2, v + 3);
          }
        }
        old = p;
      }
    }
  if (I.length)
    r.put(o.m || 'matte', P, N, colour, I, o.placement || null, {
      stock: o.stock || colour.stock || 'enamel',
      emission: o.emission,
    });
}
