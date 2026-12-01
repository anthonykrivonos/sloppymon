// Scenery that comes right up to the camera melts away in a fine dither instead of filling the
// screen: a tree crown between the camera and the player, or grass blades against the lens.
const anchor = '#include <clipping_planes_fragment>';

/** Fragment-shader lines that discard more and more pixels from `to` metres in to `from`. */
export const nearFadeGLSL = (from, to) => `${anchor}
  { float nearness = length(vViewPosition);
    if (nearness < ${to.toFixed(2)}) {
      float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      if (grain > smoothstep(${from.toFixed(2)}, ${to.toFixed(2)}, nearness)) discard;
    } }`;
/** Adds the fade to a shader that three.js is about to compile. */
export function fadeNearCamera(shader, from, to) {
  if (!shader.fragmentShader.includes(anchor)) throw new Error('This material cannot fade');
  shader.fragmentShader = shader.fragmentShader.replace(anchor, nearFadeGLSL(from, to));
}
/** Gives a whole material the fade. */
export function nearFade(material, from, to) {
  material.onBeforeCompile = (shader) => fadeNearCamera(shader, from, to);
  material.customProgramCacheKey = () => `near-fade ${from} ${to}`;
  return material;
}
