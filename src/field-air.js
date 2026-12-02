// Air belongs to a place. Leaves fall from planted crowns, spray breaks at the waterline and
// boots disturb loose earth, not paving. Particles remain in world space when the camera moves.
import * as T from 'three';
import { clamp, rand32, shore, deckHeight, roadDistance, townInfo } from './atlas.js';
import { groundContact } from './field-contact.js';
import { AIR, airAtlas } from './air-atlas.js';
import { sunShadowGLSL } from './render/shadows.js';

const TAU = Math.PI * 2,
  WATER = 0.096,
  range = (rng, lo, hi) => lo + (hi - lo) * rng();
export function traceable(x, z) {
  if (shore(x, z) < 0.65 || deckHeight(x, z, 2.3) !== null || roadDistance(x, z) > 0.2)
    return false;
  const { town, d } = townInfo(x, z);
  return town.id === 'pallet' || d > town.r;
}
/** A small fixed sheet; each entry is [density, relief tint, illumination direction, coverage]. */
const vertex = `
 #include <common>
 #include <shadowmap_pars_vertex>
 #include <fog_pars_vertex>
 attribute vec4 aAt, aForm, aTone; attribute vec2 aSlope;
 varying vec2 markUV; varying float kind, opacity, variant, lightAngle, backscatter;
 uniform vec3 keyDir;
 void main(){
  kind=aAt.w; opacity=aTone.x; variant=aTone.y;
  float c=cos(aForm.z), s=sin(aForm.z), tilt=aForm.w;
  vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
  vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y), X, Y;
  if(kind==5.||kind==7.){
    X=vec3(c,aSlope.x*c-aSlope.y*s,-s);Y=vec3(s,aSlope.x*s+aSlope.y*c,c);
  }else if(kind==1.||kind==2.){
    X=vec3(c,0.,-s);Y=vec3(s*sin(tilt),cos(tilt),c*sin(tilt));
  }else{X=c*right+s*up;Y=c*up-s*right;}
  vec3 world=aAt.xyz+position.x*aForm.x*X+position.y*aForm.y*Y;
  vec3 N=normalize(cross(X,Y));
  lightAngle=abs(dot(N,keyDir));backscatter=max(0.,dot(normalize(world-cameraPosition),keyDir));
  vec4 worldPosition=vec4(world,1.);vec4 mvPosition=viewMatrix*worldPosition;
  vec3 transformedNormal=mat3(viewMatrix)*N;
  #include <shadowmap_vertex>
  #include <fog_vertex>
  gl_Position=projectionMatrix*mvPosition;markUV=(vec2(mod(kind,4.),floor(kind/4.))+.018+.964*uv)/vec2(4.,2.);
 }`;
const fragment = () => `
 #include <common>
 #include <packing>
 #include <bsdfs>
 #include <lights_pars_begin>
 #include <shadowmap_pars_fragment>
 #include <shadowmask_pars_fragment>
 #include <fog_pars_fragment>
 ${sunShadowGLSL()}
 uniform sampler2D marks; uniform vec3 ambientLightAt, keyTint, hues[8];
 varying vec2 markUV; varying float kind, opacity, variant, lightAngle, backscatter;
 void main(){vec4 tex=texture2D(marks,markUV);float alpha=opacity*tex.a;if(alpha<.009)discard;
   float lit=sunShadow();vec3 pigment=hues[int(kind+.5)]*(.63+.61*tex.r)*(.87+.27*variant);
   if(kind==1.)pigment=mix(pigment,pigment*vec3(1.4,.81,.58),variant*.73);
   vec3 rgb=pigment*(ambientLightAt*.66+keyTint*(.12+.72*lightAngle)*lit);
   if(kind==0.||kind==3.||kind==6.){
     alpha=1.-exp(-alpha*(1.+.44*tex.g));rgb=pigment*(ambientLightAt*.72+keyTint*lit*(.36+.95*pow(backscatter,3.)));
   }else if(kind==4.||kind==5.) rgb+=keyTint*lit*tex.g*(.28+.84*pow(backscatter,4.));
   else if(kind==1.||kind==2.)rgb+=pigment*keyTint*lit*(.14*tex.g+.34*backscatter);
   gl_FragColor=vec4(rgb,alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
 }`;

/** `sources` are world positions from the scenery kit placements, not a volume stuck to Red.
 * update() accepts distance actually walked through its position samples (no fake steps on a
 * blocked move, during a camera pan or across fast travel). Low uses the same masks, fewer slots. */
export function createFieldAir(scene, sources = [], low = false) {
  const cap = low ? 48 : 144,
    rng = rand32(0x4ef271),
    pool = Array.from({ length: cap }, () => ({ life: 0 })),
    geo = new T.InstancedBufferGeometry(),
    attr = (name, width) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(cap * width), width);
      a.setUsage(T.DynamicDrawUsage);
      geo.setAttribute(name, a);
      return a;
    },
    at = attr('aAt', 4),
    form = attr('aForm', 4),
    tone = attr('aTone', 4),
    slope = attr('aSlope', 2);
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
  );
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.instanceCount = 0;
  const u = {
    ...T.UniformsUtils.merge([T.UniformsLib.lights, T.UniformsLib.fog]),
    marks: { value: airAtlas() },
    keyDir: { value: new T.Vector3(-0.4, 0.8, -0.2).normalize() },
    keyTint: { value: new T.Color(0.65, 0.58, 0.52) },
    ambientLightAt: { value: new T.Color(1, 1, 1) },
    hues: {
      value: [
        '#adaaa1',
        '#827c44',
        '#d79caa',
        '#cdbf90',
        '#c1d8dc',
        '#d5dfdb',
        '#b6a18c',
        '#58493b',
      ].map((c) => new T.Color(c)),
    },
  };
  const mat = new T.ShaderMaterial({
    uniforms: u,
    lights: true,
    fog: true,
    vertexShader: vertex,
    fragmentShader: fragment(),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    // Preserve the frame's alpha: Finish uses it to distinguish the sky, ground and effects.
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
  });
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'Field particles';
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  scene.add(mesh);
  const stats = { plume: 0, leaf: 0, petal: 0, pollen: 0, spray: 0, ring: 0, dust: 0, sole: 0 },
    names = Object.keys(AIR),
    bins = new Map(),
    bin = 16;
  for (const e of sources) {
    const k = `${Math.floor(e.x / bin)},${Math.floor(e.z / bin)}`;
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(e);
  }
  let lastX = Infinity,
    lastZ = Infinity,
    scanX = Infinity,
    scanZ = Infinity,
    t = 0,
    walk = 0,
    foot = 1,
    cursor = 0,
    stackCredit = 0,
    leafCredit = 0,
    seaCredit = 0;
  let stacks = [],
    trees = [],
    coastal = false;
  function clear() {
    for (const p of pool) p.life = 0;
    geo.instanceCount = 0;
    mesh.visible = false;
    for (const key of names) stats[key] = 0;
    walk = stackCredit = leafCredit = seaCredit = 0;
    lastX = scanX = Infinity;
  }
  function scan(x, z) {
    const crowns = [],
      chimneys = [];
    for (let ix = Math.floor((x - 44) / bin); ix <= Math.floor((x + 44) / bin); ix++)
      for (let iz = Math.floor((z - 44) / bin); iz <= Math.floor((z + 44) / bin); iz++)
        for (const e of bins.get(`${ix},${iz}`) || []) {
          const d = Math.hypot(x - e.x, z - e.z);
          if (e.kind === 'plume' ? d < 42 : d < 14)
            (e.kind === 'plume' ? chimneys : crowns).push([d, e]);
        }
    const few = (a, n) =>
      a
        .sort((a, b) => a[0] - b[0])
        .slice(0, n)
        .map((row) => row[1]);
    stacks = few(chimneys, 4);
    trees = few(crowns, 8);
    coastal = Math.abs(shore(x, z)) < 12;
    scanX = x;
    scanZ = z;
  }
  function newPart(kind, x, y, z, vx, vy, vz, life, size, opacity) {
    let slot = null;
    for (let i = 0; i < cap; i++) {
      const p = pool[cursor];
      cursor = (cursor + 1) % cap;
      if (p.life <= 0) {
        slot = p;
        break;
      }
    }
    if (!slot) return null;
    return Object.assign(slot, {
      kind,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      life,
      age: 0,
      size,
      opacity,
      seed: rng(),
      angle: rng() * TAU,
      spin: range(rng, -1.8, 1.8),
      gx: 0,
      gz: 0,
    });
  }
  function makePlume() {
    if (!stacks.length) return null;
    const e = stacks[Math.floor(rng() * stacks.length)];
    return newPart(
      AIR.plume,
      e.x + range(rng, -0.07, 0.07),
      e.y,
      e.z + range(rng, -0.07, 0.07),
      0.12,
      0.51 + 0.32 * rng(),
      0.03,
      4.8 + 1.8 * rng(),
      0.3 + 0.17 * rng(),
      0.29,
    );
  }
  function makeLeaf() {
    if (!trees.length) return null;
    const e = trees[Math.floor(rng() * trees.length)],
      r = Math.sqrt(rng()) * e.radius * 0.78,
      a = rng() * TAU,
      x = e.x + r * Math.cos(a),
      z = e.z + r * Math.sin(a),
      pollen = rng() < 0.29,
      k = pollen ? AIR.pollen : e.kind === 'petal' ? AIR.petal : AIR.leaf,
      y = pollen ? e.y - e.radius * range(rng, 0.65, 1.4) : e.y + range(rng, -0.4, 0.4);
    return newPart(
      k,
      x,
      y,
      z,
      0.14,
      pollen ? -0.13 : -range(rng, 0.65, 1.13),
      0.04,
      pollen ? 4.3 : 6.8,
      pollen ? 0.017 : k === AIR.petal ? 0.08 : range(rng, 0.11, 0.19),
      pollen ? 0.6 : 0.9,
    );
  }
  function splash(x, z, amp) {
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const a = rng() * TAU,
        v = range(rng, 0.16, 0.48) * amp;
      newPart(
        AIR.spray,
        x,
        WATER + 0.025,
        z,
        Math.cos(a) * v,
        range(rng, 0.65, 1.55) * amp,
        Math.sin(a) * v,
        0.58,
        range(rng, 0.02, 0.047),
        0.66,
      );
    }
    const p = newPart(
      AIR.ring,
      x,
      WATER + 0.012,
      z,
      0,
      0,
      0,
      range(rng, 0.9, 1.65),
      0.55 * amp,
      0.47,
    );
    if (p) p.angle = rng() * TAU;
  }
  function shoreBreak(x, z) {
    for (let j = 0; j < 10; j++) {
      const a = rng() * TAU,
        r = range(rng, 0.5, 10),
        px = x + Math.cos(a) * r,
        pz = z + Math.sin(a) * r;
      const bed = groundContact(px, pz);
      if (bed < WATER - 0.025 && bed > WATER - 0.42 && deckHeight(px, pz, 2.4) === null) {
        splash(px, pz, 0.85);
        break;
      }
    }
  }
  function step(x, z, heading, water, speed) {
    foot = -foot;
    const px = x + Math.cos(heading) * 0.105 * foot - Math.sin(heading) * 0.15,
      pz = z - Math.sin(heading) * 0.105 * foot - Math.cos(heading) * 0.15;
    if (water) {
      splash(px, pz, Math.min(1.5, 0.65 + speed * 0.07));
      return;
    }
    if (!traceable(px, pz)) return;
    const y = groundContact(px, pz) + 0.014,
      p = newPart(AIR.sole, px, y, pz, 0, 0, 0, low ? 2.6 : 5.8, 0.28, 0.55);
    if (p) {
      p.angle = heading;
      p.gx = (groundContact(px + 0.05, pz) - groundContact(px - 0.05, pz)) / 0.1;
      p.gz = (groundContact(px, pz + 0.05) - groundContact(px, pz - 0.05)) / 0.1;
    }
    for (let i = 0; i < (low ? 1 : 3); i++) {
      const a = rng() * TAU,
        v = range(rng, 0.1, 0.31);
      newPart(
        AIR.dust,
        px,
        y + 0.018,
        pz,
        Math.cos(a) * v - 0.17 * Math.sin(heading),
        range(rng, 0.1, 0.39),
        Math.sin(a) * v - 0.17 * Math.cos(heading),
        0.55 + rng() * 0.43,
        0.12 + rng() * 0.15,
        0.25,
      );
    }
  }
  function advance(p, dt) {
    const k = p.kind;
    if (k === AIR.sole || k === AIR.ring) return;
    const eddy = t * 0.8 + p.seed * 30 + p.age * 0.35,
      wind = 0.33 + 0.2 * Math.sin(0.55 * t + 0.081 * p.z);
    if (k === AIR.plume) {
      p.vx += (wind - p.vx) * dt * 0.75;
      p.vz += (0.15 + 0.18 * Math.sin(eddy * 0.64) - p.vz) * dt * 0.7;
    } else if (k === AIR.leaf || k === AIR.petal || k === AIR.pollen) {
      p.vx += (wind + 0.42 * Math.cos(eddy * 2) - p.vx) * dt * 2;
      p.vz += (0.13 + 0.44 * Math.sin(eddy * 2) - p.vz) * dt * 2;
    } else if (k === AIR.spray) p.vy -= 4.4 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (
      (k === AIR.spray && p.y < WATER) ||
      ((k === AIR.leaf || k === AIR.petal) && p.y < groundContact(p.x, p.z) + 0.025)
    )
      p.life = 0;
  }
  const scaled = low ? 0.44 : 1;
  function update(
    x,
    z,
    dt,
    { still = false, moving = false, water = false, heading = 0, day = 1, camera = null } = {},
  ) {
    if (still) {
      if (mesh.visible || Number.isFinite(lastX)) clear();
      return;
    }
    const jump = Math.hypot(x - lastX, z - lastZ),
      fresh = jump > 14;
    if (fresh) {
      clear();
      scan(x, z);
      for (let i = 0; i < Math.min(18, stacks.length * 5 * scaled); i++) {
        const p = makePlume();
        if (p) {
          const age = rng() * p.life;
          p.age = age;
          p.x += 0.32 * age;
          p.y += p.vy * age;
          p.z += 0.14 * age;
        }
      }
      for (let i = 0; i < Math.min(12, trees.length * 2 * scaled); i++) {
        const p = makeLeaf();
        if (p) {
          const age = rng() * 2.4;
          p.age = age;
          p.x += 0.24 * age;
          p.y += p.vy * age;
          p.z += 0.09 * age;
        }
      }
    }
    if (Math.hypot(x - scanX, z - scanZ) > 2.7) scan(x, z);
    dt = clamp(dt, 0, 0.1);
    t += dt;
    stackCredit += dt * Math.min(7, stacks.length * 1.85) * scaled;
    while (stackCredit >= 1) {
      makePlume();
      stackCredit--;
    }
    leafCredit += dt * Math.min(3.2, trees.length * 0.4) * scaled * (0.2 + 0.8 * day);
    while (leafCredit >= 1) {
      makeLeaf();
      leafCredit--;
    }
    if (coastal) {
      seaCredit += dt * 1.75 * scaled;
      while (seaCredit >= 1) {
        shoreBreak(x, z);
        seaCredit--;
      }
    } else seaCredit = 0;
    if (!fresh && moving && dt > 0 && jump < 1.4) {
      walk += jump;
      const stride = water ? 0.84 : 0.92;
      if (walk >= stride) {
        walk %= stride;
        step(x, z, heading, water, jump / dt);
      }
    } else if (!moving) walk = 0;
    lastX = x;
    lastZ = z;
    const look = scene.userData.look;
    if (look?.level) u.ambientLightAt.value.copy(look.level);
    if (look?.key) u.keyTint.value.copy(look.key);
    if (look?.lightDir) u.keyDir.value.copy(look.lightDir);
    for (const name of names) stats[name] = 0;
    const live = [];
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.life = 0;
        continue;
      }
      advance(p, dt);
      if (p.life > 0) live.push(p);
    }
    if (camera) {
      const e = camera.matrixWorldInverse.elements;
      for (const p of live) p.depth = p.x * e[2] + p.y * e[6] + p.z * e[10] + e[14];
      live.sort((a, b) => a.depth - b.depth);
    }
    let n = 0;
    for (const p of live) {
      const k = p.kind,
        f = p.age / p.life,
        fade =
          Math.min(1, p.age / (k === AIR.plume ? 0.36 : 0.075)) *
          Math.min(1, (1 - f) / (k === AIR.sole ? 0.42 : 0.27));
      let w = p.size,
        h = w,
        rot = p.angle,
        tilt = 0;
      if (k === AIR.plume || k === AIR.dust) {
        w *= 1 + (k === AIR.plume ? 5 : 2.1) * f;
        h = w * (k === AIR.plume ? 1.34 : 0.68);
        rot += 0.12 * p.spin * p.age;
      } else if (k === AIR.leaf || k === AIR.petal) {
        h = 1.44 * w;
        rot += p.spin * p.age;
        tilt = Math.sin(p.age * 3.7 + rot) * 1.25;
      } else if (k === AIR.ring) {
        w *= 0.12 + 2.4 * f;
        h = w;
      } else if (k === AIR.sole) {
        h = w;
        w *= 0.71;
      } else if (k === AIR.spray) {
        h = w * 1.85;
        rot = p.spin * 0.18;
      }
      at.setXYZW(n, p.x, p.y, p.z, k);
      form.setXYZW(n, w, h, rot, tilt);
      tone.setXYZW(n, p.opacity * fade, p.seed, 0, 0);
      slope.setXY(n, p.gx, p.gz);
      stats[names[k]]++;
      n++;
    }
    geo.instanceCount = n;
    mesh.visible = n > 0;
    for (const a of [at, form, tone, slope]) a.needsUpdate = true;
  }
  return {
    mesh,
    stats,
    update,
    clear,
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
