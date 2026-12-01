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
    color: '#93a6dc',
    vertexColors: true,
    side: T.DoubleSide,
  });
  ranges.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.6));',
      )
      // Hazed at least as much as land 250 m away.
      .replace(
        '#include <fog_fragment>',
        `{float thin=exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp((thin-.45)/max(thin,.001),0.,1.));}
#include <fog_fragment>`,
      );
  };
  const rng = rand32(71);
  for (let layer = 0; layer < 2; layer++) {
    const n = 170,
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
        15 * Math.sin(a * 9 + layer * 0.8) +
        10 * Math.sin(a * 17 - 0.7) +
        8 * Math.cos(a * 24 + layer * 0.98) +
        rng() * 9;
      for (let j = 0; j < 4; j++) {
        const f = j / 3,
          rad = R + (1 - f) * 32 + Math.sin(i * 0.67 + j) * 7;
        pos.push(60 + dx * rad, -15 + (topY + 15) * f, 45 + dz * rad);
        c.set(layer ? '#96adb3' : '#759597');
        c.lerp(
          new T.Color(layer ? '#d0d7ce' : '#aabbab'),
          f * 0.5 + Math.max(0, Math.sin(i * 1.7 + j * 0.71)) * 0.22,
        );
        if (f > 0.85 && topY > (layer ? 98 : 79)) c.lerp(new T.Color('#d5dbcb'), 0.33);
        color.push(c.r, c.g, c.b);
      }
      if (i < n)
        for (let j = 0; j < 3; j++) {
          let k = i * 4 + j;
          ind.push(k, k + 1, k + 4, k + 4, k + 1, k + 5);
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
  scene.add(makeTerrain(survey));
  horizons(scene);
  const water = makeWater(survey),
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
      grass.update(x, z, clock, reduced);
      // The shadows follow the camera that draws this frame.
      const daylight = daylightOf(scene),
        look = daylight ? daylight.look : noon;
      if (daylight) daylight.cover(camera, x, height(x, z), z);
      else {
        noon.sunAt.copy(sun);
        noon.glowAt.copy(sun);
        noon.level.setScalar(0.34 + 0.66 * day);
      }
      sky.update(camera, clock, look, fog, reduced);
      water.update(clock, look, fog, reduced);
    },
  };
}
