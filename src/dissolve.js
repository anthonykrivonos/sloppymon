// Scenery that hides the player melts away in a fine dither instead of filling the screen:
// grass blades against the lens, a tree crown right in front of the camera, and anything soft
// that stands on the line of sight between the camera and the player.
import { Vector3 } from 'three';

const anchor = '#include <clipping_planes_fragment>';
const grain = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))';

/** Fragment-shader lines that discard more and more pixels from `to` metres in to `from`. */
export const nearFadeGLSL = (from, to) => `${anchor}
  { float nearness = length(vViewPosition);
    if (nearness < ${to.toFixed(2)}) {
      float grain = ${grain};
      if (grain > smoothstep(${from.toFixed(2)}, ${to.toFixed(2)}, nearness)) discard;
    } }`;
/** Where the player is, seen from the camera (view space). The world sets it every frame; while
 * it is at the origin nothing is cut. */
export const sightFocus = { value: new Vector3() };
/** Fragment-shader lines that open a tube along the line of sight to the player: wide at the
 * camera, narrow at the player, and never behind them. */
export const sightFadeGLSL = `
  { float reach = length(sightFocus);
    if (reach > 1.0) {
      vec3 line = sightFocus / reach, at = -vViewPosition;
      float along = dot(at, line);
      if (along > 0.0 && along < reach - 0.45) {
        float tube = mix(1.9, 0.95, along / reach);
        if (${grain} > smoothstep(tube * 0.5, tube, length(at - line * along))) discard;
      }
    } }`;
/** Adds the fade to a shader that three.js is about to compile. With `sight`, the shader also
 * clears the line of sight to the player. */
export function fadeNearCamera(shader, from, to, sight = false) {
  if (!shader.fragmentShader.includes(anchor)) throw new Error('This material cannot fade');
  shader.fragmentShader = shader.fragmentShader.replace(
    anchor,
    nearFadeGLSL(from, to) + (sight ? sightFadeGLSL : ''),
  );
  if (sight) {
    shader.fragmentShader = 'uniform vec3 sightFocus;\n' + shader.fragmentShader;
    if (shader.uniforms) shader.uniforms.sightFocus = sightFocus;
  }
}
/** Gives a whole material the fade. */
export function nearFade(material, from, to, sight = false) {
  material.onBeforeCompile = (shader) => fadeNearCamera(shader, from, to, sight);
  material.customProgramCacheKey = () => `near-fade ${from} ${to} ${sight}`;
  return material;
}
