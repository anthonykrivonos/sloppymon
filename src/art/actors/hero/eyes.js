// The eye is fitted to the existing open socket, not pasted onto the face. Units inside the
// optical model are iris radii: the refracted ray hits pigment behind the convex tear film.
import * as T from 'three';
import { SURF, surface } from '../../../render/surfaces.js';
import { bendLidNormals } from './lid-normals.js';
import { oralPosition, oralLights, oralAmbient } from './mouth-light.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
const lidSkin = surface('skin', { size: 0.00065, finish: 0.6, thin: 0.13 });
// From the fitted HM08 socket, in normalized head coordinates. Slight near vergence, not
// two wall-eyed parallel discs, and a little more exposed sclera at the temporal canthus.
export const socket = [0.369, -0.0025, 0.697];
export function fitCornea(x, y, z, radii, pos, nor, lens, i) {
  const s = Math.sign(x),
    ex = s * socket[0],
    [rx, ry, rz] = radii,
    cx = ex - s * 0.0048,
    cy = -0.01 + s * 0.0013,
    dx = (x - ex) / 0.191,
    dy = (y - socket[1]) / 0.129,
    base = Math.sqrt(Math.max(0.014, 1 - dx * dx - dy * dy)),
    iris = rx * 0.063,
    u = ((x - cx) * rx) / iris,
    v = ((y - cy) * ry) / iris,
    rr = u * u + v * v,
    // Sclera to cornea: a continuous curvature with a smooth shoulder at the limbus.
    // The inset donor iris is NOT the reflective surface. Leave the posterior shell untouched.
    k = Math.max(0, 1 - rr / 2.22),
    bulge = 0.014 * k * k,
    weight = smooth((z - 0.731) / 0.06),
    front = socket[2] + 0.156 * base + bulge;
  pos[i * 3 + 2] = rz * (z + (front - z) * weight);
  const gx = (-0.156 * (x - ex)) / (0.191 * 0.191 * base) - (0.056 * k * u * rx) / (2.22 * iris),
    gy = (-0.156 * (y - socket[1])) / (0.129 * 0.129 * base) - (0.056 * k * v * ry) / (2.22 * iris),
    n = new T.Vector3((-gx * rz) / rx, (-gy * rz) / ry, 1).normalize(),
    old = new T.Vector3().fromArray(nor, i * 3);
  old
    .lerp(n, weight)
    .normalize()
    .toArray(nor, i * 3);
  lens.set([u, v, (pos[i * 3 + 2] - 0.838 * rz) / iris, s], i * 4);
}
// Integrate the clear cornea and its wet margin in the same opaque draw as the skull. The
// original photographic atlas provides the iris fibres and the veins, NOT a fixed catchlight.
export function portraitOptics(mat) {
  const photo = { value: null },
    present = { value: 0 },
    prior = mat.onBeforeRender,
    compile = mat.onBeforeCompile;
  mat.onBeforeRender = function (r, scene, ...rest) {
    prior.call(this, r, scene, ...rest);
    photo.value = scene.userData.look?.radianceMap || null;
    present.value = photo.value ? (scene.userData.look.sky === false ? 2 : 1) : 0;
  };
  mat.onBeforeCompile = function (s, r) {
    compile.call(this, s, r);
    s.uniforms.portraitSky = photo;
    s.uniforms.portraitProbe = present;
    // Two interpolation registers for the whole optical model, including on the low path.
    const vary = 'varying vec4 lensP; flat varying vec4 lensBasis;\n';
    s.vertexShader =
      'attribute vec4 redLens;\n' +
      vary +
      `vec2 redPack(vec3 v){v/=dot(abs(v),vec3(1.));return v.z<0.?(1.-abs(v.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),v.xy)):v.xy;}\n` +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
    lensP=redLens;lensBasis=vec4(0.);
    ${oralPosition}
    if(sfKind==S_eye || redLens.w>1.5 || redLens.w< -2.5){
      vec3 x=normalize(modelViewMatrix[0].xyz),y=normalize(modelViewMatrix[1].xyz),z=cross(x,y);
      // Recover the two actual small globe rotations from the same normal morphs as the rig;
      // the reflected source stays in the room when the pupil refixates.
      vec2 turn=sfKind==S_eye?(objectNormal.xy-normal.xy)/max(.28,normal.z):vec2(0.);
      lensBasis=vec4(redPack(normalize(x-z*turn.x)),redPack(normalize(y-z*turn.y)));
    }`,
      );
    s.fragmentShader =
      vary +
      `uniform sampler2D portraitSky; uniform float portraitProbe;
     vec3 redUnpack(vec2 p){vec3 v=vec3(p,1.-abs(p.x)-abs(p.y));v.xy+=mix(vec2(1.),vec2(-1.),step(vec2(0.),p))*clamp(-v.z,0.,1.);return normalize(v);}
     vec3 redDome(vec2 p){vec2 s=.791*p;return normalize(vec3(s,sqrt(max(.12,1.-dot(s,s)))));}\n` +
      s.fragmentShader
        .replace(
          'void main() {',
          `// A wet cornea is smaller than most GGX highlights in this world. Filter its
    // specular lobe by the projected pixel instead of missing the sun between two samples.
    // RE receives the actual shadowed light colour; a hidden or switched-off lamp makes no dot.
    ${oralLights}
    void redLight(const in IncidentLight li,const in vec3 pos,const in vec3 n,const in vec3 v,
      const in vec3 cc,const in PhysicalMaterial m,inout ReflectedLight l){
      if(lensP.w< -2.5){redInsideLight(li,pos,n,v,cc,m,l);return;}
      if(sfKind!=S_eye){sfDirect(li,pos,n,v,cc,m,l);return;}
      float nl=max(0.,dot(n,li.direction)); if(nl<=0. || max3(li.color)<=0.)return;
      l.directDiffuse+=li.color*nl*m.diffuseColor*RECIPROCAL_PI;
      vec3 hv=normalize(li.direction+v);float spread=clamp(.037+.42*max(length(dFdx(n)),length(dFdy(n))),.042,.16);
      vec3 sep=hv-n;float a=spread*spread;float d=exp(-.5*dot(sep,sep)/a)/max(.008,6.2831853*a);
      float f=.026+.974*pow(1.-clamp(dot(hv,v),0.,1.),5.);
      l.directSpecular+=li.color*f*d/(4.*max(.31,dot(n,v)));
    }
    #undef RE_Direct
    #define RE_Direct redLight
    void main() {`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
   vec3 lensX=vec3(1.,0.,0.),lensY=vec3(0.,1.,0.);
   if(sfKind==S_eye || lensP.w>1.5){lensX=redUnpack(lensBasis.xy);lensY=redUnpack(lensBasis.zw);}
   if(sfKind==S_eye){
     vec2 p=lensP.xy;
     // Snell's law, 1.376 cornea IOR. The stroma is cupped towards the pupil, which is an
     // aperture, not a black spot floating ON the dome. At profile the limbus masks it.
     vec3 V=normalize(vec3(dot(vViewPosition,lensX),dot(vViewPosition,lensY),dot(vViewPosition,cross(lensX,lensY)))), N=redDome(p);
     vec3 ray=refract(-V,N,1./1.376);
     float depth=max(0.,lensP.z)+.081*(1.-smoothstep(.19,.94,length(p)));
     vec2 hit=p+ray.xy/max(.23,-ray.z)*depth;
     float rad=length(hit),aa=min(.15,max(.007,fwidth(rad))),rim=smoothstep(.85,1.00,rad);
     // Both atlas islands have measured centres and the same physical iris radius.
     vec2 tile=lensP.w>0.?vec2(127.,1760.):vec2(287.,1919.);
     vec3 donor=texture2D(map,(tile+clamp(hit,vec2(-2.15),vec2(2.15))*42.)/2048.).rgb;
     float fibre=clamp((donor.r-.013)*13.,0.,1.1);
     vec3 stroma=mix(vec3(.045,.020,.009),vec3(.258,.121,.045),fibre);
     // Collarette and upper-lid occlusion, both underneath the optically clear front surface.
     stroma*=.86+.24*exp(-pow((rad-.59)/.13,2.));
     stroma*=1.-.62*rim;
     float pupil=smoothstep(.37-aa,.37+aa,rad);
     vec3 iris=mix(vec3(.006,.0045,.0035),stroma,pupil);
     vec3 white=mix(donor,vec3(.70,.656,.591),.43);
     diffuseColor.rgb=mix(iris,white,smoothstep(.98-aa,1.04+aa,rad))*(1.-.39*smoothstep(-.08,.71,p.y));
   }else if(sfKind==S_skin && lensP.z<-.001 && lensP.w> -2.5){
     // Scalp pigment under the short tapers, laid down on the actual skull, not a wig rim.
     float under=clamp(-lensP.z,0.,1.); vec2 mm=vec2(sfPlace.x+sfPlace.z*.53,sfPlace.y)*1000.;
     float line=sin(5.6*mm.x+.57*mm.y+1.7*sin(.41*mm.y));
     float fine=1.-smoothstep(.5,2.0,fwidth(5.6*mm.x+.57*mm.y));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.019,.014),under*(.91+.08*line*fine));
   }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
     if(sfKind==S_eye){vec3 z=cross(lensX,lensY),analytic=mat3(lensX,lensY,z)*redDome(lensP.xy);
       normal=normalize(mix(normal,analytic,1.-smoothstep(.95,1.28,length(lensP.xy))));}`,
        )
        .replace(
          '#include <lights_physical_fragment>',
          `if(lensP.w>1.5){roughnessFactor=.15;spec=.031;}
     else if(lensP.w< -2.5 && sfKind==S_skin){roughnessFactor=mix(roughnessFactor,.27,redRim());}
     #include <lights_physical_fragment>`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
    ${oralAmbient}
    if((sfKind==S_eye || lensP.w>1.5) && portraitProbe>.5){
      vec3 mirror=reflect(-geometryViewDir,normal),ray=inverseTransformDirection(mirror,viewMatrix);
      vec2 skyUV=vec2(atan(ray.z,ray.x)*.15915494+.5,asin(clamp(ray.y,-1.,1.))*.31830989+.5);
      float f=.027+.973*pow(1.-max(0.,dot(normal,geometryViewDir)),5.);
      // Resolve the window or the sky at the correct angular size. The broad microfacet term
      // is already present; do not add a second sky, an emissive dot or a fictitious lamp.
      vec3 high=textureLod(portraitSky,skyUV,.3).rgb, broad=textureLod(portraitSky,skyUV,3.).rgb;
      reflectedLight.indirectSpecular+=max(high-broad,vec3(0.))*f;
      #if NUM_HEMI_LIGHTS>0
       // The scene also supplies diffuse sky irradiance through a hemisphere light. Three
       // does not reflect that light. Resolve its admitted share through the *real angular
       // opening*, not as yet another horizon across the pupil. E / projected solid angle
       // gives source radiance; the tint and visibility come from the actual probe.
       vec3 localRay=vec3(dot(mirror,lensX),dot(mirror,lensY),dot(mirror,cross(lensX,lensY)));
       float travel=.034/max(.0001,localRay.y);
       vec2 atVisor=(vec2(sign(lensP.w)*.039,.098)+localRay.xz*travel-vec2(0.,.091))/vec2(.108,.089);
       float under=(1.-smoothstep(.94,1.04,dot(atVisor,atVisor)))*smoothstep(.0,.09,localRay.y);
       float pupilSees=max(0.,1.-under)*smoothstep(-.22,.12,localRay.z);
       float admission;
       if(portraitProbe>1.5){
         // Isolate the window panes and practicals from the room backdrop; don't invent a
         // rectangular card when a night window or an unlit ceiling is actually dark.
         vec3 hall=textureLod(portraitSky,skyUV,5.).rgb;
         admission=(.56/.29)*smoothstep(.035,.18,max3(high-hall));
       }else{
         // Shallow rays below the brim see the day sky; higher rays hit its dark underside.
         admission=(.48/.47)*smoothstep(.015,.20,ray.y);
       }
       vec3 source=high/max(.38,max3(high));
       reflectedLight.indirectSpecular*=1.-.58*under;
       reflectedLight.indirectSpecular+=hemisphereLights[0].skyColor*source*admission*pupilSees*f;
      #endif
    }`,
        );
  };
  mat.customProgramCacheKey = () => 'Red-anterior-chamber-2-oral-aperture1';
}
// Aperture stations read from this face in rest space: nasal -> temporal, upper and lower
// tarsal margins. Actual positions, pigmentation and morph deltas are barycentrically bound
// to the nearest visible skin triangle in EACH LOD, not copied from a remote skin vertex.
const guides = [
  [0.246, -0.023, -0.029],
  [0.26, -0.008, -0.04],
  [0.28, 0.009, -0.045],
  [0.305, 0.015, -0.048],
  [0.331, 0.021, -0.05],
  [0.357, 0.025, -0.052],
  [0.385, 0.027, -0.053],
  [0.414, 0.027, -0.052],
  [0.442, 0.024, -0.051],
  [0.466, 0.019, -0.047],
  [0.486, 0.012, -0.042],
  [0.505, 0.005, -0.032],
  [0.52, -0.001, -0.021],
  [0.532, -0.01, -0.014],
];
export function rimAndLashes(g, radii, detail) {
  const [rx, ry, rz] = radii,
    a = g.attributes,
    p = a.position.array,
    ix = g.index.array,
    morph = g.morphAttributes,
    moves = morph.position,
    mi = moves.findIndex((v) => v.name === 'blink'),
    bi = moves.findIndex((v) => v.name === 'blinkArc'),
    arr = Object.fromEntries(Object.keys(a).map((k) => [k, []])),
    md = moves.map(() => []),
    ns = morph.normal.map(() => []),
    added = [],
    base = a.position.count;
  // Relax the upper lid ~0.7 mm over the iris; preserve the old full closure, and give
  // refixations a small consensual upper-lid follow (never pull the mouth or lower lid).
  const up = moves.find((v) => v.name === 'focusUp');
  for (let i = 0; i < base; i++)
    if (a.surf.getX(i) === SURF.skin && moves[mi].getY(i) < 0) {
      const relax = p[i * 3] < 0 ? 0.086 : 0.107;
      for (let c = 0; c < 3; c++) {
        const o = i * 3 + c,
          d = moves[mi].array[o] * relax + moves[bi].array[o] * (2.7 * relax);
        p[o] += d;
        moves[mi].array[o] -= d;
      }
      up.array[i * 3 + 1] = -moves[mi].getY(i) * 0.132;
      // Coarser lid strips lose the narrow overlap of the two tarsal plates. Refit the
      // final millimetre here, not by hiding the eyeball or disabling glints in a blink.
      if (detail < 0.8) {
        const travel = smooth((-moves[mi].getY(i) / ry - 0.004) / 0.045),
          lo = detail < 0.48,
          outer = smooth((Math.abs(p[i * 3]) / rx - 0.405) / 0.093);
        moves[mi].array[i * 3 + 1] -= ry * (lo ? 0.029 + 0.022 * outer : 0.014) * travel;
        moves[mi].array[i * 3 + 2] += rz * (lo ? 0.014 + 0.011 * outer : 0.006) * travel;
      }
    }
  const near = [];
  for (let j = 0; j < ix.length; j += 3) {
    const ids = [ix[j], ix[j + 1], ix[j + 2]];
    if (ids.some((i) => a.surf.getX(i) !== SURF.skin)) continue;
    if (
      ids.every(
        (i) =>
          Math.abs(p[i * 3] / rx) > 0.62 ||
          p[i * 3 + 1] / ry > 0.12 ||
          p[i * 3 + 1] / ry < -0.13 ||
          p[i * 3 + 2] / rz < 0.735,
      )
    )
      continue;
    const [i, h, k] = ids.map((n) => n * 3),
      ex = p[h] - p[i],
      ey = p[h + 1] - p[i + 1],
      fx = p[k] - p[i],
      fy = p[k + 1] - p[i + 1],
      det = ex * fy - ey * fx;
    if (Math.abs(det) < 1e-13) continue;
    near.push({ ids, i, ex, ey, fx, fy, det });
  }
  bendLidNormals(g, near, mi, bi);
  function bind(x, y, edge) {
    for (let shift = 0; shift <= 6; shift++) {
      const X = x * rx,
        Y = (y + (edge ? 1 : -1) * shift * 0.003) * ry;
      let best = null,
        Z = -Infinity;
      for (const { ids, i, ex, ey, fx, fy, det } of near) {
        const dx = X - p[i],
          dy = Y - p[i + 1],
          u = (dx * fy - dy * fx) / det,
          v = (ex * dy - ey * dx) / det,
          w = 1 - u - v;
        if (Math.min(u, v, w) < -0.0001) continue;
        const z = w * p[i + 2] + u * p[ids[1] * 3 + 2] + v * p[ids[2] * 3 + 2];
        if (z > Z && z > 0.765 * rz) {
          Z = z;
          best = { ids, w: [w, u, v], pt: [X, Y, z] };
        }
      }
      if (best) return best;
    }
  }
  function station(t, s, upper) {
    const u = t * (guides.length - 1),
      i = Math.min(guides.length - 2, Math.floor(u)),
      q = u - i,
      f = (k) => T.MathUtils.lerp(guides[i][k], guides[i + 1][k], q),
      x = f(0),
      relax = s < 0 ? 0.086 : 0.107,
      y = upper ? f(1) - relax * (f(1) - f(2)) + 0.0022 : f(2) - 0.0015;
    return bind(s * x, y, upper);
  }
  const val = (buf, n, bind, k) => bind.w.reduce((v, w, j) => v + w * buf[bind.ids[j] * n + k], 0);
  function vert(b, dx, dy, dz, normal, tint, kind = 0) {
    const n = base + arr.position.length / 3;
    arr.position.push(b.pt[0] + dx, b.pt[1] + dy, b.pt[2] + dz);
    arr.normal.push(...normal);
    arr.color.push(...tint);
    arr.uv.push(val(a.uv.array, 2, b, 0), val(a.uv.array, 2, b, 1));
    arr.surf.push(...lidSkin);
    arr.flow.push(0, 0, 0);
    arr.glow.push(0);
    arr.redLens.push(0, 0, 0, kind);
    moves.forEach((m, j) => {
      for (let k = 0; k < 3; k++) {
        md[j].push(val(m.array, 3, b, k));
        ns[j].push(val(morph.normal[j].array, 3, b, k));
      }
    });
    return n;
  }
  function tri(l, m, h, reverse) {
    if (reverse) added.push(l, h, m);
    else added.push(l, m, h);
  }
  for (const s of [-1, 1])
    for (const upper of [0, 1]) {
      const steps = detail >= 0.8 ? 24 : detail >= 0.48 ? 15 : 10;
      let prev = null;
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          b = station(t, s, upper),
          env = Math.sin(t * Math.PI) ** 0.6;
        if (!b) {
          prev = null;
          continue;
        }
        const sign = upper ? 1 : -1;
        // A rounded, raised tarsal shelf: wet on the lower leading edge, warmer towards the tear lake.
        // The lash roots are ABOVE the upper shelf; they don't form a second black line across the eye.
        const warm = Math.exp(-(((t - 0.092) / 0.081) ** 2)),
          col = upper ? [0.64, 0.48, 0.4] : [1.015, 0.9 - 0.19 * warm, 0.87 - 0.19 * warm],
          width = (upper ? 0.00076 : 0.00058) * env + 0.000075,
          lake = upper ? 0 : 0.00122 * warm;
        const row = [
          [-0.78, 0.00009, -0.56],
          [0.12, 0.00041, 0.16],
          [1.12, 0.00003, 0.6],
        ].map(([off, z, ny], j) =>
          vert(
            b,
            0,
            sign * off * width + (j === 0 ? lake : j === 1 ? lake * 0.46 : 0),
            z * env + lake * (j === 1 ? 0.4 : 0.14),
            [0.14 * s, sign * ny, Math.sqrt(1 - ny * ny - 0.0196)],
            j === 2 ? [0.99, 0.96, 0.95] : col,
            upper ? 0 : 2,
          ),
        );
        if (prev)
          for (let k = 0; k < 2; k++) {
            tri(prev[k], row[k], row[k + 1], s * sign < 0);
            tri(prev[k], row[k + 1], prev[k + 1], s * sign < 0);
          }
        prev = row;
      }
      if (upper && detail >= 0.48) {
        const count = detail >= 0.8 ? 22 : 11;
        for (let j = 0; j < count; j++) {
          const t = 0.12 + (0.85 * (j + 0.33 * Math.sin(j * 2.6 + s))) / count,
            b = station(t, s, 1);
          if (!b) continue;
          const spread = Math.sin(Math.PI * t) ** 0.5,
            len = (0.0017 + 0.0017 * t + 0.00071 * Math.sin(j * 7.1)) * spread,
            w = 0.00014 * spread,
            col = [0.16, 0.135, 0.115],
            n = [0, 0.4, 0.9165],
            a0 = vert(b, -w, 0.00035, 0.00018, n, col),
            a1 = vert(b, w, 0.00035, 0.00018, n, col),
            tip = vert(
              b,
              s * len * (0.13 + 0.49 * t),
              0.00035 + len * 0.48,
              0.00018 + len * 0.73,
              n,
              [0.3, 0.235, 0.19],
            );
          tri(a0, a1, tip, false);
        }
      }
    }
  for (const [name, extra] of Object.entries(arr)) {
    const orig = a[name],
      v = new Float32Array(orig.array.length + extra.length);
    v.set(orig.array);
    v.set(extra, orig.array.length);
    g.setAttribute(name, new T.BufferAttribute(v, orig.itemSize));
  }
  for (const [name, tail] of [
    ['position', md],
    ['normal', ns],
  ])
    morph[name] = morph[name].map((v, j) => {
      const out = new Float32Array(v.array.length + tail[j].length);
      out.set(v.array);
      out.set(tail[j], v.array.length);
      const at = new T.BufferAttribute(out, 3);
      at.name = v.name;
      return at;
    });
  const out = new Uint16Array(ix.length + added.length);
  out.set(ix);
  out.set(added, ix.length);
  g.setIndex(new T.BufferAttribute(out, 1));
}
