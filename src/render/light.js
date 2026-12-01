// The picture settings of the renderer, and the outdoor light: sun and moon, sky fill, shadows,
// fog and the time of day. The world calls update() once a frame with the clock and the player's
// place.
import * as T from 'three';
import { clamp, smooth } from '../atlas.js';
import './grade.js';
import { shadowsReady } from './shadows.js';

/** Colour space, tone mapping and shadow settings of the game's renderer. */
export function setupPicture(renderer) {
  renderer.outputColorSpace = T.SRGBColorSpace;
  // The game's own grade (grade.js) instead of a stock film curve.
  renderer.toneMapping = T.CustomToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  // Soft shadows; shadows.js replaces their filter with the game's own.
  renderer.shadowMap.type = T.PCFSoftShadowMap;
}
// The light at three times of day. Everything in between is a blend.
//            noon        sun low     night
export const daylightTones = {
  key: ['#ffe4ae', '#ffd29a', '#c3d2f6'], // the sun, and the moon at night
  keyPower: [2.7, 2.5, 0.9],
  sky: ['#cde0ff', '#b4c0ea', '#67769f'], // fill from above: shade is half as bright as sun
  ground: ['#d6d0a2', '#d2ad88', '#333d58'], // light bounced up from the land
  fillPower: [2.25, 2.1, 1.15],
  // A low light from the side away from the sun, as the sunlit land throws back: it lights the
  // walls and backs that face the camera without filling in the shadows on the ground.
  front: ['#fff1dc', '#ffd9b0', '#7586ba'],
  frontPower: [0.95, 0.75, 0.3],
  fog: ['#9fcaf4', '#f3c6a0', '#172850'], // also the colour of the sky at the horizon
  zenith: ['#3f8fe6', '#5d68bd', '#0b1846'], // the sky overhead
  glow: ['#fff1d2', '#ff9c4d', '#8ea5e0'], // the sky around the sun, or the moon
  glowPower: [0.9, 1.5, 0.25],
  haze: [0.0036, 0.0038, 0.0042], // fog density: the far hills fade, the near ones do not
};
const tones = daylightTones;
for (const name of Object.keys(tones))
  if (typeof tones[name][0] === 'string') tones[name] = tones[name].map((c) => new T.Color(c));
const pick = (list, low, night) => {
  const day = list[0] + (list[1] - list[0]) * low;
  return day + (list[2] - day) * night;
};
const paint = (color, list, low, night) =>
  color.copy(list[0]).lerp(list[1], low).lerp(list[2], night);
// Shadows: a square of ground this far to each side, drawn from this distance. Beyond it a
// second, wider map carries the shadows of trees and houses on into the distance.
const REACH = 24,
  AHEAD = 10,
  DISTANCE = 70,
  WIDE = 66,
  WIDE_DISTANCE = 150,
  WIDE_SIZE = 2048,
  // The moon hangs low in the north, where a camera that looks across the land can see it.
  moonAt = new T.Vector3(-0.3, 0.37, -0.88).normalize();
const rigs = new WeakMap();
/** The daylight of a scene, if it has one: { look, cover(camera, x, h, z) }. */
export const daylightOf = (scene) => rigs.get(scene);

/** Adds the outdoor light to a scene. `low` is true on slow devices.
 * Returns { fog, sun, update }: `sun` is the unit vector towards the light that casts shadows. */
export function createDaylight(scene, low = false) {
  const fog = new T.FogExp2(tones.fog[0], tones.haze[0]);
  scene.fog = fog;
  scene.background = fog.color;
  const light = new T.DirectionalLight(),
    front = new T.DirectionalLight(),
    hemi = new T.HemisphereLight(),
    size = low ? 1024 : 2048;
  light.castShadow = true;
  light.shadow.mapSize.setScalar(size);
  Object.assign(light.shadow.camera, {
    left: -REACH,
    right: REACH,
    top: REACH,
    bottom: -REACH,
    near: 1,
    far: DISTANCE * 2 + 10,
  });
  light.shadow.camera.updateProjectionMatrix();
  // The filter follows each surface's own slope, so only a little constant bias is left.
  light.shadow.normalBias = 0.02;
  light.shadow.bias = -0.00012;
  scene.add(hemi, light, light.target, front, front.target);
  // The wide map belongs to a light that gives no light: shadows.js reads it as the second
  // map of the sun. It is drawn again only when the view has moved on, the sun has turned, or
  // a moment has passed, so it costs next to nothing.
  const wide = shadowsReady && !low ? new T.DirectionalLight(0x000000, 0) : null;
  if (wide) {
    wide.castShadow = true;
    wide.shadow.mapSize.setScalar(WIDE_SIZE);
    Object.assign(wide.shadow.camera, {
      left: -WIDE,
      right: WIDE,
      top: WIDE,
      bottom: -WIDE,
      near: 1,
      far: WIDE_DISTANCE * 2 + 20,
    });
    wide.shadow.camera.updateProjectionMatrix();
    wide.shadow.normalBias = 0.07;
    wide.shadow.bias = -0.0002;
    wide.shadow.radius = -1;
    wide.shadow.autoUpdate = false;
    scene.add(wide, wide.target);
  }
  const sun = new T.Vector3(0, 1, 0),
    sunAt = new T.Vector3(0, 1, 0),
    right = new T.Vector3(),
    up = new T.Vector3(),
    ahead = new T.Vector3(),
    place = new T.Vector3(),
    aim = new T.Vector3(),
    wideAt = new T.Vector3(Infinity, 0, 0),
    wideSun = new T.Vector3(),
    // What the finishing pass and the landscape need to know about this light (see finish.js):
    // where the sun and the moon are; `level`, the light that falls on level ground (white at
    // noon), for surfaces that shade themselves, such as the water; `key`, the sun's or moon's
    // own light; the colours of the sky: `zenith` overhead and `glow` around the sun or the
    // moon, which is at `glowAt`; and `dark`, 0 by day to 1 in the night.
    look = (scene.userData.look ??= {}),
    level = new T.Color(1, 1, 1),
    key = new T.Color(1, 1, 1),
    zenith = new T.Color(),
    glow = new T.Color(),
    glowAt = new T.Vector3(0, 1, 0),
    part = new T.Color();
  Object.assign(look, { night: 0, dark: 0, sunAt, moonAt, glowAt, level, key, zenith, glow });
  let eye = null,
    stale = 0;
  // Moves a point to the nearest whole texel of a shadow map that looks along the sun, so that
  // a shadow edge does not crawl when the map moves.
  function snap(point, step) {
    // The axes three.js gives the shadow camera: across and up, both square to the light.
    right.set(sun.z, 0, -sun.x).normalize();
    up.crossVectors(sun, right);
    const u = point.dot(right),
      v = point.dot(up);
    return point
      .addScaledVector(right, Math.round(u / step) * step - u)
      .addScaledVector(up, Math.round(v / step) * step - v);
  }
  // Aims the shadow maps at the ground in front of the camera.
  function cover(camera, x, h, z) {
    eye = camera || eye;
    aim.set(x, h, z);
    if (eye) {
      eye.getWorldDirection(ahead);
      const flat = Math.hypot(ahead.x, ahead.z);
      if (flat > 1e-3) aim.addScaledVector(ahead.set(ahead.x / flat, 0, ahead.z / flat), AHEAD);
    }
    snap(place.copy(aim), (2 * REACH) / size);
    light.target.position.copy(place);
    light.position.copy(place).addScaledVector(sun, DISTANCE);
    front.target.position.copy(place);
    front.position.set(place.x - sun.x, place.y + 0.16, place.z - sun.z);
    if (!wide) return;
    snap(place.copy(aim), (2 * WIDE) / WIDE_SIZE);
    if (stale < 24 && wideAt.distanceToSquared(place) < 36 && wideSun.dot(sun) > 0.99998) return;
    stale = 0;
    wideAt.copy(place);
    wideSun.copy(sun);
    wide.target.position.copy(place);
    wide.position.copy(place).addScaledVector(sun, WIDE_DISTANCE);
    wide.shadow.needsUpdate = true;
  }
  rigs.set(scene, { look, cover });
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
        dusk = 1 - clamp(Math.abs(el - 0.19) / 0.34),
        // The sun rises in the north-east and is in the north-west for most of the day, so
        // shadows fall towards a camera that looks north, and to its right. Below the horizon
        // the moon takes over while both are dark.
        sunUp = smooth(-0.08, 0.1, el),
        moonUp = smooth(-0.08, -0.24, el),
        lowSun = smooth(0.55, 0.08, el),
        night = smooth(0.22, -0.2, el);
      sunAt.set(0.6 * Math.cos(ph + 1.15), el, -0.45).normalize();
      if (el > -0.08) {
        // A sun on the horizon would throw shadows of endless length: the light stops at 30°.
        const flat = Math.hypot(sunAt.x, sunAt.z);
        sun.set(sunAt.x, Math.max(sunAt.y, 0.58 * flat), sunAt.z).normalize();
        light.color.copy(tones.key[0]).lerp(tones.key[1], lowSun);
        light.intensity = sunUp * pick(tones.keyPower, lowSun, 0);
      } else {
        // Moonlight comes from the moon's side of the sky, from no lower than the sun's would.
        const flat = Math.hypot(moonAt.x, moonAt.z);
        sun.set(moonAt.x, Math.max(moonAt.y, 0.58 * flat), moonAt.z).normalize();
        light.color.copy(tones.key[2]);
        light.intensity = moonUp * tones.keyPower[2];
      }
      paint(hemi.color, tones.sky, dusk, night);
      paint(hemi.groundColor, tones.ground, dusk, night);
      hemi.intensity = pick(tones.fillPower, dusk, night);
      paint(front.color, tones.front, dusk, night);
      front.intensity = pick(tones.frontPower, dusk, night);
      paint(fog.color, tones.fog, dusk, night);
      fog.density = pick(tones.haze, dusk, night);
      key.copy(light.color).multiplyScalar(light.intensity * 0.3);
      level
        .copy(hemi.color)
        .multiplyScalar(hemi.intensity * 0.3)
        .add(part.copy(key).multiplyScalar(sun.y));
      paint(zenith, tones.zenith, dusk, night);
      paint(glow, tones.glow, dusk, night).multiplyScalar(pick(tones.glowPower, dusk, night));
      glowAt.copy(el > -0.08 ? sunAt : moonAt);
      // How far into the night it is: the stars and the moon come out with it.
      look.dark = night;
      // The bloom opens up once the street lamps are well alight.
      look.night = clamp((0.55 - day) / 0.4);
      // Things that move far off get their wide shadows drawn again a few times a second.
      stale++;
      cover(null, x, h, z);
      return { day, dusk };
    },
  };
}
/** Lights the scene every room is shown in: an even warm lamp and a soft fill, with the backdrop
 * that shows past the open side of the set. */
export function lightRoom(scene) {
  scene.background = new T.Color('#a7b9ac');
  scene.fog = new T.Fog('#a7b9ac', 19, 45);
  scene.add(new T.HemisphereLight('#fff4df', '#a9a88f', 2.0));
  const lamp = new T.DirectionalLight('#ffe8bf', 2.02);
  lamp.position.set(-4, 8, 6);
  scene.add(lamp);
}
/** Lights the scene of an indoor battle hall: a fill and one lamp that casts the fighters'
 * shadows over the field, which is about 14 m across around the origin. */
export function lightHall(scene) {
  scene.add(new T.HemisphereLight('#e1edf0', '#9ba990', 1.68));
  const light = new T.DirectionalLight('#fff1d7', 2.05);
  light.position.set(-4.7, 7, 6);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, {
    left: -6.9,
    right: 6.9,
    top: 6.9,
    bottom: -6.9,
    near: 0.6,
    far: 28,
  });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.018;
  light.shadow.bias = -0.00024;
  scene.add(light);
}
