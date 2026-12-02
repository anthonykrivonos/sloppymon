// Static directional sky transfer, in the world's own coordinate system. Integrate the upper
// hemisphere through the actual roof columns and porous leaf crowns at six heights. All moving
// receivers use the SAME field. Never move a probe, change exposure, or redraw when panning.
import * as T from 'three';
import { field } from './ground.js';
import { shelterColumns } from './shelter-columns.js';
const scenes = new WeakMap(),
  empty = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, T.RGBAFormat);
empty.needsUpdate = true;
// A shared array-like sampler binding. Unlike a JS Array, Three does not slice it when cloning
// the built-in material uniforms (and render-target textures themselves must never be cloned).
export const shelterMaps = { 0: empty, 1: empty, 2: empty, length: 3 };
export function registerShelter(scene, survey, low) {
  scenes.set(scene, { survey, low });
}
const uv = `(p.xz-vec2(${field.left}.,${field.top}.))/vec2(${field.width}.,${field.depth}.)`;
const strata = `float shelf(int h){return h==0?.06:h==1?1.4:h==2?2.85:h==3?4.65:h==4?7.1:11.8;}`;
function bake(r, survey, low) {
  const cols = survey,
    n = low ? 288 : 560;
  const target = new T.WebGLRenderTarget(n * 3, n * 2, {
    count: 2,
    depthBuffer: false,
    stencilBuffer: false,
    type: T.UnsignedByteType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  });
  const shader = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    uniforms: {
      columns: { value: cols.volume },
      pigment: { value: cols.colour },
      bed: { value: cols.bed },
    },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: T.NoBlending,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D columns,pigment,bed;layout(location=0) out vec4 aperture;layout(location=1) out vec4 returned;
 ${strata}
 void main(){const int D=${low ? 18 : 32};const int K=${low ? 9 : 12};vec2 grid=gl_FragCoord.xy/${n}.;ivec2 tile=ivec2(grid);vec2 uv=fract(grid);vec4 local=texture(bed,uv);
 aperture=vec4(0.);returned=vec4(0.);if(local.b<.002)return;
 float y=local.r*64.-6.+shelf(tile.y*3+tile.x);vec4 lost=vec4(0.),weight=vec4(0.);float nz=0.,nzWeight=0.,blocked=0.;vec3 bounce=vec3(0.);
 const vec2 inv=1./vec2(${field.width}.,${field.depth}.);
 for(int j=0;j<D;j++){float el=(float(j)+.5)/float(D),ang=float(j)*2.39996323,az=sqrt(1.-el*el);vec3 dir=vec3(cos(ang)*az,el,sin(ang)*az);
   float t0=.11,Tsky=1.;vec3 back=vec3(0.);
   for(int k=0;k<K;k++){float f=float(k+1)/float(K),t1=.11+15.9*f*(.24+.76*f);vec2 at=uv+dir.xz*(.5*(t0+t1))*inv;vec4 v=texture(columns,at);
     if(v.b>0.){float bot=v.r*64.-6.,top=v.g*64.-6.;float through=max(0.,min(y+el*t1,top)-max(y+el*t0,bot))/el;
       if(through>0.){float absorb=v.a>.5?1.-exp(-2.6*v.b*through):v.b*clamp(through/.11,0.,1.);vec3 paint=texture(pigment,at).rgb;
         // Sky reflected by plaster/wood or transmitted and scattered by leaves. This is
         // returned irradiance, not an additive unshadowed point light or a second sun.
         back+=Tsky*absorb*paint*(v.a>.5?.55:.58);Tsky*=1.-absorb;if(Tsky<.006)break;}}
     t0=t1;}
   vec4 w=vec4(dir.y,max(0.,dir.x),max(0.,-dir.x),max(0.,dir.z));float wwest=max(0.,-dir.z);lost+=w*(1.-Tsky);weight+=w;nz+=wwest*(1.-Tsky);nzWeight+=wwest;
   bounce+=back*(.45+.55*el);blocked+=(1.-Tsky)*(.45+.55*el);
 }aperture=lost/weight;returned=vec4(bounce/max(blocked,.0001),nz/nzWeight);}`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), shader);
  mesh.frustumCulled = false;
  const old = r.getRenderTarget(),
    face = r.getActiveCubeFace(),
    mip = r.getActiveMipmapLevel(),
    xr = r.xr.enabled;
  try {
    r.xr.enabled = false;
    r.setRenderTarget(target);
    r.render(mesh, new T.Camera());
  } finally {
    r.setRenderTarget(old, face, mip);
    r.xr.enabled = xr;
    mesh.geometry.dispose();
    shader.dispose();
  }
  target.textures[0].name = 'Visibility of upward and lateral sky';
  target.textures[1].name = 'Local reflected radiance and fourth horizon';
  return target;
}
export function prepareShelter(scene) {
  const s = scenes.get(scene);
  if (s && !s.cols) s.cols = shelterColumns(scene, s.survey, s.low);
}
export function bindSkyAccess(scene, r) {
  const s = scenes.get(scene);
  if (!s) return false;
  if (!s.cols) prepareShelter(scene);
  if (!s.cols.count) return false;
  if (!s.atlas || s.r !== r) {
    s.atlas?.dispose();
    s.r = r;
    s.atlas = bake(r, s.cols, s.low);
    if (!s.release) {
      const refresh = () => {
        s.atlas?.dispose();
        s.atlas = null;
      };
      r.domElement.addEventListener('webglcontextrestored', refresh);
      s.release = () => {
        refresh();
        r.domElement.removeEventListener('webglcontextrestored', refresh);
        for (const t of [s.cols.bed, s.cols.colour, s.cols.volume]) t.dispose();
        scenes.delete(scene);
      };
      scene.addEventListener('dispose', s.release);
    }
    // CPU survey survives a restored context; the two input maps need no GPU storage in play.
    s.cols.volume.dispose();
    s.cols.colour.dispose();
  }
  shelterMaps[0] = s.atlas.textures[0];
  shelterMaps[1] = s.atlas.textures[1];
  shelterMaps[2] = s.cols.bed;
  return true;
}
export const accessGLSL = `uniform sampler2D kantoShelter[3];
 vec2 shelterUV(vec3 p){return clamp(${uv},0.,1.);}
 vec2 onShelf(vec2 uv,float h){vec2 inset=1.5/vec2(textureSize(kantoShelter[0],0));return (clamp(uv,inset,1.-inset)+vec2(mod(h,3.),floor(h/3.)))/vec2(3.,2.);}
 // Ambient-cube cosine lobes keep a wall-facing cheek and a street-facing cheek different.
 // Surfaces looking down still see the actual ground bounce in the scene environment.
 vec3 skyTransfer(vec3 p,vec3 n,out float skylight){skylight=1.;if(kantoShear.z<.5)return vec3(1.);
 vec3 N=n*mat3(viewMatrix);vec2 uv=shelterUV(p+vec3(N.x*.25,0.,N.z*.25));vec4 bed=texture(kantoShelter[2],uv);if(bed.b<.001)return vec3(1.);
 float y=p.y-bed.r*64.+6.+max(0.,N.y)*.10;
 float layer=y<1.4?clamp((y-.06)/1.34,0.,1.):y<2.85?1.+(y-1.4)/1.45:y<4.65?2.+(y-2.85)/1.8:y<7.1?3.+(y-4.65)/2.45:4.+clamp((y-7.1)/4.7,0.,1.);
 float i=floor(layer),a=fract(layer);vec2 u=onShelf(uv,i),v=onShelf(uv,min(i+1.,5.));
 vec4 h=mix(texture(kantoShelter[0],u),texture(kantoShelter[0],v),a),bounce=mix(texture(kantoShelter[1],u),texture(kantoShelter[1],v),a);
 vec3 w=N*N;float oc=w.y*(N.y>0.?h.r:.085*h.r)+.81*(w.x*(N.x>0.?h.g:h.b)+w.z*(N.z>0.?h.a:bounce.a));oc*=1.-smoothstep(11.8,16.,y);
 skylight=1.-clamp(oc,0.,1.);return skylight+oc*bounce.rgb;
 }`;
