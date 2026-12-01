// A daylight-calibrated neutral negative. Author ordinary sRGB swatches as linear albedo.
// Exposure is one, middle grey is untouched, and only highlights above diffuse paint enter
// the shoulder. One scale for all channels preserves hue. Both the direct and HDR paths use it.
import * as T from 'three';
const slot = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
const original = T.ShaderChunk.tonemapping_pars_fragment;
export const gradeDefaults = Object.freeze({ shoulder: 0.82 });
export function gradeGLSL(p = gradeDefaults) {
  const knee = Number(p.shoulder).toFixed(4);
  return `vec3 KantoFilm(vec3 light){
 vec3 c=max(light,vec3(0.));float peak=max(c.r,max(c.g,c.b));
 if(peak<=${knee})return c;
 float head=1.-${knee},over=peak-${knee};
 float mapped=${knee}+head*over/(over+head);
 return c*(mapped/peak);
}`;
}
export function installGrade(p = gradeDefaults) {
  if (!original.includes(slot)) throw Error('Unsupported three tone mapping chunk');
  T.ShaderChunk.tonemapping_pars_fragment = original.replace(
    slot,
    gradeGLSL(p) +
      '\nvec3 CustomToneMapping(vec3 color){return KantoFilm(color*toneMappingExposure);}',
  );
}
installGrade();
