// The Sloppy Ball as a loose object that is carried, set down or thrown outside a fight: one
// shell of skin tone, a soft disc that swells a little out of the middle of its front (+z) with
// no ring about it, and a small nub proud of the disc. There is no belt and no second half.
import * as T from 'three';
import { DISC_R, NUB_R, PROUD, ballTint, swell } from './ball-look.js';

/**
 * The disc of a ball of radius 1: a cap of the sphere about +z that swells towards its middle
 * and keeps the sphere's own normals, so it meets the shell with no step. `from` and `sweep`
 * cut a part of the turn about +z; a sweep of half a turn from PI is the part above the middle.
 */
export function discCap(seg, rings = 3, from = 0, sweep = Math.PI * 2) {
  const g = new T.SphereGeometry(1, seg, rings, from, sweep, 0, Math.asin(DISC_R)).rotateX(
      Math.PI / 2,
    ),
    at = g.attributes.position,
    v = new T.Vector3();
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i);
    v.setLength(swell(Math.acos(Math.min(1, v.z / v.length()))));
    at.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
/** The nub of a ball of radius 1: a small rounded bump in the middle of the disc. */
export function nubDome(seg) {
  const foot = swell(0) - 0.02;
  return new T.SphereGeometry(1, seg, 3, 0, Math.PI * 2, 0, Math.PI / 2)
    .scale(NUB_R, PROUD + 0.02, NUB_R)
    .rotateX(Math.PI / 2)
    .translate(0, 0, foot);
}
/**
 * The shared pieces of loose balls of radius R: [geometry, material] for the shell, the disc
 * and the nub. o: seg, top (the mark of a kind of ball: it picks the skin tone), rough ([shell, disc,
 * nub] roughness).
 */
export function ballParts(R, o = {}) {
  const seg = o.seg || 20,
    rough = o.rough || [0.62, 0.66, 0.56],
    tint = ballTint(o.top),
    // Soft and dry like skin, with a little warmth left in its shade.
    mat = (color, roughness) =>
      new T.MeshStandardMaterial({
        color,
        roughness,
        emissive: '#7a2a1a',
        emissiveIntensity: 0.05,
      });
  return [
    [new T.SphereGeometry(R, seg, Math.round(seg * 0.6)), mat(tint.skin, rough[0])],
    [discCap(seg).scale(R, R, R), mat(tint.disc, rough[1])],
    [nubDome(Math.round(seg * 0.6)).scale(R, R, R), mat(tint.nub, rough[2])],
  ];
}
/** One ball from those pieces: a group of three meshes named shell, disc and nub. */
export function looseBall(parts) {
  const g = new T.Group();
  parts.forEach(([geometry, material], i) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.name = ['shell', 'disc', 'nub'][i];
    g.add(mesh);
  });
  return g;
}
