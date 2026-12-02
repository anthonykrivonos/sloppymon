// One water surface for rivers, lakes and the sea. Refraction transmits the actual rendered
// bed; red, green and blue have different extinction lengths. The reflected sky is the same
// radiance photographed for metal and eyes. On the high path, bridges, buildings and trees
// also reflect when their images are available; offscreen banks come from the terrain survey.
import * as T from 'three';
import { field } from './ground.js';
import { beamUniforms, beamGLSL, columnGLSL } from './weather.js';
import { skyGLSL, skyUniforms, setSky } from './sky.js';
import { sunShadowGLSL } from './shadows.js';
import { bankUniforms, bankTrace, registerWater } from './water-view.js';
const LEVEL = 0.055,
  SWELL = 0.03;
const vertexShader = `varying vec3 vSea;
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
void main(){
 #include <beginnormal_vertex>
 #include <defaultnormal_vertex>
 #include <begin_vertex>
 #include <project_vertex>
 #include <worldpos_vertex>
 #include <shadowmap_vertex>
 #include <fog_vertex>
 vSea=(modelMatrix*vec4(position,1.)).xyz;
}`;
const fragmentShader = (
  N,
  low,
) => `varying vec3 vSea;uniform sampler2D heights,detail,landMap,probePhoto;uniform float clock,lapping,hasProbe;uniform vec3 glintAt,keyTone,levelLight;
${skyGLSL}
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
${columnGLSL}
${beamGLSL}
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${sunShadowGLSL()}
${low ? '' : bankTrace}
vec2 landUV(vec2 p){return (p-vec2(${field.left}.,${field.top}.))/vec2(${field.width}.,${field.depth}.);}
float broadHeight(vec2 uv){if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return -6.;return textureLod(heights,(uv*${N - 1}.+.5)/${N}.,0.).r;}
// The bed is triangular, not bilinear. Sample the very same three vertices as the terrain.
float bedHeight(vec2 uv){if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return -6.;vec2 p=clamp(uv*${N - 1}.,vec2(0.),vec2(${N - 1}.-.001));ivec2 c=ivec2(p);vec2 f=fract(p);bool upper=f.x+f.y>1.;ivec2 k=c+(upper?ivec2(1):ivec2(0));vec2 w=upper?1.-f:f;return texelFetch(heights,k,0).r*(1.-w.x-w.y)+texelFetch(heights,c+(upper?ivec2(0,1):ivec2(1,0)),0).r*w.x+texelFetch(heights,c+(upper?ivec2(1,0):ivec2(0,1)),0).r*w.y;}
vec3 reflectedBank(vec3 dir,vec3 sky){float t=1.3;for(int i=0;i<${low ? 4 : 7};i++){vec3 q=vSea+t*dir;vec2 uv=landUV(q.xz);float h=broadHeight(uv);if(h>q.y+.05){vec3 earth=textureLod(landMap,clamp(uv,0.,1.),1.).rgb*levelLight;return mix(sky,earth,smoothstep(.05,.55,h-q.y)*exp(-.009*t));}t=t*1.8+.8;}return sky;}
void main(){vec2 p=vSea.xz,uv=landUV(p);float t=clock;
 float fetchNoise=texture2D(detail,p*.019).r;
 float swell=.61*sin(t*.9+dot(p,vec2(.11,.07))+fetchNoise)+.39*sin(t*.57+dot(p,vec2(-.06,.13)));
 float depth=${LEVEL}+${SWELL}*swell*lapping-bedHeight(uv);if(depth<=0.)discard;
 vec3 V=cameraPosition-vSea;float dist=length(V);V/=dist;
 vec4 drift=texture2D(detail,p*.062+vec2(t*.009,-t*.006)),chop=texture2D(detail,p*.29+drift.gr*.17-vec2(t*.021,t*.008));
 vec2 slope=vec2(0.);
 #define WAVE(D,F,S,A) slope+=D*(cos(dot(p,D)*F+t*S+2.1*drift.r)*A*F);
 WAVE(vec2(.80,.60),1.35,1.35,.027) WAVE(vec2(-.56,.83),2.38,1.82,.015) WAVE(vec2(.22,-.975),4.95,2.61,.008)
 slope+=(drift.gr-.5)*.15+(chop.gr-.5)*.12;slope*=mix(.68,1.,smoothstep(0.,.8,depth))/(1.+dist*.013);
 vec3 N=normalize(vec3(-slope.x,1.,-slope.y));float lit=sunShadow()*weatherSun(vSea);vec3 H=normalize(V+glintAt);
 float nv=max(.001,dot(N,V)),mirror=.0204+.9796*pow(1.-nv,5.);vec3 R=reflect(-V,N);R.y=max(.003,R.y);R=normalize(R);
 vec3 sky=hasProbe>.5?textureLod(probePhoto,vec2(atan(R.z,R.x)*.15915494+.5,asin(R.y)*.31830989+.5),1.1).rgb:skyTint(R);
 vec3 image=sky;if(mirror>.027){image=reflectedBank(R,image);${low ? '' : 'image=shoreImage(vSea+vec3(0.,.035,0.),R,image);'}}
 // Snell's transmitted angle and Beer–Lambert extinction. Normal blending carries the
 // wavelength-independent share of the true bed; an estimate supplies the coloured residual.
 vec3 ray=refract(-V,N,1./1.333);float path=depth/max(.42,-ray.y);vec3 transmit=exp(-path*vec3(1.25,.49,.37));
 float through=min(transmit.r,min(transmit.g,transmit.b));vec2 bedUV=landUV(p+ray.xz*path);
 vec3 bed=mix(vec3(.49,.415,.29),texture2D(landMap,clamp(bedUV,0.,1.)).rgb,smoothstep(.3,3.,depth));
 vec3 scatter=vec3(.026,.105,.12)*mix(.85,1.08,drift.r);vec3 wetLight=levelLight*mix(.53,1.,lit);
 float line=1.-smoothstep(.005,.066,abs(chop.g-drift.g));vec3 c=(bed*(transmit-through)+scatter*(1.-transmit))*wetLight;
 c+=levelLight*lit*line*.052*exp(-1.3*depth)*smoothstep(.02,.25,depth);
 c=mix(c,image,mirror);float alpha=1.-through*(1.-mirror);
 // A narrow sun path of capillary highlights, not white points scattered everywhere.
 float nh=max(.0,dot(N,H)),a=.047+.022*min(dist*.04,1.),a2=a*a,den=1.+(a2-1.)*nh*nh;
 c+=keyTone*lit*min(6.5,.0026*a2/max(1e-6,den*den))*(.50+.82*chop.a);
 // Broken foam gathers on rising crests on shallow ground; dry land stays dry.
 float edge=1.-smoothstep(.015,.19+.12*drift.g,depth);float crest=smoothstep(.52,.94,sin(depth*13.-t*1.18+drift.r*6.6));
 float lace=smoothstep(.31,.70,chop.g*.58+drift.b*.42);float foam=clamp(edge*(.17+.73*lace)+crest*lace*.54*(1.-smoothstep(.08,.67,depth)),0.,.86)*smoothstep(.0,.035,depth);
 c=mix(c,vec3(.82,.85,.81)*wetLight,foam);alpha=mix(alpha,1.,foam);
 gl_FragColor=vec4(c/max(.0001,alpha),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`;
export function makeWater(survey, scene = null, low = false) {
  const u = {
    ...T.UniformsUtils.merge([T.UniformsLib.lights, T.UniformsLib.fog]),
    ...skyUniforms(),
    ...bankUniforms(),
    ...beamUniforms(),
    heights: { value: survey.heights },
    detail: { value: survey.detail },
    landMap: { value: survey.colour },
    probePhoto: { value: null },
    hasProbe: { value: 0 },
    clock: { value: 0 },
    lapping: { value: 1 },
    glintAt: { value: new T.Vector3(0, 1, 0) },
    keyTone: { value: new T.Color() },
    levelLight: { value: new T.Color() },
  };
  if (scene && !low) registerWater(scene, u);
  const material = new T.ShaderMaterial({
    uniforms: u,
    vertexShader,
    fragmentShader: fragmentShader(survey.heights.image.width, low),
    lights: true,
    fog: true,
    transparent: true,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1900, 1900).rotateX(-Math.PI / 2), material);
  mesh.position.set(50, LEVEL + SWELL, 40);
  mesh.receiveShadow = true;
  mesh.renderOrder = -1;
  return {
    mesh,
    update(clock, look, haze, still = false) {
      u.clock.value = still ? 40 : clock;
      u.lapping.value = still ? 0 : 1;
      u.probePhoto.value = look.radianceMap || null;
      u.hasProbe.value = look.radianceMap ? 1 : 0;
      setSky(u, look, haze);
      u.glintAt.value.copy(look.glowAt);
      u.keyTone.value.copy(look.clearKey || look.key);
      u.levelLight.value.copy(look.clearLevel || look.level);
    },
  };
}
