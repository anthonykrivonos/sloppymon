import * as T from 'three';
import { fadeNearCamera } from './dissolve.js';
import {
  height,
  shore,
  pathInfo,
  townInfo,
  roadDistance,
  noise,
  smooth,
  clamp,
  grassHabitat,
  insideBuilding,
  rand32,
} from './atlas.js';
const left = -150,
  right = 275,
  top = -155,
  bottom = 269,
  W = right - left,
  D = bottom - top;
const grid = 716;
function pigment(x, z, p, t, h, sh) {
  const n = noise(x * 0.075, z * 0.075),
    n2 = noise(x * 0.3 + 76, z * 0.3 - 24),
    fine = noise(x * 1.5, z * 1.5),
    v = n * 0.65 + n2 * 0.35;
  let a = [149, 181, 96],
    b = [108, 157, 85];
  const woods = Math.hypot((x + 3) / 23, (z + 19) / 33) < 1.1,
    salt = sh < 7,
    high = h > 13,
    marsh = x > 50 && x < 132 && z > 79 && z < 147,
    basalt = Math.hypot((x + 5) / 26, (z - 206) / 27) < 1.2,
    rock = p.route?.biome === 'cave' && p.d < 12;
  if (woods) {
    a = [116, 158, 85];
    b = [78, 130, 73];
  } else if (basalt) {
    a = [156, 155, 112];
    b = [121, 136, 100];
  } else if (marsh) {
    a = [151, 173, 92];
    b = [104, 155, 102];
  } else if (high || rock) {
    a = [174, 174, 125];
    b = [138, 156, 108];
  } else if (t.town.id === 'celadon' && t.d < 25) {
    a = [146, 183, 108];
    b = [116, 160, 90];
  }
  let col = a.map((c, i) => c + (b[i] - c) * v + (fine - 0.5) * 6);
  const mix = (rgb, f) => {
    for (let i = 0; i < 3; i++) col[i] += (rgb[i] - col[i]) * f;
  };
  if (high) {
    const f = smooth(12, 29, h + 4 * (n - 0.5));
    mix([154 + 14 * v, 151 + 13 * v, 127 + 13 * v], f * 0.85);
  }
  if (salt) {
    const f = 1 - smooth(0.9, 7.5, sh + (n - 0.5) * 2);
    mix([211 + 16 * n, 193 + 14 * n, 146 + 13 * n], f);
  }
  if (sh < -1) mix([93 + 33 * n, 150 + 18 * n, 135 + 14 * n], smooth(-1, -6, sh));
  const road = roadDistance(x, z, p, t) + (n2 - 0.5) * 0.65 + (fine - 0.5) * 0.24;
  if (road < 1.35 && sh > -0.7) {
    const city = t.d < t.town.r * 0.95 && t.town.id !== 'pallet';
    const center = Math.abs(road + 1.05);
    const warm = city ? [200, 189, 154] : [208, 184, 130];
    const speck =
      (n + 0.45 * n2 - 0.72) * 15 +
      (fine - 0.5) * 10 +
      (!city ? 2.5 * Math.exp(-center * center * 5) : 0);
    mix(
      warm.map((q) => q + speck - 6 * smooth(-0.45, 0.45, road)),
      1 - smooth(-0.35, 0.95, road),
    );
  }
  return col;
}
function groundMap() {
  const data = new Uint8Array(grid * grid * 4);
  for (let j = 0; j < grid; j++)
    for (let i = 0; i < grid; i++) {
      const x = left + ((i + 0.5) / grid) * W,
        z = top + ((j + 0.5) / grid) * D,
        p = pathInfo(x, z),
        t = townInfo(x, z),
        sh = shore(x, z),
        h = height(x, z, p, t),
        c = pigment(x, z, p, t, h, sh),
        k = (j * grid + i) * 4;
      data[k] = c[0];
      data[k + 1] = c[1];
      data[k + 2] = c[2];
      data[k + 3] = Math.round(clamp((sh + 12) / 29) * 255);
    }
  const tex = new T.DataTexture(data, grid, grid, T.RGBAFormat);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
function terrain(scene, tex) {
  const nx = 212,
    nz = 212,
    n = (nx + 1) * (nz + 1),
    pos = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    indices = [];
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      let x = left + (i / nx) * W,
        z = top + (j / nz) * D,
        k = j * (nx + 1) + i;
      pos.set([x, height(x, z), z], k * 3);
      uv.set([i / nx, j / nz], k * 2);
      if (i < nx && j < nz) {
        let a = k,
          b = k + 1,
          c = k + nx + 1,
          d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const material = new T.MeshStandardMaterial({ map: tex, roughness: 0.97 });
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 vFieldPos;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vFieldPos=position;',
      );
    s.fragmentShader =
      'varying vec3 vFieldPos;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec2 pos=vFieldPos.xz; vec2 cell=floor(pos*5.0);float grain=fract(sin(dot(cell,vec2(17.31,68.47)))*7162.91);float distFade=1.0-smoothstep(10.,54.,length(vViewPosition));vec2 tile=floor(pos*2.6);vec2 f=fract(pos*2.6)-.5;float seed=fract(sin(dot(tile,vec2(113.1,39.7)))*3824.9);f.x+=(seed-.5)*.58+f.y*.48;f.y+=fract(seed*47.)*.4-.2;float fleck=(1.-smoothstep(.55,1.,length(f*vec2(18.,8.))))*step(.50,seed);float grass=step(diffuseColor.r*.99,diffuseColor.g);float cloud=sin(pos.x*.19+sin(pos.y*.13))*sin(pos.y*.23+pos.x*.06);diffuseColor.rgb*=1.0+cloud*.033+(grain-.5)*.09*distFade;diffuseColor.rgb+=mix(vec3(.056,.039,.020),vec3(.024,.043,.009),grass)*fleck*distFade;`,
      );
  };
  const m = new T.Mesh(g, material);
  m.receiveShadow = true;
  scene.add(m);
}
const glnoise = `float hash2(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}float no(vec2 p){vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(k),hash2(k+vec2(1,0)),f.x),mix(hash2(k+vec2(0,1)),hash2(k+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return no(p)*.55+no(p*2.06+6.2)*.27+no(p*4.17+13.)*.13+no(p*8.31)*.05;}`;
function ocean(scene, tex) {
  const uniform = {
    clock: { value: 0 },
    col: { value: new T.Color('#8ebcc1') },
    day: { value: 1 },
    sun: { value: new T.Vector3(-0.46, 0.68, -0.5).normalize() },
    atlas: { value: tex },
  };
  const mat = new T.ShaderMaterial({
    uniforms: uniform,
    vertexShader: `varying vec3 vPos;uniform float clock;void main(){vec4 p=modelMatrix*vec4(position,1.);vPos=p.xyz;p.y+=.035*sin(p.x*.43+p.z*.17+clock*1.3);gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 vPos;uniform float clock;uniform float day;uniform sampler2D atlas;uniform vec3 sun,col;${glnoise}
 void main(){vec2 p=vPos.xz;vec2 uv=(p-vec2(${left.toFixed(1)},${top.toFixed(1)}))/vec2(${W.toFixed(1)},${D.toFixed(1)});float shore=texture2D(atlas,clamp(uv,0.,1.)).a; if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))shore=0.;
 float t=clock;float wave1=sin(p.x*.75+p.y*.9+t*1.8+sin(p.y*.3)),wave2=sin(p.x*.31-p.y*.44+t*1.33);vec3 n=normalize(vec3(.065*wave1+.05*sin(p.y*1.8+t*.9),1.,.11*wave2+.04*cos(p.x*1.4+t)));vec3 eye=normalize(cameraPosition-vPos);float fres=pow(1.-max(0.,dot(n,eye)),3.);float bands=fb(p*.32+vec2(t*.17,-t*.045));float distanceToEye=length(cameraPosition-vPos);
 vec3 water=mix(vec3(.035,.275,.33),vec3(.16,.62,.53),smoothstep(.13,.52,shore)+.08*(bands-.5));water=mix(water,vec3(.34,.65,.68),fres*.69);float glint=pow(max(0.,dot(reflect(-sun,n),eye)),70.);water+=vec3(1.,.8,.47)*glint*.9;float wavelets=smoothstep(.71,.755,bands)*.29*(1.-smoothstep(25.,85.,distanceToEye));water+=wavelets*vec3(.69,.92,.89);
 float crests=sin(shore*95.+t*2.2+bands*4.);float foam=smoothstep(.28,.52,shore)*smoothstep(.65,.95,crests);water=mix(water,vec3(.79,.91,.79),foam*.8);water*=.34+.66*day;water=mix(water,col,1.-exp(-pow(distanceToEye*.005,1.65)));gl_FragColor=vec4(water,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1900, 1900, 1, 1).rotateX(-Math.PI / 2), mat);
  mesh.position.set(50, 0.055, 40);
  scene.add(mesh);
  return uniform;
}
function buildSky(scene) {
  const u = {
    clock: { value: 0 },
    sun: { value: new T.Vector3() },
    day: { value: 1 },
    dusk: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader: `varying vec3 dir;uniform float clock,day,dusk;uniform vec3 sun;${glnoise}
 void main(){vec3 n=normalize(dir);float h=max(.0,n.y);float grad=pow(h,.55);vec3 zen=mix(vec3(.019,.036,.104),vec3(.115,.46,.69),day);vec3 horizon=mix(vec3(.13,.17,.26),vec3(.77,.86,.79),day);horizon=mix(horizon,vec3(1.,.61,.36),dusk*.46);vec3 c=mix(horizon,zen,grad);float s=max(dot(n,sun),0.);c+=vec3(1.,.70,.34)*(pow(s,18.)*.20+pow(s,170.)*.35)*day;c=mix(c,vec3(1.,.96,.77),smoothstep(.9993,.99968,s)*day);
 vec2 cp=n.xz/max(.07,n.y+.16)*2.5+vec2(clock*.0042,-clock*.0017);float clouds=fb(cp)+.11*no(cp*.42);float edge=smoothstep(.517,.647,clouds)*smoothstep(-.008,.13,n.y);float sunlit=clamp((clouds-fb(cp+sun.xz*.14))*.95+.56,0.,1.);vec3 cc=mix(vec3(.52,.65,.69),vec3(1.,.975,.858),sunlit);cc*=.26+.74*day;c=mix(c,cc,edge*.94);float stars=step(.9984,hash2(floor(n.xz/(n.y+.22)*365.)))*(1.-day)*smoothstep(.06,.55,h);c+=stars*.57;gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(820, 26, 14), mat);
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  scene.add(sky);
  return { u, sky };
}
function horizons(scene) {
  const rng = rand32(71);
  for (let layer = 0; layer < 2; layer++) {
    const n = 170,
      pos = [],
      color = [],
      ind = [];
    const c = new T.Color();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        R = layer ? 360 : 305,
        dx = Math.cos(a),
        dz = Math.sin(a),
        nw = (1 - dz) / 2;
      let topY =
        (layer ? 35 : 16) +
        nw * (layer ? 67 : 46) +
        15 * Math.sin(a * 9 + layer * 0.8) +
        10 * Math.sin(a * 17 - 0.7) +
        8 * Math.cos(a * 24 + layer * 0.98) +
        rng() * 9;
      for (let j = 0; j < 4; j++) {
        const f = j / 3,
          rad = R + (1 - f) * 32 + Math.sin(i * 0.67 + j) * 7;
        pos.push(60 + dx * rad, -15 + (topY + 15) * f, 45 + dz * rad);
        c.set(layer ? '#96adb3' : '#759597');
        c.lerp(
          new T.Color(layer ? '#d0d7ce' : '#aabbab'),
          f * 0.5 + Math.max(0, Math.sin(i * 1.7 + j * 0.71)) * 0.22,
        );
        if (f > 0.85 && topY > (layer ? 98 : 79)) c.lerp(new T.Color('#d5dbcb'), 0.33);
        color.push(c.r, c.g, c.b);
      }
      if (i < n)
        for (let j = 0; j < 3; j++) {
          let k = i * 4 + j;
          ind.push(k, k + 1, k + 4, k + 4, k + 1, k + 5);
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setIndex(ind);
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }),
    );
    scene.add(m);
  }
}
// A travelling 5x5 grid gives the player individual wind-bent blades nearby, not millions of blades offscreen.
function groundCover(scene, low) {
  const tang = new T.Vector3(),
    dummy = new T.Object3D(),
    col = new T.Color(),
    g = new T.BufferGeometry(),
    v = [],
    c = [],
    idx = [];
  const rng = rand32(17115);
  for (let i = 0; i < 5; i++) {
    let a = rng() * 6.283,
      x = (rng() - 0.5) * 0.32,
      z = (rng() - 0.5) * 0.32,
      w = 0.033 + rng() * 0.028,
      h = 0.22 + rng() * 0.31,
      dx = Math.cos(a) * w,
      dz = Math.sin(a) * w,
      k = v.length / 3;
    v.push(
      x - dx,
      0,
      z - dz,
      x + dx,
      0,
      z + dz,
      x - dx * 0.56 + 0.036,
      h * 0.55,
      z - dz * 0.56,
      x + dx * 0.56 + 0.036,
      h * 0.55,
      z + dz * 0.56,
      x + 0.12,
      h,
      z + 0.025,
    );
    c.push(0.52, 0.64, 0.4, 0.52, 0.64, 0.4, 0.82, 0.88, 0.59, 0.82, 0.88, 0.59, 1, 1, 0.78);
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const clock = { value: 0 },
    mat = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      emissive: '#17250f',
      emissiveIntensity: 0.3,
    });
  mat.onBeforeCompile = (s) => {
    // Blades against the lens would cover the view when the camera is low.
    fadeNearCamera(s, 0.6, 1.5);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);',
    );
    s.uniforms.uWind = clock;
    s.vertexShader =
      'uniform float uWind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vec2 wp=instanceMatrix[3].xz; transformed.x+=position.y*position.y*(.25*sin(wp.x*.49+wp.y*.25+uWind*1.8)+.18*sin(wp.y*.8+uWind*2.4));`,
      );
  };
  const cells = [],
    spacing = 7,
    rad = low ? 2 : 3,
    limit = low ? 62 : 108,
    N = rad * 2 + 1;
  for (let i = 0; i < N * N; i++) {
    const mesh = new T.InstancedMesh(g, mat, limit);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    cells.push({ mesh, x: Infinity, z: Infinity });
  }
  const flowers = new T.BufferGeometry(),
    fp = [],
    fc = [];
  const fcol = new T.Color();
  for (let j = 0; j < 3; j++) {
    const a = j * Math.PI * 0.666,
      dx = Math.cos(a) * 0.072,
      dz = Math.sin(a) * 0.072;
    fp.push(
      -dx,
      0.22,
      -dz,
      dx,
      0.22,
      dz,
      dx * 0.5,
      0.37,
      dz * 0.5,
      -dx,
      0.22,
      -dz,
      dx * 0.5,
      0.37,
      dz * 0.5,
      -dx * 0.85,
      0.325,
      -dz * 0.85,
    );
    for (let k = 0; k < 6; k++) fc.push(1, 0.96, k % 3 === 0 ? 0.55 : 0.94);
  }
  flowers.setAttribute('position', new T.Float32BufferAttribute(fp, 3));
  flowers.setAttribute('color', new T.Float32BufferAttribute(fc, 3));
  const flowerMesh = new T.InstancedMesh(
    flowers,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    1100,
  );
  flowerMesh.frustumCulled = false;
  scene.add(flowerMesh);
  let oldX = Infinity,
    oldZ = Infinity;
  return (x, z, time) => {
    clock.value = time;
    let cx = Math.floor(x / spacing),
      cz = Math.floor(z / spacing);
    if (cx === oldX && cz === oldZ) return;
    oldX = cx;
    oldZ = cz;
    let fi = 0;
    for (let iz = cz - rad; iz <= cz + rad; iz++)
      for (let ix = cx - rad; ix <= cx + rad; ix++) {
        let tile = cells[(((iz % N) + N) % N) * N + (((ix % N) + N) % N)],
          reroll = tile.x !== ix || tile.z !== iz;
        let rs = rand32(Math.imul(ix, 17331) ^ Math.imul(iz, 42731) ^ 369);
        if (reroll) {
          tile.x = ix;
          tile.z = iz;
          let count = 0;
          for (let j = 0; j < limit; j++) {
            let px = (ix + rs()) * spacing,
              pz = (iz + rs()) * spacing,
              h = height(px, pz),
              r = rs();
            if (h < 0.65 || roadDistance(px, pz) < 0.55 || insideBuilding(px, pz, 0.15)) continue;
            let extra = grassHabitat(px, pz),
              sh = shore(px, pz);
            if (sh < 3 && r < 0.88) continue;
            dummy.position.set(px, h - 0.045, pz);
            dummy.rotation.set(0, rs() * 6.28, 0);
            let scale = (extra ? 1.62 : 1) * (0.68 + rs() * 0.68);
            dummy.scale.set(scale, scale * (extra ? 1.12 : 0.76), scale);
            dummy.updateMatrix();
            tile.mesh.setMatrixAt(count, dummy.matrix);
            col.setHSL(
              0.215 + rs() * 0.048,
              0.32 + rs() * 0.13,
              0.4 + rs() * 0.12,
              T.SRGBColorSpace,
            );
            tile.mesh.setColorAt(count, col);
            count++;
          }
          tile.mesh.count = count;
          tile.mesh.instanceMatrix.needsUpdate = true;
          if (tile.mesh.instanceColor) tile.mesh.instanceColor.needsUpdate = true;
        }
        rs = rand32(ix * 44311 + iz * 5741);
        for (let j = 0; j < 12; j++) {
          const px = (ix + rs()) * spacing,
            pz = (iz + rs()) * spacing;
          if (
            fi >= flowerMesh.instanceMatrix.count ||
            noise(px * 0.1 + 6, pz * 0.1 + 17) < 0.52 ||
            roadDistance(px, pz) < 0.6 ||
            insideBuilding(px, pz, 0.08) ||
            shore(px, pz) < 5
          )
            continue;
          dummy.position.set(px, height(px, pz), pz);
          dummy.rotation.y = rs() * 6.28;
          dummy.scale.setScalar(0.76 + rs() * 0.82);
          dummy.updateMatrix();
          flowerMesh.setMatrixAt(fi, dummy.matrix);
          fcol.set([0xffefc0, 0xffbc45, 0xffefde, 0xc5a1ec][Math.floor(rs() * 4)]);
          flowerMesh.setColorAt(fi++, fcol);
        }
      }
    flowerMesh.count = fi;
    flowerMesh.instanceMatrix.needsUpdate = true;
    if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  };
}
export function createLandscape(scene, low = false) {
  const tex = groundMap();
  terrain(scene, tex);
  horizons(scene);
  const water = ocean(scene, tex),
    sky = buildSky(scene),
    cover = groundCover(scene, low);
  return {
    water,
    sky,
    update(x, z, clock, camera, sun, day, dusk, fog) {
      cover(x, z, clock);
      sky.sky.position.copy(camera.position);
      sky.u.clock.value = clock;
      sky.u.sun.value.copy(sun);
      sky.u.day.value = day;
      sky.u.dusk.value = dusk;
      water.clock.value = clock;
      water.sun.value.copy(sun);
      water.day.value = day;
      water.col.value.copy(fog);
    },
  };
}
