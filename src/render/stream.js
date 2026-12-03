// Draws the stream of src/stream: the liquid in one draw call, what it leaves in another.
//
// The liquid. A drop is a point and the jet is a chain of them (src/stream/sim.js). Where two
// neighbours are still joined a strip is drawn between them, as wide as the jet is there, and
// shaded as the round body of water it stands for: it mirrors the sky at its edges, turns the
// scene behind it over as a lens does, takes a little colour from what it is made of, and
// carries the glint of the sun. A drop on its own is the same body closed at both ends, drawn
// out along its flight. The wave that parts the jet swells and pinches the strip, so near the
// source it is one wobbling thread and farther along it is ligaments and then drops.
//
// The marks (src/stream/marks.js): wet patches and streaks darken what is under them and, while
// they are fresh, shine; rings on water; a puff of steam.
//
// Both are lit by the scene they are in (scene.userData.look, the sun's shadow), fogged and
// tone-mapped like everything else, and leave the frame's alpha alone, which the finishing pass
// reads. Geometry and attributes are made once; a frame writes numbers into them.
import * as T from 'three';
import { sunShadowGLSL } from './shadows.js';
import { JET, DEAD } from '../stream/sim.js';
import { MARK, PATCH, STREAK, RING, STEAM } from '../stream/marks.js';

const envGLSL = /* glsl */ `
 uniform sampler2D probePhoto; uniform float hasProbe; uniform vec3 levelLight, keyTint, keyDir;
 // The scene round about, as the probe photographed it; without one, sky above and ground below.
 vec3 around(vec3 d, float lod){
   if(hasProbe>.5) return textureLod(probePhoto,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod).rgb;
   return levelLight*mix(.35,1.25,smoothstep(-.3,.5,d.y));
 }`;
const liquidVertex = /* glsl */ `
 #include <common>
 #include <shadowmap_pars_vertex>
 #include <fog_pars_vertex>
 attribute vec3 aSide; attribute vec4 aAxis, aShape;
 uniform float pixel;
 varying vec3 vSide, vAxis, vWorld; varying vec3 vShape; varying float vBody;
 void main(){
   float dist=distance(cameraPosition,position);
   // never thinner than a pixel and a half: what is too fine to draw is drawn fainter
   float r=max(aShape.z,dist*pixel*.75);
   vBody=aShape.z/r;
   float len=max(aAxis.w,r);
   vec3 world=position+aSide*(aShape.x*r)+aAxis.xyz*(aShape.y*len*aShape.w);
   vSide=aSide; vAxis=aAxis.xyz; vShape=vec3(aShape.x,aShape.y,aShape.w); vWorld=world;
   vec4 worldPosition=vec4(world,1.); vec4 mvPosition=viewMatrix*worldPosition;
   vec3 transformedNormal=mat3(viewMatrix)*normalize(cameraPosition-world);
   #include <shadowmap_vertex>
   #include <fog_vertex>
   gl_Position=projectionMatrix*mvPosition;
 }`;
const liquidFragment = () => /* glsl */ `
 #include <common>
 #include <packing>
 #include <bsdfs>
 #include <lights_pars_begin>
 #include <shadowmap_pars_fragment>
 #include <shadowmask_pars_fragment>
 #include <fog_pars_fragment>
 ${sunShadowGLSL()}
 ${envGLSL}
 uniform vec3 tint;
 varying vec3 vSide, vAxis, vWorld; varying vec3 vShape; varying float vBody;
 void main(){
   float u=vShape.x, w=vShape.y*vShape.z, rr=u*u+w*w;
   if(rr>1.) discard;
   vec3 S=normalize(vSide), A=normalize(vAxis), V=normalize(cameraPosition-vWorld);
   vec3 F=normalize(cross(S,A)); if(dot(F,V)<0.) F=-F;
   // the round body the strip stands for
   vec3 N=normalize(S*u+A*w+F*sqrt(max(0.,1.-rr)));
   float ndv=max(dot(N,V),0.), fres=.02+.98*pow(1.-ndv,5.);
   float lit=sunShadow();
   // how much of it the eye looks through here: all of it in the middle, none at the edge
   float chord=sqrt(max(0.,1.-rr));
   // What is seen through it. A body of water is a lens and turns the scene over, but at the
   // width of a thread that is two stripes, not a picture: most of what comes through is the
   // light of the place, coloured by the water, with the turned scene only tinting it.
   vec3 through=normalize(-V-.85*(N-ndv*V));
   vec3 behind=(levelLight*.95+around(through,3.)*.4)*mix(vec3(1.),tint,.3+.6*chord);
   // lit from above, as everything round is
   behind*=.72+.28*N.y;
   vec3 mirror=around(reflect(-V,N),1.2);
   vec3 c=behind+mirror*fres*.6;
   // the sun on it: a hard glint, a broad sheen, and a softer glint from the far wall
   vec3 H=normalize(keyDir+V);
   float nh=max(dot(N,H),0.);
   float glint=pow(nh,190.)*9.+pow(nh,18.)*.45+pow(max(dot(reflect(N,F),H),0.),40.)*.55;
   c+=keyTint*lit*glint;
   // and the sky on its upper side, sun or no sun
   c+=around(vec3(0.,1.,0.),3.)*pow(max(N.y,0.),5.)*.55;
   float edge=1.-smoothstep(1.-1.5*fwidth(rr),1.,rr);
   float alpha=min(1.,.42+.45*chord+.4*fres)*edge*vBody;
   gl_FragColor=vec4(c,alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
 }`;
const markVertex = /* glsl */ `
 #include <common>
 #include <shadowmap_pars_vertex>
 #include <fog_pars_vertex>
 attribute vec4 aAt, aU, aV, aTone;
 varying vec2 vP; varying vec4 vTone; varying vec3 vWorld, vN; varying float vKind, vSeed, vAge;
 void main(){
   vKind=aAt.w; vSeed=aU.w; vAge=aV.w; vTone=aTone; vP=position.xy*2.;
   vec3 world=aAt.xyz+vP.x*aU.xyz+vP.y*aV.xyz;
   vN=normalize(cross(aU.xyz,aV.xyz)); vWorld=world;
   vec4 worldPosition=vec4(world,1.); vec4 mvPosition=viewMatrix*worldPosition;
   vec3 transformedNormal=mat3(viewMatrix)*vN;
   #include <shadowmap_vertex>
   #include <fog_vertex>
   gl_Position=projectionMatrix*mvPosition;
 }`;
const markFragment = () => /* glsl */ `
 #include <common>
 #include <packing>
 #include <bsdfs>
 #include <lights_pars_begin>
 #include <shadowmap_pars_fragment>
 #include <shadowmask_pars_fragment>
 #include <fog_pars_fragment>
 ${sunShadowGLSL()}
 ${envGLSL}
 varying vec2 vP; varying vec4 vTone; varying vec3 vWorld, vN; varying float vKind, vSeed, vAge;
 float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){
   float wet=vTone.x, hard=vTone.y, lit=sunShadow();
   vec3 V=normalize(cameraPosition-vWorld), N=vN; if(dot(N,V)<0.) N=-N;
   vec3 light=vec3(0.); float cover=0.;
   if(vKind<.5){
     // A wet patch. Its outline is uneven, and as it dries it draws in from its edge.
     vec2 q=vP; q.x*=vTone.z; // drawn out downhill: measure in widths
     float along=max(0.,abs(q.x)-(vTone.z-1.));
     float r=length(vec2(along,q.y));
     // (the unevenness is the patch's own: a speck is as ragged as a pool)
     vec2 g=vP*(1.7+vSeed)+vSeed*37.;
     float rough=noise(g)*.6+noise(g*2.7+11.)*.28+noise(vWorld.xz*70.)*.12;
     float reach=(.62+.3*smoothstep(0.,.6,wet))*(1.-.45*rough);
     float body=1.-smoothstep(reach*mix(.45,.8,hard),reach,r);
     if(body<.004) discard;
     // earth and grass go dark with it; a hard floor darkens less and carries a film
     float deep=mix(.46,.4,hard)*smoothstep(0.,.75,wet);
     cover=body*deep;
     float film=body*smoothstep(mix(.55,.2,hard),1.,wet)*mix(.12,1.,hard);
     vec3 n=normalize(N+.05*vec3(noise(vWorld.xz*40.)-.5,0.,noise(vWorld.zx*40.+7.)-.5));
     float ndv=max(dot(n,V),0.), fres=.02+.98*pow(1.-ndv,5.);
     vec3 H=normalize(keyDir+V);
     light=film*(around(reflect(-V,n),2.5)*fres*.9+keyTint*lit*pow(max(dot(n,H),0.),260.)*5.);
     // On a hard floor it lies as a film with a body of its own: it has the colour of what
     // it is, and its edge stands up a little and catches the light.
     float lip=smoothstep(reach*.74,reach*.9,r)*(1.-smoothstep(reach*.9,reach,r));
     light+=hard*smoothstep(.15,.6,wet)*(cover*vec3(1.,.86,.36)*levelLight*.8+lip*levelLight*.2);
   }else if(vKind<1.5){
     // A streak down a face: a thin run with a fuller foot, wandering a little.
     float y=vP.y*.5+.5; // 1 at the head, 0 at the foot
     float x=vP.x+.28*sin(y*vTone.z*9.+vSeed*40.)*(1.-y)*.9;
     float width=mix(.95,.5,smoothstep(.0,.35,y))*(.85+.15*noise(vec2(y*vTone.z*30.,vSeed*9.)));
     float body=(1.-smoothstep(width*.55,width,abs(x)))*smoothstep(0.,.03,y)*smoothstep(1.,.97,y);
     if(body<.004) discard;
     cover=body*.42*smoothstep(0.,.3,wet);
     float ridge=pow(max(0.,1.-abs(x)/width),3.)*smoothstep(.35,1.,wet);
     vec3 H=normalize(keyDir+V);
     light=ridge*body*(around(reflect(-V,N),2.5)*.16+keyTint*lit*pow(max(dot(N,H),0.),30.)*.5);
   }else if(vKind<2.5){
     // A ring on water: a crest that is bright towards the sun and dark away from it.
     float r=length(vP), f=vAge;
     float at=.78, band=exp(-pow((r-at)/.085,2.)), inner=exp(-pow((r-at*.62)/.07,2.))*.5;
     float fade=(1.-f)*(1.-f)*wet;
     vec2 dir=vP/max(r,1e-3);
     float toSun=dot(dir,normalize(keyDir.xz+1e-4));
     light=(band+inner)*fade*(levelLight*.24+keyTint*lit*max(0.,toSun)*.5+around(vec3(0.,1.,0.),3.)*.22);
     cover=(band+inner)*fade*.3*max(0.,.5-toSun*.5);
     if(light.g+cover<.003) discard;
   }else{
     // Steam: a soft puff that thins as it rises.
     float r=length(vP), f=vAge;
     float body=pow(max(0.,1.-r*r),2.)*(.6+.4*noise(vP*2.3+vSeed*20.+f*1.5));
     float fade=smoothstep(0.,.12,f)*(1.-f)*(1.-f);
     cover=body*fade*.34;
     light=(levelLight*.8+keyTint*lit*.25)*cover;
     if(cover<.003) discard;
   }
   // what is under it is darkened by 'cover'; 'light' is laid on top
   gl_FragColor=vec4(light,cover);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
 }`;

const _v = new T.Vector3(),
  _t = new T.Vector3(),
  _s = new T.Vector3(),
  _prev = new T.Vector3(),
  _right = new T.Vector3(),
  _up = new T.Vector3();

// Where a drop is drawn: a little on from its last step, by the part of a step not yet taken.
function point(sim, i, out) {
  const a = sim.ahead;
  return out.set(sim.x[i] + sim.vx[i] * a, sim.y[i] + sim.vy[i] * a, sim.z[i] + sim.vz[i] * a);
}
// The width of the jet at a drop of the chain: the wave swells and pinches it.
const widthAt = (sim, i) => sim.thick[i] * (1 + sim.swell(sim.age[i]) * Math.cos(sim.wave[i]));
// The way of the chain at a drop: from the one before it to the one after.
function wayAt(sim, i, joinedBefore, joinedAfter, out) {
  const J = sim.jetCap,
    before = (i + J - 1) % J,
    after = (i + 1) % J;
  if (joinedBefore && joinedAfter) out.subVectors(point(sim, after, _v), point(sim, before, _t));
  else if (joinedAfter) out.subVectors(point(sim, after, _v), point(sim, i, _t));
  else if (joinedBefore) out.subVectors(point(sim, i, _v), point(sim, before, _t));
  else out.set(sim.vx[i], sim.vy[i], sim.vz[i]);
  if (out.lengthSq() < 1e-10) out.set(0, -1, 0);
  return out.normalize();
}
// Sends only the part of an attribute that was written (without making a new range each frame).
function send(a, range, count) {
  range.count = count;
  a.updateRanges.length = 0;
  a.updateRanges.push(range);
  a.needsUpdate = true;
}
/** `low`: the device path that draws straight to the screen. The same shaders, fewer slots. */
export function createStreamView(low = false) {
  const lights = () => T.UniformsUtils.merge([T.UniformsLib.lights, T.UniformsLib.fog]),
    env = () => ({
      probePhoto: { value: null },
      hasProbe: { value: 0 },
      levelLight: { value: new T.Color(1, 1, 1) },
      keyTint: { value: new T.Color(0.65, 0.58, 0.52) },
      keyDir: { value: new T.Vector3(-0.4, 0.8, -0.2).normalize() },
    }),
    keepAlpha = {
      transparent: true,
      depthWrite: false,
      lights: true,
      fog: true,
      // Preserve the frame's alpha: Finish uses it to tell the sky, the ground and effects apart.
      blending: T.CustomBlending,
      blendEquation: T.AddEquation,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
    };
  // --- the liquid: four corners for each strip or drop ---
  let quads = 0; // made on the first frame, for the pool it is given
  const liquidGeo = new T.BufferGeometry(),
    liquidU = {
      ...lights(),
      ...env(),
      pixel: { value: 0.001 },
      // what light is left after a finger's width of it: pale straw
      tint: { value: new T.Color(1, 0.91, 0.43) },
    },
    liquidMat = new T.ShaderMaterial({
      uniforms: liquidU,
      vertexShader: liquidVertex,
      fragmentShader: liquidFragment(),
      side: T.DoubleSide,
      ...keepAlpha,
      blendSrc: T.SrcAlphaFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
    });
  liquidMat.forceSinglePass = true;
  const liquid = new T.Mesh(liquidGeo, liquidMat);
  liquid.name = 'Stream';
  liquid.frustumCulled = false;
  liquid.receiveShadow = true;
  liquid.renderOrder = 5.5;
  liquid.visible = false;
  let pos, side, axis, shape;
  function room(sim) {
    quads = sim.cap + sim.jetCap * (PIECES + 2) + 2;
    const attr = (name, width) => {
      const a = new T.BufferAttribute(new Float32Array(quads * 4 * width), width);
      a.setUsage(T.DynamicDrawUsage);
      liquidGeo.setAttribute(name, a);
      return a;
    };
    pos = attr('position', 3);
    side = attr('aSide', 3);
    axis = attr('aAxis', 4);
    shape = attr('aShape', 4);
    const index = new Uint16Array(quads * 6);
    for (let q = 0; q < quads; q++)
      index.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 2, q * 4 + 1, q * 4 + 3], q * 6);
    liquidGeo.setIndex(new T.BufferAttribute(index, 1));
    liquidGeo.setDrawRange(0, 0);
  }
  // --- the marks: one quad for each ---
  const markGeo = new T.InstancedBufferGeometry();
  markGeo.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
  );
  markGeo.setIndex([0, 1, 2, 0, 2, 3]);
  markGeo.instanceCount = 0;
  let mAt, mU, mV, mTone;
  function markRoom(marks) {
    const attr = (name) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(marks.cap * 4), 4);
      a.setUsage(T.DynamicDrawUsage);
      markGeo.setAttribute(name, a);
      return a;
    };
    mAt = attr('aAt');
    mU = attr('aU');
    mV = attr('aV');
    mTone = attr('aTone');
  }
  const markU = { ...lights(), ...env() },
    markMat = new T.ShaderMaterial({
      uniforms: markU,
      vertexShader: markVertex,
      fragmentShader: markFragment(),
      side: T.DoubleSide,
      ...keepAlpha,
      // light laid on, what is under it darkened
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -3,
    });
  markMat.forceSinglePass = true;
  const markMesh = new T.Mesh(markGeo, markMat);
  markMesh.name = 'Stream marks';
  markMesh.frustumCulled = false;
  markMesh.receiveShadow = true;
  markMesh.renderOrder = 3;
  markMesh.visible = false;
  const group = new T.Group();
  group.name = 'Stream';
  group.add(markMesh, liquid);
  const stats = { strips: 0, drops: 0, marks: 0 },
    ranges = Array.from({ length: 8 }, () => ({ start: 0, count: 0 }));

  // One corner of the liquid.
  function corner(k, p, s, t, len, u, w, r, closed) {
    pos.setXYZ(k, p.x, p.y, p.z);
    side.setXYZ(k, s.x, s.y, s.z);
    axis.setXYZW(k, t.x, t.y, t.z, len);
    shape.setXYZW(k, u, w, r, closed);
  }
  function drop(q, p, s, t, len, r) {
    const k = q * 4;
    corner(k, p, s, t, len, -1, -1, r, 1);
    corner(k + 1, p, s, t, len, 1, -1, r, 1);
    corner(k + 2, p, s, t, len, -1, 1, r, 1);
    corner(k + 3, p, s, t, len, 1, 1, r, 1);
  }
  // Which way is "across" for a point of the liquid: at right angles to its way and to the eye.
  function across(p, t, eye, out, keep) {
    out.subVectors(eye, p).normalize();
    out.crossVectors(t, out);
    const l = out.length();
    // seen end on, a way has no side: take the camera's own
    if (l < 0.22) out.addScaledVector(_right, 0.22 - l);
    out.normalize();
    if (keep && out.dot(keep) < 0) out.negate();
    return out;
  }
  const pa = new T.Vector3(),
    pb = new T.Vector3(),
    ta = new T.Vector3(),
    tb = new T.Vector3(),
    sa = new T.Vector3(),
    sb = new T.Vector3(),
    pm = new T.Vector3(),
    tm = new T.Vector3(),
    sm = new T.Vector3(),
    // how many pieces a strip between two drops is drawn in
    PIECES = low ? 2 : 3;
  function drawLiquid(sim, camera, nozzle) {
    if (!quads) room(sim);
    const eye = camera.position,
      J = sim.jetCap,
      kind = sim.kind,
      link = sim.link;
    let q = 0,
      strips = 0,
      drops = 0,
      ra = 0,
      rb = 0;
    _right.setFromMatrixColumn(camera.matrixWorld, 0);
    let have = false;
    for (let i = 0; i < J; i++) {
      if (kind[i] !== JET) continue;
      const before = (i + J - 1) % J,
        after = (i + 1) % J,
        joinedBefore = link[before] === 1 && kind[before] === JET,
        toNozzle = nozzle && sim.attached === i,
        joinedAfter = (link[i] === 1 && kind[after] === JET) || toNozzle;
      point(sim, i, pa);
      if (!joinedBefore && !joinedAfter) {
        // a drop on its own, drawn out a little along its flight
        ta.set(sim.vx[i], sim.vy[i], sim.vz[i]);
        const speed = ta.length();
        if (speed < 1e-4) ta.set(0, -1, 0);
        else ta.multiplyScalar(1 / speed);
        across(pa, ta, eye, sa, null);
        drop(q++, pa, sa, ta, sim.rad[i] + speed * 0.004, sim.rad[i]);
        drops++;
        continue;
      }
      // a strip from this drop to the one thrown after it (or to where the jet leaves)
      if (!joinedAfter) continue;
      if (toNozzle) {
        pb.copy(nozzle.at);
        wayAt(sim, i, joinedBefore, false, ta);
        if (!joinedBefore) ta.subVectors(pb, pa).normalize();
        tb.copy(nozzle.dir).negate();
      } else {
        point(sim, after, pb);
        wayAt(sim, i, joinedBefore, true, ta);
        const next = (after + 1) % J,
          afterJoined =
            (link[after] === 1 && kind[next] === JET) || (nozzle && sim.attached === after);
        if (afterJoined && !(nozzle && sim.attached === after)) wayAt(sim, after, true, true, tb);
        else tb.subVectors(pb, pa).normalize();
      }
      // (the chain runs from old to new: keep its sides the same way round all along)
      across(pa, ta, eye, sa, have ? _prev : null);
      across(pb, tb, eye, sb, sa);
      _prev.copy(sb);
      have = true;
      // Between two drops the strip is drawn in a few pieces, so that the wave on the jet is
      // a smooth swelling and not a row of facets. A ligament narrows to its loose ends.
      const endA = !joinedBefore,
        endB = toNozzle
          ? false
          : !((link[after] === 1 && kind[(after + 1) % J] === JET) || (nozzle && sim.attached === after)),
        thickA = sim.thick[i],
        thickB = toNozzle ? sim.thick[i] * 0.9 : sim.thick[after],
        swellA = sim.swell(sim.age[i]),
        swellB = toNozzle ? 0 : sim.swell(sim.age[after]),
        waveA = sim.wave[i];
      // (the wave runs on from drop to drop: the next one is a part of a turn farther)
      let turn = toNozzle ? 1.4 : sim.wave[after] - waveA;
      if (turn < 0) turn += 6.2831853;
      const span = pa.distanceTo(pb);
      for (let piece = 0; piece < PIECES; piece++) {
        const k = q * 4;
        for (let end = 0; end < 2; end++) {
          const u = (piece + end) / PIECES,
            u2 = u * u,
            u3 = u2 * u,
            // a curve through both drops that leaves each along its own way
            h0 = 2 * u3 - 3 * u2 + 1,
            h1 = (u3 - 2 * u2 + u) * span,
            h2 = -2 * u3 + 3 * u2,
            h3 = (u3 - u2) * span;
          pm.set(
            pa.x * h0 + ta.x * h1 + pb.x * h2 + tb.x * h3,
            pa.y * h0 + ta.y * h1 + pb.y * h2 + tb.y * h3,
            pa.z * h0 + ta.z * h1 + pb.z * h2 + tb.z * h3,
          );
          tm.copy(ta).lerp(tb, u).normalize();
          sm.copy(sa).lerp(sb, u).normalize();
          let r =
            (thickA + (thickB - thickA) * u) *
            (1 + (swellA + (swellB - swellA) * u) * Math.cos(waveA + turn * u));
          if (endA) r *= 0.5 + 0.5 * Math.min(1, u * 2);
          if (endB) r *= 0.5 + 0.5 * Math.min(1, (1 - u) * 2);
          corner(k + end * 2, pm, sm, tm, 0, -1, 0, r, 0);
          corner(k + end * 2 + 1, pm, sm, tm, 0, 1, 0, r, 0);
          if (piece === 0 && end === 0) ra = r;
          if (piece === PIECES - 1 && end === 1) rb = r;
        }
        q++;
      }
      strips++;
      // and is closed by a bead at each loose end
      if (endA) drop(q++, pa, sa, ta, ra * 1.25, ra * 1.1);
      if (endB) drop(q++, pb, sb, tb, rb * 1.25, rb * 1.1);
    }
    // what is thrown up, and what drips
    for (let i = J; i < sim.cap; i++) {
      if (kind[i] === DEAD) continue;
      point(sim, i, pa);
      ta.set(sim.vx[i], sim.vy[i], sim.vz[i]);
      const speed = ta.length();
      if (speed < 1e-4) ta.set(0, -1, 0);
      else ta.multiplyScalar(1 / speed);
      across(pa, ta, eye, sa, null);
      drop(q++, pa, sa, ta, sim.rad[i] + speed * 0.005, sim.rad[i]);
      drops++;
    }
    liquidGeo.setDrawRange(0, q * 6);
    liquid.visible = q > 0;
    if (q) {
      // only what was written goes to the card
      send(pos, ranges[0], q * 12);
      send(side, ranges[1], q * 12);
      send(axis, ranges[2], q * 16);
      send(shape, ranges[3], q * 16);
    }
    stats.strips = strips;
    stats.drops = drops;
  }
  function drawMarks(marks, camera) {
    if (!mAt) markRoom(marks);
    const D = marks.data,
      { X, Y, Z, NX, NY, NZ, SIZE, LEN, WET, SEED, HARDNESS, AGE, F } = MARK;
    _right.setFromMatrixColumn(camera.matrixWorld, 0);
    _up.setFromMatrixColumn(camera.matrixWorld, 1);
    let n = 0;
    for (let i = 0; i < marks.cap; i++) {
      const k = marks.kind[i];
      if (k < 0) continue;
      const o = i * F,
        size = D[o + SIZE];
      let x = D[o + X],
        y = D[o + Y],
        z = D[o + Z],
        stretch = 1,
        age = 0;
      if (k === PATCH) {
        // It lies on the ground as that slopes, drawn out downhill by how far it has run.
        const nx = D[o + NX],
          ny = D[o + NY] || 1,
          nz = D[o + NZ],
          steep = Math.hypot(nx, nz),
          run = D[o + LEN],
          // (a patch on level ground is turned by its own number, so no two lie alike)
          turn = D[o + SEED] * 6.283,
          dx = steep > 0.02 ? nx / steep : Math.cos(turn),
          dz = steep > 0.02 ? nz / steep : Math.sin(turn),
          fall = -steep / ny, // what a metre downhill loses in height
          dl = Math.hypot(1, fall),
          half = size + run / 2;
        stretch = half / size;
        x += (dx * run) / 2 + nx * 0.014;
        y += (fall * run) / 2 + 0.014;
        z += (dz * run) / 2 + nz * 0.014;
        mU.setXYZW(n, (dx / dl) * half, (fall / dl) * half, (dz / dl) * half, D[o + SEED]);
        // across the slope: level
        mV.setXYZW(n, -dz * size, 0, dx * size, 0);
      } else if (k === STREAK) {
        const nx = D[o + NX],
          nz = D[o + NZ],
          len = Math.max(0.02, D[o + LEN]);
        stretch = len;
        y -= len / 2;
        x += nx * 0.008;
        z += nz * 0.008;
        mU.setXYZW(n, nz * size, 0, -nx * size, D[o + SEED]);
        mV.setXYZW(n, 0, len / 2, 0, 0);
      } else if (k === RING) {
        age = D[o + AGE] / D[o + LEN];
        const r = size * (0.2 + 2.3 * age);
        mU.setXYZW(n, r, 0, 0, D[o + SEED]);
        mV.setXYZW(n, 0, 0, -r, age);
      } else {
        age = D[o + AGE] / D[o + LEN];
        const r = size * (1 + 2.6 * age);
        y += 0.42 * D[o + AGE];
        mU.setXYZW(n, _right.x * r, _right.y * r, _right.z * r, D[o + SEED]);
        mV.setXYZW(n, _up.x * r, _up.y * r, _up.z * r, age);
      }
      mAt.setXYZW(n, x, y, z, k);
      mTone.setXYZW(n, D[o + WET], k === PATCH ? D[o + HARDNESS] : 0, stretch, 0);
      n++;
    }
    markGeo.instanceCount = n;
    markMesh.visible = n > 0;
    if (n) {
      send(mAt, ranges[4], n * 4);
      send(mU, ranges[5], n * 4);
      send(mV, ranges[6], n * 4);
      send(mTone, ranges[7], n * 4);
    }
    stats.marks = n;
  }
  function light(u, look) {
    if (look?.level) u.levelLight.value.copy(look.level);
    if (look?.key) u.keyTint.value.copy(look.key);
    if (look?.lightDir) u.keyDir.value.copy(look.lightDir);
    u.probePhoto.value = look?.radianceMap || null;
    u.hasProbe.value = look?.radianceMap ? 1 : 0;
  }
  return {
    group,
    liquid,
    marks: markMesh,
    stats,
    /**
     * Writes the frame. `nozzle`: { at, dir } (vectors) while the jet is attached to its
     * source. `height`: of the picture in pixels, for the width of the finest thread.
     */
    draw(sim, marks, scene, camera, height, nozzle) {
      if (group.parent !== scene) scene.add(group);
      const look = scene.userData.look;
      light(liquidU, look);
      light(markU, look);
      liquidU.pixel.value =
        (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, height);
      drawLiquid(sim, camera, nozzle);
      drawMarks(marks, camera);
    },
    /** Nothing in the air and nothing on the ground: out of the scene. */
    hide() {
      liquid.visible = markMesh.visible = false;
      liquidGeo.setDrawRange(0, 0);
      markGeo.instanceCount = 0;
      group.removeFromParent();
      stats.strips = stats.drops = stats.marks = 0;
    },
    dispose() {
      group.removeFromParent();
      liquidGeo.dispose();
      markGeo.dispose();
      liquidMat.dispose();
      markMat.dispose();
    },
  };
}
