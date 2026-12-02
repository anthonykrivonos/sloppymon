// The Sloppy Ball as a loose object that is carried, set down or thrown outside a fight: one
// plain off-white shell, and on its front (+z) a dark bezel with a low dome of colour inside it.
// The dome is the only coloured part. There is no belt and no second half.
import * as T from 'three';

/**
 * The shared pieces of loose balls of radius R: [geometry, material] for the shell, the bezel
 * and the dome. o: seg, shell, ink, dot (colours), rough ([shell, ink, dot] roughness).
 */
export function ballParts(R, o = {}) {
  const seg = o.seg || 20,
    rough = o.rough || [1, 1, 1],
    mat = (color, roughness) => new T.MeshStandardMaterial({ color, roughness }),
    bezel = new T.CylinderGeometry(0.375 * R, 0.375 * R, 0.1 * R, seg)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0.955 * R),
    dome = new T.SphereGeometry(1, seg, 3, 0, Math.PI * 2, 0, Math.PI / 2)
      .scale(0.25 * R, 0.075 * R, 0.25 * R)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 1.003 * R);
  return [
    [new T.SphereGeometry(R, seg, Math.round(seg * 0.6)), mat(o.shell || '#f1eee1', rough[0])],
    [bezel, mat(o.ink || '#25292a', rough[1])],
    [dome, mat(o.dot || '#b52c33', rough[2])],
  ];
}
/** One ball from those pieces: a group of three meshes named shell, bezel and dot. */
export function looseBall(parts) {
  const g = new T.Group();
  parts.forEach(([geometry, material], i) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.name = ['shell', 'bezel', 'dot'][i];
    g.add(mesh);
  });
  return g;
}
