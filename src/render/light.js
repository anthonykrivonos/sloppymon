// The picture settings of the renderer, and the outdoor light: sun and moon, sky fill, shadows,
// fog and the time of day. The world calls update() once a frame with the clock and the player's
// place.
import * as T from 'three';
import { clamp, smooth, props, height } from '../atlas.js';
import './grade.js';
import { shadowsReady } from './shadows.js';
import { installProbe } from './environment.js';
import { horizonLight } from './atmosphere.js';
import { enableWeather, cloudPhase, installLightMasks } from './weather.js';
import { roomLight } from './room-light.js';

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
  key: ['#ffeace', '#ffb27b', '#c4d4e4'], // sunlight, low sun, moonlight
  keyPower: [2.28, 2.35, 0.6],
  sky: ['#d8e5f5', '#b3c2d6', '#8291a5'],
  ground: ['#c3bca7', '#ad8d76', '#535a61'],
  fillPower: [1.08, 1.2, 1.12],
  // A low light from the side away from the sun, as the sunlit land throws back: it lights the
  // walls and backs that face the camera without filling in the shadows on the ground.
  front: ['#e4d9c3', '#ecbca2', '#8b99ac'],
  frontPower: [0.32, 0.3, 0.21],
  fog: ['#b9cbda', '#dfb49b', '#273445'],
  zenith: ['#648caf', '#626e8a', '#101d30'],
  glow: ['#fff1d9', '#ffbd81', '#a0b2ca'],
  glowPower: [0.56, 1.28, 0.12],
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
// The window of an indoor probe and the visible sky use the very same clock and colours.
function skyAt(look, seconds) {
  const ph = seconds * 0.00215 + 0.89,
    el = 0.1 + 0.75 * Math.sin(ph),
    dusk = 1 - clamp(Math.abs(el - 0.19) / 0.34),
    dark = smooth(0.22, -0.2, el);
  look.seconds = seconds;
  look.dark = dark;
  look.el = el;
  look.dusk = dusk;
  look.sunAt
    .set(0.6 * Math.cos(ph + 1.15), el - 0.12 * (1 - smooth(0.12, 0.58, el)), -0.45)
    .normalize();
  look.glowAt.copy(el > -0.08 ? look.sunAt : moonAt);
  paint(look.zenith, tones.zenith, dusk, dark);
  if (!(Math.abs(seconds - (look.hazeAt ?? Infinity)) < 0.4)) {
    horizonLight(look.haze, look);
    look.hazeAt = seconds;
  }
  paint(look.glow, tones.glow, dusk, dark).multiplyScalar(pick(tones.glowPower, dusk, dark));
  return look;
}
// Same source as the visible disc. A two-degree floor keeps the shadow camera well behaved
// at grazing incidence; below the disc's limb only twilight sky, then moonlight, remains.
function directAt(look, direction, color) {
  const el = look.el,
    day = el > -0.08,
    src = day ? look.sunAt : moonAt;
  direction.set(src.x, Math.max(src.y, 0.035 * Math.hypot(src.x, src.z)), src.z).normalize();
  if (!day) {
    color.copy(tones.key[2]);
    return smooth(-0.08, -0.24, el) * tones.keyPower[2];
  }
  const low = smooth(0.55, 0.08, el);
  color.copy(tones.key[0]).lerp(tones.key[1], low);
  const limb = smooth(-0.00465, 0.025, src.y),
    lowAir = 0.38 + 0.62 * smooth(0, 0.19, src.y);
  return limb * lowAir * pick(tones.keyPower, low, 0);
}
const smallViewport = () =>
  typeof matchMedia === 'function' && matchMedia('(max-width:760px)').matches;
const rigs = new WeakMap(),
  insideClocks = new WeakMap();
/** Optional when drawing rooms/halls: pass the authoritative game clock, including on a cold
 * indoor load. Without this the window inherits the last outdoor sky of the same renderer. */
export function updateInteriorSky(scene, seconds) {
  const w = insideClocks.get(scene);
  if (!w || !Number.isFinite(seconds)) return;
  skyAt(w, seconds);
  paint(w.level, tones.sky, w.dusk, w.dark).multiplyScalar(
    pick(tones.fillPower, w.dusk, w.dark) * 0.3,
  );
  const power = directAt(w, w.direction, w.source);
  (w.clearKey ??= new T.Color()).copy(w.source).multiplyScalar(0.3 * power);
  w.level.add(w.source.multiplyScalar(0.3 * power * w.direction.y));
  w.explicit = true;
}
function indoorProbe(scene, kind, low) {
  const w = {
    sunAt: new T.Vector3(),
    direction: new T.Vector3(),
    source: new T.Color(),
    glowAt: new T.Vector3(),
    zenith: new T.Color(),
    haze: new T.Color(),
    glow: new T.Color(),
    level: new T.Color(),
  };
  insideClocks.set(scene, w);
  updateInteriorSky(scene, 0);
  w.explicit = false;
  const look = (scene.userData.look ??= {});
  look.lampLevel = 1;
  look.level ??= new T.Color(1, 1, 1);
  look.night ??= 0;
  look.dark ??= 0;
  installProbe(scene, kind, low, () => w);
  scene.environmentIntensity = 0.58;
}
/** The daylight of a scene, if it has one: { look, cover(camera, x, h, z) }. */
export const daylightOf = (scene) => rigs.get(scene);

/** Adds the outdoor light to a scene. `low` is true on slow devices.
 * Returns { fog, sun, update }: `sun` is the unit vector towards the light that casts shadows. */
export function createDaylight(scene, low = false) {
  const fog = new T.FogExp2(tones.fog[0], tones.haze[0]);
  scene.fog = fog;
  scene.background = fog.color;
  const light = new T.DirectionalLight(),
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
  light.shadow.normalBias = 0.009;
  light.shadow.bias = -0.000085;
  // Search radius = light angular radius × separation in light metres × texels/metre.
  light.shadow.radius = low ? 1 : (0.018 * (light.shadow.camera.far - 1) * size) / (2 * REACH);
  scene.add(hemi, light, light.target);
  // One real local practical, at a real street lamp, not a rim tied to a character. The
  // finite inverse-square falloff lights a face/coat beside a lamp. Keep the shader variant
  // fixed through dusk; fade to zero between equally near lamps instead of jumping the light.
  const practical = new T.PointLight('#ffdaaf', 0, 7.5, 2),
    fixtures = props
      .filter((p) => p.kind === 'lamp')
      .map((p) => new T.Vector3(p.x, height(p.x, p.z) + 3 * p.scale, p.z));
  scene.add(practical);
  function lampAt(x, z, night) {
    practical.intensity = 0;
    if (night <= 0.001) return;
    let best = Infinity,
      second = Infinity,
      at = null;
    for (const f of fixtures) {
      const d = (f.x - x) ** 2 + (f.z - z) ** 2;
      if (d < best) {
        second = best;
        best = d;
        at = f;
      } else if (d < second) second = d;
    }
    if (!at || best > 81) return;
    practical.position.copy(at);
    practical.intensity =
      4.8 *
      night *
      smooth(9, 5, Math.sqrt(best)) *
      smooth(0, 2, Math.sqrt(second) - Math.sqrt(best));
  }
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
  look.haze = fog.color;
  look.lightDir = sun;
  skyAt(look, 0);
  look.clearKey = new T.Color();
  look.clearLevel = new T.Color();
  look.skyLevel = new T.Color();
  cloudPhase(look, 0, 0, 0, 40);
  installProbe(scene, 'field', low, () => look);
  enableWeather(scene, look);
  scene.environmentIntensity = 0.82;
  let eye = null,
    reach = REACH,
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
    ahead.set(0, 0, 0);
    if (eye) {
      eye.getWorldDirection(ahead);
      ahead.y = 0;
      ahead.normalize();
      // Portrait lenses cannot resolve an eyelid or a cap's contact shadow with a
      // 24-metre box. Choose discrete footprints with hysteresis, still snapped to texels.
      if (wide && eye.isPerspectiveCamera) {
        const f =
          Math.hypot(eye.position.x - x, eye.position.y - h - 1.2, eye.position.z - z) /
          eye.projectionMatrix.elements[5];
        // (and a face that fills the picture needs a map drawn for a face: 2.2 m, a texel of
        // two millimetres, or a brim's shadow lies on a cheek in squares)
        const next =
          f < (reach === 2.2 ? 0.36 : 0.29)
            ? 2.2
            : f < (reach <= 5.5 ? 0.83 : 0.66)
              ? 5.5
              : f < (reach <= 12 ? 1.8 : 1.44)
                ? 12
                : REACH;
        if (next !== reach) {
          reach = next;
          const c = light.shadow.camera;
          c.left = c.bottom = -reach;
          c.right = c.top = reach;
          c.updateProjectionMatrix();
          light.shadow.bias = (-0.000085 * reach) / REACH;
          // The stand-in that casts for an actor (caster-mesh.js) is no finer for a portrait
          // than for the field: it lies up to a centimetre off the skin it stands for. So the
          // lift off the surface does not shrink with the reach, or a lit cheek is a
          // patchwork of the stand-in's own squares.
          light.shadow.normalBias = Math.max(0.012, (0.009 * reach) / REACH);
          light.shadow.radius = (0.018 * (c.far - c.near) * size) / (2 * reach);
        }
      }
    }
    look.shadowReach = reach; // actor-shadows.js casts a head finely into a portrait's map
    snap(
      place.copy(aim).addScaledVector(ahead, reach === REACH ? AHEAD : reach * 0.18),
      (2 * reach) / size,
    );
    light.target.position.copy(place);
    light.position.copy(place).addScaledVector(sun, DISTANCE);
    if (!wide) return;
    snap(place.copy(aim).addScaledVector(ahead, AHEAD), (2 * WIDE) / WIDE_SIZE);
    if (stale < 24 && wideAt.distanceToSquared(place) < 36 && wideSun.dot(sun) > 0.99998) return;
    stale = 0;
    wideAt.copy(place);
    wideSun.copy(sun);
    wide.target.position.copy(place);
    wide.position.copy(place).addScaledVector(sun, WIDE_DISTANCE);
    wide.shadow.needsUpdate = true;
  }
  function weather(x, h, z, t) {
    cloudPhase(look, x, h, z, t);
    key.copy(look.clearKey).multiplyScalar(look.directTransmission);
    level.copy(look.skyLevel).add(part.copy(key).multiplyScalar(sun.y));
  }
  rigs.set(scene, { look, cover, weather });
  return {
    fog,
    sun,
    /** Sets the light for `daySeconds` into the day around the point x, h, z.
     * Returns { day, dusk }: day runs from 0.085 at night to 1 at noon; dusk peaks at 1 when the
     * sun is low. */
    update(daySeconds, x, h, z) {
      skyAt(look, daySeconds);
      const { el, dusk, dark: night } = look,
        day = clamp((el + 0.14) / 0.55, 0.085, 1);
      light.intensity = directAt(look, sun, light.color);
      paint(hemi.color, tones.sky, dusk, night);
      paint(hemi.groundColor, tones.ground, dusk, night);
      hemi.intensity = pick(tones.fillPower, dusk, night);
      fog.density = pick(tones.haze, dusk, night);
      look.clearKey.copy(light.color).multiplyScalar(light.intensity * 0.3);
      look.skyLevel.copy(hemi.color).multiplyScalar(hemi.intensity * 0.3);
      look.clearLevel.copy(look.skyLevel).add(part.copy(look.clearKey).multiplyScalar(sun.y));
      // The blue dome supplies directional sky fill; do not counter-light faces with a second sun.
      hemi.intensity *= 0.45;
      weather(x, h, z, look.skyClock ?? 40);
      // The bloom opens up once the street lamps are well alight.
      look.night = clamp((0.55 - day) / 0.4);
      lampAt(x, z, clamp((1 - day - 0.25) / 0.45));
      // Things that move far off get their wide shadows drawn again a few times a second.
      stale++;
      cover(null, x, h, z);
      return { day, dusk };
    },
  };
}
// ---- rooms and halls --------------------------------------------------------------------------
// Indoors the light is that of a bright room: much of it comes from all round, warm and white;
// a warmer lamp from the upper front left gives every body its lit side and its soft shadow on
// the floor; and a cool lamp low at the front right lights the walls and sides the first one
// leaves, without a shadow. Whoever stands in a room is lit about as brightly as out in the
// sun at noon, and what lies in shadow is cooler than what is lit.
//
// Base reflectance, not inverse-lit paint. The tables remain available for old kit callers;
// reading them has no side effects. Both rigs are active even with an older room builder.
const ROOM = {
    sky: ['#eef1f5', 0.96],
    ground: ['#b4afa1', 0.96],
    key: ['#fff1dd', 2.04],
    from: [-2, 9, 5.3],
    front: ['#e9efff', 0.55],
    frontFrom: [5, 2.5, 5],
    middle: [0, 1, 0.6], // what the lamp is aimed at: the middle of the set
    reach: 10, // its shadow covers this far to each side of that, in metres
    glow: 0, // how readily screens and lamps bloom (0 as by day outdoors, 1 as at night)
  },
  HALL = {
    sky: ['#e8edf4', 1.12],
    ground: ['#a69f92', 1.12],
    key: ['#fff1de', 2.18],
    from: [-4.5, 7.5, 5.5],
    front: ['#e5edfc', 0.54],
    frontFrom: [4.5, 2.5, 6],
    middle: [0, 0.6, -0.4],
    reach: 9,
    glow: 0,
  };
// A set of lamps as lamps() of src/interiors/shell.js takes it: sky, ground and key are
// [colour, strength]; from is where the key stands; fill is the second lamp, { dir, col },
// col being its light in linear RGB, divided by pi.
function tableOf(rig) {
  const c = new T.Color(rig.front[0]),
    k = rig.front[1] / Math.PI;
  return {
    sky: rig.sky,
    ground: rig.ground,
    key: rig.key,
    from: rig.from,
    fill: { dir: rig.frontFrom, col: [c.r * k, c.g * k, c.b * k] },
  };
}
/** The table lamps() of src/interiors/shell.js takes. */
export function roomLamps() {
  return tableOf(ROOM);
}
/** The lamps of a battle hall, likewise; lightHall() then sets them up. */
export function hallLamps() {
  return tableOf(HALL);
}
// Sets up a rig. Everything solid that takes shadows shows the key lamp's shadow, soft: the
// map is small for the ground it covers, and the filter spreads each texel over four.
function lamps(scene, rig) {
  const hemi = new T.HemisphereLight(rig.sky[0], rig.ground[0], rig.sky[1]),
    key = new T.DirectionalLight(rig.key[0], rig.key[1]),
    front = new T.DirectionalLight(rig.front[0], rig.front[1]),
    at = new T.Vector3(...rig.middle),
    far = at.distanceTo(new T.Vector3(...rig.from)) + rig.reach * 1.6;
  key.position.set(...rig.from);
  key.target.position.copy(at);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(512);
  Object.assign(key.shadow.camera, {
    left: -rig.reach,
    right: rig.reach,
    top: rig.reach,
    bottom: -rig.reach,
    near: 0.5,
    far,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.013;
  key.shadow.bias = -0.00018;
  key.shadow.radius = (0.105 * (far - 0.5) * 512) / (2 * rig.reach);
  front.position.copy(at).add(new T.Vector3(...rig.frontFrom));
  front.target.position.copy(at);
  scene.add(hemi, key, key.target, front, front.target);
  // For the finishing pass and for what lights itself by the scene (see createDaylight): the
  // light on a level floor, white being that of noon outdoors.
  const level = new T.Color(rig.sky[0]).multiplyScalar(rig.sky[1] * 0.3),
    up = (from) => from[1] / Math.hypot(...from);
  level.add(new T.Color(rig.key[0]).multiplyScalar(rig.key[1] * 0.3 * up(rig.from)));
  level.add(new T.Color(rig.front[0]).multiplyScalar(rig.front[1] * 0.3 * up(rig.frontFrom)));
  Object.assign((scene.userData.look ??= {}), {
    night: rig.glow,
    dark: 0,
    sky: false,
    level,
    lightDir: key.position.clone().sub(at).normalize(),
    key: key.color.clone().multiplyScalar(key.intensity * 0.3),
  });
}
/** Lights the scene every room is shown in, with the backdrop that shows past the open side of
 * the set. */
export function lightRoom(scene, low = smallViewport()) {
  scene.background = new T.Color('#a7b9ac');
  scene.fog = new T.Fog('#a7b9ac', 19, 45);
  indoorProbe(scene, 'room', low);
  installLightMasks();
  roomLight(scene, low);
}
/** Lights the scene of an indoor battle hall: the field is about 14 m across around the origin,
 * and the fighters' shadows fall over it. */
export function lightHall(scene, low = smallViewport()) {
  indoorProbe(scene, 'hall', low);
  lamps(scene, HALL);
}
