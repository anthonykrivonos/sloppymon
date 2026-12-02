// Small bounded volumes of incandescent gas. Each source is a single view-facing quad; five
// depth slices integrate the optical thickness of overlapping tongues. Fire lives above its
// wick or gas ring, transmits what is behind it, and holds still with reduced motion.
import * as T from 'three';
export function fireVolume(r, x, y, z, w, h, type = 1, layer = 'glow:flame') {
  const p = [x - w, y, z, x + w, y, z, x + w, y + h, z, x - w, y + h, z];
  r.put(layer, p, [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [1, 1, 1], [0, 1, 2, 0, 2, 3], null, {
    stock: 'flame',
    fire: { x, y, z, w, h, type },
  });
}
export function appendFire(l, nv, base, e, fire) {
  if (!fire && !l.fUV) return;
  if (!l.fUV) {
    l.fUV = Array(base * 4).fill(0);
    l.fOrigin = Array(base * 4).fill(0);
  }
  if (!fire) {
    for (let i = 0; i < nv; i++) {
      l.fUV.push(0, 0, 0, 0);
      l.fOrigin.push(0, 0, 0, 0);
    }
    return;
  }
  const { x, y, z, w, h, type } = fire,
    ox = e[0] * x + e[4] * y + e[8] * z + e[12],
    oy = e[1] * x + e[5] * y + e[9] * z + e[13],
    oz = e[2] * x + e[6] * y + e[10] * z + e[14],
    width = w * Math.hypot(e[0], e[1], e[2]),
    height = h * Math.hypot(e[4], e[5], e[6]);
  for (let i = 0; i < nv; i++) {
    l.fUV.push(i === 1 || i === 2 ? 1 : -1, i >= 2 ? 1 : 0, type, width);
    l.fOrigin.push(ox, oy, oz, height);
  }
  // Source phase comes from its final position (rather than an independent timer per lamp).
}
export function bindFire(g, l) {
  if (!l.fUV) return;
  g.setAttribute('plumeUV', new T.Float32BufferAttribute(l.fUV, 4));
  g.setAttribute('plumeOrigin', new T.Float32BufferAttribute(l.fOrigin, 4));
}
const code = `
 varying vec4 vFire;uniform float flameTime;
 float fHash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
 float fNoise(vec2 p){vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(fHash(a),fHash(a+vec2(1.,0.)),u.x),mix(fHash(a+vec2(0.,1.)),fHash(a+1.),u.x),u.y);}
 vec4 fieldFire(vec4 f){
  float x=f.x,y=f.y,t=flameTime*1.38+f.w, heat=0.,mass=0.;
  for(int i=0;i<5;i++){
   float z=(float(i)-2.)*.32, swirl=fNoise(vec2(y*4.3-t*.78,z*2.2+t*.25));
   float curl=.41*y*(swirl*2.-1.)+.10*y*sin(9.2*y-t*2.1+z*3.);
   float wide=(.59+.25*sin(y*3.9))*pow(max(.001,1.-y),.72);
   float px=(x-curl)/wide,r=length(vec2(px,z));
   float wisps=fNoise(vec2(x*3.6+z*2.1,y*6.2-t*1.32))*.72+fNoise(vec2(x*8.3+z,y*12.-t*2.3))*.28;
   float billow=1.-r-(y*.84+.12)*(wisps-.27);
   float shell=smoothstep(-.04,.25,billow)*smoothstep(-.01,.06,y);
   float rise=smoothstep(-.31,.18,1.-y*(1.67-.86*swirl)-.35*abs(px));
   float channel=1.-.66*(1.-smoothstep(.13,.65,r))*smoothstep(.055,.25,y)*(1.-smoothstep(.41,.81,y));
   float d=shell*rise*(.17+.83*wisps)*channel;mass+=d*.58;
   heat+=d*clamp(.70+.46*(1.-r)-.74*y+.19*(swirl-.5),0.,1.);
  }
  float alpha=1.-exp(-mass*1.52), core=clamp(heat/(mass/.58+.00001),0.,1.);
  vec3 edge=f.z<1.5?vec3(.91,.127,.022):f.z<2.5?vec3(.057,.20,.71):vec3(.25,.087,.53);
  vec3 body=f.z<1.5?vec3(1.87,.56,.067):f.z<2.5?vec3(.13,.78,1.64):vec3(.71,.29,1.23);
  vec3 white=f.z<1.5?vec3(2.9,2.07,.86):f.z<2.5?vec3(1.28,2.15,2.85):vec3(2.1,1.72,2.65);
  vec3 rgb=mix(edge,body,smoothstep(.14,.71,core));rgb=mix(rgb,white,smoothstep(.66,1.,core));return vec4(rgb,alpha);
 }
`;
const shared = new WeakMap();
export function fireMaterial(base, calm, owned = false) {
  if (!owned && shared.has(base)) return shared.get(base);
  const m = owned ? base : base.clone(),
    compile = base.onBeforeCompile,
    look = base.onBeforeRender,
    key = base.customProgramCacheKey(),
    clock = { value: 0.4 };
  m.name = 'Interior · flame and fixtures';
  m.transparent = true;
  m.depthWrite = false;
  m.forceSinglePass = true;
  m.onBeforeRender = function (...args) {
    look.apply(this, args);
    clock.value = calm() ? 0.4 : performance.now() * 0.001;
  };
  m.onBeforeCompile = function (s, ...rest) {
    compile.call(this, s, ...rest);
    s.uniforms.flameTime = clock;
    s.vertexShader =
      'attribute vec4 plumeUV,plumeOrigin;varying vec4 vFire;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
      vFire=vec4(plumeUV.xyz,fract(sin(dot(plumeOrigin.xz,vec2(17.11,29.3)))*845.71)*5.);
      if(plumeUV.z>.5){vec3 o=(modelMatrix*vec4(plumeOrigin.xyz,1.)).xyz;vec2 view=cameraPosition.xz-o.xz;view/=max(.0001,length(view));vec3 p=o+vec3(view.y,0.,-view.x)*plumeUV.x*plumeUV.w+vec3(0.,plumeOrigin.w*plumeUV.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      );
    s.fragmentShader =
      code +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>\nif(vFire.z>.5){vec4 gas=fieldFire(vFire);if(gas.a<.008)discard;diffuseColor.rgb=gas.rgb;diffuseColor.a*=gas.a;}`,
      );
  };
  m.customProgramCacheKey = () => key + ':gas-v1';
  if (!owned) shared.set(base, m);
  return m;
}
