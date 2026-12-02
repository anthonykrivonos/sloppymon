// Grass and flowers round the player. The land is planted tile by tile as the player comes
// near; all tufts are one drawing, and so are all flowers. Close by the lawn is full, farther
// off it thins out, each tuft sinking into the ground before it goes. A tuft takes the colour of
// the ground it grows from, bends with the wind in passing gusts, and leans away from the
// player's feet. Tall grass grows where wild Pokémon live, as thick as it is in the games.
import * as T from 'three';
import { fadeNearCamera } from '../dissolve.js';
import { pictureTags } from './optics.js';
import { meadowBlades } from './meadow-blades.js';
import { field, lawnGLSL, lawnSamples, meshHeight, steepness } from './ground.js';
import { roadDistance, shore, insideBuilding, grassHabitat, noise, rand32 } from '../atlas.js';

const TILE = 4,
  // How far a tuft can be seen: the tall grass and the first of the lawn to here, the rest less.
  FAR = 20,
  NEAR = 7.5,
  petals = ['#fff6e6', '#ffd257', '#ff9dbb', '#cfaef2', '#ff7a66'].map((c) => new T.Color(c));
// One flower: a stem, five petals and a heart. `lean` carries what the vertex is: its second
// number is 0 for the stem, 1 for a petal, 2 for the heart.
function flower() {
  const position = [-0.12, 0, 0, 0.12, 0, 0, 0, 1, 0],
    lean = [0, 0, 0, 0, 0, 0],
    index = [0, 1, 2];
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * 6.283,
      b = a + 0.5,
      c = a - 0.5,
      k = position.length / 3;
    position.push(0, 1, 0, Math.cos(b), 1.08, Math.sin(b), Math.cos(c), 1.08, Math.sin(c));
    lean.push(0, 1, 0, 1, 0, 1);
    index.push(k, k + 1, k + 2);
    const j = position.length / 3;
    const d = a + 1.257;
    position.push(0, 1.1, 0, Math.cos(a) * 0.36, 1.1, Math.sin(a) * 0.36);
    position.push(Math.cos(d) * 0.36, 1.1, Math.sin(d) * 0.36);
    lean.push(0, 2, 0, 2, 0, 2);
    index.push(j, j + 1, j + 2);
  }
  return { position, lean, index };
}
// What both shaders share: where a plant stands, how far it shows, how the wind and the player
// move it.
const plantGLSL = /* glsl */ `
attribute vec4 aRoot; // where it stands; how far away it can be seen
attribute vec4 aLook; // width, height, turn, and a number that tells one plant from the next
attribute vec2 lean;
uniform vec4 uWind;   // direction x, z; clock; strength
uniform vec3 uPlayer;
uniform vec4 uBrush; // actual head xz, radius, strength; zero for still or low detail
uniform vec2 uTrailEnd;
varying vec3 vLeaf, vBladeN;
varying vec2 vBladeMark;
// How much of its size a plant has at this distance: it sinks into the ground before it goes.
float grown() {
	return 1.0 - smoothstep( 0.76 * aRoot.w, aRoot.w, distance( aRoot.xz, uPlayer.xz ) );
}
// The animal parts stems sideways as it passes; the older end stands back up first.
// The offset only affects stems inside the swept contact, not every blade on screen.
vec3 brushed() {
  if (uBrush.w < .001) return vec3(0.);
  vec2 span=uBrush.xy-uTrailEnd, root=aRoot.xz-uTrailEnd;
  float along=clamp(dot(root,span)/max(.0001,dot(span,span)),0.,1.);
  vec2 offset=root-span*along;
  float rr=dot(offset,offset)/(uBrush.z*uBrush.z);
  if(rr>=1.) return vec3(0.);
  float force=(1.-smoothstep(.02,1.,rr))*uBrush.w*mix(.45,1.,along);
  vec2 direction=offset+.24*span+.002*vec2(cos(aLook.z),sin(aLook.z));
  return vec3(direction*inversesqrt(max(.00001,dot(direction,direction)))*force,force);
}
// How far the tip is pushed aside, in plant heights: gusts that travel over the land, and the
// player's feet.
vec2 pushed() {
	float gust = 0.6 * sin( dot( aRoot.xz, vec2( 0.21, 0.13 ) ) + uWind.z * 1.1 ) + 0.4 * sin( dot( aRoot.xz, vec2( -0.37, 0.29 ) ) + uWind.z * 1.9 + aLook.w * 6.28 );
	vec2 away = aRoot.xz - uPlayer.xz;
	return uWind.xy * ( 0.1 + 0.17 * gust ) * uWind.w + normalize( away + 1e-4 ) * ( 1.0 - smoothstep( 0.2, 0.9, length( away ) ) ) * 0.5;
}
vec2 turned( vec2 v ) {
	float co = cos( aLook.z ), si = sin( aLook.z );
	return vec2( co * v.x - si * v.y, si * v.x + co * v.y );
}`;
const tuftGLSL = /* glsl */ `
	float tip=mod(blade.w,2.), size=grown();
	vec3 contact=brushed();
	vec2 force=pushed()+contact.xy*.94;
	vec2 spread=turned(position.xz*aLook.x+lean*aLook.y)+force*aLook.y*tip*tip;
	vec3 transformed=vec3(aRoot.x+spread.x*size,aRoot.y+position.y*aLook.y*size*(1.-.44*contact.z*tip),aRoot.z+spread.y*size);
	// The colour of the lawn underneath, darker at the foot and sunlit at the tip; tall grass is
	// a deeper green.
	vec2 fieldUv = ( aRoot.xz - vec2( ${field.left.toFixed(1)}, ${field.top.toFixed(1)} ) ) / vec2( ${field.width.toFixed(1)}, ${field.depth.toFixed(1)} );
	vec4 wide = textureLod( detailMap, aRoot.xz * ${lawnSamples.wide}, 0.0 );
	vec4 mid = textureLod( detailMap, aRoot.xz * ${lawnSamples.mid} + wide.rg * ${lawnSamples.warp}, 0.0 );
	vec3 leaf = lawnTone( textureLod( landMap, fieldUv, 0.0 ).rgb, wide, mid );
	float variation=fract(aLook.w+floor(blade.w*.5)*.107), old=smoothstep(.80,.98,variation)*smoothstep(.38,.96,tip);
	// The base inherits the sward. Above the sheath the exposed green leaf has its own
	// reflectance; occasional senescent tips lose chlorophyll rather than glowing in shade.
	vec3 tissue=mix(vec3(.123,.210,.065),vec3(.231,.302,.097),variation);
	vLeaf=mix(leaf*.90,mix(leaf,tissue,.69),smoothstep(.02,.64,tip));
	vLeaf=mix(vLeaf,vec3(.32,.251,.121),old*.78);
	vec2 axis=turned(blade.xy), folded=axis+vec2(-axis.y,axis.x)*blade.z*(.31-.17*tip)-force*.43*tip;
	vBladeN=normalize(vec3(folded.x,.29+tip*(.84+.26*tip)+.32*contact.z*tip,folded.y));
	vBladeMark=vec2(blade.z,tip);`;
const flowerGLSL = /* glsl */ `
	float size = grown();
	vec3 contact = brushed();
	vec2 sway = (pushed()+.64*contact.xy) * aLook.y * min( position.y, 1.0 );
	// The stem is measured in its own height; the bloom in the width of the flower.
	vec2 spread = turned( position.xz ) * ( lean.y > 0.5 ? aLook.x : aLook.x * 0.4 ) + sway;
	float up = position.y <= 1.0 ? position.y * aLook.y : aLook.y + ( position.y - 1.0 ) * aLook.x;
	vec3 transformed = vec3( aRoot.x + spread.x * size, aRoot.y + up * size*(1.-.27*contact.z), aRoot.z + spread.y * size );
	vBladeN=vec3(0.,1.,0.);vBladeMark=vec2(1.,0.);
	vLeaf = lean.y < 0.5 ? vec3( 0.2, 0.5, 0.18 ) : lean.y < 1.5 ? aTint : vec3( 1.0, 0.78, 0.2 );`;
// A material that draws plants standing at aRoot, lit like the ground they stand on.
function plantMaterial(survey, shared, body, extra = '') {
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, alphaToCoverage: true });
  // The stock cache key uses the hook's text, not the grass/flower body it closed over.
  material.customProgramCacheKey = () => (body === tuftGLSL ? 'field-blade-fold' : 'field-petal');
  material.onBeforeCompile = (s) => {
    // Blades against the lens would cover the view when the camera is low.
    fadeNearCamera(s, 0.6, 1.5);
    Object.assign(s.uniforms, shared, {
      pictureTags,
      landMap: { value: survey.colour },
      detailMap: { value: survey.detail },
    });
    s.vertexShader =
      `uniform sampler2D landMap, detailMap;\n${extra}${plantGLSL}${lawnGLSL}\n` +
      s.vertexShader.replace('#include <begin_vertex>', body);
    s.fragmentShader =
      'varying vec3 vLeaf,vBladeN; varying vec2 vBladeMark; uniform vec3 uLeafSky; uniform float pictureTags;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `float rib=(1.-smoothstep(.025,.28,abs(vBladeMark.x)))*(.45+.55*vBladeMark.y);
           diffuseColor.rgb*=vLeaf*(.98+.065*rib);`,
        )
        .replace(
          '#include <lights_lambert_pars_fragment>',
          T.ShaderChunk.lights_lambert_pars_fragment.replace(
            'vec3 irradiance = dotNL * directLight.color;',
            `float back=max(0.,-dot(geometryNormal,directLight.direction));
          vec3 transmitted=vec3(.54,.79,.33)*back*mix(.25,.68,clamp(vBladeMark.y,0.,1.));
          vec3 irradiance=(vec3(dotNL)+transmitted)*directLight.color;
          float wax=pow(max(0.,dot(geometryNormal,normalize(geometryViewDir+directLight.direction))),18.);
          reflectedLight.directDiffuse+=directLight.color*(.011*wax*dotNL);`,
          ),
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>\n#ifdef KANTO_BEAM\n reflectedLight.indirectDiffuse+=material.diffuseColor*uLeafSky*kantoOpenSky;\n#else\n reflectedLight.indirectDiffuse+=material.diffuseColor*uLeafSky;\n#endif`,
        )
        // Narrow translucent blades, each with its own orientation and root-to-tip colour.
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
 normal=normalize((viewMatrix*vec4(normalize(vBladeN),0.)).xyz);`,
        )
        // Alpha 1.75 marks opaque ground cover without killing its coverage samples; partial
        // fades keep their real coverage alpha. Finish decodes the tag for occlusion.
        .replace(
          '#include <dithering_fragment>',
          '#include <dithering_fragment>\n if(diffuseColor.a>=.999)gl_FragColor.a=1.+.75*pictureTags;',
        );
  };
  return material;
}
function plantMesh(shape, material, capacity, tinted) {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(shape.position, 3));
  g.setAttribute('lean', new T.Float32BufferAttribute(shape.lean, 2));
  if (shape.blade) g.setAttribute('blade', new T.Float32BufferAttribute(shape.blade, 4));
  g.setIndex(shape.index);
  g.computeVertexNormals();
  const make = (size) => {
    const attribute = new T.InstancedBufferAttribute(new Float32Array(capacity * size), size);
    attribute.setUsage(T.DynamicDrawUsage);
    return attribute;
  };
  g.setAttribute('aRoot', make(4));
  g.setAttribute('aLook', make(4));
  if (tinted) g.setAttribute('aTint', make(3));
  g.instanceCount = 0;
  const mesh = new T.Mesh(g, material);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
/** The grass and flowers for a surveyed land. Returns { meshes, update(x, z, clock, still) }. */
export function makeGrass(survey, low = false) {
  const reach = low ? 3 : 5, // tiles to each side of the player's
    lawn = low ? 42 : 91, // tufts tried in each tile
    side = 2 * reach + 1,
    shared = {
      uWind: { value: new T.Vector4(0.8, 0.6, 0, 1) },
      uPlayer: { value: new T.Vector3() },
      uBrush: { value: new T.Vector4(0, 0, 1, 0) },
      uTrailEnd: { value: new T.Vector2() },
      uLeafSky: { value: new T.Color(0.16, 0.18, 0.21) },
    },
    grass = plantMesh(
      meadowBlades(),
      plantMaterial(survey, shared, tuftGLSL, 'attribute vec4 blade;\n'),
      side * side * lawn * 2,
      false,
    ),
    flowers = plantMesh(
      flower(),
      plantMaterial(survey, shared, flowerGLSL, 'attribute vec3 aTint;\n'),
      side * side * 10,
      true,
    ),
    tiles = new Map();
  // Plants one tile: the same plants every time the player comes back to it.
  function plant(ix, iz) {
    const rs = rand32(Math.imul(ix, 17331) ^ Math.imul(iz, 42731) ^ 369),
      tufts = [],
      blooms = [];
    for (let j = 0; j < lawn * 1.4; j++) {
      const px = (ix + rs()) * TILE,
        pz = (iz + rs()) * TILE,
        rank = rs(),
        turn = rs() * 6.283,
        vary = rs() * 0.999,
        big = rs();
      // No grass on paths, floors, beaches or rock.
      const verge = Math.min(1, Math.max(0, (roadDistance(px, pz) + 0.08) / 1.05));
      if (shore(px, pz) < 4.4 || verge <= 0 || rank > verge || insideBuilding(px, pz, 0.15))
        continue;
      if (steepness(survey, px, pz) > 0.27) continue;
      const tall = grassHabitat(px, pz);
      // The tries beyond the lawn's only thicken the tall grass.
      if (j >= lawn && !tall) continue;
      tufts.push({
        root: [
          px,
          meshHeight(survey, px, pz) - 0.02,
          pz,
          tall ? FAR : NEAR + (FAR - NEAR) * (1 - rank) ** 1.7,
        ],
        look: tall
          ? [0.009 + big * 0.011, (0.44 + big * 0.38) * (0.46 + 0.54 * verge), turn, 1 + vary]
          : [0.005 + big * 0.008, (0.13 + big * 0.2) * (0.38 + 0.62 * verge), turn, vary],
      });
    }
    for (let j = 0; j < 10; j++) {
      const px = (ix + rs()) * TILE,
        pz = (iz + rs()) * TILE,
        turn = rs() * 6.283,
        big = rs(),
        kind = Math.floor(rs() * petals.length);
      // Flowers keep to their meadows.
      if (noise(px * 0.1 + 6, pz * 0.1 + 17) < 0.52 || shore(px, pz) < 5) continue;
      if (
        roadDistance(px, pz) < 0.6 ||
        insideBuilding(px, pz, 0.08) ||
        steepness(survey, px, pz) > 0.27
      )
        continue;
      blooms.push({
        root: [px, meshHeight(survey, px, pz), pz, FAR],
        look: [0.055 + big * 0.035, 0.2 + big * 0.16, turn, big],
        tint: petals[kind],
      });
    }
    // Farthest-seen first, so that a tile far away needs only the start of its list.
    tufts.sort((a, b) => b.root[3] - a.root[3]);
    const pack = (list, key, size) => {
      const a = new Float32Array(list.length * size);
      for (let i = 0; i < list.length; i++) a.set(list[i][key], i * size);
      return a;
    };
    let lo = Infinity,
      hi = -Infinity;
    for (const list of [tufts, blooms])
      for (const a of list) {
        lo = Math.min(lo, a.root[1]);
        hi = Math.max(hi, a.root[1]);
      }
    // Bounds include the full blade lean, foot deflection, gust and flower heads.
    const box = new T.Box3(
      new T.Vector3(ix * TILE - 1.5, lo - 0.05, iz * TILE - 1.5),
      new T.Vector3((ix + 1) * TILE + 1.5, hi + 1.1, (iz + 1) * TILE + 1.5),
    );
    return {
      box,
      count: tufts.length,
      roots: pack(tufts, 'root', 4),
      looks: pack(tufts, 'look', 4),
      blooms: blooms.length,
      bloomRoots: pack(blooms, 'root', 4),
      bloomLooks: pack(blooms, 'look', 4),
      bloomTints: Float32Array.from(blooms.flatMap((b) => [b.tint.r, b.tint.g, b.tint.b])),
    };
  }
  const active = [];
  let lastX = Infinity,
    lastZ = Infinity,
    waiting = false,
    dirty = true;
  // Gathers the tiles round the player into the two drawings. A tile that is not planted yet
  // is planted now, a few at a time so that no frame waits long.
  function gather(cx, cz, x, z) {
    active.length = 0;
    dirty = true;
    // After a jump (the start, a fast journey) the whole neighbourhood is planted at once.
    let budget = Math.abs(cx - lastX) > 1 || Math.abs(cz - lastZ) > 1 ? Infinity : 4;
    waiting = false;
    for (let iz = cz - reach; iz <= cz + reach; iz++)
      for (let ix = cx - reach; ix <= cx + reach; ix++) {
        const key = ix + ',' + iz;
        let tile = tiles.get(key);
        if (!tile) {
          if (budget-- <= 0) {
            waiting = true;
            continue;
          }
          tile = plant(ix, iz);
        } else tiles.delete(key);
        // The tiles in use are the last in the map, so the first are the ones to forget.
        tiles.set(key, tile);
        // Tufts that cannot be seen from anywhere the player gets to before the next gathering
        // are left out.
        const dx = Math.max(0, Math.abs((ix + 0.5) * TILE - x) - TILE / 2),
          dz = Math.max(0, Math.abs((iz + 0.5) * TILE - z) - TILE / 2),
          far = Math.hypot(dx, dz) - TILE * 1.1;
        let take = 0;
        while (take < tile.count && tile.roots[take * 4 + 3] > far) take++;
        if (take || (far < FAR && tile.blooms))
          active.push({ tile, take, bloom: far < FAR && tile.blooms, visible: false });
      }
    if (tiles.size > 6 * side * side)
      for (const key of tiles.keys()) {
        if (tiles.size <= 4 * side * side) break;
        tiles.delete(key);
      }
  }
  return {
    meshes: [grass, flowers],
    select(frustum) {
      for (const a of active) {
        const visible = frustum.intersectsBox(a.tile.box);
        dirty ||= visible !== a.visible;
        a.visible = visible;
      }
      if (!dirty) return;
      dirty = false;
      const { aRoot: root, aLook: look } = grass.geometry.attributes,
        { aRoot: bRoot, aLook: bLook, aTint: bTint } = flowers.geometry.attributes;
      let n = 0,
        m = 0;
      for (const a of active) {
        if (!a.visible) continue;
        const { tile, take } = a;
        root.array.set(tile.roots.subarray(0, take * 4), n * 4);
        look.array.set(tile.looks.subarray(0, take * 4), n * 4);
        n += take;
        if (a.bloom) {
          bRoot.array.set(tile.bloomRoots, m * 4);
          bLook.array.set(tile.bloomLooks, m * 4);
          bTint.array.set(tile.bloomTints, m * 3);
          m += tile.blooms;
        }
      }
      grass.geometry.instanceCount = n;
      flowers.geometry.instanceCount = m;
      for (const [a, count] of [
        [root, n],
        [look, n],
        [bRoot, m],
        [bLook, m],
        [bTint, m],
      ])
        if (count) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, count * a.itemSize);
          a.needsUpdate = true;
        }
    },
    /** Once a frame, with the player's place. `still` is true for reduced motion: the wind then
     * holds its breath and nothing sways. */
    update(x, z, clock, still = false, look = null, brush = null) {
      if (!low && !still && brush?.strength > 0) {
        shared.uBrush.value.set(brush.x, brush.z, brush.radius, brush.strength);
        shared.uTrailEnd.value.set(brush.tailX, brush.tailZ);
      } else shared.uBrush.value.w = 0;
      if (look)
        shared.uLeafSky.value
          .copy(look.zenith)
          .lerp(look.skyLevel || look.level, 0.43)
          .multiplyScalar(0.65);
      shared.uWind.value.z = still ? 0 : clock;
      shared.uWind.value.w = still ? 0 : 1;
      shared.uPlayer.value.set(x, 0, z);
      const cx = Math.floor(x / TILE),
        cz = Math.floor(z / TILE);
      if (cx === lastX && cz === lastZ && !waiting) return;
      gather(cx, cz, x, z);
      lastX = cx;
      lastZ = cz;
    },
  };
}
