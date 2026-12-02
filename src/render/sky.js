// The visible dome, the environment used by physical materials and the sea all see the same
// sky. The sun, moon and stars stay at display resolution even on the cheap path.
import * as T from 'three';
import { scatterGLSL } from './atmosphere.js';
import { cloudTexture, columnGLSL } from './weather.js';
export const skyGLSL = `uniform vec3 skyZenith,skyHaze,skyGlow,skyLamp,skySolar;uniform float skyNight;
${scatterGLSL}
float skyHazed(vec3 d){return .78*exp(-22.*max(d.y,0.));}
vec3 skyTint(vec3 d){return mix(airLight(d),skyHaze,skyHazed(d));}`;
export const skyUniforms = () => ({
  skyZenith: { value: new T.Color() },
  skyHaze: { value: new T.Color() },
  skyGlow: { value: new T.Color() },
  skyLamp: { value: new T.Vector3(0, 1, 0) },
  skySolar: { value: new T.Vector3(0, 1, 0) },
  skyNight: { value: 0 },
  skyEye: { value: new T.Vector3() },
  kantoCloudWater: { value: cloudTexture() },
});
export function setSky(u, look, haze) {
  u.skyZenith.value.copy(look.zenith);
  u.skyHaze.value.copy(haze);
  u.skyGlow.value.copy(look.glow);
  u.skyLamp.value.copy(look.glowAt);
  u.skySolar.value.copy(look.sunAt);
  u.skyNight.value = look.dark;
  if (look.skyEye) u.skyEye.value.copy(look.skyEye);
  else u.skyEye.value.set(0, 0, 0);
}
const noise = `float hash2(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash3(vec3 q){q=fract(q*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float soft(vec2 p){vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(k),hash2(k+vec2(1,0)),f.x),mix(hash2(k+vec2(0,1)),hash2(k+1.),f.x),f.y);}
float billow(vec2 p){mat2 rot=mat2(.83,-.56,.56,.83);float v=.54*soft(p);p=rot*p*2.03+4.8;v+=.26*soft(p);p=rot*p*2.07-6.1;v+=.13*soft(p);return v+.07*soft(rot*p*2.14);}`;
// Density gradients towards the lamp give a lit and a shaded side. Transmission at cloud
// edges and a high streak layer soften the disc; below horizontal, the land probe takes over.
export const cloudGLSL =
  noise +
  columnGLSL +
  `uniform vec3 skyEye;
 vec4 skyWeather(vec3 d,float clock,vec3 source,vec3 clearSky){
 if(d.y<=0.)return vec4(clearSky,1.);vec2 uv=cloudUV(skyEye,d,clock);
 vec2 mass=texture2D(kantoCloudWater,uv).rg;float through=cloudT(mass,1./max(.42,d.y));
 float ahead=texture2D(kantoCloudWater,uv+skyLamp.xz*.013).r;
 float edge=1.-mass.r,solar=max(dot(d,skyLamp),0.);
 float self=exp(-1.7*max(0.,ahead-.75*mass.r)-.82*mass.r);
 vec3 cloud=skyZenith*.24+skyHaze*.15+source*(self*(.70+.30*max(skyLamp.y,0.))+edge*pow(solar,13.)*.55);
 return vec4(mix(clearSky,cloud,(1.-through)*smoothstep(.0,.105,d.y)),through);
}`;
const vertexShader = `varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`;
const fragmentShader = `varying vec3 vDir;uniform float clock,still,hasPhoto;uniform vec3 moonAt,sunDisc,cloudLight;uniform sampler2D photo;
${skyGLSL}
${cloudGLSL}
void main(){vec3 d=normalize(vDir);vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);
 vec3 clearSky=hasPhoto>.5?textureLod(photo,uv,0.).rgb:skyTint(d);
 vec4 weather=skyWeather(d,clock,cloudLight,clearSky);
 vec3 c=weather.rgb;
 // Fine edges are evaluated at screen resolution instead of enlarging the probe's texels.
 float cloudy=(1.-weather.a)*smoothstep(.035,.20,d.y);
 if(cloudy>.01){vec2 fine=d.xz/(.115+d.y)*22.+vec2(.033,-.014)*clock;float grit=billow(fine);c*=1.+cloudy*(grit-.5)*.29;}
 float above=smoothstep(-.008,.01,d.y),open=weather.a*above;
 float ds=length(d-skySolar),dm=length(d-moonAt),edge=max(.00015,.65*length(fwidth(d)));
 // Physical angular diameters: about half a degree, with an anti-aliased edge.
 c+=sunDisc*(1.-smoothstep(.00465-edge,.00465+edge,ds))*open;
 if(skyNight>.01){vec3 q=d*103.;vec3 cell=floor(q);float seed=hash3(cell);if(seed>.86){vec3 pt=.16+.68*vec3(hash3(cell+7.1),hash3(cell+13.7),hash3(cell+29.3));float rad=.065+.075*hash3(cell+11.);
  float point=1.-smoothstep(.0,rad,length(fract(q)-pt));float beat=1.-.13*(1.-still)*(1.+sin(clock*(1.3+2.*seed)+seed*84.));
  c+=mix(vec3(.74,.84,1.),vec3(1.,.85,.67),seed)*point*beat*skyNight*open*smoothstep(.015,.16,d.y)*(.25+1.3*seed);}
 if(dm<.007){vec3 side=normalize(cross(moonAt,vec3(0,1,0))),top=cross(side,moonAt);vec2 disk=vec2(dot(d,side),dot(d,top))/.00475;
  float maria=smoothstep(.40,.66,billow(disk*1.9+3.));float lambert=.4+.6*max(0.,dot(vec3(disk,sqrt(max(0.,1.-dot(disk,disk)))),normalize(vec3(.26,.24,1.))));
  c=mix(c,vec3(1.45,1.5,1.49)*(1.-.27*maria)*lambert,(1.-smoothstep(.00475-edge,.00475+edge,dm))*open*skyNight);}}
 // Under the distant horizon show air, not the terrain-coloured underside of the IBL probe.
 c=mix(skyHaze,c,smoothstep(-.015,.035,d.y));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function makeSky() {
  const u = {
    ...skyUniforms(),
    clock: { value: 0 },
    still: { value: 0 },
    hasPhoto: { value: 0 },
    photo: { value: null },
    moonAt: { value: new T.Vector3(0, 1, 0) },
    sunDisc: { value: new T.Color() },
    cloudLight: { value: new T.Color() },
  };
  const mesh = new T.Mesh(
    new T.SphereGeometry(820, 28, 16),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader,
      fragmentShader,
      side: T.BackSide,
      depthWrite: false,
    }),
  );
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  return {
    mesh,
    update(camera, clock, look, haze, still = false) {
      mesh.position.copy(camera.position);
      look.skyClock = u.clock.value = still ? 40 : clock;
      u.still.value = +still;
      (look.skyEye ??= new T.Vector3()).copy(camera.position);
      u.photo.value = look.clearAir || null;
      u.hasPhoto.value = look.clearAir ? 1 : 0;
      setSky(u, look, haze);
      u.moonAt.value.copy(look.moonAt);
      u.sunDisc.value.copy(look.glow).multiplyScalar(look.sunAt.y > -0.01 ? 24 : 0);
      u.cloudLight.value.copy(look.clearLevel || look.level).multiplyScalar(1.12);
    },
  };
}
