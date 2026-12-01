// Neutral silhouettes: line of action and masses rather than noise on a sphere. Soft animals
// get a family build; metal, mineral, shells, gas and plants retain their purpose-built forms.
// The same local stretch carries the skin, markings, eye sockets, lip seams and expression deltas.
import { Box3 } from 'three';
const builds = Object.create(null);
const set = (kind, names) => {
  for (const n of names.split(' ')) builds[n] = kind;
};
set(
  'runner',
  'rattata raticate nidoranm nidoranf nidorino nidorina eevee jolteon flareon vulpix ninetales growlithe arcanine persian tauros ponyta rapidash',
);
set('heavy', 'snorlax kangaskhan nidoking nidoqueen blastoise rhyhorn rhydon slowbro');
set(
  'upright',
  'charmander charmeleon charizard dragonite cubone marowak sandshrew sandslash meowth electabuzz magmar drowzee hypno hitmonchan hitmonlee machop machoke machamp abra kadabra alakazam jynx mrmime lickitung mewtwo mew',
);
set(
  'bird',
  'pidgey pidgeotto pidgeot spearow fearow farfetchd doduo dodrio articuno zapdos moltres',
);
set(
  'wet',
  'slowpoke seel dewgong lapras vaporeon horsea seadra goldeen seaking magikarp psyduck golduck',
);
set('low', 'bulbasaur ivysaur venusaur squirtle wartortle poliwag poliwhirl poliwrath');
set('round', 'clefairy clefable jigglypuff wigglytuff chansey mankey primeape venonat');
// Array of [axis, coefficient, centre, half-width]: width across the spine over y (0) or
// along the back (1); depth over y (2); displacement of the spine along z over y (3).
const forms = {
  runner: [
    [1, 0.14, 0.73, 0.19],
    [1, -0.12, 0.47, 0.14],
    [1, 0.09, 0.24, 0.17],
    [0, 0.035, 0.48, 0.26],
  ],
  heavy: [
    [0, 0.09, 0.38, 0.22],
    [0, -0.032, 0.62, 0.11],
    [2, 0.115, 0.38, 0.25],
    [3, 0.036, 0.4, 0.28],
  ],
  upright: [
    [0, 0.12, 0.73, 0.18],
    [0, -0.075, 0.52, 0.15],
    [0, 0.068, 0.26, 0.13],
    [2, 0.072, 0.68, 0.18],
    [3, 0.035, 0.7, 0.2],
  ],
  bird: [
    [0, -0.08, 0.76, 0.15],
    [0, 0.065, 0.43, 0.23],
    [2, 0.13, 0.43, 0.26],
    [3, 0.046, 0.44, 0.23],
  ],
  wet: [
    [1, 0.065, 0.68, 0.25],
    [1, -0.048, 0.32, 0.17],
    [2, 0.04, 0.44, 0.23],
  ],
  low: [
    [1, 0.105, 0.27, 0.23],
    [1, -0.056, 0.54, 0.13],
    [1, 0.09, 0.75, 0.18],
    [0, 0.041, 0.39, 0.26],
  ],
  round: [
    [0, 0.061, 0.33, 0.25],
    [0, -0.035, 0.69, 0.17],
    [2, 0.045, 0.33, 0.24],
  ],
  face: [
    [0, -0.113, 0.16, 0.18],
    [0, 0.07, 0.44, 0.2],
    [2, -0.047, 0.75, 0.16],
    [3, 0.026, 0.3, 0.16],
  ],
  shank: [
    [0, 0.09, 0.7, 0.14],
    [0, -0.082, 0.3, 0.13],
    [2, 0.12, 0.58, 0.17],
    [2, -0.09, 0.24, 0.1],
  ],
};
export function sculptMass(geo, name, joint) {
  const kind = builds[name];
  if (!kind) return;
  const C =
    joint === 'body'
      ? forms[kind]
      : joint === 'head'
        ? kind === 'round'
          ? forms.round
          : forms.face
        : /^(leg|arm)/.test(joint)
          ? forms.shank
          : null;
  if (!C) return;
  const { position: p, normal: n, flow } = geo.attributes,
    b = new Box3().setFromBufferAttribute(p),
    cx = (b.min.x + b.max.x) / 2,
    cz = (b.min.z + b.max.z) / 2,
    H = b.max.y - b.min.y,
    D = b.max.z - b.min.z;
  if (Math.min(H, D) < 0.02) return;
  const deltas = geo.morphAttributes.position || [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) - cx,
      y = p.getY(i),
      z = p.getZ(i) - cz,
      ty = (y - b.min.y) / H,
      tz = z / D + 0.5;
    let sx = 1,
      sz = 1,
      shift = 0,
      xy = 0,
      xz = 0,
      zy = 0;
    for (const [axis, amp, at, width] of C) {
      const t = (axis === 1 ? tz : ty) - at,
        g = amp * Math.exp((-t * t) / (width * width)),
        d = g * ((-2 * t) / (width * width));
      if (axis < 2) {
        sx += g;
        if (axis === 0) xy += (x * d) / H;
        else xz += (x * d) / D;
      } else if (axis === 2) {
        sz += g;
        zy += (z * d) / H;
      } else {
        shift += D * g;
        zy += (D * d) / H;
      }
    }
    p.setXYZ(i, cx + x * sx, y, cz + z * sz + shift);
    const nx = n.getX(i) / sx,
      nz = (n.getZ(i) - xz * nx) / sz,
      ny = n.getY(i) - xy * nx - zy * nz,
      nl = Math.hypot(nx, ny, nz) || 1;
    n.setXYZ(i, nx / nl, ny / nl, nz / nl);
    const tx = flow.getX(i) * sx + flow.getY(i) * xy + flow.getZ(i) * xz,
      ty0 = flow.getY(i),
      tz0 = flow.getZ(i) * sz + ty0 * zy,
      tl = Math.hypot(tx, ty0, tz0) || 1;
    flow.setXYZ(i, tx / tl, ty0 / tl, tz0 / tl);
    for (const a of deltas) {
      const dx = a.getX(i),
        dy = a.getY(i),
        dz = a.getZ(i);
      a.setXYZ(i, dx * sx + dy * xy + dz * xz, dy, dz * sz + dy * zy);
    }
  }
}
