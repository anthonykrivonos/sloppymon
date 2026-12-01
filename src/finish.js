import * as T from 'three';
// One depth-aware finishing pass: soft local occlusion in corners, warm highlights,
// and a gentle optical falloff. No second scene or geometry pass is necessary.
export class Finish {
  constructor(renderer, enabled = true) {
    this.r = renderer;
    this.enabled = enabled && renderer.extensions.has('EXT_color_buffer_float');
    if (!this.enabled) return;
    const target = new T.WebGLRenderTarget(2, 2, {
      type: T.HalfFloatType,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples: 2,
    });
    target.depthTexture = new T.DepthTexture(2, 2, T.UnsignedIntType);
    target.depthTexture.minFilter = target.depthTexture.magFilter = T.NearestFilter;
    this.target = target;
    this.scene = new T.Scene();
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.uniforms = {
      image: { value: target.texture },
      depthMap: { value: target.depthTexture },
      resolution: { value: new T.Vector2() },
      invP: { value: new T.Matrix4() },
      rScale: { value: 1 },
    };
    const m = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: this.uniforms,
      vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 vUv;uniform sampler2D image,depthMap;uniform vec2 resolution;uniform float rScale;uniform mat4 invP;
 vec3 at(vec2 u,float d){vec4 p=invP*vec4(u*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
 void main(){vec2 uv=vUv;float depth=texture2D(depthMap,uv).r;vec3 c=texture2D(image,uv).rgb;vec3 p=at(uv,depth);vec3 normal=normalize(cross(dFdx(p),dFdy(p)));if(dot(normal,-p)<0.)normal=-normal;
 if(depth<.9998&&p.z> -66.){float radius=clamp(.44*rScale/max(.5,-p.z),1.8,34.);float occ=0.;for(int i=0;i<9;i++){float a=float(i)*2.39996+.34;vec2 offset=vec2(cos(a),sin(a))*radius*(.34+.66*float(i+1)/9.)/resolution;vec2 su=clamp(uv+offset,0.,1.);float sd=texture2D(depthMap,su).r;vec3 delta=at(su,sd)-p;float dl=length(delta);float nv=dot(delta/max(dl,.001),normal);occ+=max(0.,nv-.12)*smoothstep(.02,.11,dl)*(1.-smoothstep(.24,1.0,dl));}float ao=clamp(1.-occ*.135,.60,1.);c*=mix(vec3(.96,1.,1.04)*ao,vec3(1.),.04);}
 float corners=pow(clamp(16.*uv.x*uv.y*(1.-uv.x)*(1.-uv.y),0.,1.),.28);c*=.953+.047*corners;gl_FragColor=vec4(c,1.);
 if(depth<.99999){
 #include <tonemapping_fragment>
 }
 #include <colorspace_fragment>
 }`,
    });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), m);
    quad.frustumCulled = false;
    this.scene.add(quad);
    this.sz = new T.Vector2();
  }
  render(scene, camera) {
    if (!this.enabled) {
      this.r.render(scene, camera);
      return;
    }
    this.r.getDrawingBufferSize(this.sz);
    if (this.target.width !== this.sz.x || this.target.height !== this.sz.y)
      this.target.setSize(this.sz.x, this.sz.y);
    this.uniforms.resolution.value.copy(this.sz);
    this.uniforms.invP.value.copy(camera.projectionMatrixInverse);
    this.uniforms.rScale.value = this.sz.y / (2 * Math.tan((camera.fov * Math.PI) / 360));
    this.r.setRenderTarget(this.target);
    this.r.render(scene, camera);
    this.stats = { ...this.r.info.render };
    this.r.setRenderTarget(null);
    this.r.render(this.scene, this.cam);
  }
}
