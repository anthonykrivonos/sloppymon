// A near-lens fade with true sub-pixel coverage when MSAA is available. At half opacity a
// four-sample pixel shows two samples of the crown and two of the world, rather than a black
// or green dot. The single-sample fallback feathers a narrow stable edge, not a broad screen
// door. No transparent sorting, second geometry pass or temporal noise.
import { Vector3 } from 'three';
const anchor = '#include <clipping_planes_fragment>';
export const sightFocus = { value: new Vector3() },
  fadeSamples = { value: 0 };
// 4x4 ordered thresholds; no clock, frame counter or varying world-space hash.
const threshold = `(float(((int(gl_FragCoord.x)^int(gl_FragCoord.y))&1)*8+(int(gl_FragCoord.y)&1)*4+(((int(gl_FragCoord.x)>>1)^(int(gl_FragCoord.y)>>1))&1)*2+((int(gl_FragCoord.y)>>1)&1))+.5)/16.`;
const tube = `float reach=length(sightFocus);if(reach>1.0){vec3 line=sightFocus/reach,at=-vViewPosition;float along=dot(at,line);
 if(along>0. && along<reach-.45){float tube=mix(1.9,.95,along/reach);keep=min(keep,smoothstep(tube*.5,tube,length(at-line*along)));}}`;
const range = (a, b) =>
  `float nearness=length(vViewPosition);float keep=smoothstep(${a.toFixed(2)}, ${b.toFixed(2)}, nearness);`;
const single = `float band=clamp(2.5*fwidth(keep),.035,.14);if(smoothstep(.5-band,.5+band,keep)<${threshold})discard;`;
// Standalone snippets retain their original interfaces and require no additional uniforms.
export const nearFadeGLSL = (a, b) => `${anchor}\n{${range(a, b)}if(keep<1.){${single}}}`;
export const sightFadeGLSL = `{float keep=1.;${tube}if(keep<1.){${single}}}`;
/** Apply in onBeforeCompile. A custom material that calls only this function can opt into the
 * high-quality path with material.alphaToCoverage=true before its first compile. */
export function fadeNearCamera(shader, from, to, sight = false) {
  if (!shader.fragmentShader.includes(anchor)) throw Error('This material cannot fade');
  const tag = `coverage:${from}:${to}:${sight}`;
  if (shader.kantoFade === tag) return; // safe if a kit has already installed precisely this fade
  shader.kantoFade = tag;
  const fade = `${anchor}\n{${range(from, to)}${sight ? tube : ''}
 if(keep<1.){
 #ifdef ALPHA_TO_COVERAGE
 if(fadeSamples>1.5){float scaled=keep*fadeSamples;float samples=floor(scaled)+step(${threshold},fract(scaled));if(samples<.5)discard;diffuseColor.a*=samples/fadeSamples;}else
 #endif
 {${single}}}}`;
  shader.fragmentShader =
    (sight ? 'uniform vec3 sightFocus;\n' : '') +
    'uniform float fadeSamples;\n' +
    shader.fragmentShader.replace(anchor, fade);
  if (shader.uniforms) {
    shader.uniforms.fadeSamples = fadeSamples;
    if (sight) shader.uniforms.sightFocus = sightFocus;
  }
}
export function nearFade(material, from, to, sight = false) {
  material.alphaToCoverage = true;
  const prior = material.onBeforeCompile,
    oldKey = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, r) {
    prior.call(this, shader, r);
    fadeNearCamera(shader, from, to, sight);
  };
  material.customProgramCacheKey = () => `${oldKey}|coverage ${from} ${to} ${sight}`;
  return material;
}
