// A linear-radiance probe, not a capture of the game. A tiny lat-long photograph of our sky
// and ground (indoors: window, plaster and ceiling practicals) is importance-filtered into
// three's native CubeUV roughness levels. Two small GPU draws when the light moves, never six
// redraws of the field, no readback, no PMREM allocation or material recompilation at dusk.
import * as T from 'three';
import { skyGLSL, cloudGLSL, skyUniforms, setSky } from './sky.js';
import { roomPortalsGLSL, portalUniforms, setPortals } from './room-light.js';
import { cloudPhase } from './weather.js';
const uvVertex = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const capture = `varying vec2 vUv;uniform vec3 bounce,cloudLight;uniform float clock,room,lamps;
${skyGLSL}
${cloudGLSL}
${roomPortalsGLSL}
#ifdef AIR_PLATE
layout(location=1) out highp vec4 air;
#endif
void main(){float az=(vUv.x-.5)*6.2831853,el=(vUv.y-.5)*3.14159265;
 vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
 vec3 clearSky=d.y>-.045?skyTint(d):skyHaze;
 #ifdef AIR_PLATE
 air=vec4(clearSky,1.);
 #endif
 vec4 weather=d.y>-.045?skyWeather(d,clock,cloudLight,clearSky):vec4(0.,0.,0.,1.);
 vec3 sky=weather.rgb;
 vec3 terrain=bounce*(.81+.19*max(0.,dot(d.xz,skyLamp.xz)));
 vec3 c=mix(terrain,sky,smoothstep(-.045,.035,d.y));
 if(room>.5){
  // Intersect a small light stage: diffuse floor and walls, a real angular opening towards
  // the window and the reflected ceiling strips. Different angular sizes for rooms and halls.
  vec3 bounds=mix(vec3(4.,2.3,3.9),vec3(6.8,3.8,6.),room-1.);
  vec3 t=bounds/max(abs(d),vec3(.0001));vec3 hit=d*min(t.x,min(t.y,t.z));
  float ceiling=step(t.y,min(t.x,t.z))*step(0.,d.y),floorLit=step(t.y,min(t.x,t.z))*(1.-step(0.,d.y));
  float windowPane=step(t.x,min(t.y,t.z))*step(d.x,0.)*(1.-smoothstep(.98,1.04,abs(hit.y-.2)))*(1.-smoothstep(1.44,1.5,abs(hit.z+.35)));
  windowPane*=smoothstep(.03,.07,abs(hit.z+.35))*smoothstep(.025,.05,abs(hit.y-.2));
  float practical=ceiling*(1.-smoothstep(.18,.23,abs(abs(hit.x)-bounds.x*.38)))*(1.-smoothstep(1.45,1.55,abs(hit.z)));
  if(room<1.5){windowPane=max(windowAt(d,windowA,planeA),windowAt(d,windowB,planeB));
   practical=hasFixture>.5?smoothstep(.995,.9992,dot(d,fixtureAt)):ceiling*.045;}
  vec3 stone=mix(vec3(.33,.325,.30),vec3(.17,.14,.115),floorLit);
  c=stone*(.18+.62*lamps+.15*cloudLight)+ceiling*vec3(.13)*lamps;
  c=mix(c,sky*(room<1.5?2.65:1.18),windowPane)+practical*vec3(3.9,3.55,3.0)*lamps;
 }
 gl_FragColor=vec4(max(c,vec3(0.)),weather.a);}`;
const prefilter = `varying vec3 ray;varying float rough;uniform sampler2D photo;uniform float photoWidth;
 vec3 readSky(vec3 d,float lod){vec2 uv=vec2(atan(d.z,d.x)*.159154943+.5,asin(clamp(d.y,-1.,1.))*.318309886+.5);return textureLod(photo,uv,lod).rgb;}
 void main(){vec3 n=normalize(ray);if(rough<.01){gl_FragColor=vec4(readSky(n,0.),1.);return;}
 vec3 x=normalize(cross(abs(n.y)>.95?vec3(1,0,0):vec3(0,1,0),n)),y=cross(n,x);float a=rough*rough,a2=a*a;
 vec3 sum=vec3(0.);float weight=0.;
 // A fixed Hammersley sequence, GGX for specular, cosine hemisphere for diffuse. Source
 // mip widths come from sample solid angle; this keeps ceiling reflections clean at rough mips.
 for(int i=0;i<32;i++){ // explicit base-two radical inverse below
 float u=(float(i)+.5)/32.;float v=float(((i&1)<<4)|((i&2)<<2)|(i&4)|((i&8)>>2)|((i&16)>>4))/32.;float phi=6.2831853*v;
 float ct=rough>.999?sqrt(1.-u):sqrt((1.-u)/(1.+(a2-1.)*u));float st=sqrt(max(0.,1.-ct*ct));
 vec3 h=x*(st*cos(phi))+y*(st*sin(phi))+n*ct;vec3 l=rough>.999?h:reflect(-n,h);float nl=dot(n,l);if(nl<=0.)continue;
 float den=ct*ct*(a2-1.)+1.;float pdf=rough>.999?ct*.318309886:a2/(12.56637*den*den);
 float lod=clamp(.5*log2(photoWidth*photoWidth/(32.*max(pdf,.00001)*30.)),0.,6.);
 float w=rough>.999?1.:nl;sum+=w*readSky(l,lod);weight+=w;}
 gl_FragColor=vec4(sum/max(weight,.0001),1.);}`;
const roughness = [1, 0.8, 2 / 3, 8 / 15, 0.4, 0.305, 0.21];
// Inverse of getUV() in three's cube_uv_reflection_fragment, including its one-texel gutter.
function atlas(size) {
  const max = Math.log2(size),
    width = 3 * Math.max(112, size),
    height = 4 * size,
    p = [],
    r = [],
    a = [],
    idx = [];
  for (let mip = max; mip >= -2; mip--) {
    const s = 2 ** Math.max(4, mip),
      dx = mip < 4 ? (4 - mip) * 48 : 0,
      dy = 4 * (size - s),
      v = mip === max ? 0 : mip > 4 ? 2 ** (-mip / 2) / 1.16 : roughness[mip + 2];
    for (let face = 0; face < 6; face++) {
      const k = p.length / 3;
      for (const [u, w] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]) {
        const x = ((2 * u - 1) * s) / (s - 2),
          y = ((2 * w - 1) * s) / (s - 2);
        p.push(
          (2 * (dx + ((face % 3) + u) * s)) / width - 1,
          (2 * (dy + (Math.floor(face / 3) + w) * s)) / height - 1,
          0,
        );
        r.push(
          ...[
            [1, y, x],
            [-x, 1, -y],
            [-x, y, 1],
            [-1, y, -x],
            [-x, -1, y],
            [x, y, -1],
          ][face],
        );
        a.push(v);
      }
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  const g = new T.BufferGeometry();
  for (const [name, arr, n] of [
    ['position', p, 3],
    ['direction', r, 3],
    ['filterWidth', a, 1],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(arr, n));
  g.setIndex(idx);
  return g;
}
const material = (vertexShader, fragmentShader, uniforms) =>
  new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: T.NoBlending,
  });
const seenOutside = new WeakMap();
/** Installs scene.environment immediately. sample() returns sky vectors in linear space. */
export function installProbe(scene, kind, low, sample) {
  const face = low ? 32 : 64,
    width = face * (kind !== 'field' ? 4 : low ? 5 : 8),
    room = kind === 'room' ? 1 : kind === 'hall' ? 2 : 0;
  const options = {
    type: T.HalfFloatType,
    colorSpace: T.LinearSRGBColorSpace,
    depthBuffer: false,
    stencilBuffer: false,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  };
  const photo = new T.WebGLRenderTarget(width, width / 2, { ...options, count: room ? 1 : 2 }),
    target = new T.WebGLRenderTarget(3 * Math.max(face, 112), 4 * face, options);
  photo.texture.generateMipmaps = true;
  photo.texture.minFilter = T.LinearMipmapLinearFilter;
  photo.texture.wrapS = T.RepeatWrapping;
  target.texture.mapping = T.CubeUVReflectionMapping;
  target.texture.name = `Kanto ${kind} radiance`;
  scene.environment = target.texture;
  (scene.userData.look ??= {}).radianceMap = photo.texture;
  if (!room) {
    scene.userData.look.clearAir = photo.textures[1];
    photo.textures[1].wrapS = T.RepeatWrapping;
  }
  const u = {
    ...skyUniforms(),
    ...portalUniforms(),
    bounce: { value: new T.Color() },
    cloudLight: { value: new T.Color() },
    clock: { value: 0 },
    room: { value: room },
    lamps: { value: 1 },
  };
  const first = new T.Mesh(new T.PlaneGeometry(2, 2), material(uvVertex, capture, u));
  if (!room) first.material.defines = { AIR_PLATE: 1 };
  first.frustumCulled = false;
  const second = new T.Mesh(
    atlas(face),
    material(
      `attribute vec3 direction;attribute float filterWidth;varying vec3 ray;varying float rough;void main(){ray=direction;rough=filterWidth;gl_Position=vec4(position.xy,0.,1.);}`,
      prefilter,
      { photo: { value: photo.texture }, photoWidth: { value: width } },
    ),
  );
  second.frustumCulled = false;
  const camera = new T.Camera(),
    prior = scene.onBeforeRender;
  const eye = new T.Vector3(Infinity, 0, 0);
  let hour = NaN,
    wind = NaN,
    strength = NaN,
    sourcePlan = null,
    context = null,
    canvas = null;
  const refresh = () => {
    context = null;
  };
  scene.onBeforeRender = function (r, ...args) {
    prior.call(this, r, ...args);
    const local = sample(),
      look = room && !local.explicit ? seenOutside.get(r) || local : local;
    if (!room) seenOutside.set(r, look);
    else if (local.explicit) {
      const seen = seenOutside.get(r);
      local.skyClock = seen?.skyClock ?? 40;
      const anchor = (local.skyEye ??= new T.Vector3());
      if (seen?.skyEye) anchor.copy(seen.skyEye);
      cloudPhase(local, anchor.x, anchor.y, anchor.z, local.skyClock);
    }
    const indoor = scene.userData.look,
      plan = room === 1 ? indoor.roomPlan : null;
    if (room === 1) indoor.roomExposure?.(look);
    const h = look.seconds || 0,
      t = look.skyClock || 0,
      l = room ? (scene.userData.look?.lampLevel ?? 1) : 1;
    if (
      r.getContext() === context &&
      Math.abs(h - hour) < (low ? 6 : 1.6) &&
      Math.abs(t - wind) < (low ? 12 : 4) &&
      l === strength &&
      sourcePlan === plan &&
      (!look.skyEye || eye.distanceToSquared(look.skyEye) < (low ? 36 : 9))
    )
      return;
    context = r.getContext();
    if (canvas !== r.domElement) {
      canvas?.removeEventListener('webglcontextrestored', refresh);
      canvas = r.domElement;
      canvas.addEventListener('webglcontextrestored', refresh);
    }
    if (look.skyEye) eye.copy(look.skyEye);
    hour = h;
    wind = t;
    strength = l;
    sourcePlan = plan;
    if (room === 1) setPortals(u, plan);
    const type = r.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType;
    for (const tex of photo.textures) tex.type = type;
    target.texture.type = type;
    setSky(u, look, look.haze);
    u.clock.value = t;
    u.cloudLight.value.copy(look.clearLevel || look.level).multiplyScalar(1.12);
    u.bounce.value.setRGB(0.13, 0.125, 0.085).multiply(look.level);
    u.lamps.value = l;
    const prev = r.getRenderTarget(),
      cube = r.getActiveCubeFace(),
      mip = r.getActiveMipmapLevel(),
      xr = r.xr.enabled;
    try {
      r.xr.enabled = false;
      r.setRenderTarget(photo);
      r.render(first, camera);
      r.setRenderTarget(target);
      r.render(second, camera);
    } finally {
      r.setRenderTarget(prev, cube, mip);
      r.xr.enabled = xr;
    }
  };
  const dispose = () => {
    scene.onBeforeRender = prior;
    canvas?.removeEventListener('webglcontextrestored', refresh);
    if (scene.environment === target.texture) scene.environment = null;
    if (scene.userData.look?.radianceMap === photo.texture) scene.userData.look.radianceMap = null;
    for (const o of [first, second]) {
      o.geometry.dispose();
      o.material.dispose();
    }
    if (!room && scene.userData.look.clearAir === photo.textures[1])
      scene.userData.look.clearAir = null;
    photo.dispose();
    target.dispose();
    scene.removeEventListener('dispose', dispose);
  };
  scene.addEventListener('dispose', dispose);
  return dispose;
}
