// The outdoors: the ground, the water, the sky, the far mountain ranges and the grass, built
// once and moved along with the player. The parts are in src/render/.
import * as T from 'three';
import { daylightOf } from './render/light.js';
import { surveyGround, makeTerrain } from './render/ground.js';
import { makeWater } from './render/water.js';
import { makeSky } from './render/sky.js';
import { makeGrass } from './render/grass.js';
import { height, rand32 } from './atlas.js';
// Two rings of mountains beyond the land, higher to the north-west.
function horizons(scene) {
  // They take the light of the hour like the land, but always as mountains seen from far off:
  // little difference between their sunny and their shaded side, and a good part of the haze
  // of the horizon, however near the player comes to the edge of the map.
  const ranges = new T.MeshLambertMaterial({
    color: '#c2c9c8',
    vertexColors: true,
    side: T.DoubleSide,
  });
  ranges.onBeforeCompile = (s) => {
    // Crests rise above the dense ground layer; the shaded folds must not flatten out into
    // a single fog-coloured cutout. Use optical path length rather than a minimum veil.
    s.vertexShader =
      'varying float ridgeHeight;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n ridgeHeight=position.y;',
      );
    s.fragmentShader =
      'varying float ridgeHeight;\n' +
      s.fragmentShader.replace(
        '#include <fog_fragment>',
        `float air=1.-exp(-fogDensity*max(vFogDepth,0.)*.74);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(air*(1.-.38*smoothstep(10.,100.,ridgeHeight)),.20,.82));`,
      );
  };
  const rng = rand32(71);
  for (let layer = 0; layer < 2; layer++) {
    const n = 320,
      pos = [],
      color = [],
      ind = [];
    const c = new T.Color();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        R = layer ? 360 : 305,
        dx = Math.cos(a),
        dz = Math.sin(a),
        nw = (1 - dz) / 2;
      let topY =
        (layer ? 35 : 16) +
        nw * (layer ? 67 : 46) +
        18 * Math.sin(a * 7 + Math.sin(a * 3) * 1.4 + layer * 0.88) +
        10 * Math.sin(a * 13 - 0.7 + layer * 2.6) +
        6 * Math.cos(a * 25 + Math.sin(a * 10)) +
        3.1 * Math.sin(a * 53 + layer) +
        rng() * 2.4;
      for (let j = 0; j < 9; j++) {
        const f = j / 8,
          fold =
            Math.sin(a * 29 + f * 2.9 + 1.12 * Math.sin(a * 9)) + 0.42 * Math.sin(a * 51 - f * 2.7),
          rad = R - (1 - f) * 43 + fold * (4 + 8 * (1 - f));
        pos.push(
          60 + dx * rad,
          -15 + (topY + 15) * f + fold * Math.sin(Math.PI * f) * 6,
          45 + dz * rad,
        );
        c.set(layer ? '#96adb3' : '#759597');
        c.lerp(
          new T.Color(layer ? '#d0d7ce' : '#aabbab'),
          f * 0.5 + Math.max(0, Math.sin(i * 1.7 + j * 0.71)) * 0.22,
        );
        if (f > 0.85 && topY > (layer ? 98 : 79)) c.lerp(new T.Color('#d5dbcb'), 0.33);
        color.push(c.r, c.g, c.b);
      }
      if (i < n)
        for (let j = 0; j < 8; j++) {
          const k = i * 9 + j;
          ind.push(k, k + 9, k + 1, k + 9, k + 10, k + 1);
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    scene.add(new T.Mesh(g, ranges));
  }
}
export function createLandscape(scene, low = false) {
  // For the finishing pass: the far background of this scene is a sky, to be graded with it.
  (scene.userData.look ??= {}).sky = true;
  const survey = surveyGround();
  scene.add(makeTerrain(survey, low));
  horizons(scene);
  const water = makeWater(survey, scene, low),
    sky = makeSky(),
    grass = makeGrass(survey, low),
    // The light of a scene that has no daylight of its own: a plain noon.
    noon = {
      dark: 0,
      sunAt: new T.Vector3(),
      moonAt: new T.Vector3(0, -1, 0),
      glowAt: new T.Vector3(),
      level: new T.Color(1, 1, 1),
      key: new T.Color(0.8, 0.63, 0.34),
      zenith: new T.Color('#3f8fe6'),
      glow: new T.Color('#fff1d2'),
    };
  scene.add(water.mesh, sky.mesh, ...grass.meshes);
  return {
    /** Once a frame. `sun` points to the light, `fog` is the colour of the haze; `reduced` is
     * true when the player asked for reduced motion: nothing then sways, laps or glitters. */
    update(x, z, clock, camera, sun, day, dusk, fog, reduced = false) {
      // The shadows follow the camera that draws this frame.
      const daylight = daylightOf(scene),
        look = daylight ? daylight.look : noon;
      if (daylight) {
        const y = height(x, z);
        daylight.cover(camera, x, y, z);
        daylight.weather(x, y, z, reduced ? 40 : clock);
      } else {
        noon.sunAt.copy(sun);
        noon.glowAt.copy(sun);
        noon.level.setScalar(0.34 + 0.66 * day);
      }
      grass.update(x, z, clock, reduced, look);
      sky.update(camera, clock, look, fog, reduced);
      water.update(clock, look, fog, reduced);
    },
  };
}
