import { createDaylight } from './render/light.js';

/** The Sloppydex backdrop can be transparent, but its subjects still see the real midday sky. */
export function lightSpecimen(scene) {
  const background = scene.background,
    fog = scene.fog;
  createDaylight(scene, true).update(0, 0, 0, 0);
  scene.background = background;
  scene.fog = fog;
}
