// The aura of a SloppyMon far above the player's own (the rule is src/core/aura.js).
//
//   const auras = createAuras(low);
//   auras.begin();                                  every frame, then for each one in sight:
//   auras.show(key, actor, tier, species, gain);    tier 0 none, 1 blue, 2 purple-pink, 3 red
//   auras.end(scene, camera, dt);                   moves into the scene being drawn
//
// Two things draw it. A shell: the body's own joints once more as one skinned mesh (one draw
// call for a creature, whatever its number of joints), pushed out along its normals by a noise
// that climbs through it and drawn from both sides: a thin light along the body's edge that is
// gone a little way in, and outside its outline a bright line and a glow that wavers and is
// eaten away where it ends. The body under it stays plain to see. And sprites, for all the
// auras in view together in one draw call: tongues of fire that stand on the tops of its joints
// (its head, shoulders, back, a raised tail) and move with them, motes, rings and a glow on the
// ground, arcs, embers. The graphics card moves all of it from the clock; a frame costs a few
// numbers for each aura in JavaScript and allocates nothing.
//
// The tiers differ in more than colour. Blue breathes: slow, low, a few motes. Purple-pink is
// unstable: it stutters, its tongues twist and arcs crack over the body. Red burns: tall
// tongues, a hot core, embers, and a ring on the ground that throbs.
import * as T from 'three';
import { fieldActorTemplate } from '../art/actors.js';
import { creatureSize } from '../scale.js';

/** What each tier looks like. Index 0 is no aura. Colours are linear light; `power` is how many
 * times a sunlit white wall the heart of it is, so that the finishing pass makes it bloom. */
export const AURA_LOOK = Object.freeze(
  [
    null,
    {
      // (a deep blue: a pale one is lost against a bright day)
      core: [0.46, 0.82, 1.0],
      mid: [0.05, 0.36, 1.0],
      edge: [0.02, 0.08, 0.6],
      width: 1, // of the rim, against the width a body of its size has
      lick: 0.03, // how far the top of the rim is drawn up, as a share of the body's height
      flame: 0.2, // how tall its tongues are, as a share of the body's height
      speed: 0.42,
      flicker: 0.0,
      power: 1.7,
      cover: 0.3, // how much it dims what is behind it; the rest of it is light that is added
      wobble: 0.25,
      ripple: 0, // how much its outline wavers as hot air does
      breath: 0.16, // how far its width swells and sinks, and how fast (radians a second)
      pulse: 1.7,
      // The calm tier has the least fire, so at a distance its rim and tongues keep a larger
      // least size than the others': it is still seen at a glance across a field.
      least: 1.5,
      spread: 0, // how much of its fire is on the lower body and the limbs
    },
    {
      core: [1.0, 0.76, 1.0],
      mid: [0.95, 0.1, 0.8],
      edge: [0.25, 0.02, 0.7],
      width: 1.1,
      lick: 0.05,
      flame: 0.32,
      speed: 1.25,
      flicker: 0.55,
      power: 1.9,
      cover: 0.35,
      wobble: 0.8,
      ripple: 0.12,
      breath: 0.06,
      pulse: 4.3,
      least: 1,
      spread: 0.3,
    },
    {
      // (red to its core: a yellow heart and a little green in its body read as orange by day)
      core: [1.0, 0.34, 0.12],
      mid: [1.0, 0.035, 0.012],
      edge: [0.5, 0.0, 0.02],
      width: 1.25,
      lick: 0.07,
      flame: 0.44,
      speed: 2.3,
      flicker: 0.2,
      power: 2.2,
      cover: 0.4,
      wobble: 0.5,
      ripple: 0.4,
      breath: 0.1,
      pulse: 8.5,
      least: 1,
      spread: 1, // it burns from the feet up
    },
  ].map((look) => (look ? Object.freeze(look) : look)),
);
/** How many draw calls an aura adds: its shell, and for all auras together the sprites. */
export const AURA_DRAWS = Object.freeze({ each: 1, shared: 1 });
/** The sprites of one aura and how many auras have them at once; a further one has its shell. */
export const AURA_BUDGET = Object.freeze({
  high: Object.freeze({ slots: 16, disc: 1, ring: 3, tongue: 18, mote: 8, arc: 6, ember: 6 }),
  low: Object.freeze({ slots: 8, disc: 1, ring: 1, tongue: 6, mote: 6, arc: 3, ember: 4 }),
});
const DISC = 0,
  RING = 1,
  TONGUE = 2,
  MOTE = 3,
  ARC = 4,
  EMBER = 5;
const UP_TIME = 0.55, // seconds to flare up
  DOWN_TIME = 0.8, // to gutter out
  GONE_TIME = 0.22, // when the body itself has gone from view
  TURN_TIME = 0.7; // from one tier to another

// ---- the shell ---------------------------------------------------------------------------------
const noiseGLSL = /* glsl */ `
float aHash( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float aNoise( vec3 p ) {
	vec3 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mix( aHash( i ), aHash( i + vec3( 1.0, 0.0, 0.0 ) ), f.x ), mix( aHash( i + vec3( 0.0, 1.0, 0.0 ) ), aHash( i + vec3( 1.0, 1.0, 0.0 ) ), f.x ), f.y ),
		mix( mix( aHash( i + vec3( 0.0, 0.0, 1.0 ) ), aHash( i + vec3( 1.0, 0.0, 1.0 ) ), f.x ), mix( aHash( i + vec3( 0.0, 1.0, 1.0 ) ), aHash( i + vec3( 1.0, 1.0, 1.0 ) ), f.x ), f.y ), f.z );
}`;
const shellVertex = /* glsl */ `
#include <skinning_pars_vertex>
attribute float aJoint;
attribute float aRound; // the radius of the body's curve at this place, in the joint's measure
uniform float uTime;
uniform vec4 uShape; // width (m), height of the tongues (m), grain (1/m), speed
uniform vec4 uGain; // strength 0-1, flare, flicker, cover
uniform vec4 uMore; // seed, power, least width as a share of the distance, wobble
uniform vec2 uRipple; // heat waves on its outline; how much of the fire is on the lower body
uniform vec2 uBody; // the height of the ground under it; one over its own height
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vGrain;
varying vec2 vLick; // how far up a tongue, the noise at the vertex
${noiseGLSL}
void main() {
	#ifdef USE_SKINNING
	mat4 joint = getBoneMatrix( aJoint );
	#else
	mat4 joint = modelMatrix;
	#endif
	vec3 p = ( joint * vec4( position, 1.0 ) ).xyz;
	vec3 n = normalize( mat3( joint ) * normal );
	float t = uTime * uShape.w + uMore.x;
	vec3 q = p * uShape.z;
	q.y -= t;
	float a = aNoise( q ), b = aNoise( q * 2.13 + vec3( 5.2, t * 0.7, 1.3 ) );
	float grow = uGain.x * ( 1.0 + uGain.y );
	// (a small or distant body keeps a rim that can be seen)
	float width = max( uShape.x, length( cameraPosition - p ) * uMore.z );
	// the unstable tier stutters: its width jumps
	float jump = aHash( vec3( floor( uTime * 19.0 ), uMore.x, 3.0 ) );
	// The outline is alive, not a larger copy of the body: its width is the noise that climbs
	// through it, and it wavers more the higher on the body it is.
	float high = clamp( ( p.y - uBody.x ) * uBody.y, 0.0, 1.0 );
	width *= ( 0.3 + 1.15 * a ) * mix( mix( 0.7, 1.05, uRipple.y ), mix( 1.5, 1.3, uRipple.y ), high * high ) * mix( 1.0, 0.55 + 0.9 * jump, uGain.z ) * grow;
	// heat: fine waves that climb the outline, faster than the eye follows
	width *= 1.0 + uRipple.x * sin( p.y * uShape.z * 16.0 - uTime * 17.0 + a * 6.0 );
	// a point of the body (an ear, a horn, a claw) keeps its shape: the shell stands off it
	// by no more than it is round
	float tight = min( 1.0, ( aRound * length( joint[ 0 ].xyz ) * 2.5 + 0.012 ) / max( width, 1e-4 ) );
	width *= tight;
	p += n * width;
	// What faces up is drawn out into tongues, which lean and sway as they rise.
	float up = smoothstep( - 0.3, 0.8, n.y );
	float lick = up * a * ( 0.3 + 0.7 * b ) * mix( 0.4 + 0.6 * high, 0.8 + 0.2 * high, uRipple.y ) * grow * tight;
	p.y += uShape.y * lick;
	p.xz += ( vec2( aNoise( q * 1.4 + 11.0 ), aNoise( q * 1.4 + 23.0 ) ) - 0.5 ) * uShape.y * lick * uMore.w;
	vLick = vec2( clamp( lick, 0.0, 1.0 ), a );
	// A tongue is drawn up out of the surface: its sides stand upright, and the normal that
	// says where its outline is turns level with it, so the outline of a tongue is soft too.
	float drawn = min( lick * 1.8, 0.92 );
	vNormal = normalize( vec3( n.x * ( 1.0 + drawn ), n.y * ( 1.0 - drawn ), n.z * ( 1.0 + drawn ) ) );
	vView = cameraPosition - p;
	vGrain = q;
	gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
}`;
const shellFragment = /* glsl */ `
uniform float uTime;
uniform vec4 uGain;
uniform vec4 uMore;
uniform vec3 uCore, uMid, uEdge;
uniform float uDirect;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vGrain;
varying vec2 vLick;
${noiseGLSL}
void main() {
	// Which side is seen is read from the normal, not from the winding: a mirrored limb is
	// wound the other way round.
	float toward = dot( normalize( vNormal ), normalize( vView ) ), facing = abs( toward );
	#ifdef AURA_LOW
	float grain = vLick.y;
	#else
	float grain = aNoise( vGrain * 2.6 ) * 0.62 + aNoise( vGrain * 6.1 + 3.7 ) * 0.38;
	#endif
	float heat, a;
	if ( toward > 0.0 ) {
		// On the body: a thin light along its edge that is gone a little way in. The body is
		// never under a sheet of it.
		float rim = 1.0 - facing;
		rim *= rim;
		heat = rim * rim * ( 0.4 + 0.75 * grain ) * smoothstep( 0.0, 0.2, facing );
		a = heat * 0.5;
		heat *= 0.55;
	} else {
		// Outside its outline: the shell seen from within. A bright line against the body, and
		// from it a glow that thins outwards and is eaten away where it ends.
		float deep = smoothstep( 0.0, 0.7, facing - ( 1.0 - grain ) * 0.3 );
		float line = deep * deep * deep;
		heat = 0.3 * deep + 0.7 * line;
		a = deep * 0.4 + line * 0.5;
	}
	// strands of it climb: the grain that eats its edge also thins its body
	a *= 0.4 + 0.85 * grain;
	// what is drawn up thins to its tip, and only its densest strands reach it
	float tip = vLick.x;
	a *= mix( 1.0, smoothstep( 0.3, 0.75, grain ) * ( 1.0 - 0.7 * tip ), smoothstep( 0.05, 0.6, tip ) );
	heat *= 1.0 - 0.7 * tip;
	// the unstable tier stutters
	float jump = aHash( vec3( floor( uTime * 19.0 ), uMore.x, 7.0 ) );
	a *= mix( 1.0, 0.45 + 0.75 * jump, uGain.z );
	// coming and going it breaks up, it does not fade evenly
	float there = clamp( uGain.x, 0.0, 1.0 );
	a *= smoothstep( ( 1.0 - there ) * 1.15 - 0.15, ( 1.0 - there ) * 1.15 + 0.2, grain ) * min( 1.0, there * 3.0 );
	a = clamp( a, 0.0, 1.0 );
	if ( a < 0.004 ) discard;
	// deep colour where it ends, the tier's own colour in its body, hot against the creature,
	// and streaked by the same grain that eats its edge
	vec3 rgb = mix( uEdge, uMid, smoothstep( 0.0, 0.42, heat ) );
	rgb = mix( rgb, uCore, smoothstep( 0.55, 1.0, heat ) * 0.6 );
	rgb *= 0.7 + 0.5 * grain;
	rgb *= uMore.y * ( 1.0 + 0.6 * uGain.y );
	gl_FragColor = vec4( rgb, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	// Light is added and what is behind is dimmed a little, so that the colour holds against
	// a bright day as well as a dark cave. The alpha of the picture is left as it is.
	// (Drawn straight to the screen, light is added after the film curve and would burn out to
	// white: there it is laid over the picture, nearly as paint is.)
	gl_FragColor = vec4( gl_FragColor.rgb * a, a * mix( uGain.w, 0.86, uDirect ) );
}`;

const blend = {
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.CustomBlending,
  blendEquation: T.AddEquation,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  blendSrcAlpha: T.ZeroFactor,
  blendDstAlpha: T.OneFactor,
};

/** The meshes that are a creature's body, one for each joint, in a set order: not its coat
 * of fur or its veil of gas, which are drawn from the same joints. */
export function bodyMeshes(root, out = []) {
  root.traverse((o) => {
    if (
      o.isMesh &&
      !o.isSkinnedMesh &&
      !o.isInstancedMesh &&
      !o.userData.surfaceCoat &&
      !o.userData.actorCoat &&
      !o.userData.surfaceMist &&
      o.geometry?.attributes.position &&
      o.geometry.attributes.normal
    )
      out.push(o);
  });
  return out;
}
/** How many places on a body its fire rises from: the tops of its highest joints, and the
 * joints furthest from those (a hand, a foot, the end of a tail). */
export const AURA_ANCHORS = 6;
const shells = new Map();
const corner = new T.Vector3(),
  restInverse = new T.Matrix4();
/**
 * The shell of a species: every joint's mesh in one geometry, each vertex in its own joint's
 * space with the number of that joint. The normals are those of the place, not of the facet,
 * so that pushing the shell out opens no crack along a hard edge. Built once for a species from
 * the thin model the field already keeps for the distance.
 */
export function auraShell(species, detail) {
  const id = species + '@' + detail;
  let shell = shells.get(id);
  if (shell) return shell;
  const parts = bodyMeshes(fieldActorTemplate(species, false, detail));
  let nv = 0,
    ni = 0;
  for (const m of parts) {
    const g = m.geometry,
      count = g.index?.count ?? g.attributes.position.count;
    nv += g.attributes.position.count;
    ni += Math.max(0, Math.min(count - g.drawRange.start, g.drawRange.count));
  }
  const position = new Float32Array(nv * 3),
    normal = new Float32Array(nv * 3),
    joint = new Uint8Array(nv),
    round = new Float32Array(nv),
    index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0,
    t = 0;
  parts.forEach((m, j) => {
    const g = m.geometry,
      p = g.attributes.position,
      n = g.attributes.normal,
      src = g.index,
      count = src?.count ?? p.count,
      start = g.drawRange.start,
      end = Math.min(count, start + g.drawRange.count);
    g.boundingBox ?? g.computeBoundingBox();
    const b = g.boundingBox,
      grid =
        4096 / Math.max(1e-6, b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z),
      places = new Map(),
      place = new Uint32Array(p.count),
      sums = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        key =
          Math.round((x - b.min.x) * grid) * 16785409 +
          Math.round((y - b.min.y) * grid) * 4097 +
          Math.round((z - b.min.z) * grid);
      let at = places.get(key);
      if (at === undefined) {
        at = sums.length / 3;
        places.set(key, at);
        sums.push(0, 0, 0);
      }
      place[i] = at;
      sums[at * 3] += n.getX(i);
      sums[at * 3 + 1] += n.getY(i);
      sums[at * 3 + 2] += n.getZ(i);
      position[(v + i) * 3] = x;
      position[(v + i) * 3 + 1] = y;
      position[(v + i) * 3 + 2] = z;
      joint[v + i] = j;
    }
    for (let i = 0; i < p.count; i++) {
      const at = place[i] * 3,
        x = sums[at],
        y = sums[at + 1],
        z = sums[at + 2],
        l = Math.hypot(x, y, z);
      // (facets that cancel out keep their own normal)
      normal[(v + i) * 3] = l > 1e-4 ? x / l : n.getX(i);
      normal[(v + i) * 3 + 1] = l > 1e-4 ? y / l : n.getY(i);
      normal[(v + i) * 3 + 2] = l > 1e-4 ? z / l : n.getZ(i);
    }
    // How round the body is at each place: the radius of its curve, from how far the normal
    // turns along each edge that leaves it (on a ball, the step is the radius times the turn).
    // The shell stands off a broad back by its full width and off the tip of an ear or a claw
    // by little, so a point of the body is never blown up into a spike.
    const steps = new Float32Array(sums.length / 3),
      turns = new Float32Array(sums.length / 3),
      edge = (a, b) => {
        const pa = place[a],
          pb = place[b];
        if (pa === pb) return;
        const d =
            (position[(v + a) * 3] - position[(v + b) * 3]) ** 2 +
            (position[(v + a) * 3 + 1] - position[(v + b) * 3 + 1]) ** 2 +
            (position[(v + a) * 3 + 2] - position[(v + b) * 3 + 2]) ** 2,
          w =
            (normal[(v + a) * 3] - normal[(v + b) * 3]) ** 2 +
            (normal[(v + a) * 3 + 1] - normal[(v + b) * 3 + 1]) ** 2 +
            (normal[(v + a) * 3 + 2] - normal[(v + b) * 3 + 2]) ** 2;
        steps[pa] += d;
        steps[pb] += d;
        turns[pa] += w;
        turns[pb] += w;
      };
    for (let i = start; i + 2 < end; i += 3) {
      const a = src ? src.getX(i) : i,
        b = src ? src.getX(i + 1) : i + 1,
        c = src ? src.getX(i + 2) : i + 2;
      edge(a, b);
      edge(b, c);
      edge(c, a);
    }
    for (let i = 0; i < p.count; i++) {
      const at = place[i];
      round[v + i] = turns[at] > 1e-9 ? Math.min(1e3, Math.sqrt(steps[at] / turns[at])) : 1e3;
    }
    for (let i = start; i < end; i++) index[t++] = (src ? src.getX(i) : i) + v;
    v += p.count;
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normal, 3));
  geometry.setAttribute('aJoint', new T.BufferAttribute(joint, 1));
  geometry.setAttribute('aRound', new T.BufferAttribute(round, 1));
  geometry.setIndex(new T.BufferAttribute(index.subarray(0, t), 1));
  // The body is posed by its joints; what is culled is the sphere the aura keeps (see place).
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
  geometry.name = `aura-shell:${species}`;
  // Where fire rises from: for each joint, a point near the top of its mesh as the body stands
  // at rest, kept in the joint's own space so that it moves with the joint. The highest few are
  // used: a head, a crest, shoulders, the back, a raised tail.
  const master = parts[0]?.parent;
  let root = master;
  while (root?.parent) root = root.parent;
  root?.updateWorldMatrix(true, true);
  const tops = parts.map((m, j) => {
    const pos = m.geometry.attributes.position,
      step = Math.max(1, Math.floor(pos.count / 400));
    let sx = 0,
      sy = 0,
      sz = 0,
      n = 0,
      top = -Infinity,
      tx = 0,
      tz = 0,
      minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (let i = 0; i < pos.count; i += step) {
      corner.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      sx += corner.x;
      sy += corner.y;
      sz += corner.z;
      n++;
      if (corner.y > top) {
        top = corner.y;
        tx = corner.x;
        tz = corner.z;
      }
      minX = Math.min(minX, corner.x);
      maxX = Math.max(maxX, corner.x);
      minZ = Math.min(minZ, corner.z);
      maxZ = Math.max(maxZ, corner.z);
    }
    if (!n) return null;
    // its highest point, drawn a little way in towards its middle: a place on the body itself,
    // also where the joint is bent (the tip of a raised tail, not the air inside its curve)
    const at = new T.Vector3(
      (sx / n) * 0.15 + tx * 0.85,
      (sy / n) * 0.15 + top * 0.85,
      (sz / n) * 0.15 + tz * 0.85,
    );
    const rest = at.clone(),
      radius = 0.25 * (maxX - minX + (maxZ - minZ));
    at.applyMatrix4(restInverse.copy(m.matrixWorld).invert());
    return { joint: j, at, radius, rest };
  });
  // Half of them from the top down, but not two at one place (a head and its ears are one
  // place): the fire stands on the head, the shoulders or wings, the back. The other half are
  // the joints furthest from those already chosen, one after the other: a hand, a foot, the
  // end of a tail. So a body burns all over, not only in a plume above its head.
  const ranked = tops.filter(Boolean).sort((a, b) => b.rest.y - a.rest.y),
    reach = ranked.length ? ranked[0].rest.y - Math.min(...ranked.map((a) => a.rest.y)) : 0,
    want = Math.min(AURA_ANCHORS, ranked.length),
    high = Math.min(want, Math.ceil(AURA_ANCHORS / 2)),
    anchors = [];
  for (let apart = Math.max(0.02, reach * 0.3); anchors.length < high; apart *= 0.5)
    for (const a of ranked)
      if (
        anchors.length < high &&
        !anchors.includes(a) &&
        anchors.every((b) => a.rest.distanceTo(b.rest) > apart)
      )
        anchors.push(a);
  while (anchors.length < want) {
    let best = null,
      most = -1;
    for (const a of ranked) {
      if (anchors.includes(a)) continue;
      let near = Infinity;
      for (const b of anchors) near = Math.min(near, a.rest.distanceTo(b.rest));
      if (near > most) {
        most = near;
        best = a;
      }
    }
    anchors.push(best);
  }
  shell = { geometry, joints: parts.length, triangles: t / 3, anchors };
  shells.set(id, shell);
  return shell;
}

// ---- the sprites -------------------------------------------------------------------------------
const three = (key) =>
  `vec3( ${AURA_LOOK.slice(1)
    .map((look) => look[key].toFixed(3))
    .join(', ')} )`;
const colour = (key) =>
  AURA_LOOK.slice(1)
    .map((look) => `vec3( ${look[key].map((c) => c.toFixed(3)).join(', ')} )`)
    .join(', ');
const spriteVertex = (slots) => /* glsl */ `
#define SLOTS ${slots}
uniform float uTime;
uniform vec4 uPos[ SLOTS ]; // the middle of the body on the ground; which way it faces
uniform vec4 uExt[ SLOTS ]; // half its width, its height, half its length, the width of its shell
uniform vec4 uLook[ SLOTS ]; // tier (1 to 3, between two while it changes), strength, flare, a number of its own
uniform vec4 uVel[ SLOTS ]; // how fast it moves over the ground (x, z); least size as a share of the distance
uniform vec4 uAnchor[ SLOTS * ${AURA_ANCHORS} ]; // the places on the body that fire rises from, and how wide each is
attribute vec4 iA; // slot, kind, least tier, a number of its own
attribute vec4 iB; // four more numbers of its own
varying vec2 vUv;
varying vec4 vInfo; // kind, a number of its own, opacity, tier
varying vec3 vMid;
varying vec3 vCore;
varying vec3 vEdge;
varying vec2 vMore;
const vec3 CORE[ 3 ] = vec3[ 3 ]( ${colour('core')} );
const vec3 MID[ 3 ] = vec3[ 3 ]( ${colour('mid')} );
const vec3 EDGE[ 3 ] = vec3[ 3 ]( ${colour('edge')} );
const vec3 POWER = ${three('power')};
const vec3 FLAME = ${three('flame')};
const vec3 SPREAD = ${three('spread')};
float pick( vec3 v, float tier ) { return tier < 2.0 ? mix( v.x, v.y, clamp( tier - 1.0, 0.0, 1.0 ) ) : mix( v.y, v.z, clamp( tier - 2.0, 0.0, 1.0 ) ); }
vec3 pick3( vec3 a, vec3 b, vec3 c, float tier ) { return tier < 2.0 ? mix( a, b, clamp( tier - 1.0, 0.0, 1.0 ) ) : mix( b, c, clamp( tier - 2.0, 0.0, 1.0 ) ); }
float hash1( float n ) { return fract( sin( n * 127.1 ) * 43758.5453 ); }
void main() {
	gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
	int s = int( iA.x + 0.5 );
	vec4 look = uLook[ s ];
	float tier = look.x, strength = look.y, flare = look.z;
	// one that belongs to a higher tier comes in as the aura rises to it
	float own = clamp( tier - iA.z + 1.0, 0.0, 1.0 );
	if ( strength <= 0.002 || own <= 0.002 ) return;
	vec4 at = uPos[ s ], ext = uExt[ s ], vel = uVel[ s ];
	float kind = iA.y, seed = iA.w;
	float span = max( ext.x, ext.z ), build = sqrt( clamp( ext.y, 0.2, 5.0 ) );
	float cy = cos( at.w ), sy = sin( at.w );
	vec3 base = at.xyz;
	vec2 c = position.xy;
	vec3 toEye = cameraPosition - ( base + vec3( 0.0, ext.y * 0.5, 0.0 ) );
	float far = length( toEye );
	vec3 right = normalize( cross( vec3( 0.0, 1.0, 0.0 ), toEye ) );
	vec3 p;
	float alpha = 1.0, extra = 0.0, extra2 = 0.0;
	bool flat_ = false;
	// the beat it all keeps: the ground, the rings and the tongues swell and sink together
	float beat = 0.5 + 0.5 * sin( uTime * pick( vec3( 1.5, 5.5, 9.0 ), tier ) + look.w );
	if ( kind < 0.5 ) {
		// the glow on the ground under it, which breathes
		float r = span * 1.55 + ext.w * 3.0 + 0.12;
		r *= 1.0 + 0.07 * beat * pick( vec3( 0.6, 1.0, 1.8 ), tier ) + 0.35 * flare;
		p = base + vec3( c.x * r, 0.035, c.y * r );
		alpha = 0.7 + 0.3 * beat;
		extra = beat;
		flat_ = true;
	} else if ( kind < 1.5 ) {
		// rings that leave it over the ground
		float rate = pick( vec3( 0.22, 0.6, 0.85 ), tier );
		float ph = fract( uTime * rate + seed + look.w );
		// (the ring itself lies at three quarters of the sprite; beyond it, it thins away)
		float r = ( ( span * 0.9 + ext.w ) * ( 1.0 + 1.25 * ph ) + 0.1 ) / 0.75;
		p = base + vec3( c.x * r, 0.04, c.y * r );
		alpha = ( 1.0 - ph ) * ( 1.0 - ph ) * smoothstep( 0.0, 0.12, ph );
		// it pulses with the tongues, and the red one throbs
		alpha *= 0.72 + 0.28 * beat + pick( vec3( 0.0, 0.0, 0.5 ), tier ) * sin( uTime * 11.0 + seed * 9.0 );
		extra = 0.07 + 0.16 * ph / ( 1.0 + 1.25 * ph );
		flat_ = true;
	} else if ( kind < 2.5 ) {
		// Tongues: each stands at its place on the upper body and the fire climbs through it
		// (the noise that eats it runs upward; see the fragment). They are of three sizes: large,
		// slow and deep behind, small, quick and bright before, so the fire has depth.
		float layer = iB.x;
		float scale = mix( 1.15, 0.6, layer );
		// its place: one of the tops of the body (a head, a shoulder, a crest), and a little
		// way round it; it begins just inside the body and comes out of it
		float pickAt = iB.y * ${AURA_ANCHORS}.0, k = min( floor( pickAt ), ${AURA_ANCHORS - 1}.0 );
		vec4 anchor = uAnchor[ s * ${AURA_ANCHORS} + int( k ) ];
		float ang = ( pickAt - k ) * 6.2832 + 0.5 * sin( uTime * 0.37 + seed * 20.0 );
		vec3 start = anchor.xyz + vec3( cos( ang ), 0.0, sin( ang ) ) * min( anchor.w, 0.1 * ext.y ) * 0.6 * iB.z;
		float tall = ( pick( FLAME, tier ) * ext.y + 0.05 * build ) * scale * ( 0.8 + 0.4 * iB.w );
		// (lower on the body the fire is lower: it is the head and the back that blaze; the
		// red one burns from the feet up, so its low fire is nearly as tall)
		float low_ = pick( SPREAD, tier );
		tall *= mix( 0.5, 0.82, low_ ) + mix( 0.5, 0.18, low_ ) * clamp( ( anchor.y - base.y ) / ext.y, 0.0, 1.0 );
		// it swells and sinks on the beat, each a little after the other
		tall *= 0.84 + 0.16 * beat + 0.12 * sin( uTime * pick( vec3( 0.9, 3.1, 4.6 ), tier ) + seed * 50.0 );
		// (far off, or on a very small body, it keeps a size that can be seen)
		tall = max( tall, far * vel.w * 5.0 );
		// (a third as wide as it is tall, so that it is a flame and never a spike or a slab)
		float w = clamp( tall * 0.36, 0.04 * build, max( span * 0.6, 0.06 * build ) ) * pick( vec3( 1.0, 0.85, 1.0 ), tier );
		w = max( w, far * vel.w * 2.4 );
		float yy = c.y * 0.5 + 0.5;
		p = start - vec3( 0.0, tall * 0.16, 0.0 );
		// a body that runs leaves its fire behind it: the tips trail
		p.xz -= vel.xy * yy * yy * 0.22;
		p += right * c.x * w + vec3( 0.0, yy * tall, 0.0 );
		alpha = pick( vec3( 0.62, 0.8, 1.0 ), tier ) * mix( 0.7, 1.0, layer );
		// One between the eye and the body would hide the body: those rise behind it and
		// to its sides, and show above its outline.
		vec2 out2 = start.xz - base.xz;
		alpha *= mix( 0.1, 1.0, smoothstep( 0.3, - 0.3, dot( out2, normalize( toEye.xz ) ) / max( span, 0.05 ) ) );
		// how fast the fire climbs through it; how far it sways and twists
		extra = pick( vec3( 0.32, 0.95, 1.5 ), tier ) * mix( 0.75, 1.5, layer );
		extra2 = pick( vec3( 0.25, 1.0, 0.5 ), tier );
	} else if ( kind < 3.5 ) {
		// motes that drift up and round it
		float rate = pick( vec3( 0.26, 0.5, 0.8 ), tier ) * ( 0.7 + 0.6 * iB.x );
		float ph = fract( uTime * rate + seed * 5.77 + look.w );
		float ang = iB.y * 6.2832 + ph * pick( vec3( 1.1, 3.4, 1.6 ), tier ) * ( iB.z - 0.5 ) * 2.0;
		float out_ = 1.12 + 0.3 * ph;
		vec3 loc = vec3( cos( ang ) * ( ext.x + ext.w ) * out_, ext.y * ( 0.08 + 0.85 * iB.w ) + ph * ( ext.y * pick( vec3( 0.3, 0.45, 0.8 ), tier ) + 0.12 ), sin( ang ) * ( ext.z + ext.w ) * out_ );
		p = base + vec3( loc.x * cy + loc.z * sy, loc.y, - loc.x * sy + loc.z * cy );
		p.xz -= vel.xy * ( ph / rate ) * 0.8;
		float size = max( ( 0.014 + 0.02 * iB.x ) * build * pick( vec3( 1.3, 1.1, 1.2 ), tier ), far * vel.w * 0.6 );
		// (a quick sparkle as it goes)
		size *= 0.75 + 0.5 * sin( uTime * 9.0 + seed * 40.0 );
		p += ( right * c.x + normalize( cross( toEye, right ) ) * c.y ) * size;
		alpha = sin( ph * 3.1416 );
	} else if ( kind < 4.5 ) {
		// arcs that crack over the body: each lasts a moment and the next is somewhere else
		float period = ( 0.16 + 0.5 * iB.x ) * pick( vec3( 1.0, 1.0, 2.2 ), tier );
		float turn = uTime / period + seed * 13.0;
		float n = floor( turn ), ph = turn - n;
		if ( ph > 0.42 ) return;
		float r1 = hash1( n + seed * 71.0 ), r2 = hash1( n * 1.7 + seed * 19.0 ), r3 = hash1( n * 2.3 + seed * 47.0 );
		// it leaps from one of the tops of the body, or from its middle
		vec4 anchor = uAnchor[ s * ${AURA_ANCHORS} + int( min( floor( r1 * ${AURA_ANCHORS}.0 ), ${AURA_ANCHORS - 1}.0 ) ) ];
		float ang = r2 * 6.2832;
		vec3 mid = base + vec3( 0.0, ext.y * 0.5, 0.0 );
		p = mix( anchor.xyz, mid, step( 0.6, r2 ) * 0.7 ) + vec3( cos( ang ), 0.3, sin( ang ) ) * ( anchor.w + ext.w );
		float len = max( ( span + ext.y * 0.5 ) * ( 0.3 + 0.35 * r3 ), far * vel.w * 5.0 );
		float roll = r3 * 6.2832, cr = cos( roll ), sr = sin( roll );
		vec3 over = normalize( cross( toEye, right ) );
		vec2 d = vec2( c.x * cr - c.y * 0.42 * sr, c.x * sr + c.y * 0.42 * cr ) * len;
		p += right * d.x + over * d.y;
		// (they are the unstable tier's own: as the aura turns red they stop)
		// (it is there at full strength and then gone: a faint arc is only a grey line)
		float gone = ph / 0.42;
		alpha = step( 0.3, hash1( floor( uTime * 34.0 ) + seed * 5.0 ) ) * ( 1.0 - gone * gone * gone ) * 1.5 * clamp( 3.0 - tier, 0.0, 1.0 );
		extra = n + seed * 17.0;
	} else {
		// embers thrown up by the red one
		float rate = ( 0.7 + 0.9 * iB.x );
		float ph = fract( uTime * rate + seed * 3.31 + look.w );
		float turn = floor( uTime * rate + seed * 3.31 + look.w );
		float ang = iB.y * 6.2832 + turn * 1.9;
		// each leaves the fire at one of the tops of the body and is carried up and out
		vec4 anchor = uAnchor[ s * ${AURA_ANCHORS} + int( mod( floor( iB.z * ${AURA_ANCHORS}.0 ) + turn, ${AURA_ANCHORS}.0 ) ) ];
		p = anchor.xyz + vec3( cos( ang ), 0.0, sin( ang ) ) * ( anchor.w * 0.6 + ( span * 0.5 + 0.1 * build ) * ph );
		p.y += ph * ( ext.y * 0.75 + 0.45 * build ) * ( 0.6 + 0.6 * iB.w );
		p.xz += vec2( sin( uTime * 5.0 + seed * 20.0 ), cos( uTime * 4.3 + seed * 11.0 ) ) * 0.06 * build * ph;
		p.xz -= vel.xy * ( ph / rate ) * 0.8;
		float size = max( ( 0.009 + 0.012 * iB.w ) * build, far * vel.w * 0.45 );
		p += right * c.x * size + vec3( 0.0, c.y * size * 2.6, 0.0 );
		alpha = ( 1.0 - ph ) * smoothstep( 0.0, 0.08, ph );
		extra = ph;
	}
	vec4 mv = viewMatrix * vec4( p, 1.0 );
	gl_Position = projectionMatrix * mv;
	if ( ! flat_ ) {
		// A sprite that faces the camera would be cut off in a line where it meets the body or
		// the ground: its depth is tested a little nearer than it is drawn.
		vec4 nearer = projectionMatrix * vec4( mv.xy, min( mv.z + 0.06 + ext.w, - 0.15 ), 1.0 );
		gl_Position.z = nearer.z / nearer.w * gl_Position.w;
	}
	vUv = c;
	vInfo = vec4( kind, seed, alpha * own * strength * ( 1.0 + 0.5 * flare ), tier );
	vMore = vec2( extra, kind > 1.5 && kind < 2.5 ? extra2 : look.w );
	float power = pick( POWER, tier );
	vMid = pick3( MID[ 0 ], MID[ 1 ], MID[ 2 ], tier ) * power;
	vCore = pick3( CORE[ 0 ], CORE[ 1 ], CORE[ 2 ], tier ) * power;
	vEdge = pick3( EDGE[ 0 ], EDGE[ 1 ], EDGE[ 2 ], tier ) * power;
}`;
const spriteFragment = /* glsl */ `
uniform float uTime;
uniform float uDirect;
varying vec2 vUv;
varying vec4 vInfo;
varying vec3 vMid;
varying vec3 vCore;
varying vec3 vEdge;
varying vec2 vMore;
float hash21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float vnoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( hash21( i ), hash21( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash21( i + vec2( 0.0, 1.0 ) ), hash21( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
void main() {
	vec2 uv = vUv;
	float r = length( uv ), kind = vInfo.x, seed = vInfo.y, tier = vInfo.w;
	float a = 0.0, core = 0.0, cover = 0.0, body = 1.0;
	if ( kind < 0.5 ) {
		// the ground: light that falls away from the body, mottled, and scorched under a strong one
		float fall = max( 0.0, 1.0 - r * r );
		float mottle = vnoise( uv * 4.0 + vec2( uTime * 0.2, seed ) );
		a = fall * fall * ( 0.42 + 0.3 * mottle ) * 0.62;
		core = fall * fall * fall * 0.25;
		cover = 0.16 + smoothstep( 1.5, 3.0, tier ) * smoothstep( 0.75, 0.1, r ) * 1.6;
	} else if ( kind < 1.5 ) {
		// a ring: it comes up quickly from within and thins away slowly outwards, with no edge
		float w = vMore.x, out_ = 1.0 - smoothstep( 0.75, 1.0, r );
		a = smoothstep( 0.75 - w, 0.75, r ) * out_ * out_ * ( 0.7 + 0.3 * vnoise( vec2( atan( uv.y, uv.x ) * 5.0, uTime * 2.0 + seed * 9.0 ) ) );
		core = a * a * 0.25;
		a *= 0.8;
		cover = 0.2;
	} else if ( kind < 2.5 ) {
		// A tongue of fire. Its shape is round at the foot and drawn to a point, bent by a slow
		// noise the more the higher; a finer noise climbs through it and eats it, a little at the
		// foot and nearly all of it at the tip, so that it breaks into licks and holes as it
		// rises and has no edge anywhere. Where most of it is left it is hottest.
		float yy = uv.y * 0.5 + 0.5, climb = uTime * vMore.x;
		vec2 q = vec2( uv.x * 1.6 + seed * 13.0, yy * 1.7 - climb - seed * 7.0 );
		float n = vnoise( q );
		#ifdef AURA_LOW
		float m = vnoise( vec2( uv.x * 2.9 - seed * 5.0, yy * 3.4 - climb * 1.9 ) );
		#else
		n = n * 0.65 + vnoise( q * 2.2 + 4.1 ) * 0.35;
		float m = vnoise( vec2( uv.x * 2.9 - seed * 5.0, yy * 3.4 - climb * 1.9 ) ) * 0.6 + vnoise( vec2( uv.x * 6.3 + seed * 3.0, yy * 7.0 - climb * 3.1 ) ) * 0.4;
		#endif
		// (how high this one reaches just now: it leaps and falls back, it is never a spike)
		float reach = 0.5 + 0.5 * vnoise( vec2( seed * 37.0, uTime * ( 0.9 + vMore.x ) ) );
		float up = yy / reach;
		float sway = ( n - 0.5 ) * 1.1 * yy + ( m - 0.5 ) * 0.35 * yy + vMore.y * 0.16 * sin( yy * 6.0 + uTime * ( 2.0 + 6.0 * vMore.y ) + seed * 31.0 ) * yy;
		#ifndef AURA_LOW
		// (its sides waver as they climb: no side of it is a straight line)
		sway += ( vnoise( vec2( seed * 9.0 + uv.x * 0.7, yy * 4.6 - climb * 1.6 ) ) - 0.5 ) * 0.55 * yy;
		#endif
		// (blunt at the top: it ends where the noise has eaten it, not in a drawn-out point)
		float wide = 0.72 * sqrt( smoothstep( 0.0, 0.14, yy ) ) * pow( max( 0.0, 1.0 - up ), 0.42 ) * ( 0.7 + 0.6 * n );
		float shape = 1.0 - abs( uv.x - sway ) / max( wide, 0.001 );
		float left = shape * ( 1.15 - 0.3 * up ) - ( 1.0 - ( 0.45 * n + 0.55 * m ) ) * ( 0.38 + 1.7 * up * up );
		// (and it is gone before the sprite ends, to every side)
		a = smoothstep( 0.0, 0.34, left ) * smoothstep( 0.0, 0.07, yy ) * smoothstep( 1.0, 0.75, up ) * smoothstep( 1.0, 0.78, abs( uv.x ) );
		float heat = clamp( left * 1.35, 0.0, 1.0 ) * ( 1.0 - 0.45 * up );
		body = smoothstep( 0.0, 0.5, heat );
		core = smoothstep( 0.6, 1.0, heat ) * 0.9;
		// the thick of it hides what is behind, so that its colour holds against a bright sky
		cover = 0.1 + 0.4 * heat;
	} else if ( kind < 3.5 ) {
		a = max( 0.0, 1.0 - r * r );
		a *= a;
		core = a * a;
		cover = 0.16;
	} else if ( kind < 4.5 ) {
		// a forked line of light: where it runs changes with every arc
		float x = uv.x, j = vMore.x;
		float bend = ( vnoise( vec2( x * 2.6 + j * 7.0, j ) ) - 0.5 ) * 1.05 + ( vnoise( vec2( x * 8.0 - j * 3.0, j * 1.7 ) ) - 0.5 ) * 0.35;
		float taper = 1.0 - x * x;
		float d = abs( uv.y - bend * taper );
		a = ( smoothstep( 0.2, 0.0, d ) + smoothstep( 0.7, 0.0, d ) * 0.22 ) * taper * smoothstep( 1.0, 0.7, abs( uv.y ) );
		core = smoothstep( 0.09, 0.0, d ) * taper * 1.2;
		cover = 0.1;
	} else {
		a = max( 0.0, 1.0 - r * r );
		a *= a;
		core = a * ( 1.0 - vMore.x ) * 1.2;
		cover = 0.16;
	}
	float alpha = clamp( vInfo.z * a, 0.0, 1.0 );
	if ( alpha < 0.004 ) discard;
	// Light added to a sunlit field takes the colour of the field: red goes orange on earth
	// and blue goes white on grass. Those two hide more of what is behind them and so keep
	// their own colour by day.
	cover += 0.3 * smoothstep( 2.0, 3.0, tier ) + 0.1 * ( 1.0 - smoothstep( 1.0, 2.0, tier ) );
	vec3 rgb = mix( mix( vEdge, vMid, clamp( body, 0.0, 1.0 ) ), vCore, clamp( core, 0.0, 1.0 ) );
	gl_FragColor = vec4( rgb, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	gl_FragColor = vec4( gl_FragColor.rgb * alpha, clamp( alpha * mix( 0.14 + cover, 0.86, uDirect ), 0.0, 0.86 ) );
}`;

function spriteTable(budget) {
  const each = budget.disc + budget.ring + budget.tongue + budget.mote + budget.arc + budget.ember,
    a = new Float32Array(budget.slots * each * 4),
    b = new Float32Array(budget.slots * each * 4);
  // A repeatable stream: the table is the same on every load.
  let seed = 0x2f6e2b1;
  const random = () => {
    seed ^= seed << 13;
    seed >>>= 0;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    seed >>>= 0;
    return seed / 4294967296;
  };
  let i = 0;
  // The first of a kind belong to every tier; later ones come in with the higher tiers.
  const least = (kind, k, n) =>
    kind === ARC ? 2 : kind === EMBER ? 3 : kind === DISC ? 1 : k < n * 0.42 ? 1 : k < n * 0.72 ? 2 : 3;
  for (let s = 0; s < budget.slots; s++)
    for (const [kind, n] of [
      [DISC, budget.disc],
      [RING, budget.ring],
      [TONGUE, budget.tongue],
      [MOTE, budget.mote],
      [ARC, budget.arc],
      [EMBER, budget.ember],
    ])
      for (let k = 0; k < n; k++, i++) {
        a.set([s, kind, least(kind, k, n), kind === RING ? k / n : random()], i * 4);
        b.set([random(), random(), random(), random()], i * 4);
      }
  return { a, b, each, count: i };
}

// ---- the auras in view -------------------------------------------------------------------------
const lerp = (a, b, t) => a + (b - a) * t;
const identity = new T.Matrix4();
const point = new T.Vector3();
/** `low` is the device path that draws straight to the screen with a thin budget. */
export function createAuras(low = false) {
  const budget = low ? AURA_BUDGET.low : AURA_BUDGET.high,
    slots = budget.slots,
    detail = low ? 0.3 : 0.35,
    clock = { value: 0 },
    direct = { value: 0 };
  const group = new T.Group();
  group.name = 'auras';
  // The shell: one material for all; each aura hands it its own numbers as it is drawn.
  const shellUniforms = {
    uTime: clock,
    uDirect: direct,
    uShape: { value: new T.Vector4() },
    uGain: { value: new T.Vector4() },
    uMore: { value: new T.Vector4() },
    uCore: { value: new T.Vector3() },
    uMid: { value: new T.Vector3() },
    uEdge: { value: new T.Vector3() },
    uRipple: { value: new T.Vector2() },
    uBody: { value: new T.Vector2() },
  };
  const shellMaterial = new T.ShaderMaterial({
    name: 'aura-shell',
    uniforms: shellUniforms,
    vertexShader: shellVertex,
    fragmentShader: shellFragment,
    defines: low ? { AURA_LOW: 1 } : {},
    ...blend,
  });
  shellMaterial.forceSinglePass = true; // both sides in one draw call
  // The sprites of every aura: one table that never changes, and where each aura is.
  const table = spriteTable(budget),
    quad = new T.InstancedBufferGeometry();
  quad.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  quad.setAttribute('iA', new T.InstancedBufferAttribute(table.a, 4));
  quad.setAttribute('iB', new T.InstancedBufferAttribute(table.b, 4));
  quad.instanceCount = 0;
  const pos = new Float32Array(slots * 4),
    ext = new Float32Array(slots * 4),
    look = new Float32Array(slots * 4),
    vel = new Float32Array(slots * 4),
    anchor = new Float32Array(slots * AURA_ANCHORS * 4);
  const sprites = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      name: 'aura-sprites',
      uniforms: {
        uTime: clock,
        uDirect: direct,
        uPos: { value: pos },
        uExt: { value: ext },
        uLook: { value: look },
        uVel: { value: vel },
        uAnchor: { value: anchor },
      },
      vertexShader: spriteVertex(slots),
      fragmentShader: spriteFragment,
      defines: low ? { AURA_LOW: 1 } : {},
      ...blend,
    }),
  );
  sprites.material.forceSinglePass = true;
  sprites.name = 'aura-sprites';
  sprites.frustumCulled = false;
  sprites.renderOrder = 7;
  sprites.visible = false;
  sprites.raycast = () => {};
  sprites.onBeforeRender = (renderer) => {
    direct.value = renderer.getRenderTarget() === null ? 1 : 0;
  };
  group.add(sprites);

  const live = new Map(), // key -> aura
    list = [], // the same, to walk without an iterator
    spare = [], // shell meshes not in use
    owners = new Array(slots).fill(null);
  function shellMesh() {
    const mesh = spare.pop() || new T.SkinnedMesh(undefined, shellMaterial);
    mesh.name = 'aura-shell';
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = 6;
    mesh.raycast = () => {};
    return mesh;
  }
  function bind(aura, actor) {
    release(aura);
    aura.actor = actor;
    const bones = bodyMeshes(actor, aura.bones);
    const shell = auraShell(aura.species, detail);
    // A body whose joints are not those of the thin model (none is, today) keeps its sprites.
    if (bones.length !== shell.joints) return;
    const mesh = shellMesh();
    mesh.geometry = shell.geometry;
    mesh.skeleton = new T.Skeleton(
      bones,
      bones.map(() => identity),
    );
    mesh.boundingSphere = aura.sphere;
    mesh.onBeforeRender = aura.draw;
    aura.mesh = mesh;
    aura.anchors = shell.anchors;
    group.add(mesh);
  }
  function release(aura) {
    aura.bones.length = 0;
    aura.anchors = null;
    if (!aura.mesh) return;
    group.remove(aura.mesh);
    aura.mesh.skeleton.dispose();
    aura.mesh.skeleton = null;
    spare.push(aura.mesh);
    aura.mesh = null;
  }
  function make(key) {
    const aura = {
      key,
      actor: null,
      species: '',
      size: null,
      mesh: null,
      anchors: null,
      bones: [],
      sphere: new T.Sphere(),
      slot: -1,
      seen: false,
      want: 0, // the tier it should have
      tier: 0, // the tier it shows, between two while it changes
      gain: 1,
      strength: 0, // 0 to 1
      age: 0,
      seed: Math.random() * 40,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      vx: 0,
      vz: 0,
      placed: false,
      far: 0,
      shape: new T.Vector4(),
      gains: new T.Vector4(),
      more: new T.Vector4(),
      core: new T.Vector3(),
      mid: new T.Vector3(),
      edge: new T.Vector3(),
      ripple: 0,
      spread: 0,
      body: new T.Vector2(),
      draw: null,
    };
    // Called by the renderer just before this aura's shell is drawn.
    aura.draw = (renderer) => {
      direct.value = renderer.getRenderTarget() === null ? 1 : 0;
      shellUniforms.uShape.value.copy(aura.shape);
      shellUniforms.uGain.value.copy(aura.gains);
      shellUniforms.uMore.value.copy(aura.more);
      shellUniforms.uCore.value.copy(aura.core);
      shellUniforms.uMid.value.copy(aura.mid);
      shellUniforms.uEdge.value.copy(aura.edge);
      shellUniforms.uRipple.value.set(aura.ripple, aura.spread);
      shellUniforms.uBody.value.copy(aura.body);
      shellMaterial.uniformsNeedUpdate = true;
    };
    return aura;
  }
  const mix3 = (out, key, tier) => {
    const lo = Math.max(1, Math.min(3, Math.floor(tier))),
      hi = Math.min(3, lo + 1),
      f = Math.max(0, Math.min(1, tier - lo)),
      a = AURA_LOOK[lo][key],
      b = AURA_LOOK[hi][key];
    out.set(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f));
  };
  const mix1 = (key, tier) => {
    const lo = Math.max(1, Math.min(3, Math.floor(tier))),
      hi = Math.min(3, lo + 1);
    return lerp(AURA_LOOK[lo][key], AURA_LOOK[hi][key], Math.max(0, Math.min(1, tier - lo)));
  };
  // Where the body is, how large, and the numbers the shaders read.
  function place(aura, dt, eye) {
    const actor = aura.actor,
      size = aura.size;
    if (actor.parent) {
      actor.updateWorldMatrix(true, false);
      const m = actor.matrixWorld.elements,
        x = m[12],
        z = m[14];
      if (aura.placed && dt > 0) {
        const f = Math.min(1, dt * 8);
        aura.vx += ((x - aura.x) / dt - aura.vx) * f;
        aura.vz += ((z - aura.z) / dt - aura.vz) * f;
      }
      aura.x = x;
      aura.y = m[13];
      aura.z = z;
      aura.yaw = Math.atan2(m[8], m[10]);
      aura.placed = true;
    }
    const tall = Math.max(size.height, 0.2),
      around = Math.max(size.radius, size.front, size.back, size.side, 0.12),
      tier = aura.tier,
      flare = Math.max(0, 1 - aura.age / UP_TIME) * (aura.want ? 1 : 0),
      strength = aura.strength * aura.gain,
      width =
        Math.min(0.2, 0.022 + 0.03 * tall) *
        mix1('width', tier) *
        (low ? 1.3 : 1) * // no bloom spreads it on the thin path: the rim itself is wider
        (1 + mix1('breath', tier) * Math.sin(clock.value * mix1('pulse', tier) + aura.seed)),
      lick = mix1('lick', tier) * tall + 0.03 * mix1('width', tier),
      flame = mix1('flame', tier) * tall * 1.6 + 0.15;
    aura.sphere.center.set(aura.x, aura.y + tall * 0.5, aura.z);
    aura.sphere.radius = Math.hypot(around, tall * 0.5) + lick + flame + width + 0.3;
    aura.body.set(aura.y, 1 / tall);
    aura.far = Math.hypot(aura.x - eye.x, aura.y - eye.y, aura.z - eye.z);
    aura.shape.set(width, lick, 2.4 / Math.sqrt(Math.min(4, tall)), mix1('speed', tier));
    aura.gains.set(strength, flare * 0.8, mix1('flicker', tier), mix1('cover', tier));
    aura.more.set(
      aura.seed,
      mix1('power', tier),
      (low ? 0.0085 : 0.0055) * mix1('least', tier),
      mix1('wobble', tier),
    );
    aura.ripple = mix1('ripple', tier);
    aura.spread = mix1('spread', tier);
    mix3(aura.core, 'core', tier);
    mix3(aura.mid, 'mid', tier);
    mix3(aura.edge, 'edge', tier);
  }
  const byDistance = (a, b) => a.far - b.far;
  const stats = { auras: 0, shells: 0, sprites: 0, triangles: 0 };
  return {
    group,
    stats,
    detail,
    /** Start of a frame: nothing has been shown yet. */
    begin() {
      for (let i = 0; i < list.length; i++) list[i].seen = false;
    },
    /**
     * A SloppyMon that is not the player's, in sight this frame. `key` is what it is across
     * frames (the same while its model changes with the distance), `actor` the model that is
     * drawn now, `tier` 0 to 3. `gain` (0 to 1) dims it, where the field lets it go at a distance.
     */
    show(key, actor, tier, species, gain = 1) {
      if (!actor) return;
      let aura = live.get(key);
      if (!aura) {
        if (!(tier > 0) || !(gain > 0) || !actor.visible) return;
        aura = make(key);
        aura.species = species;
        aura.size = creatureSize(species);
        aura.tier = tier;
        live.set(key, aura);
        list.push(aura);
        bind(aura, actor);
      } else if (aura.actor !== actor) bind(aura, actor);
      aura.seen = true;
      aura.gain = gain;
      aura.visible = actor.visible;
      aura.want = actor.visible ? tier : 0;
    },
    /** End of a frame: every aura moves on, and they stand in the scene that is drawn. */
    end(scene, camera, dt = 0) {
      if (group.parent !== scene) scene?.add(group);
      clock.value += dt;
      camera.updateWorldMatrix(true, false);
      point.setFromMatrixPosition(camera.matrixWorld);
      let shown = 0;
      for (let i = list.length - 1; i >= 0; i--) {
        const aura = list[i];
        if (!aura.seen) {
          aura.want = 0;
          aura.visible = false;
        }
        const on = aura.want > 0;
        if (on) {
          // a new tier comes over it; it does not go out and light again
          aura.tier += Math.sign(aura.want - aura.tier) * Math.min(Math.abs(aura.want - aura.tier), dt / TURN_TIME);
          aura.strength = Math.min(1, aura.strength + dt / UP_TIME);
          aura.age += dt;
        } else {
          aura.strength = Math.max(0, aura.strength - dt / (aura.visible ? DOWN_TIME : GONE_TIME));
          aura.age = 0;
        }
        if (!on && aura.strength <= 0) {
          release(aura);
          if (aura.slot >= 0) owners[aura.slot] = null;
          live.delete(aura.key);
          list[i] = list[list.length - 1];
          list.pop();
          continue;
        }
        place(aura, dt, point);
        if (aura.mesh) aura.mesh.visible = aura.strength * aura.gain > 0.002;
        shown++;
      }
      // Sprites go to the nearest; one that had them keeps them unless a nearer one has none.
      list.sort(byDistance);
      for (let i = slots; i < list.length; i++)
        if (list[i].slot >= 0) {
          owners[list[i].slot] = null;
          list[i].slot = -1;
        }
      let last = -1;
      for (let i = 0; i < Math.min(slots, list.length); i++) {
        const aura = list[i];
        if (aura.slot < 0) {
          aura.slot = owners.indexOf(null);
          owners[aura.slot] = aura;
        }
        last = Math.max(last, aura.slot);
      }
      look.fill(0);
      let triangles = 0,
        shellsOn = 0;
      for (let i = 0; i < list.length; i++) {
        const aura = list[i];
        if (aura.mesh?.visible) {
          shellsOn++;
          triangles += aura.mesh.geometry.index.count / 3;
        }
        if (aura.slot < 0) continue;
        const o = aura.slot * 4,
          size = aura.size,
          wide = Math.max(size.side, size.radius * 0.6, 0.1),
          long = Math.max((size.front + size.back) * 0.5, size.radius * 0.6, 0.1);
        pos[o] = aura.x;
        pos[o + 1] = aura.y;
        pos[o + 2] = aura.z;
        pos[o + 3] = aura.yaw;
        ext[o] = wide;
        ext[o + 1] = Math.max(size.height, 0.2);
        ext[o + 2] = long;
        ext[o + 3] = aura.shape.x;
        look[o] = aura.tier;
        look[o + 1] = aura.strength * aura.gain;
        look[o + 2] = aura.gains.y;
        look[o + 3] = aura.seed;
        vel[o] = aura.vx;
        vel[o + 1] = aura.vz;
        vel[o + 3] = aura.more.z;
        // The tops of its joints as they are posed now. (A body that has left the scene keeps
        // the places it had; one whose joints are unknown has fire from above its middle.)
        const bones = aura.mesh?.skeleton.bones,
          places = aura.anchors,
          n = places?.length || 0,
          grown = size.scale;
        if (n && aura.actor.parent) aura.actor.updateWorldMatrix(false, true);
        for (let k = 0; k < AURA_ANCHORS; k++) {
          const q = (aura.slot * AURA_ANCHORS + k) * 4;
          if (n) {
            const place = places[k % n];
            point.copy(place.at).applyMatrix4(bones[place.joint].matrixWorld);
            anchor[q] = point.x;
            anchor[q + 1] = point.y;
            anchor[q + 2] = point.z;
            anchor[q + 3] = Math.max(0.03, place.radius * grown);
          } else {
            anchor[q] = aura.x;
            anchor[q + 1] = aura.y + ext[o + 1] * 0.85;
            anchor[q + 2] = aura.z;
            anchor[q + 3] = wide * 0.6;
          }
        }
      }
      quad.instanceCount = (last + 1) * table.each;
      sprites.visible = last >= 0;
      stats.auras = shown;
      stats.shells = shellsOn;
      stats.sprites = quad.instanceCount;
      stats.triangles = triangles + quad.instanceCount * 2;
    },
    /** The tier each key shows now, for a check: [key, tier, strength]. */
    shown() {
      return list.map((aura) => [aura.key, aura.want, aura.strength]);
    },
    /**
     * Links both programs at a loading boundary, for the picture they will be drawn into, so
     * that the first aura in a walk costs no pause. `species` also builds that shell.
     */
    warm(renderer, camera, scene, species = []) {
      for (const name of species) auraShell(name, detail);
      const key = renderer.getRenderTarget() ? 'hdr' : 'direct';
      if (this.warmed === key) return;
      this.warmed = key;
      const probe = new T.SkinnedMesh(warmShape(), shellMaterial),
        bone = new T.Object3D();
      probe.skeleton = new T.Skeleton([bone], [identity]);
      probe.frustumCulled = false;
      const was = sprites.visible;
      sprites.visible = true;
      const stage = new T.Group();
      stage.add(probe);
      const parent = group.parent;
      stage.add(group);
      try {
        renderer.compile(stage, camera, scene);
      } finally {
        if (parent) parent.add(group);
        else stage.remove(group);
        sprites.visible = was;
        probe.skeleton.dispose();
      }
    },
    dispose() {
      for (const aura of list) release(aura);
      list.length = 0;
      live.clear();
      group.removeFromParent();
      quad.dispose();
      sprites.material.dispose();
      shellMaterial.dispose();
    },
  };
}
let probeShape;
function warmShape() {
  if (probeShape) return probeShape;
  probeShape = new T.BufferGeometry();
  probeShape.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  probeShape.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  probeShape.setAttribute('aJoint', new T.BufferAttribute(new Uint8Array(3), 1));
  probeShape.setAttribute('aRound', new T.BufferAttribute(new Float32Array(3), 1));
  return probeShape;
}
