// Intersect a solar ray with the actual glazing rectangle. Only the solar term is cut:
// windows still admit diffuse sky when the sun is behind the wall or behind cloud.
import * as T from 'three';
const ray = new Float32Array(4),
  radii = new Float32Array(4),
  rects = [new Float32Array(4), new Float32Array(4)],
  planes = [new Float32Array(4), new Float32Array(4)];
export const windowUniforms = () => ({
  kantoRoomRay: { value: ray },
  kantoRadii: { value: radii },
  kantoWindowA: { value: rects[0] },
  kantoWindowB: { value: rects[1] },
  kantoFrameA: { value: planes[0] },
  kantoFrameB: { value: planes[1] },
});
const declarations = `uniform vec4 kantoRoomRay,kantoWindowA,kantoWindowB,kantoFrameA,kantoFrameB;`;
export const windowSunGLSL = `
#if NUM_SPOT_LIGHTS > 0
 uniform vec4 kantoRadii;
 // Finite disc, not a point of infinite luminance: on axis E is proportional to R²/(d²+R²).
 float emitterArea(vec3 delta,float radius2){float d2=max(.01,dot(delta,delta));return d2/(d2+radius2);}
#endif
#if NUM_SPOT_LIGHTS > 0 && NUM_DIR_LIGHTS > 0
 ${declarations}
 float paneBeam(vec3 p,vec4 rect,vec4 frame){if(rect.w<=0.)return 0.;vec3 n=vec3(frame.x,0.,frame.y);float c=dot(kantoRoomRay.xyz,n);if(c>-.055)return 0.;float t=dot(rect.xyz-p,n)/c;if(t<=0.)return 0.;vec3 q=p+t*kantoRoomRay.xyz-rect.xyz;
 vec2 edge=vec2(rect.w,frame.z)-abs(vec2(dot(q,vec3(n.z,0.,-n.x)),q.y));float radius=.018+.007*t/max(.35,-c);return smoothstep(-radius,radius,min(edge.x,edge.y));}
#endif`;
export function windowFlux(shader) {
  const insert = (hook, code) => (shader = shader.replace(hook, hook + '\n' + code + '\n'));
  insert(
    'getDirectionalLightInfo( directionalLight, directLight );',
    `#if NUM_SPOT_LIGHTS > 0 && UNROLLED_LOOP_INDEX == 0
 if(kantoRoomRay.w>.5){vec3 p=cameraPosition+geometryPosition*mat3(viewMatrix);directLight.color*=max(paneBeam(p,kantoWindowA,kantoFrameA),paneBeam(p,kantoWindowB,kantoFrameB));}
#endif`,
  );
  insert(
    'getSpotLightInfo( spotLight, geometryPosition, directLight );',
    `if(kantoRadii.w>.5)directLight.color*=emitterArea(spotLight.position-geometryPosition,UNROLLED_LOOP_INDEX==0?kantoRadii.x:kantoRadii.y);`,
  );
  insert(
    'getPointLightInfo( pointLight, geometryPosition, directLight );',
    `#if NUM_SPOT_LIGHTS > 0
 if(kantoRadii.w>.5)directLight.color*=emitterArea(pointLight.position-geometryPosition,kantoRadii.z);
#endif`,
  );
  return shader;
}
// A legacy room can have a solid fused wall behind a decorative window. Perforate ONLY the
// backing in its shadow draw, not shelves, curtains, people or the actual colour geometry.
export function paneDepth() {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  m.name = 'Indoor shadow through glazing';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, windowUniforms());
    s.vertexShader =
      'varying vec3 paneWorld;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n paneWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
      );
    s.fragmentShader =
      declarations +
      `varying vec3 paneWorld;
 bool backing(vec4 rect,vec4 frame){if(rect.w<=0.)return false;vec3 n=vec3(frame.x,0.,frame.y);float side=dot(paneWorld-rect.xyz,n),dn=dot(kantoRoomRay.xyz,n);if(side>=-.010||side<-.85||dn>=-.055)return false;vec3 q=paneWorld-rect.xyz-kantoRoomRay.xyz*(side/dn);return abs(dot(q,vec3(n.z,0.,-n.x)))<=rect.w&&abs(q.y)<=frame.z;}
 ` +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\n if(kantoRoomRay.w>.5&&(backing(kantoWindowA,kantoFrameA)||backing(kantoWindowB,kantoFrameB)))discard;',
      );
  };
  m.customProgramCacheKey = () => 'room-window-depth-v1';
  return m;
}
export function bindWindows(scene) {
  const before = scene.onBeforeRender,
    after = scene.onAfterRender;
  scene.onBeforeRender = function (...a) {
    before.apply(this, a);
    const l = this.userData.look,
      w = l.roomPlan?.windows || [],
      dir = l.solarRay;
    radii[0] = w[0] ? w[0].area / Math.PI : 0.22;
    radii[1] = w[1] ? w[1].area / Math.PI : 0.22;
    radii[2] = 0.035;
    radii[3] = 1;
    if (!dir || !w.length) {
      ray[3] = 0;
      return;
    }
    dir.toArray(ray);
    ray[3] = 1;
    for (let i = 0; i < 2; i++) {
      const e = w[i],
        r = rects[i],
        p = planes[i];
      if (!e) {
        r[3] = 0;
        continue;
      }
      e.p.toArray(r);
      r[3] = e.w * 0.5;
      p[0] = e.n.x;
      p[1] = e.n.z;
      p[2] = e.h * 0.5;
    }
  };
  scene.onAfterRender = function (...a) {
    ray[3] = radii[3] = 0;
    after.apply(this, a);
  };
  scene.addEventListener('dispose', () => {
    scene.onAfterRender = after;
  });
}
