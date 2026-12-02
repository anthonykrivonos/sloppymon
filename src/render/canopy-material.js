// In one instanced draw, a trunk is solid and each fixed shoot transmits sun through actual
// leaf-sized holes. Three's native camera and shadow passes both get the identical map and UVs.
import * as T from 'three';
import { SURF } from './surfaces.js';
import { fieldMaterial } from './surfaces/shader.js';
import { canopyAtlas, barkUV } from './canopy-atlas.js';
const cache = [];
export function crownMaterial(sight = false) {
  const key = +sight;
  if (cache[key]) return cache[key];
  const m = fieldMaterial('printed broadleaf', SURF, { sight, double: true }),
    prior = m.onBeforeCompile,
    name = m.customProgramCacheKey();
  m.defines.SF_CROWN_PRINT = 1;
  m.map = canopyAtlas();
  m.alphaTest = 0.5;
  m.onBeforeCompile = (s, r) => {
    prior.call(m, s, r);
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      `if(sfKind==S_leaf)sfViewFlow=sfModel*(sfFlow/sfScale);\n#include <project_vertex>`,
    );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `vec4 sprig=vec4(.5,.5,.5,1.);float cut=1.;
      if(sfKind==S_leaf){sprig=texture2D(map,vMapUv);float feather=clamp(.52*fwidth(sprig.a),.025,.36);
        cut=smoothstep(.5-feather,.5+feather,sprig.a);if(cut<.002)discard;
        float chlorophyll=sprig.b-.50;diffuseColor.rgb*=vec3(1.)+chlorophyll*vec3(1.02,.77,.53);}`,
      )
      .replace(
        '#include <alphatest_fragment>',
        sight
          ? 'if(fadeSamples>1.5)diffuseColor.a*=cut;else if(cut<.5)discard;'
          : 'if(cut<.5)discard;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        if(sfKind==S_leaf){vec3 longAxis=sfViewFlow-normal*dot(sfViewFlow,normal);longAxis*=inversesqrt(max(.0001,dot(longAxis,longAxis)));
          vec2 curl=(sprig.rg-.5)*1.8;normal=normalize(normal+cross(longAxis,normal)*curl.x+faceDirection*longAxis*curl.y);}`,
      );
  };
  m.customProgramCacheKey = () => name + '|branch-print-1';
  return (cache[key] = m);
}
// The scenery baker concatenates vertices without reindexing them. Don't allocate generic UVs
// for every house or rock; mixed parts receive the opaque bark texel in both shadow and beauty.
export function carryCrownChart(geo, parts) {
  if (!parts.some(({ g }) => g.attributes.crownUv)) return;
  let a = parts.length === 1 ? parts[0].g.attributes.crownUv : null;
  if (!a) {
    const buf = new Float32Array(2 * geo.attributes.position.count).fill(barkUV);
    let at = 0;
    for (const { g, p } of parts) {
      if (g.attributes.crownUv) buf.set(g.attributes.crownUv.array, at);
      at += p.count * 2;
    }
    a = new T.BufferAttribute(buf, 2);
  }
  geo.setAttribute('uv', a);
  geo.setAttribute('crownUv', a);
}
