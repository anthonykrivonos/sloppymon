// Reuse spare channels of the previous depth survey for shoreline reflections. There is
// never a read/write feedback loop: the world draws into the full target, then the survey
// is replaced. The low path has neither a survey nor a second view of the world.
import * as T from 'three';
const waters = new WeakMap();
export function registerWater(scene, u) {
  waters.set(scene, {
    u,
    at: new T.Vector3(),
    forward: new T.Vector3(),
    now: new T.Vector3(),
    ready: false,
  });
}
export function prepareWater(scene, camera, valid) {
  const w = waters.get(scene);
  if (!w) return;
  w.u.bankValid.value = Boolean(
    valid &&
      w.ready &&
      camera.isPerspectiveCamera &&
      w.at.distanceToSquared(camera.position) < 16 &&
      camera.getWorldDirection(w.now).dot(w.forward) > 0.94,
  )
    ? 1
    : 0;
}
export function rememberWater(scene, camera, texture) {
  const w = waters.get(scene);
  if (!w || !camera.isPerspectiveCamera) return;
  const u = w.u,
    p = camera.projectionMatrix.elements,
    m = camera.matrixWorld.elements;
  u.bankClip.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  u.bankY.value.set(m[1] / p[0], m[5] / p[5], -m[9], m[13]);
  u.bankSurvey.value = texture;
  w.at.copy(camera.position);
  camera.getWorldDirection(w.forward);
  w.ready = true;
}
export const bankUniforms = () => ({
  bankValid: { value: 0 },
  bankClip: { value: new T.Matrix4() },
  bankY: { value: new T.Vector4() },
  bankSurvey: { value: null },
});
// Trace the reflected ray through the last *lit* picture. Require both a real depth crossing
// and an above-water receiver. Reject occlusion/disocclusion guesses and fade to the surveyed
// bank at screen edges. Reflected sea never feeds back into the sea.
export const bankTrace = `uniform sampler2D bankSurvey;uniform mat4 bankClip;uniform vec4 bankY;uniform float bankValid;
 vec3 unpackBank(vec2 rg){float r=floor(rg.x/16.),g=mod(rg.x,16.)*8.+floor(rg.y/128.),b=mod(rg.y,128.);vec3 v=vec3(r,g,b)/127.;return 2.*v*v;}
 vec3 shoreImage(vec3 start,vec3 dir,vec3 fallback){if(bankValid<.5)return fallback;
 vec4 a=bankClip*vec4(start,1.),b=bankClip*vec4(dir,0.);float t=.32,last=0.;
 for(int i=0;i<13;i++){vec4 q=a+b*t;if(q.w<=.05)break;vec2 uv=q.xy/q.w*.5+.5;
 if(any(lessThan(uv,vec2(.003)))||any(greaterThan(uv,vec2(.997))))break;
 float z=texture2D(bankSurvey,uv).r;
 if(q.w>=z-.025){float lo=last,hi=t;
 for(int j=0;j<4;j++){float m=(hi+lo)*.5;vec4 c=a+b*m;vec2 s=c.xy/c.w*.5+.5;if(c.w>=texture2D(bankSurvey,s).r)hi=m;else lo=m;}
 q=a+b*hi;uv=q.xy/q.w*.5+.5;vec4 hit=texture2D(bankSurvey,uv);float y=bankY.w+hit.r*(dot(uv*2.-1.,bankY.xy)+bankY.z);
 if(y>start.y+.035 && abs(hit.r-q.w)<.16+hi*.035){vec2 edge=min(uv,1.-uv);return mix(fallback,unpackBank(hit.ba),smoothstep(.003,.052,min(edge.x,edge.y)));}}
 last=t;t=t*1.45+.18;}return fallback;}`;
