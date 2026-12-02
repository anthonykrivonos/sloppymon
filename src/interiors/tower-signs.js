import { Matrix4 } from 'three';
import { ink, dye, FLOOR } from './shell.js';
import { etch } from './inscription.js';

// A flush stone in the existing landing (not an obstacle, spot or quest marker).
// In a low landscape viewport the north wall isn't in the stair shot.
const paving = new Matrix4().makeRotationX(-Math.PI / 2);
export function southTablet(r, n) {
  r.at(-1.92, FLOOR + 0.018, 3.66, 0, () => {
    r.rect(dye('granite', '#393641'), 0, 0, 1.20, 0.86, 0);
    etch(r, `${n}F`, 0, -0.32, 0.004, 0.64, ink('#fff1cc'), {
      placement: paving, weight: 0.17, spacing: 0.94,
    });
  });
}

// The rectangular tablet names THIS floor. The separate round arrow and dots
// below it still name the destination. Neither is another interaction target.
export function floorTablet(r, n, x, y, z, wayfinder = false) {
  const w = wayfinder ? 1.56 : 0.98,
    cx = x - (wayfinder ? 0.27 : 0);
  r.box(dye('granite', '#35343f'), x, y, z + 0.03, w, wayfinder ? 0.80 : 0.64, 0.06, { r: 0.025 });
  etch(r, `${n}F`, cx, y + 0.11, z + 0.066, wayfinder ? 0.56 : 0.42, ink('#fff1cc'), { weight: 0.145, spacing: 0.95 });
  if (wayfinder) {
    // A stair pictogram pointing east beside the lobby window, clear of the memorial.
    const a = x + 0.21, b = y + 0.25;
    r.wall(ink('#e6c68a'), [
      [0,0],[0.1,0],[0.1,0.08],[0.2,0.08],[0.2,0.16],[0.31,0.16],
      [0.31,0.24],[0.49,0.12],[0.31,0],[0.31,0.075],[0.26,0.075],
      [0.26,0],[0.16,0],[0.16,-0.08],[0,-0.08],
    ].map(([u,v]) => [a+u,b+v]), z + 0.066, { concave: true });
  }
}
