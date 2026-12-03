import { Vector3 } from 'three';
import { createDaylight } from './render/light.js';

// The hour of the cloud deck at which the studio's own spot, the origin, stands in open sun.
// At the deck's first hour a cloud lies over it, and every specimen was photographed in shade.
const CLEAR_SKY = 350;
// In the field the sun stands in the north, behind whoever faces the camera. A studio turns its
// subject to the light: the same sun, high before its right shoulder, so that a specimen that
// faces +Z is lit from the upper left of the picture and its form shows.
const KEY = new Vector3(-0.52, 0.7, 0.5).normalize();

/** The Sloppydex backdrop can be transparent, but its subjects still see the real midday sky. */
export function lightSpecimen(scene) {
  const background = scene.background,
    fog = scene.fog,
    daylight = createDaylight(scene, true);
  scene.userData.look.skyClock = CLEAR_SKY;
  daylight.update(0, 0, 0, 0);
  const sun = scene.children.find((o) => o.isDirectionalLight && o.intensity > 0);
  if (sun) {
    daylight.sun.copy(KEY);
    sun.position.copy(sun.target.position).addScaledVector(KEY, 70);
  }
  scene.background = background;
  scene.fog = fog;
}
