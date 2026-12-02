// The ground: what the land looks like at every point, and the terrain mesh that shows it.
// The world is surveyed once at start into three small maps; the terrain shader paints from
// them with a tiling detail texture, so paths have a clean edge and the grass a soft mottle at
// any distance, without a large texture and without grain.
import * as T from 'three';
import { swardTile } from './aggregate.js';
import { trafficAt } from './trail-bed.js';
import { depositTile, microTile, depositsGLSL } from './deposits.js';
import { pictureTags } from './optics.js';
import {
  height,
  shore,
  pathInfo,
  townInfo,
  roadDistance,
  noise,
  smooth,
  clamp,
  rand32,
  buildings,
} from '../atlas.js';

/** The square of the world that the maps and the terrain mesh cover, in metres. */
export const field = { left: -150, top: -155, width: 425, depth: 424 };
// Texels of the colour and form maps, and quads of the terrain mesh, along one side.
export const terrainCells = 212;
const GRID = 716,
  MESH = terrainCells,
  // What the 8-bit channels of the form map span, in metres: the path edge, the shore.
  ROAD = 2.5,
  COAST = [-12, 17];
const lin = (hex) => {
  const c = new T.Color(hex);
  return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
};
// The colours of the land. Grass is given as a light and a shaded green for each kind of country.
const greens = {
  open: [
    [144, 157, 88],
    [83, 111, 61],
  ],
  woods: [
    [110, 133, 76],
    [65, 89, 57],
  ],
  volcanic: [
    [145, 142, 92],
    [104, 113, 73],
  ],
  marsh: [
    [134, 147, 76],
    [74, 106, 76],
  ],
  upland: [
    [156, 153, 105],
    [105, 126, 82],
  ],
  garden: [
    [122, 152, 81],
    [76, 112, 67],
  ],
};
// The land without its paths, beaches and rock, as sRGB 0–255.
function meadow(x, z, p, t, h, sh) {
  const n = noise(x * 0.075, z * 0.075),
    n2 = noise(x * 0.3 + 76, z * 0.3 - 24),
    v = n * 0.65 + n2 * 0.35,
    high = h > 13;
  const kind =
    Math.hypot((x + 3) / 23, (z + 19) / 33) < 1.1
      ? 'woods'
      : Math.hypot((x + 5) / 26, (z - 206) / 27) < 1.2
        ? 'volcanic'
        : x > 50 && x < 132 && z > 79 && z < 147
          ? 'marsh'
          : high || (p.route?.biome === 'cave' && p.d < 12)
            ? 'upland'
            : t.town.id === 'celadon' && t.d < 25
              ? 'garden'
              : 'open';
  const [a, b] = greens[kind],
    col = a.map((c, i) => c + (b[i] - c) * v),
    mix = (rgb, f) => {
      for (let i = 0; i < 3; i++) col[i] += (rgb[i] - col[i]) * f;
    };
  // Bare, pale earth towards the summits.
  if (high)
    mix([170 + 14 * v, 166 + 13 * v, 138 + 13 * v], smooth(12, 29, h + 4 * (n - 0.5)) * 0.85);
  // The sea floor: sand near the shore (the shader adds it), then blue-green.
  if (sh < -1) mix([112 + 27 * n, 110 + 22 * n, 82 + 19 * n], smooth(-1, -6, sh));
  return col;
}
/** Surveys the world. Returns the maps the ground, the water and the grass paint from:
 *  colour  rgb: the land without paths (sRGB); a: 1 where a town paves its paths
 *  form    r,g: x and z of the surface normal; b: distance to the path edge; a: distance to the shore
 *  heights the height of the land at each corner of the terrain mesh (float, linear filter)
 *  detail  a tiling texture of four kinds of noise
 * and, as numbers, the heights (`corners`) and the form map (`formData`). */
export function surveyGround() {
  const N = GRID,
    { left, top, width, depth } = field,
    colour = new Uint8Array(N * N * 4),
    form = new Uint8Array(N * N * 4),
    tread = new Uint8Array(N * N),
    high = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = left + ((i + 0.5) / N) * width,
        z = top + ((j + 0.5) / N) * depth,
        p = pathInfo(x, z),
        t = townInfo(x, z),
        sh = shore(x, z),
        h = height(x, z, p, t),
        c = meadow(x, z, p, t, h, sh),
        k = (j * N + i) * 4,
        paved = t.town.id === 'pallet' ? 0 : 1 - smooth(t.town.r * 0.82, t.town.r, t.d);
      high[j * N + i] = h;
      colour[k] = c[0];
      colour[k + 1] = c[1];
      colour[k + 2] = c[2];
      colour[k + 3] = Math.round(paved * 255);
      const edge = roadDistance(x, z, p, t);
      form[k + 2] = Math.round(clamp(edge / (2 * ROAD) + 0.5) * 255);
      if (edge < 0.6) tread[j * N + i] = Math.round(255 * trafficAt(x, z, p, t));
      form[k + 3] = Math.round(clamp((sh - COAST[0]) / (COAST[1] - COAST[0])) * 255);
    }
  // The slope of the land between neighbouring texels gives the normal for the light.
  const sx = (2 * width) / N,
    sz = (2 * depth) / N,
    at = (i, j) => high[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const dx = (at(i + 1, j) - at(i - 1, j)) / sx,
        dz = (at(i, j + 1) - at(i, j - 1)) / sz,
        l = Math.hypot(dx, 1, dz),
        k = (j * N + i) * 4;
      form[k] = Math.round((-dx / l) * 127.5 + 127.5);
      form[k + 1] = Math.round((-dz / l) * 127.5 + 127.5);
    }
  // A building stands on a lot cut level into the slope. The banks round the lot are steep,
  // but they are turf, not cliffs: there the normal is kept nearer upright, so that they are
  // lit softly and do not turn to rock.
  for (const b of buildings) {
    const reach = 10,
      i0 = Math.max(0, Math.floor(((b.x - b.w / 2 - reach - left) / width) * N)),
      i1 = Math.min(N - 1, Math.ceil(((b.x + b.w / 2 + reach - left) / width) * N)),
      j0 = Math.max(0, Math.floor(((b.z - b.d / 2 - reach - top) / depth) * N)),
      j1 = Math.min(N - 1, Math.ceil(((b.z + b.d / 2 + reach + 2 - top) / depth) * N));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = left + ((i + 0.5) / N) * width,
          z = top + ((j + 0.5) / N) * depth,
          away = Math.hypot(
            Math.max(0, Math.abs(x - b.x) - b.w / 2 - 1.7),
            Math.max(0, Math.abs(z - b.z - 0.9) - b.d / 2 - 2.3),
          ),
          keep = 0.5 + 0.5 * smooth(5.5, 8.5, away),
          k = (j * N + i) * 4;
        form[k] = Math.round(127.5 + (form[k] - 127.5) * keep);
        form[k + 1] = Math.round(127.5 + (form[k + 1] - 127.5) * keep);
      }
  }
  const map = (data, size, srgb) => {
    const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
    if (srgb) tex.colorSpace = T.SRGBColorSpace;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };
  // The mesh corners, and the same numbers as a texture: the water reads its depth from them.
  const M = MESH + 1,
    corners = new Float32Array(M * M),
    half = new Uint16Array(M * M);
  for (let j = 0; j < M; j++)
    for (let i = 0; i < M; i++) {
      const h = height(left + (i / MESH) * width, top + (j / MESH) * depth);
      corners[j * M + i] = h;
      half[j * M + i] = T.DataUtils.toHalfFloat(h);
    }
  const heights = new T.DataTexture(half, M, M, T.RedFormat, T.HalfFloatType);
  heights.magFilter = heights.minFilter = T.LinearFilter;
  heights.needsUpdate = true;
  const detail = map(detailNoise(256), 256, false);
  detail.wrapS = detail.wrapT = T.RepeatWrapping;
  detail.anisotropy = 8;
  return {
    colour: map(colour, N, true),
    form: map(form, N, false),
    formData: form,
    tread,
    heights,
    detail,
    aggregate: depositTile(),
    sward: swardTile(),
    corners,
  };
}
// Four kinds of noise that tile, one in each channel, all centred on one half:
// r patches, g clumps, b speckle, a scattered dots (pebbles, tufts).
function detailNoise(N) {
  const rng = rand32(4127),
    table = Float32Array.from({ length: 4096 }, rng),
    wrap = (i, period) => ((i % period) + period) % period,
    cell = (i, j, period, seed) =>
      table[(wrap(i, period) * 73 + wrap(j, period) * 179 + seed * 911) & 4095],
    ease = (t) => t * t * (3 - 2 * t),
    // Smooth noise with `period` cells across the texture.
    value = (u, v, period, seed) => {
      const x = u * period,
        y = v * period,
        i = Math.floor(x),
        j = Math.floor(y),
        s = ease(x - i),
        t = ease(y - j),
        a = cell(i, j, period, seed),
        b = cell(i + 1, j, period, seed),
        c = cell(i, j + 1, period, seed),
        d = cell(i + 1, j + 1, period, seed);
      return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t;
    },
    layers = (u, v, periods, weights, seed) =>
      periods.reduce((sum, p, k) => sum + value(u, v, p, seed + k) * weights[k], 0),
    // Distance to the nearest of one point in each cell: round blobs with soft edges.
    cells = (u, v, period, seed) => {
      const x = u * period,
        y = v * period,
        i = Math.floor(x),
        j = Math.floor(y);
      let near = 9;
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const px = i + a + 0.15 + 0.7 * cell(i + a, j + b, period, seed),
            py = j + b + 0.15 + 0.7 * cell(i + a, j + b, period, seed + 7);
          near = Math.min(near, Math.hypot(x - px, y - py));
        }
      return near;
    };
  const raw = [0, 1, 2, 3].map(() => new Float32Array(N * N));
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const u = i / N,
        v = j / N,
        k = j * N + i;
      raw[0][k] = layers(u, v, [3, 6, 12, 24], [0.5, 0.25, 0.15, 0.1], 1);
      raw[1][k] = layers(u, v, [8, 16, 32, 64], [0.45, 0.28, 0.17, 0.1], 11);
      raw[2][k] = layers(u, v, [48, 96, 128], [0.4, 0.35, 0.25], 23);
      // Dots: bright at the middle of each cell, nothing between them.
      raw[3][k] =
        Math.max(0, 1 - cells(u, v, 28, 31) / 0.42) ** 2 +
        0.6 * Math.max(0, 1 - cells(u, v, 61, 37) / 0.4) ** 2;
    }
  const data = new Uint8Array(N * N * 4);
  raw.forEach((channel, c) => {
    let lo = Infinity,
      hi = -Infinity,
      mean = 0;
    for (const v of channel) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
      mean += v / channel.length;
    }
    // Stretch to the full range about the mean, so that one half means "no change".
    const reach = Math.max(hi - mean, mean - lo);
    for (let k = 0; k < channel.length; k++)
      data[k * 4 + c] = Math.round(clamp(0.5 + (0.5 * (channel[k] - mean)) / reach) * 255);
  });
  return data;
}
/** The terrain mesh, painted from the survey. */
export function makeTerrain(survey, low = false) {
  const { left, top, width, depth } = field,
    M = MESH + 1,
    pos = new Float32Array(M * M * 3),
    uv = new Float32Array(M * M * 2),
    indices = [];
  for (let j = 0; j < M; j++)
    for (let i = 0; i < M; i++) {
      const k = j * M + i;
      pos.set([left + (i / MESH) * width, survey.corners[k], top + (j / MESH) * depth], k * 3);
      // The colour map holds one value for the middle of each of its texels.
      uv.set([i / MESH, j / MESH], k * 2);
      if (i < MESH && j < MESH) indices.push(k, k + M, k + 1, k + 1, k + M, k + M + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const material = low
    ? new T.MeshLambertMaterial({ map: survey.colour })
    : new T.MeshStandardMaterial({ map: survey.colour, roughness: 0.9, metalness: 0 });
  const micro = low ? null : microTile();
  if (micro) material.defines = { ...material.defines, KANTO_MICRO: 1 };
  material.onBeforeCompile = (s) => {
    s.uniforms.microBed = { value: micro };
    s.uniforms.formMap = { value: survey.form };
    s.uniforms.pictureTags = pictureTags;
    s.uniforms.deposits = { value: survey.aggregate };
    s.uniforms.sward = { value: survey.sward };
    s.uniforms.detailMap = { value: survey.detail };
    s.vertexShader =
      'varying vec3 vFieldPos;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vFieldPos=position;',
      );
    s.fragmentShader =
      'varying vec3 vFieldPos;\nuniform sampler2D formMap,detailMap,sward;uniform float pictureTags;\n' +
      depositsGLSL +
      lawnGLSL +
      '\n' +
      s.fragmentShader
        .replace('#include <map_fragment>', groundGLSL)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=soilRoughness;')
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
 normal=normalize((viewMatrix*vec4(landNormal,0.)).xyz);`,
        )
        // Alpha one half marks the land for the finishing pass: its soft occlusion then shades
        // the land where things stand on it, but not one fold of the land against the next,
        // which would show the triangles of the mesh on rough ground.
        .replace(
          '#include <dithering_fragment>',
          '#include <dithering_fragment>\n gl_FragColor.a=1.-.5*pictureTags;',
        );
  };
  const mesh = new T.Mesh(g, material);
  mesh.receiveShadow = true;
  return mesh;
}
/** GLSL: the colour of the lawn at a spot, from the colour map and two samples of the detail
 * texture (see `lawnSamples`). The grass blades use it too, so they grow out of their ground. */
export const lawnGLSL = /* glsl */ `
vec3 lawnTone( vec3 land, vec4 wide, vec4 mid ) {
	float sunny = smoothstep( 0.36, 0.64, mid.g * 0.55 + wide.r * 0.45 );
	return land * mix(vec3(.75,.84,.80),vec3(1.18,1.08,.84),sunny)*(1.+(wide.g-.5)*.28+(mid.b-.5)*.12);
}`;
/** Where the two samples are taken, as scales of the world position in metres. */
export const lawnSamples = { wide: 0.021, mid: 0.117, warp: 0.12 };
/** The height of the terrain mesh under a point, exactly as it is drawn. */
export function meshHeight(survey, x, z) {
  const M = MESH + 1,
    u = clamp(((x - field.left) / field.width) * MESH, 0, MESH - 1e-6),
    v = clamp(((z - field.top) / field.depth) * MESH, 0, MESH - 1e-6),
    i = Math.floor(u),
    j = Math.floor(v),
    fu = u - i,
    fv = v - j,
    c = survey.corners,
    k = j * M + i,
    h00 = c[k],
    h10 = c[k + 1],
    h01 = c[k + M],
    h11 = c[k + M + 1];
  // Each quad is two triangles, split from its second corner to its third.
  return fu + fv <= 1
    ? h00 + fu * (h10 - h00) + fv * (h01 - h00)
    : h11 + (1 - fu) * (h01 - h11) + (1 - fv) * (h10 - h11);
}
/** How steep the land is at a point: 0 level, about 0.3 where rock begins. */
export function steepness(survey, x, z) {
  const N = GRID,
    i = Math.min(N - 1, Math.max(0, Math.floor(((x - field.left) / field.width) * N))),
    j = Math.min(N - 1, Math.max(0, Math.floor(((z - field.top) / field.depth) * N))),
    k = (j * N + i) * 4,
    nx = survey.formData[k] / 127.5 - 1,
    nz = survey.formData[k + 1] / 127.5 - 1;
  return 1 - Math.sqrt(Math.max(0.05, 1 - nx * nx - nz * nz));
}
// What the ground is made of at a point, in the fragment shader of the terrain.
const groundGLSL = /* glsl */ `
 vec4 land = texture2D( map, vMapUv );     // rgb: the land without paths; a: paved by a town
 vec4 form = texture2D( formMap, vMapUv ); // rg: normal x, z; b: path edge; a: shore
 vec2 spot = vFieldPos.xz;
 vec4 wide = texture2D( detailMap, spot * ${lawnSamples.wide} );                       // patches metres across
 vec4 mid = texture2D( detailMap, spot * ${lawnSamples.mid} + wide.rg * ${lawnSamples.warp} ); // clumps
 vec4 fine = texture2D( detailMap, spot * 0.71 + mid.rg * 0.05 );        // speckle; blurs away with distance
 float road = form.b * ${(2 * ROAD).toFixed(1)} - ${ROAD.toFixed(1)};    // metres outside (+) or inside (−) a path
 float coast = form.a * ${(COAST[1] - COAST[0]).toFixed(1)} - ${(-COAST[0]).toFixed(1)}; // metres inland of the waterline
 vec3 landNormal = vec3( form.r * 2.0 - 1.0, 0.0, form.g * 2.0 - 1.0 );
 landNormal.y = sqrt( max( 0.05, 1.0 - dot( landNormal.xz, landNormal.xz ) ) );
 // Grass: soft patches of a deeper and a sunnier green, and small pale tufts close by.
 vec4 turf=texture2D(sward,spot*1.1+mid.gr*.21);
 vec3 ground=lawnTone(land.rgb,wide,mid)*(.61+.71*turf.b)*mix(vec3(.88,1.02,.93),vec3(1.13,1.,.80),turf.a);
 ground *= 1.0 + 0.12 * smoothstep( 0.56, 0.8, fine.a ) + ( fine.g - 0.5 ) * 0.05;
 // Beach: a clean soft line where the grass ends, pale dry sand, blue-green floor farther out.
 vec3 dx=dFdx(vFieldPos),dy=dFdy(vFieldPos),grad=vec3(turf.r*2.-1.,0.,turf.g*2.-1.)*.53;
 float grain=fine.b-.5,soilRoughness=.92;
 float beach=(1.-smoothstep(3.,4.2,coast+(mid.g-.5)*1.5))*smoothstep(-8.,-2.,coast);
 // Sand is sorted by the shore: longer low crests on damp flats, finer broken ones up-bank.
 if(beach>.001){vec4 s=deposit(spot,dx.xz,dy.xz,2.,1.);vec3 bank=coastBed(formMap,vMapUv);
  float arc=dot(spot,vec2(.61,.37)),crosswind=dot(spot,vec2(-.42,.53));
  float phase=bank.x*2.85+dot(spot,vec2(.37,.18))+.57*sin(arc)+.31*sin(crosswind);
  vec2 phaseSlope=bank.yz*2.85+vec2(.37,.18)+.57*cos(arc)*vec2(.61,.37)+.31*cos(crosswind)*vec2(-.42,.53);
  float aa=1.-smoothstep(.15,.49,max(abs(dot(dx.xz,phaseSlope)),abs(dot(dy.xz,phaseSlope))));
  float ridge=.5+.5*cos(6.28318*phase),amplitude=.008*smoothstep(.31,.66,wide.g+.1*mid.b)*aa;
  vec2 sandSlope=-6.28318*amplitude*ridge*sin(6.28318*phase)*phaseSlope;vec3 sandGrad=vec3(sandSlope.x,0.,sandSlope.y);
  vec3 sand=${lin('#d0c2a4')}*(1.+(mid.r-.5)*.19+grain*.11+(s.b-.47)*.22);
  ground=mix(ground,sand,beach);grad=mix(grad,sandGrad+vec3(s.r,0.,s.g)*.62,beach);soilRoughness=mix(soilRoughness,.87-.08*s.a,beach);}
 // Bed thickness and broken joints, not equally spaced contour lines. Use a cleavage plane
 // on the steep face instead of projecting pebbles onto vertical rock from overhead.
 float steep=1.-landNormal.y+(mid.b-.5)*.035+(wide.b-.5)*.05,rockCover=smoothstep(.265,.365,steep);
 float bedding=.73*vFieldPos.y+dot(spot,vec2(.35,-.12))+1.35*wide.r+.32*mid.g;
 float layer=floor(bedding),shift=.18+.64*fract(sin(layer*17.13+2.1)*347.56);
 float signedJoint=fract(bedding)-shift;float joint=(1.-smoothstep(.004,.035,abs(signedJoint)))*smoothstep(.36,.67,mid.r+.15*(wide.g-.5));
 // A slight chipped lip on the uphill side. Do not differentiate the antialiasing footprint.
 vec3 jointGrad=vec3(.35,.73,-.12)*sign(signedJoint)*joint*.12;
 if(rockCover>.001){vec3 U=vec3(.906,0.,.423),V=vec3(-.18,.90,.386);vec2 q=vec2(dot(vFieldPos,U),dot(vFieldPos,V));
  vec4 s=deposit(q,vec2(dot(dx,U),dot(dx,V)),vec2(dot(dy,U),dot(dy,V)),1.,1.);
  vec3 mineral=mix(${lin('#878883')},${lin('#b5b2a1')},clamp(.58*wide.r+.42*s.b,0.,1.));
  ground=mix(ground,mineral*(.76+.58*s.b)*(1.-.14*joint),rockCover);grad=mix(grad,jointGrad+(U*s.r+V*s.g)*.91,rockCover);
  soilRoughness=mix(soilRoughness,.68+.23*s.a,rockCover);}
 float edge=road+(mid.g-.5)*.95+(fine.g-.5)*.23,trail=(1.-smoothstep(-.22,.32,edge))*smoothstep(-.9,-.3,coast);
 ground*=mix(vec3(1.),vec3(1.07,1.02,.87),(1.-smoothstep(0.,.6,edge))*(1.-beach)*.6);
 if(edge<.91 && coast>-.9){
  float traffic=1.-smoothstep(-1.5,-.15,road);vec2 fall=vec2(0.);
  #ifdef KANTO_BEAM
   if(kantoShear.z>.5){vec4 bed=texture(kantoShelter[2],vMapUv);traffic=bed.a;fall=vec2(bed.g,max(0.,(255.*bed.b-128.)/127.));}
  #endif
  // The survey follows actual connecting streets, their widths and their forks. The transition
  // is mixed soil, not two parallel painted edges. Worn fines and untravelled stones are two
  // different distributions of physical size and relief, down to the mipmapped footprint.
  float wear=smoothstep(.08,.91,traffic+.19*(mid.g-.5)+.15*(fine.r-.5));
  if(trail>.001){float paved=smoothstep(.08,.95,land.a);vec4 loose=vec4(0.),fines=vec4(0.);if(wear<.999||paved>.001)loose=deposit(spot,dx.xz,dy.xz,0.,1.);if(wear>.001&&paved<.999)fines=deposit(spot,dx.xz,dy.xz,3.,1.);
   vec3 openSoil=mix(${lin('#a99171')},${lin('#82704f')},smoothstep(.04,.57,fall.x));vec3 humus=mix(openSoil,${lin('#b5a994')},land.a);
   vec3 shale=mix(${lin('#746755')},${lin('#d5c7ae')},loose.b);vec3 looseBed=mix(humus,shale,loose.a);
   vec3 dust=mix(${lin('#b8a489')},${lin('#b9ad99')},land.a)*(.82+.38*fines.b);dust=mix(dust,mix(${lin('#837866')},${lin('#c5b9a5')},fines.b),fines.a*.69);
   vec3 earth=mix(looseBed,dust,wear)*(1.+(wide.b-.5)*.20+(mid.r-.5)*.15+grain*.045);
   vec2 slope=mix(loose.rg,fines.rg,wear);float finish=mix(mix(.94,.68,loose.a),.77-.035*fines.a,wear);
   // City paving is not a dirt footpath. Retain its former aggregate, relief and finish.
   if(paved>.001){float swept=1.-smoothstep(-1.55,-.18,road),proud=loose.a*mix(1.,.65,swept);
    vec3 binder=mix(${lin('#b69b78')},${lin('#baae98')},land.a)*(1.+(wide.b-.5)*.28+(mid.r-.5)*.22+grain*.09);
    earth=mix(earth,mix(binder,mix(${lin('#5c574c')},${lin('#d8ccb5')},loose.b),proud),paved);
    slope=mix(slope,loose.rg*mix(1.05,.61,swept),paved);finish=mix(finish,mix(.91-.10*swept,.67,proud),paved);}
   ground=mix(ground,earth,trail);grad=mix(grad,vec3(slope.x,0.,slope.y),trail);soilRoughness=mix(soilRoughness,finish,trail);}
  // Last season's leaves catch in grass at the shoulders. The crown survey supplies the fall;
  // roof lees collect a much smaller amount from the verge. Nothing is emitted or animated.
  float margin=smoothstep(-1.45,-.24,edge)*(1.-smoothstep(.23,.9,edge))*(1.-wear)*(1.-land.a)*smoothstep(-.9,-.3,coast);
  float load=margin*smoothstep(.04,.50,fall.x+.38*fall.y)*smoothstep(.20,.68,.68*wide.g+.32*mid.r);
  if(load>.01){vec4 litter=deposit(spot,dx.xz,dy.xz,4.,1.);float caught=litter.a*load;
   vec3 leaf=mix(${lin('#63523b')},${lin('#bd9b68')},litter.b);ground=mix(ground,leaf,caught);grad+=vec3(litter.r,0.,litter.g)*load;soilRoughness=mix(soilRoughness,.88,caught);}
 }
 #ifdef KANTO_MICRO
 float resolved=(1.-smoothstep(.0014,.006,max(length(dx),length(dy))))*max(trail,max(beach,rockCover));
 if(resolved>.008){float kind=trail>.5?0.:rockCover>beach?1.:2.;vec3 gu=kind==1.?vec3(.906,0.,.423):vec3(1,0,0),gv=kind==1.?vec3(-.18,.90,.386):vec3(0,0,1);
  vec4 g=grainBed(vec2(dot(vFieldPos,gu),dot(vFieldPos,gv)),vec2(dot(dx,gu),dot(dx,gv)),vec2(dot(dy,gu),dot(dy,gv)),kind);
  float mineral=g.b-.5;vec3 tint=kind==2.?vec3(.88,.74,.56):kind==1.?vec3(.60,.62,.67):vec3(.55,.45,.31);
  ground*=1.+mineral*tint*resolved;grad+=(gu*g.r+gv*g.g)*resolved*(kind==1.?.54:.73);soilRoughness-=.12*g.a*resolved;}
 #endif
 float wet=1.-smoothstep(.11,.49,vFieldPos.y+(mid.r-.5)*.2);ground*=mix(vec3(1.),vec3(.53,.56,.57),wet);
 landNormal=normalize(landNormal-(grad-landNormal*dot(landNormal,grad)));
 soilRoughness=mix(soilRoughness,.34+.06*grain,wet);
 diffuseColor.rgb *= ground;
`;
