import * as T from 'three';
import './render/grade.js';
import { prepareWater, rememberWater } from './render/water-view.js';
import { updateInteriorSky } from './render/light.js';
import { actorShadowPass } from './render/actor-shadows.js';
import { fadeSamples } from './dissolve.js';
import { FOCUS_MARK_LAYER, farDisc, pictureTags } from './render/optics.js';
// The finishing pass. The scene is drawn once into a floating-point picture, then:
//   1. at half size: what is brighter than a sunlit wall (the start of the bloom), and a small
//      survey of how far away each point is;
//   2. the bloom again at an eighth of the size, for the wide part of the glow;
//   3. at half size: the bloom levels joined, and soft occlusion where surfaces meet, measured
//      from the survey;
//   4. one last pass adds both to the picture, darkens the corners a little and applies the grade.
// Few passes on purpose: every pass has a fixed cost that shows most on a slow or idle device.
// With a point to focus on (a fight, a photograph) there is one more, at half size: what lies
// well beyond that point, which the last pass then shows softened, the more the farther.
// A scene may describe its light in scene.userData.look: { night: 0–1, sky: true when the far
// background is part of the scene's light (a sky dome) and not a flat backdrop colour }.
// Alpha tells the occlusion what a surface is: 1 solid, 0.5 land (shaded by solid things and
// shading them, but not itself), 0 ground cover (neither casts nor receives). Something drawn
// over the picture without depth (a battle effect) may add 4 to it: that pixel stays sharp.
const TAPS = 12,
  // How much each bloom level adds, from the tight glow to the wide veil: 1/2, 1/4, 1/8, 1/16.
  SPREAD = [0.4, 0.29, 0.2, 0.11]; // energy fractions; sum to one at any sensor size
const vertexShader = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const pass = (fragmentShader, uniforms, toneMapped = false) =>
  new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    blending: T.NoBlending,
    toneMapped,
    uniforms,
    vertexShader,
    fragmentShader,
  });
const lensGLSL = `uniform vec4 lens; // near, far, 1/P00, 1/P11
 float viewZ(float d){return lens.x*lens.y/((lens.y-lens.x)*d-lens.y);}`;
// Thirteen samples around a pixel of the next smaller picture: a wide, round filter that does
// not flicker when a small bright thing moves.
const thirteen = `vec3 a=TAP(-2.,2.),b=TAP(0.,2.),c=TAP(2.,2.),d=TAP(-2.,0.),e=TAP(0.,0.),f=TAP(2.,0.),g=TAP(-2.,-2.),h=TAP(0.,-2.),i=TAP(2.,-2.),j=TAP(-1.,1.),k=TAP(1.,1.),l=TAP(-1.,-1.),m=TAP(1.,-1.);`;
// Half size, two pictures at once: the bright part of the scene, and the survey: how far away
// each point is and what it is (1 solid, 0.5 land, 0 ground cover).
const brightShader = `varying vec2 vUv;uniform sampler2D src,depthMap;uniform vec2 texel,curve; // one pixel of the scene; threshold, knee
 ${lensGLSL}
 layout(location=1) out highp vec4 survey;
 #define TAP(x,y) min(texture2D(src,vUv+vec2(x,y)*texel).rgb,vec3(48.))
 // Each group of four counts for less the brighter it is, so one hot pixel cannot flash.
 vec4 calm(vec3 p,vec3 q,vec3 r,vec3 s){vec3 v=(p+q+r+s)*.25;float w=1./(1.+dot(v,vec3(.2126,.7152,.0722)));return vec4(v*w,w);}
 void main(){${thirteen}
 vec4 sum=calm(j,k,l,m)*.5+(calm(a,b,d,e)+calm(b,c,e,f)+calm(d,e,g,h)+calm(e,f,h,i))*.125;
 vec3 col=max(sum.rgb/sum.a,0.);float peak=max(col.r,max(col.g,col.b));
 float soft=clamp(peak-curve.x+curve.y,0.,2.*curve.y);soft=soft*soft/(4.*curve.y+1e-4);
 gl_FragColor=vec4(col*max(soft,peak-curve.x)/max(peak,1e-4),1.);
 ivec2 q=min(ivec2(gl_FragCoord.xy)*2+1,textureSize(depthMap,0)-1);
 // Two unused half-floats hold 21 bits of reflection colour (all integers <=2047 exact).
 vec3 code=floor(sqrt(clamp(e*.5,0.,1.))*127.+.5);
 float kind=texture2D(src,vUv).a; // full-coverage grass writes 1.75 to keep its MSAA samples
 if(kind>1.47&&kind<1.91)kind=0.;
 survey=vec4(-viewZ(texelFetch(depthMap,q,0).r),kind,code.r*16.+floor(code.g/8.),mod(code.g,8.)*128.+code.b);}`;
// An eighth of the size, from the quarter-size level of the picture above.
const smallerShader = `varying vec2 vUv;uniform sampler2D src;uniform vec2 texel; // one pixel of the quarter-size level
 #define TAP(x,y) textureLod(src,vUv+vec2(x,y)*texel,1.).rgb
 void main(){${thirteen}
 gl_FragColor=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.);}`;
// A spiral of sample points on a disc, the same for every pixel but turned a quarter for each
// pixel of a 2×2 block: the last pass averages such a block, which hides the pattern.
const spiral = Array.from({ length: TAPS }, (_, i) => {
  const a = i * 2.39996 + 0.4,
    // Spend four of the samples inside the first 12 cm for shoes, paws and trim.
    r = i < 4 ? 0.05 + i * 0.051 : Math.sqrt((i - 3.5) / (TAPS - 4));
  return `vec2(${(Math.cos(a) * r).toFixed(4)},${(Math.sin(a) * r).toFixed(4)})`;
}).join(',');
// Half size, two pictures at once: the bloom levels joined, and the occlusion.
const joinShader = `varying vec2 vUv;uniform sampler2D survey,bright,veil;uniform vec2 texel,quarter,eighth,sixteenth; // one pixel of the scene and of the bloom levels
 uniform vec3 reach; // of the occlusion: metres, pixels a metre covers at 1 m, where it ends
 uniform vec4 spread;
 ${lensGLSL}
 layout(location=1) out highp vec4 shade;
 const vec2 disc[${TAPS}]=vec2[${TAPS}](${spiral});
 ivec2 size;
 // A smooth sample of a smaller bloom level: four taps half a pixel of that level apart.
 vec3 tent(sampler2D s,vec2 t,float lod){vec4 o=t.xyxy*vec4(.5,.5,-.5,.5);return(textureLod(s,vUv+o.xy,lod).rgb+textureLod(s,vUv-o.xy,lod).rgb+textureLod(s,vUv+o.zw,lod).rgb+textureLod(s,vUv-o.zw,lod).rgb)*.25;}
 // The point in view space that a pixel of the survey holds, from its distance.
 vec3 place(ivec2 c,float dist){return vec3(((vec2(c)*2.+1.5)*texel*2.-1.)*lens.zw*dist,-dist);}
 vec3 at(ivec2 c){c=clamp(c,ivec2(0),size-1);return place(c,texelFetch(survey,c,0).r);}
 void main(){
 gl_FragColor=vec4(textureLod(bright,vUv,0.).rgb*spread.x+tent(bright,quarter,1.)*spread.y+tent(veil,eighth,0.)*spread.z+tent(veil,sixteenth,1.)*spread.w,1.);
 size=textureSize(survey,0);ivec2 c=ivec2(gl_FragCoord.xy);vec2 own=texelFetch(survey,c,0).rg;float dist=own.r;shade=vec4(1.,dist,0.,1.);
 if(reach.x<=0.||dist>reach.z||own.g<.05)return;
 // The surface normal from depth alone: of the two neighbours on each axis, the one on the same surface.
 vec3 p=place(c,dist),l=at(c-ivec2(1,0)),r=at(c+ivec2(1,0)),d=at(c-ivec2(0,1)),u=at(c+ivec2(0,1));
 vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(p.z-d.z)?u-p:p-d,n=normalize(cross(dx,dy));
 float px=clamp(reach.x*reach.y/dist,2.,34.),radius=px*dist/reach.y*1.5;
 vec2 cell=mod(vec2(c),2.);float turn=(cell.x+2.*cell.y)*1.5708,co=cos(turn),si=sin(turn);mat2 spin=mat2(co,si,-si,co);
 // Land is shaded only by what is solid; a solid thing by land and solid alike.
 float occ=0.,least=own.g>.75?.25:.75;
 for(int i=0;i<${TAPS};i++){ivec2 t=clamp(c+ivec2(floor(spin*disc[i]*px+.5)),ivec2(0),size-1);vec2 s=texelFetch(survey,t,0).rg;vec3 v=place(t,s.r)-p;float vv=dot(v,v);
  // Only what rises clearly above the surface, within reach.
  occ+=max(0.,(dot(v,n)-.006)*inversesqrt(vv+1e-5)-.12)*max(0.,1.-vv/(radius*radius))*smoothstep(least,least+.2,s.g);}
 shade.r=1.-min(1.,occ*${(3.2 / TAPS).toFixed(4)})*smoothstep(.05,.4,own.g)*(1.-smoothstep(reach.z*.6,reach.z,dist));}`;
// How far out of focus a point is, 0 to 1, from its distance and from what its alpha says it is.
const softness = `float coc(float z,float kind){return min(focus.w,focus.y*max(0.,1.-focus.x/max(z,.001)))*focus.z*(1.-step(2.,kind));}
 float soft(float z,float kind){return smoothstep(.22,1.45,coc(z,kind));}`;
const composeShader = `varying vec2 vUv;uniform sampler2D image,depthMap,aoMap,bloomMap,farMap;uniform vec4 tune; // occlusion, bloom, far pixels are scene light
 uniform vec4 focus; // far edge of subject slab (m), infinity disc radius (px), aperture mix, max radius
 uniform vec2 curve;
 uniform vec2 halfTexel; // one pixel of the half-size pictures
 ${lensGLSL}
 ${softness}
 void main(){vec4 here=texture2D(image,vUv);vec3 c=here.rgb;float depth=texture2D(depthMap,vUv).r;
 if(focus.z>0.){
  // Out of focus: the farther beyond the point, the wider the blur that is shown instead.
  float rad=coc(-viewZ(depth),here.a),blur=smoothstep(.22,1.45,rad);
  if(blur>.004){float lod=clamp(log2(max(1.,rad*.77)),0.,2.);vec4 o=halfTexel.xyxy*exp2(lod)*vec4(.5,.5,-.5,.5);
   vec4 far=(textureLod(farMap,vUv+o.xy,lod)+textureLod(farMap,vUv-o.xy,lod)+textureLod(farMap,vUv+o.zw,lod)+textureLod(farMap,vUv-o.zw,lod))*.25;
   c=mix(c,far.rgb/max(far.a,1e-4),blur*smoothstep(.02,.3,far.a));}}
 if(depth<.9999&&tune.x>0.){
  // Up from half resolution: the four nearest values, each counted if it lies at about this depth.
  // Four neighbours hold all four turns of the sample pattern, so their mean is free of it.
  float z0=-viewZ(depth),sum=1e-3,total=1e-3;ivec2 size=textureSize(aoMap,0),base=ivec2(floor(vUv*vec2(size)-.75));
  for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec2 s=texelFetch(aoMap,clamp(base+ivec2(i,j),ivec2(0),size-1),0).rg;float rel=(s.g-z0)/z0;
   float w=1./(1.+rel*rel*600.);sum+=s.r*w;total+=w;}
  // Contact occludes incoming light, not pigment. Preserve hue and don't blacken bright sun.
  float shade=(1.-sum/total)*tune.x*(1.-.6*smoothstep(.38,1.2,dot(c,vec3(.2126,.7152,.0722))));
  c*=1.-.56*shade;}
 // The lens redistributes this fraction of highlight energy; it does not create light.
 float peak=max(here.r,max(here.g,here.b)),roll=clamp(peak-curve.x+curve.y,0.,2.*curve.y);
 float hot=max(roll*roll/(4.*curve.y+1e-4),peak-curve.x)/max(peak,1e-4);
 c=c*(1.-hot*tune.w)+texture2D(bloomMap,vUv).rgb*tune.y;
 float corners=pow(clamp(16.*vUv.x*vUv.y*(1.-vUv.x)*(1.-vUv.y),0.,1.),.28);c*=.953+.047*corners;gl_FragColor=vec4(c,1.);
 if(depth<.99999||tune.z>.5){
 #include <tonemapping_fragment>
 }
 #include <colorspace_fragment>
 // A grain below one step of the screen keeps the sky and the dusk free of bands.
 gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`;
// Half size, only while there is a point to focus on: the part of the picture that lies beyond
// it. Each of the four pixels counts by how far out of focus it is, so that what is sharp does
// not smear into the blur; the sum of those weights is kept in alpha, and the smaller copies
// of this picture are its wider blurs.
const beyondShader = `uniform sampler2D src,depthMap;uniform vec4 focus; // where the blur starts and where it is full, in metres; its strength
 ${lensGLSL}
 ${softness}
 void main(){ivec2 size=textureSize(depthMap,0),q=ivec2(gl_FragCoord.xy)*2;vec4 sum=vec4(0.);
 for(int k=0;k<4;k++){ivec2 t=min(q+ivec2(k&1,k>>1),size-1);vec4 texel=texelFetch(src,t,0);
  float w=soft(-viewZ(texelFetch(depthMap,t,0).r),texel.a);sum+=vec4(min(texel.rgb,vec3(48.))*w,w);}
 gl_FragColor=sum*.25;}`;
const plain = { night: 0, sky: false };
export class Finish {
  constructor(renderer, enabled = true) {
    this.r = renderer;
    this.enabled = enabled && renderer.extensions.has('EXT_color_buffer_float');
    if (!this.enabled) return;
    const hdr = {
      type: T.HalfFloatType,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    };
    const target = new T.WebGLRenderTarget(2, 2, { ...hdr, depthBuffer: true, samples: 2 });
    target.depthTexture = new T.DepthTexture(2, 2, T.UnsignedIntType);
    target.depthTexture.minFilter = target.depthTexture.magFilter = T.NearestFilter;
    this.target = target;
    // A bloom picture carries its own smaller copy; the survey and the occlusion are read as is.
    const levels = (texture) => {
      texture.generateMipmaps = true;
      texture.minFilter = T.LinearMipmapLinearFilter;
    };
    const exact = (texture) => {
      texture.minFilter = texture.magFilter = T.NearestFilter;
    };
    this.half = new T.WebGLRenderTarget(2, 2, { ...hdr, count: 2 });
    levels(this.half.textures[0]);
    exact(this.half.textures[1]);
    this.eighth = new T.WebGLRenderTarget(2, 2, hdr);
    levels(this.eighth.texture);
    this.joined = new T.WebGLRenderTarget(2, 2, { ...hdr, count: 2 });
    exact(this.joined.textures[1]);
    this.far = new T.WebGLRenderTarget(2, 2, hdr);
    levels(this.far.texture);
    const lens = { value: new T.Vector4() },
      image = { value: target.texture },
      depthMap = { value: target.depthTexture },
      vec2 = () => ({ value: new T.Vector2() });
    this.lens = lens.value;
    this.bright = pass(brightShader, { src: image, depthMap, lens, texel: vec2(), curve: vec2() });
    this.smaller = pass(smallerShader, { src: { value: this.half.textures[0] }, texel: vec2() });
    this.join = pass(joinShader, {
      survey: { value: this.half.textures[1] },
      bright: { value: this.half.textures[0] },
      veil: { value: this.eighth.texture },
      lens,
      texel: vec2(),
      quarter: vec2(),
      eighth: vec2(),
      sixteenth: vec2(),
      reach: { value: new T.Vector3() },
      spread: { value: new T.Vector4() },
    });
    const focus = { value: new T.Vector4() };
    this.beyond = pass(beyondShader, { src: image, depthMap, lens, focus });
    this.compose = pass(
      composeShader,
      {
        image,
        depthMap,
        lens,
        aoMap: { value: this.joined.textures[1] },
        bloomMap: { value: this.joined.textures[0] },
        farMap: { value: this.far.texture },
        focus,
        halfTexel: vec2(),
        curve: this.bright.uniforms.curve,
        tune: { value: new T.Vector4() },
      },
      true,
    );
    // The point in focus: how far away it is, and how far the blur has come on (0 to 1).
    this.focus = focus.value;
    this.sharp = { distance: 0, blur: 0, then: 0, at: new T.Vector3() };
    // One triangle that covers the screen.
    const cover = new T.BufferGeometry();
    const corners = [-1, -1, 0, 3, -1, 0, -1, 3, 0];
    cover.setAttribute('position', new T.Float32BufferAttribute(corners, 3));
    cover.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new T.Mesh(cover, this.compose);
    this.quad.frustumCulled = false;
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.sz = new T.Vector2();
    // Strength of the occlusion, and the bloom by day and by night: [threshold, knee, strength].
    this.shade = 0.85;
    this.glow = { day: [1.22, 0.23, 0.074], night: [0.38, 0.11, 0.085] };
  }
  resize(w, h) {
    const hw = Math.ceil(w / 2),
      hh = Math.ceil(h / 2),
      u = this.join.uniforms,
      // The size of a picture's smaller copy, as the graphics card makes it.
      next = (n) => Math.max(1, Math.floor(n / 2));
    // Four samples an edge at the size of a full-HD screen, two when pixels are smaller.
    this.target.samples = w * h <= 2.7e6 ? 4 : 2;
    this.target.setSize(w, h);
    this.half.setSize(hw, hh);
    this.joined.setSize(hw, hh);
    this.far.setSize(hw, hh);
    this.compose.uniforms.halfTexel.value.set(1 / hw, 1 / hh);
    this.eighth.setSize(next(next(hw)), next(next(hh)));
    this.bright.uniforms.texel.value.set(1 / w, 1 / h);
    u.texel.value.set(1 / w, 1 / h);
    u.quarter.value.set(1 / next(hw), 1 / next(hh));
    u.eighth.value.set(1 / this.eighth.width, 1 / this.eighth.height);
    u.sixteenth.value.set(1 / next(this.eighth.width), 1 / next(this.eighth.height));
    // Same fraction of the picture at 720p and 4K, rather than a fixed-pixel halo.
    const sensor = h / 1080;
    for (const q of [u.quarter, u.eighth, u.sixteenth]) q.value.multiplyScalar(sensor);
    this.smaller.uniforms.texel.value.copy(u.quarter.value);
  }
  // Sets the blur for this frame, and draws the picture of what lies beyond the focus.
  depthOfField(camera, focus) {
    const s = this.sharp,
      now = performance.now(),
      dt = Math.min(0.1, Math.max(0, (now - s.then) / 1000));
    s.then = now;
    if (!focus || !camera.isPerspectiveCamera) {
      this.focus.set(0, 0, 0, 0);
      s.blur = 0;
      return;
    }
    const z = (point) => {
      if (point.isObject3D) point.getWorldPosition(s.at);
      else s.at.copy(point);
      return -s.at.applyMatrix4(camera.matrixWorldInverse).z;
    };
    const at = focus.at || focus,
      d = Math.max(0.5, z(at), focus.through ? z(focus.through) : 0),
      mode = focus.mode || 'battle';
    // Protect the entire subject pair, not just the midpoint between fighters. Keep the near
    // subject sharp as well. Depth of field is a far-background effect, never a foreground mask.
    const pad =
      focus.pad ??
      (mode === 'photo' ? 0.55 : mode === 'talk' ? 1.65 : focus.through?.isObject3D ? 0.95 : 2.45);
    const desired = d + pad;
    s.distance =
      s.blur > 0 && !focus.still
        ? Math.max(desired, s.distance + (desired - s.distance) * Math.min(1, dt * 7))
        : desired;
    s.blur = focus.still ? 1 : Math.min(1, s.blur + dt / 0.26);
    const stop = mode === 'photo' ? 1.65 : mode === 'talk' ? 1.9 : 2.1;
    const px = farDisc(camera.projectionMatrix.elements[5], this.sz.y, d, stop);
    this.focus.set(s.distance, px, s.blur * s.blur * (3 - 2 * s.blur), (4.5 * this.sz.y) / 1080);
    if (px > 0.22) this.draw(this.beyond, this.far);
    else this.focus.z = 0;
  }
  draw(material, target) {
    this.quad.material = material;
    this.r.setRenderTarget(target);
    this.r.render(this.quad, this.cam);
  }
  drawWorld(scene, camera, samples, marks) {
    const mask = camera.layers.mask,
      old = fadeSamples.value,
      priorTags = pictureTags.value;
    if (marks) camera.layers.enable(FOCUS_MARK_LAYER);
    else camera.layers.disable(FOCUS_MARK_LAYER);
    fadeSamples.value = samples;
    pictureTags.value = this.enabled ? 1 : 0;
    const restore = this.r.shadowMap.enabled && actorShadowPass(scene);
    try {
      this.r.render(scene, camera);
    } finally {
      if (restore) restore();
      camera.layers.mask = mask;
      fadeSamples.value = old;
      pictureTags.value = priorTags;
    }
  }
  /** No focus = no focus pass. Accepts a world point or {at,through?,mode,still?,pad?}; at and
   * through may be world points or Object3Ds. mode: battle, talk, photo. Optional fourth
   * argument is the authoritative day clock for a room/hall window, even on the direct path. */
  render(scene, camera, focus = null, daySeconds = null) {
    // Count what Three clears between passes, including shadow maps. Leave its colour-pass
    // counters untouched: a wide shadow refresh must not make fur disappear for one frame.
    const info = this.r.info,
      reset = info.reset;
    let calls = -info.render.calls,
      triangles = -info.render.triangles;
    info.reset = () => {
      calls += info.render.calls;
      triangles += info.render.triangles;
      reset();
    };
    try {
      this.frame(scene, camera, focus, daySeconds);
    } finally {
      info.reset = reset;
      this.stats = {
        ...info.render,
        calls: calls + info.render.calls,
        triangles: triangles + info.render.triangles,
      };
    }
  }
  frame(scene, camera, focus, daySeconds) {
    const r = this.r;
    if (Number.isFinite(daySeconds)) updateInteriorSky(scene, daySeconds);
    if (!this.enabled) {
      // Alpha in the displayed canvas is real opacity, not an HDR coverage mask.
      prepareWater(scene, camera, false);
      this.previousScene = null;
      this.drawWorld(scene, camera, 0, false);
      return;
    }
    r.getDrawingBufferSize(this.sz);
    const w = this.sz.x,
      h = this.sz.y;
    const resized = this.target.width !== w || this.target.height !== h;
    if (resized) this.resize(w, h);
    prepareWater(scene, camera, !resized && this.previousScene === scene);
    r.setRenderTarget(this.target);
    this.drawWorld(
      scene,
      camera,
      Math.min(this.target.samples, r.capabilities.maxSamples),
      focus && camera.isPerspectiveCamera,
    );
    const look = scene.userData.look || plain,
      night = Math.min(1, Math.max(0, look.night || 0)),
      { day, night: dark } = this.glow,
      mix = (i) => day[i] + (dark[i] - day[i]) * night,
      p = camera.projectionMatrix.elements,
      shade = camera.isPerspectiveCamera ? this.shade : 0,
      weight = mix(2) / SPREAD.reduce((a, b) => a + b);
    this.lens.set(camera.near, camera.far, 1 / p[0], 1 / p[5]);
    this.bright.uniforms.curve.value
      .set(mix(0), mix(1))
      .divideScalar(Math.max(0.001, r.toneMappingExposure));
    this.draw(this.bright, this.half);
    rememberWater(scene, camera, this.half.textures[1]);
    this.previousScene = scene;
    this.draw(this.smaller, this.eighth);
    // The occlusion reaches 0.62 m; a metre at 1 m covers this many half-size pixels.
    this.join.uniforms.reach.value.set(shade > 0 ? 0.62 : 0, 0.25 * h * p[5], 70);
    this.join.uniforms.spread.value.fromArray(SPREAD);
    this.draw(this.join, this.joined);
    this.compose.uniforms.tune.value.set(shade, weight, look.sky ? 1 : 0, mix(2));
    this.depthOfField(camera, focus);
    this.draw(this.compose, null);
  }
}
