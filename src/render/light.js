// The picture settings of the renderer, and the outdoor light: sun, sky fill, shadows, fog and
// the time of day. The world calls update() once a frame with the clock and the player's place.
import * as T from 'three';
import { clamp } from '../atlas.js';

/** Colour space, tone mapping and shadow settings of the game's renderer. */
export function setupPicture(renderer) {
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
}
const duskSun = new T.Color('#ffc78b'),
  nightSky = new T.Color('#7b9fbf'),
  nightFog = new T.Color('#53728a');
/** Adds the outdoor light to a scene. `low` is true on slow devices.
 * Returns { fog, sun, update }: `sun` is the unit vector towards the sun. */
export function createDaylight(scene, low = false) {
  const fog = new T.FogExp2('#bed1c2', 0.0058);
  scene.fog = fog;
  scene.background = fog.color;
  const light = new T.DirectionalLight('#fff0d2', 2.15);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(light.shadow.camera, {
    left: -23,
    right: 23,
    top: 23,
    bottom: -23,
    near: 1,
    far: 125,
  });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.038;
  light.shadow.bias = -0.00038;
  light.shadow.radius = 2;
  const hemi = new T.HemisphereLight('#d1ebf1', '#a2a27d', 1.73);
  scene.add(hemi, light, light.target);
  const sun = new T.Vector3();
  return {
    fog,
    sun,
    /** Sets the light for `daySeconds` into the day around the point x, h, z.
     * Returns { day, dusk }: day runs from 0.085 at night to 1 at noon; dusk peaks at 1 when the
     * sun is low. */
    update(daySeconds, x, h, z) {
      const ph = daySeconds * 0.00215 + 0.89,
        el = 0.1 + 0.75 * Math.sin(ph),
        day = clamp((el + 0.14) / 0.55, 0.085, 1),
        dusk = 1 - clamp(Math.abs(el - 0.19) / 0.34);
      sun
        .set(-0.78 * Math.cos(ph * 0.54), Math.max(0.13, el), -0.6 + 0.5 * Math.sin(ph * 0.83))
        .normalize();
      light.position.set(x + sun.x * 49, h + sun.y * 49, z + sun.z * 49);
      light.target.position.set(x, h, z);
      light.intensity = 0.34 + day * 1.75;
      light.color.set('#fff0d1').lerp(duskSun, dusk * 0.61);
      hemi.intensity = 0.61 + day * 1.05;
      hemi.color.set('#cfe8ee').lerp(nightSky, 1 - day);
      fog.color.set('#c1d2c5').lerp(nightFog, 1 - day);
      fog.density = 0.0061;
      return { day, dusk };
    },
  };
}
