// The Sloppy Ball as a loose object that is carried, set down or thrown outside a fight: the
// striped shell and its number plate (art/ball-look.js, art/ball-solid.js) as one mesh in one
// material, its paint in its vertices.
import * as T from 'three';
import { ballTint } from './ball-look.js';
import { ballSolid, paints } from './ball-solid.js';

/**
 * The geometry of a ball of radius 1 in the colours of `look`: position, normal and color, and
 * `part` (art/ball-solid.js: PART) for a maker that treats the parts apart. `o` is what
 * `ballSolid` takes.
 */
export function ballGeometry(look, o) {
  const solid = ballSolid(o),
    tones = paints(look).map((hex) => new T.Color(hex)),
    color = [];
  for (const p of solid.part) color.push(tones[p].r, tones[p].g, tones[p].b);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(solid.position, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(solid.normal, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setAttribute('part', new T.Float32BufferAttribute(solid.part, 1));
  g.setIndex(solid.index);
  return g;
}
/** Painted enamel, a little glossy: the finish of a ball that is a mesh of its own. */
export const ENAMEL = Object.freeze({ roughness: 0.36, metalness: 0 });
/**
 * The shared pieces of loose balls of radius R: [geometry, material]. o: seg, top (the mark of
 * a kind of ball: it picks the colour of the plate), digits (false leaves the number out).
 */
export function ballParts(R, o = {}) {
  const seg = o.seg || 20;
  return [
    ballGeometry(ballTint(o.top), {
      seg,
      cap: seg >= 20 ? 1 : 0,
      cols: seg >= 20 ? 6 : 4,
      corner: 2,
      digits: o.digits ?? true,
    }).scale(R, R, R),
    new T.MeshStandardMaterial({ vertexColors: true, ...ENAMEL }),
  ];
}
/** One ball from those pieces: a single mesh named ball. */
export function looseBall([geometry, material]) {
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'ball';
  return mesh;
}
