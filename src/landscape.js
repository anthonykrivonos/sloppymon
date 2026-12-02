// The outdoors: the ground, the water, the sky, the far mountain ranges and the grass, built
// once and moved along with the player. The parts are in src/render/.
import * as T from 'three';
import { daylightOf } from './render/light.js';
import { prepareShelter, registerShelter } from './render/sky-access.js';
import { surveyGround, makeTerrain, terrainCells } from './render/ground.js';
import { terrainWindow } from './render/terrain-window.js';
import { makeWater } from './render/water.js';
import { makeSky } from './render/sky.js';
import { makeGrass } from './render/grass.js';
import { height } from './atlas.js';
import { rangeMaps, coarseAltitude } from './render/range-relief.js';
import { lodgeMaps, lodgeShader } from './render/lodge-detail.js';
import { rangeMesh } from './render/range-mesh.js';
// Two rings of mountains beyond the land, higher to the north-west.
export function horizons(scene) {
  // They take the light of the hour like the land, but always as mountains seen from far off:
  // little difference between their sunny and their shaded side, and a good part of the haze
  // of the horizon, however near the player comes to the edge of the map.
  // The terrain enters the physical sky probe. A Lambert-only backdrop lost most sky fill
  // on slopes facing away from the sun, leaving little but the haze colour behind the lodge.
  const ranges = new T.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.97,
    metalness: 0,
    ...rangeMaps(),
    normalMapType: T.ObjectSpaceNormalMap,
    // Reflectance is in the survey map; a buffer of white vertex colours carried no signal.
    side: T.DoubleSide,
  });
  const local = lodgeMaps(coarseAltitude),
    lamp = scene.userData.look?.lightDir ?? new T.Vector3(0, 1, 0);
  ranges.onBeforeCompile = (s) => {
    lodgeShader(s, local, lamp);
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
      s.fragmentShader
        .replace(
          '#include <lights_fragment_end>',
          '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= diffuseColor.a;',
        )
        .replace(
          '#include <fog_fragment>',
          `#ifdef USE_FOG
          float air=1.-exp(-fogDensity*max(vFogDepth,0.)*.62);
          float oldAir=clamp(air*(1.-.46*smoothstep(10.,100.,ridgeHeight)),.14,.84);
          // Integrate the valley aerosol over the actual ray instead of applying a minimum
          // grey floor to every cleft and crest. The horizontal limit is the local density.
          float lo=max(cameraPosition.y,0.),hi=max(ridgeHeight,0.),dz=hi-lo,H=13.;
          float layer=abs(dz)>.02?H*(exp(-lo/H)-exp(-hi/H))/dz:exp(-lo/H);
          float pathAir=1.-exp(-fogDensity*length(vViewPosition)*(.055+.60*layer));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mix(oldAir,pathAir,layerWeight));
          #endif`,
        );
  };
  const layers = [rangeMesh(0), rangeMesh(1)];
  for (const [layer, { geometry }] of layers.entries()) {
    const mesh = new T.Mesh(geometry, ranges);
    mesh.name = layer ? 'Kanto · high range' : 'Kanto · foothills';
    scene.add(mesh);
  }
  return (frustum) => {
    for (const layer of layers) layer.select(frustum);
  };
}
export function createLandscape(scene, low = false) {
  // For the finishing pass: the far background of this scene is a sky, to be graded with it.
  (scene.userData.look ??= {}).sky = true;
  const survey = surveyGround();
  registerShelter(scene, survey, low);
  const terrain = makeTerrain(survey, low),
    chooseGround = terrainWindow(terrain.geometry, terrainCells);
  scene.add(terrain);
  const chooseRange = horizons(scene);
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
  const clip = new T.Matrix4(),
    frustum = new T.Frustum(),
    prior = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, camera, ...args) {
    prior.call(this, r, s, camera, ...args);
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth);
    chooseGround(frustum);
    chooseRange(frustum);
    grass.select(frustum);
  };
  return {
    /** Once a frame. `sun` points to the light, `fog` is the colour of the haze; `reduced` is
     * true when the player asked for reduced motion: nothing then sways, laps or glitters. */
    update(x, z, clock, camera, sun, day, dusk, fog, reduced = false, brush = null) {
      // The shadows follow the camera that draws this frame.
      const daylight = daylightOf(scene),
        look = daylight ? daylight.look : noon;
      if (daylight) {
        // Capture the planted prototypes before distance culling substitutes their far silhouettes.
        prepareShelter(scene);
        const y = height(x, z);
        daylight.cover(camera, x, y, z);
        daylight.weather(x, y, z, reduced ? 40 : clock);
      } else {
        noon.sunAt.copy(sun);
        noon.glowAt.copy(sun);
        noon.level.setScalar(0.34 + 0.66 * day);
      }
      grass.update(x, z, clock, reduced, look, brush);
      sky.update(camera, clock, look, fog, reduced);
      water.update(clock, look, fog, reduced);
    },
  };
}
