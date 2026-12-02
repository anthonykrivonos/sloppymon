// What a move looks like in a fight: a forked bolt, a stream of flame, a jet and its splash,
// leaves, shards of ice, thrown rocks … and the Poké Ball, a Pokémon coming out and going down.
//
//   const fx = createEffects(stage);          stage: the Object3D the fight stands on
//   fx.play('fire', { from, to, size, duration });
//   fx.update(seconds, dt, reduced);          every frame
//   fx.busy                                   true while anything is on screen
//
// Everything a move needs is worked out once, in play(): each spark, drop and leaf is written
// into a table with the moment it appears and how it moves, and the graphics card moves it from
// there. A frame costs four draw calls at most (sprites, twice; solid pieces; the ball) and no work
// in JavaScript beyond the clock, so a move costs the same on its first frame as on its last.
import * as T from 'three';
import {
  ROCK,
  CRYSTAL,
  BALL,
  hoverAbove,
  ballRise,
  ROCK_FROM,
  ROCK_EACH,
  TAU,
  UP,
  clamp,
  ease,
  add,
  sub,
  mul,
  mid,
  len,
  unit,
  cross,
  dice,
  clear,
} from './effect-kit.js';
import { recipes, effectKinds } from './effect-recipes.js';
import { drawMove, drawCondition, MOVE_BUDGET } from '../moves/draw.js';
import { COLS, ROWS, leaseMarks, releaseMarks } from '../moves/marks.js';
import { enhancedEvents, stillEvents } from '../presentation/event-edition.js';
import { LID_TIME, EGRESS_LEAD, escapeLid } from '../presentation/ball-release.js';
import { getSurfaceQuality } from './surfaces/quality.js';
import { FOCUS_MARK_LAYER, pictureTags } from './optics.js';

export { effectKinds };

// ---- sprites: every flat thing, in one table and one draw call --------------------------------
const SPRITES = 1536,
  WIDE = 32; // numbers a sprite takes in the table
const spriteVertex = /* glsl */ `
uniform float uTime;
attribute vec4 iStart, iVel, iAcc, iSize, iSpin, iWob, iCol0, iCol1;
varying vec2 vUv;
varying vec4 vCol;
varying vec4 vInfo; // picture, its parameter, how much of it is its own light, how much it covers
varying vec2 vMore; // a number of its own for the noise; half the length of a span
mat2 turned( float a ) { float c = cos( a ), s = sin( a ); return mat2( c, s, - s, c ); }
void main() {
	float age = uTime - iStart.w, t = age / iVel.w;
	gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
	// (written so that an empty row, whose life is nothing, is never shown)
	if ( age < 0.0 || ! ( t < 1.0 ) ) return;
	float lie = floor( iSize.w / 32.0 + 0.01 ), picture = iSize.w - lie * 32.0;
	// Flight: a push that the air may slow, and a steady pull.
	float drag = iAcc.w, slow = drag > 0.0 ? exp( - drag * age ) : 1.0;
	float glide = drag > 0.0 ? ( 1.0 - slow ) / drag : age;
	vec3 pull = lie == 4.0 ? vec3( 0.0 ) : iAcc.xyz;
	vec3 p = iStart.xyz + iVel.xyz * glide + 0.5 * pull * age * age;
	vec3 vel = iVel.xyz * slow + pull * age;
	if ( iWob.x != 0.0 || iWob.y != 0.0 ) {
		// A weave to either side of the flight, or a circle round it.
		vec3 dir = normalize( iVel.xyz + vec3( 0.0, 1e-5, 0.0 ) );
		vec3 side = abs( dir.y ) > 0.95 ? vec3( 1.0, 0.0, 0.0 ) : normalize( cross( dir, vec3( 0.0, 1.0, 0.0 ) ) );
		vec3 over = cross( side, dir );
		float beat = abs( iWob.z ), ph = beat * age + iWob.w;
		float env = smoothstep( 0.0, 0.18, t ) * ( iWob.z < 0.0 ? 1.0 : smoothstep( 1.0, 0.8, t ) );
		p += ( side * iWob.x * cos( ph ) + over * iWob.y * sin( ph ) ) * env;
		vel += ( over * iWob.y * cos( ph ) - side * iWob.x * sin( ph ) ) * env * beat;
	}
	float size = mix( iSize.x, iSize.y, 1.0 - ( 1.0 - t ) * ( 1.0 - t ) );
	float seed = fract( iStart.w * 7.31 + iSpin.x * 0.618 + iStart.x * 3.7 );
	vec2 c = position.xy;
	vec4 mv;
	vUv = c;
	vMore = vec2( seed, 0.0 );
	if ( lie == 2.0 ) {
		// From one point to another, as a ribbon turned to the camera, with round ends.
		vec3 a = ( modelViewMatrix * vec4( iStart.xyz, 1.0 ) ).xyz, b = ( modelViewMatrix * vec4( iStart.xyz + iVel.xyz, 1.0 ) ).xyz;
		vec3 d = b - a;
		float len = max( length( d ), 1e-4 );
		d /= len;
		vec3 n = normalize( cross( d, ( a + b ) * 0.5 ) );
		float halfLen = len * 0.5 / size;
		mv = vec4( ( a + b ) * 0.5 + d * c.x * ( len * 0.5 + size ) + n * c.y * size, 1.0 );
		vUv = vec2( c.x * ( halfLen + 1.0 ), c.y );
		vMore.y = halfLen;
	} else if ( lie == 3.0 ) {
		vec2 r = turned( iSpin.x + iSpin.y * age ) * c * size;
		mv = modelViewMatrix * vec4( p + vec3( r.x, 0.0, r.y ), 1.0 );
	} else if ( lie == 4.0 ) {
		vec3 axis = normalize( iAcc.xyz );
		vec3 u = normalize( cross( axis, abs( axis.y ) > 0.9 ? vec3( 1.0, 0.0, 0.0 ) : vec3( 0.0, 1.0, 0.0 ) ) );
		vec2 r = turned( iSpin.x + iSpin.y * age ) * c * size;
		mv = modelViewMatrix * vec4( p + u * r.x + cross( axis, u ) * r.y, 1.0 );
	} else {
		mv = modelViewMatrix * vec4( p, 1.0 );
		if ( lie == 1.0 ) {
			// Along its flight: the head is where the thing is, the tail is where it was.
			vec3 vv = ( modelViewMatrix * vec4( vel, 0.0 ) ).xyz;
			float speed = length( vv );
			vec3 d = speed > 1e-4 ? vv / speed : vec3( 1.0, 0.0, 0.0 );
			vec3 n = cross( d, mv.xyz );
			float nl = length( n );
			n = nl > 1e-4 ? n / nl : vec3( 0.0, 1.0, 0.0 );
			float halfLen = size * ( 1.0 + iSpin.z ) + length( vv.xy ) * iSize.z * 0.5;
			mv.xyz += d * ( c.x * halfLen - ( halfLen - size * ( 1.0 + min( iSpin.z, 0.0 ) ) ) ) + n * c.y * size;
		} else {
			// A leaf turns over as it flies.
			if ( picture == 12.0 ) c.y *= cos( iSpin.z * age + seed * 6.3 );
			mv.xy += turned( iSpin.x + iSpin.y * age ) * c * size;
		}
	}
	gl_Position = projectionMatrix * mv;
	// A large sprite that faces the camera would be cut off in a line where it meets the ground.
	// So its depth is tested some way nearer the camera than it is drawn, the more the larger.
	if ( lie != 1.0 ) {
		vec4 nearer = projectionMatrix * vec4( mv.xy, min( mv.z + min( 3.0, size * 2.5 ), - 0.2 ), 1.0 );
		gl_Position.z = nearer.z / nearer.w * gl_Position.w;
	}
	float k = smoothstep( 0.12, 1.0, t );
	vCol = mix( iCol0, iCol1, k );
	// nothing pops in: the first moments of a life fade up
	vCol.a *= smoothstep( 0.0, 0.07, t );
	float cover = floor( iSpin.w / 4.0 + 0.01 );
	vInfo = vec4( picture, iSpin.z, ( iSpin.w - cover * 4.0 ) * 0.5, cover / 31.0 );
}`;

const spriteFragment = /* glsl */ `
uniform vec3 uLight;
uniform float uDirect;
uniform sampler2D uGlyph;
varying vec2 vUv;
varying vec4 vCol;
varying vec4 vInfo;
varying vec2 vMore;
float hash21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float vnoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( hash21( i ), hash21( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash21( i + vec2( 0.0, 1.0 ) ), hash21( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
void main() {
	vec2 uv = vUv;
	float r = length( uv ), picture = vInfo.x, param = vInfo.y, seed = vMore.x;
	float a = 0.0, core = 0.0;
	vec3 tint = vec3( 1.0 );
	if ( picture < 0.5 ) {
		// a soft round light
		a = max( 0.0, 1.0 - r * r );
		a *= a;
		core = a * a * param;
	} else if ( picture < 1.5 ) {
		// a puff: flame, smoke, dust, mist
		float n = vnoise( uv * 2.2 + seed * 31.0 ) * 0.65 + vnoise( uv * 4.7 - seed * 17.0 ) * 0.35;
		a = smoothstep( 1.0, 0.35, r + ( n - 0.5 ) * 0.8 );
		core = smoothstep( 0.6, 0.0, r ) * param;
		// a hot puff is deeper in colour at its ragged edge
		if ( param > 0.0 ) tint = mix( vec3( 1.0, 0.5, 0.28 ), vec3( 1.0 ), smoothstep( 0.15, 0.85, a ) );
	} else if ( picture < 2.5 ) {
		// a four-pointed sparkle
		vec2 q = abs( uv );
		a = clamp( ( 1.0 - r ) * 0.09 / ( q.x * q.y * 5.0 + 0.02 + r * 0.06 ) - 0.1, 0.0, 1.0 );
		core = smoothstep( 0.3, 0.0, r );
	} else if ( picture < 3.5 ) {
		// a ring; the parameter is how thick
		float w = max( param, 0.03 );
		a = smoothstep( w, 0.0, abs( r - ( 1.0 - w ) ) );
		core = a * a * 0.2;
	} else if ( picture < 4.5 ) {
		// the star of a hit; the parameter is how many points
		float spike = abs( fract( atan( uv.y, uv.x ) * param / 6.2832 + seed ) - 0.5 ) * 2.0;
		float edge = mix( 1.0, 0.42, spike );
		a = smoothstep( edge, edge - 0.09, r );
		core = smoothstep( edge * 0.8, edge * 0.35, r );
	} else if ( picture < 5.5 ) {
		// a drop
		a = smoothstep( 1.0, 0.8, r );
		tint = vec3( 0.72 + 0.4 * ( 1.0 - r * r ) );
		core = smoothstep( 0.45, 0.05, length( uv - vec2( - 0.3, 0.36 ) ) ) * 0.85;
	} else if ( picture < 6.5 ) {
		// a bubble
		a = smoothstep( 0.17, 0.0, abs( r - 0.8 ) ) * 0.9 + ( 1.0 - smoothstep( 0.0, 0.8, r ) ) * 0.14;
		core = smoothstep( 0.3, 0.02, length( uv - vec2( - 0.34, 0.4 ) ) );
		a = max( a, core * 0.9 );
	} else if ( picture < 7.5 ) {
		// a crescent, bowed towards +x
		a = smoothstep( 1.0, 0.9, r ) * smoothstep( 0.9, 1.0, length( uv + vec2( 0.52, 0.0 ) ) ) * smoothstep( 1.0, 0.3, abs( uv.y ) );
		core = a * 0.35;
	} else if ( picture < 8.5 ) {
		// a streak: bright at the head (+x), thin at the tail
		float w = 1.0 - abs( uv.y );
		a = w * w * smoothstep( - 1.0, 0.1, uv.x ) * smoothstep( 1.0, 0.72, uv.x );
		core = smoothstep( 0.45, 1.0, w ) * smoothstep( - 0.3, 0.8, uv.x ) * param;
	} else if ( picture < 9.5 ) {
		// a beam between two points, with round ends
		float d = length( vec2( max( abs( uv.x ) - vMore.y, 0.0 ), uv.y ) );
		a = min( 1.0, exp( - d * d * 4.5 ) * 0.55 + smoothstep( 0.36, 0.14, d ) );
		core = smoothstep( 0.3, 0.08, d ) * param;
	} else if ( picture < 10.5 ) {
		// a plus sign
		vec2 q = abs( uv );
		float d = min( max( q.x - 0.27, q.y - 0.86 ), max( q.x - 0.86, q.y - 0.27 ) );
		a = smoothstep( 0.07, - 0.03, d );
		core = smoothstep( 0.0, - 0.2, d ) * 0.4;
	} else if ( picture < 11.5 ) {
		// a tongue of flame or a wisp: round at the head (+x), drawn out behind
		float n = vnoise( uv * vec2( 2.0, 3.2 ) + seed * 23.0 );
		float d = length( uv - vec2( 0.38, 0.0 ) ) - 0.58;
		if ( uv.x < 0.38 ) d = min( d, abs( uv.y ) - 0.58 * smoothstep( - 1.0, 0.38, uv.x ) );
		a = smoothstep( 0.1, - 0.12, d + ( n - 0.5 ) * 0.3 );
		core = smoothstep( 0.0, - 0.4, d ) * param;
	} else if ( picture < 12.5 ) {
		// a leaf, or a feather: two halves, a rib and a light edge
		float d = abs( uv.y ) - 0.46 * ( 1.0 - uv.x * uv.x );
		a = smoothstep( 0.05, - 0.03, d );
		tint = vec3( uv.y > 0.0 ? 1.14 : 0.8 ) + smoothstep( 0.08, 0.0, abs( uv.y ) ) * 0.4 + smoothstep( - 0.14, 0.0, d ) * 0.35;
	} else {
		// Original move drawings share this branch and atlas, including the focus-mark pass.
		vec2 grid = vec2(${COLS}.0, ${ROWS}.0);
		vec2 cell = vec2(mod(param, grid.x), grid.y - 1.0 - floor(param / grid.x));
		vec4 ink = texture2D(uGlyph, (cell + uv * .5 + .5) / grid);
		a = ink.a; tint = vec3(.08 + 1.08 * ink.r); core = .78 * ink.g;
	}
	float alpha = clamp( vCol.a * a, 0.0, 1.0 );
	if ( alpha < 0.004 ) discard;
	#ifdef MARK
	// The second time round nothing is drawn: alpha is raised by 4 wherever a sprite with a
	// shape, or one that covers, is plain to see. The finishing pass keeps such a pixel sharp
	// when it softens the distance behind a fight (see src/finish.js).
	if ( alpha < 0.3 || ( picture < 1.5 && vInfo.w < 0.5 ) ) discard;
	gl_FragColor = vec4( 0.0, 0.0, 0.0, 4.0 );
	return;
	#endif
	vec3 rgb = vCol.rgb * tint;
	// the heart of a light burns white
	rgb = mix( rgb, vec3( max( rgb.r, max( rgb.g, rgb.b ) ) * 1.15 + 0.04 ), clamp( core, 0.0, 1.0 ) );
	float own = vInfo.z, cover = vInfo.w;
	// What is not light of its own is lit by the scene. Drawn straight to the screen (slow
	// devices), light is added after the film curve and would come out far too strong.
	rgb *= mix( uLight, vec3( mix( 1.0, 0.3, uDirect * ( 1.0 - cover ) ) ), own );
	gl_FragColor = vec4( rgb, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	// Light is added to the picture, paint is laid over it: one blend does both.
	gl_FragColor = vec4( gl_FragColor.rgb * alpha, alpha * cover );
}`;

// ---- solid pieces: rocks, clods and crystals, lit by the scene and casting shadows ------------
const PIECES = 96,
  DEEP = 24;
const pieceHead = /* glsl */ `
uniform float uTime;
attribute vec4 jStart, jVel, jAcc, jScale, jAxis, jTint;
attribute float form;
varying vec4 vTint;
vec3 piecePlace;
mat3 pieceTurn;
vec3 pieceScale;
mat3 about( vec3 n, float a ) {
	float s = sin( a ), c = cos( a ), o = 1.0 - c;
	return mat3( o * n.x * n.x + c, o * n.x * n.y + n.z * s, o * n.z * n.x - n.y * s, o * n.x * n.y - n.z * s, o * n.y * n.y + c, o * n.y * n.z + n.x * s, o * n.z * n.x + n.y * s, o * n.y * n.z - n.x * s, o * n.z * n.z + c );
}
void pieceSetup() {
	float age = uTime - jStart.w, t = age / jVel.w;
	float pointed = floor( jScale.w / 32.0 + 0.01 ), shape = jScale.w - pointed * 32.0;
	bool live = age >= 0.0 && t < 1.0 && abs( shape - form ) < 0.5;
	float drag = jAcc.w, slow = drag > 0.0 ? exp( - drag * age ) : 1.0;
	float glide = drag > 0.0 ? ( 1.0 - slow ) / drag : age;
	piecePlace = live ? jStart.xyz + jVel.xyz * glide + 0.5 * jAcc.xyz * age * age : vec3( 0.0, - 1e4, 0.0 );
	// it grows out of nothing and shrinks away at the end
	pieceScale = live ? jScale.xyz * smoothstep( 0.0, 0.08, t ) * smoothstep( 1.0, 0.86, t ) : vec3( 0.0 );
	// One that spins starts at any angle. One that does not is turned by the length of its axis.
	float angle = jAxis.w != 0.0 ? jAxis.w * age + fract( jStart.w * 3.1 + jStart.x * 7.7 ) * 6.3 : length( jAxis.xyz );
	if ( pointed > 0.5 ) {
		// its long side (x) points the way it flies
		vec3 x = normalize( jVel.xyz * slow + jAcc.xyz * age + vec3( 1e-5, 0.0, 0.0 ) );
		vec3 y = normalize( cross( abs( x.y ) > 0.95 ? vec3( 1.0, 0.0, 0.0 ) : vec3( 0.0, 1.0, 0.0 ), x ) );
		pieceTurn = mat3( x, y, cross( x, y ) ) * about( vec3( 1.0, 0.0, 0.0 ), angle );
	} else pieceTurn = about( normalize( jAxis.xyz ), angle );
	vTint = jTint;
}`;
function pieceShader(shader, uniforms, lit) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = pieceHead + '\n' + shader.vertexShader;
  if (lit)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `pieceSetup();
 #include <beginnormal_vertex>
 objectNormal = pieceTurn * ( objectNormal / max( pieceScale, vec3( 1e-5 ) ) );`,
    );
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `${lit ? '' : 'pieceSetup();'}
 vec3 transformed = piecePlace + pieceTurn * ( position * pieceScale );`,
  );
  if (!lit) return;
  shader.uniforms.pictureTags = pictureTags;
  shader.fragmentShader = (
    'varying vec4 vTint;uniform float pictureTags;\n' + shader.fragmentShader
  )
    .replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.rgb *= vTint.rgb;',
    )
    .replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += vTint.rgb * vTint.a;',
    )
    // The finishing pass leaves out what writes alpha 0: no soft shade round a flying stone.
    .replace(
      '#include <dithering_fragment>',
      '#include <dithering_fragment>\n gl_FragColor.a = 1.0-pictureTags;',
    );
}
// One geometry holds every form; a piece shows the one it is and folds the others away.
function pieceForms() {
  const position = [],
    normal = [],
    form = [],
    add = (geometry, id) => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      g.computeVertexNormals();
      position.push(...g.attributes.position.array);
      normal.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) form.push(id);
    };
  // A rock: a lump with no two sides alike.
  const lump = new T.IcosahedronGeometry(1, 0),
    at = lump.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i),
      y = at.getY(i),
      z = at.getZ(i),
      k = 0.8 + 0.34 * Math.sin(x * 5.1 + y * 3.3 + z * 4.7) ** 2;
    at.setXYZ(i, x * k, y * k * 0.84, z * k);
  }
  add(lump, ROCK);
  // A crystal: six sides, pointed at both ends, long in x.
  const crystal = new T.LatheGeometry(
    [
      new T.Vector2(0, -1),
      new T.Vector2(0.3, -0.42),
      new T.Vector2(0.24, 0.5),
      new T.Vector2(0, 1),
    ],
    6,
  ).rotateZ(-Math.PI / 2);
  add(crystal, CRYSTAL);
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  g.setAttribute('form', new T.Float32BufferAttribute(form, 1));
  return g;
}

// ---- the Poké Ball ----------------------------------------------------------------------------
function ballMesh(uniforms) {
  const position = [],
    normal = [],
    color = [],
    lid = [],
    index = [],
    tint = new T.Color(),
    add = (g, hex, isLid, matrix) => {
      if (matrix) g.applyMatrix4(matrix);
      const base = position.length / 3;
      tint.set(hex);
      position.push(...g.attributes.position.array);
      normal.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) {
        color.push(tint.r, tint.g, tint.b);
        lid.push(isLid ? 1 : 0);
      }
      for (const i of g.index.array) index.push(base + i);
    },
    gap = 0.085,
    turnToFront = new T.Matrix4().makeRotationX(Math.PI / 2);
  add(new T.SphereGeometry(1, 28, 9, 0, Math.PI * 2, 0, Math.PI / 2 - gap), '#e2332f', true);
  add(
    new T.SphereGeometry(1, 28, 9, 0, Math.PI * 2, Math.PI / 2 + gap, Math.PI / 2 - gap),
    '#f6f3ea',
  );
  // the band, and the dark inside that shows when the ball is open
  add(new T.CylinderGeometry(0.985, 0.985, Math.sin(gap) * 2, 28, 1, true), '#22262d', false);
  const rim = Math.sin(gap);
  add(new T.CircleGeometry(0.985, 28).rotateX(-Math.PI / 2).translate(0, rim, 0), '#22262d', false);
  add(new T.CircleGeometry(0.985, 28).rotateX(Math.PI / 2).translate(0, rim, 0), '#3a2326', true);
  // the button, on the front (+z)
  add(
    new T.CylinderGeometry(0.3, 0.3, 0.1, 20),
    '#22262d',
    false,
    turnToFront.clone().setPosition(0, 0, 0.955),
  );
  add(
    new T.CylinderGeometry(0.17, 0.17, 0.1, 20),
    '#fbfaf4',
    false,
    turnToFront.clone().setPosition(0, 0, 1.0),
  );
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setAttribute('lid', new T.Float32BufferAttribute(lid, 1));
  g.setIndex(index);
  const hinge = (shader, withNormal) => {
    shader.uniforms.uOpen = uniforms.uOpen;
    shader.vertexShader = (
      'uniform float uOpen;\nattribute float lid;\n' + shader.vertexShader
    ).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 if ( lid > 0.5 ) { float c = cos( uOpen ), s = sin( uOpen ); transformed.yz = mat2( c, - s, s, c ) * ( transformed.yz - vec2( 0.0, - 1.0 ) ) + vec2( 0.0, - 1.0 ); }`,
    );
    if (withNormal)
      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
 if ( lid > 0.5 ) { float c = cos( uOpen ), s = sin( uOpen ); objectNormal.yz = mat2( c, - s, s, c ) * objectNormal.yz; }`,
      );
  };
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0,
  });
  material.onBeforeCompile = (shader) => hinge(shader, true);
  material.customProgramCacheKey = () => 'kanto-ball';
  const mesh = new T.Mesh(g, material);
  mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  mesh.customDepthMaterial.onBeforeCompile = (shader) => hinge(shader, false);
  mesh.customDepthMaterial.customProgramCacheKey = () => 'kanto-ball-depth';
  mesh.castShadow = true;
  mesh.visible = false;
  mesh.scale.setScalar(BALL);
  return mesh;
}

/**
 * The effects of a fight. `parent` is the Object3D of the battle stage: positions are in its
 * space, in metres, y up. Returns { play, update, busy, shake, dispose }.
 */
export function createEffects(parent) {
  let wantsMarks = false,
    movingScore = false;
  const namedSprites = [],
    namedPieces = [];
  const uniforms = {
    uTime: { value: 0 },
    uGlyph: { value: null },
    uLight: { value: new T.Color(1, 1, 1) },
    uDirect: { value: 0 },
    uOpen: { value: 0 },
  };
  // sprites
  const table = new Float32Array(SPRITES * WIDE),
    rows = new T.InstancedInterleavedBuffer(table, WIDE);
  rows.setUsage(T.DynamicDrawUsage);
  const quad = new T.InstancedBufferGeometry();
  quad.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  ['iStart', 'iVel', 'iAcc', 'iSize', 'iSpin', 'iWob', 'iCol0', 'iCol1'].forEach((name, i) =>
    quad.setAttribute(name, new T.InterleavedBufferAttribute(rows, 4, i * 4)),
  );
  quad.instanceCount = 0;
  const sprites = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: spriteVertex,
      fragmentShader: spriteFragment,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      // colour: light is added, paint covers; the alpha of the picture is left as it is, for
      // the finishing pass reads it
      blending: T.CustomBlending,
      blendEquation: T.AddEquation,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
    }),
  );
  sprites.material.forceSinglePass = true; // one plane, never a front/back volume
  sprites.frustumCulled = false;
  sprites.renderOrder = 30;
  sprites.visible = false;
  sprites.onBeforeRender = (renderer) => {
    if (wantsMarks && !uniforms.uGlyph.value) uniforms.uGlyph.value = leaseMarks();
    uniforms.uDirect.value = renderer.getRenderTarget() === null ? 1 : 0;
  };
  // The same sprites once more, to mark where they are (see MARK in the shader).
  const marks = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      defines: { MARK: 1 },
      uniforms,
      vertexShader: spriteVertex,
      fragmentShader: spriteFragment,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.CustomBlending,
      blendEquation: T.AddEquation,
      blendSrc: T.ZeroFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.OneFactor,
      blendDstAlpha: T.OneFactor,
    }),
  );
  marks.onBeforeRender = sprites.onBeforeRender;
  marks.layers.set(FOCUS_MARK_LAYER);
  marks.material.forceSinglePass = true;
  marks.frustumCulled = false;
  marks.renderOrder = 31;
  marks.visible = false;
  // solid pieces
  const heap = new Float32Array(PIECES * DEEP),
    stack = new T.InstancedInterleavedBuffer(heap, DEEP);
  stack.setUsage(T.DynamicDrawUsage);
  const forms = pieceForms();
  ['jStart', 'jVel', 'jAcc', 'jScale', 'jAxis', 'jTint'].forEach((name, i) =>
    forms.setAttribute(name, new T.InterleavedBufferAttribute(stack, 4, i * 4)),
  );
  forms.instanceCount = 0;
  const stone = new T.MeshLambertMaterial({ color: '#ffffff' });
  stone.onBeforeCompile = (shader) => pieceShader(shader, uniforms, true);
  stone.customProgramCacheKey = () => 'kanto-pieces';
  const pieces = new T.Mesh(forms, stone);
  pieces.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  pieces.customDepthMaterial.onBeforeCompile = (shader) => pieceShader(shader, uniforms, false);
  pieces.customDepthMaterial.customProgramCacheKey = () => 'kanto-pieces-depth';
  pieces.frustumCulled = false;
  pieces.castShadow = true;
  pieces.visible = false;
  const pokeball = ballMesh(uniforms);
  parent.add(sprites, marks, pieces, pokeball);

  let clock = 0, // seconds since the first frame; see rest()
    until = 0, // when the last sprite or piece will have gone
    piecesUntil = 0, // when the last piece will have gone
    calm = false, // reduced motion, as update() last heard it
    next = 0,
    nextPiece = 0,
    plays = 0,
    act = null; // what the ball is doing
  const releaseRows = []; // at most seven optional sprite slots for the current capture
  const jolts = []; // [moment, strength] of each hit, for the shake
  let dirty0 = Infinity,
    dirty1 = -1,
    pdirty0 = Infinity,
    pdirty1 = -1;
  // Writes one sprite into the table. Times are in seconds from now.
  function sprite(o) {
    const k = next * WIDE,
      c0 = o.c0,
      c1 = o.c1 || clear(c0),
      size = o.size ?? 0.1,
      birth = clock + (o.t || 0),
      life = o.life ?? 0.3;
    table[k] = o.at[0];
    table[k + 1] = o.at[1];
    table[k + 2] = o.at[2];
    table[k + 3] = birth;
    table[k + 4] = o.v ? o.v[0] : 0;
    table[k + 5] = o.v ? o.v[1] : 0;
    table[k + 6] = o.v ? o.v[2] : 0;
    table[k + 7] = life;
    table[k + 8] = o.a ? o.a[0] : 0;
    table[k + 9] = o.a ? o.a[1] : 0;
    table[k + 10] = o.a ? o.a[2] : 0;
    table[k + 11] = o.drag || 0;
    table[k + 12] = size;
    table[k + 13] = o.grow ?? size;
    table[k + 14] = o.stretch || 0;
    table[k + 15] = (o.shape || 0) + 32 * (o.lie || 0);
    table[k + 16] = o.angle || 0;
    table[k + 17] = o.spin || 0;
    table[k + 18] = o.param || 0;
    // own: how much of its colour is its own light (the rest is lit by the scene);
    // cover: how much it hides what is behind it (0 is pure light, added to the picture)
    table[k + 19] = Math.round(clamp(o.cover ?? 0) * 31) * 4 + clamp(o.own ?? 1) * 2;
    table[k + 20] = o.wob ? o.wob[0] : 0;
    table[k + 21] = o.wob ? o.wob[1] : 0;
    table[k + 22] = o.wob ? o.wob[2] : 0;
    table[k + 23] = o.wob ? o.wob[3] || 0 : 0;
    table[k + 24] = c0[0];
    table[k + 25] = c0[1];
    table[k + 26] = c0[2];
    table[k + 27] = c0[3];
    table[k + 28] = c1[0];
    table[k + 29] = c1[1];
    table[k + 30] = c1[2];
    table[k + 31] = c1[3];
    dirty0 = Math.min(dirty0, next);
    dirty1 = Math.max(dirty1, next);
    quad.instanceCount = Math.max(quad.instanceCount, next + 1);
    next = (next + 1) % SPRITES;
    until = Math.max(until, birth + life);
  }
  // Writes one solid piece. scale is [long, high, deep] or one number.
  function piece(o) {
    const k = nextPiece * DEEP,
      s = typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale,
      birth = clock + (o.t || 0),
      life = o.life ?? 0.4,
      axis = o.axis || [0.3, 0.8, 0.5],
      tint = o.tint;
    heap[k] = o.at[0];
    heap[k + 1] = o.at[1];
    heap[k + 2] = o.at[2];
    heap[k + 3] = birth;
    heap[k + 4] = o.v ? o.v[0] : 0;
    heap[k + 5] = o.v ? o.v[1] : 0;
    heap[k + 6] = o.v ? o.v[2] : 0;
    heap[k + 7] = life;
    heap[k + 8] = o.a ? o.a[0] : 0;
    heap[k + 9] = o.a ? o.a[1] : 0;
    heap[k + 10] = o.a ? o.a[2] : 0;
    heap[k + 11] = o.drag || 0;
    heap[k + 12] = s[0];
    heap[k + 13] = s[1];
    heap[k + 14] = s[2];
    heap[k + 15] = (o.form || 0) + 32 * (o.pointed ? 1 : 0);
    heap[k + 16] = axis[0];
    heap[k + 17] = axis[1];
    heap[k + 18] = axis[2];
    heap[k + 19] = o.spin ?? 6;
    heap[k + 20] = tint[0];
    heap[k + 21] = tint[1];
    heap[k + 22] = tint[2];
    heap[k + 23] = o.own || 0;
    pdirty0 = Math.min(pdirty0, nextPiece);
    pdirty1 = Math.max(pdirty1, nextPiece);
    forms.instanceCount = Math.max(forms.instanceCount, nextPiece + 1);
    nextPiece = (nextPiece + 1) % PIECES;
    until = Math.max(until, birth + life);
    piecesUntil = Math.max(piecesUntil, birth + life);
  }
  // Tells the graphics card which rows of a table have changed.
  function send(buffer, first, last, total, wide) {
    if (last < 0) return;
    // a play may have run round the end of the table: then send it whole
    if (last - first + 1 >= total - 1) buffer.addUpdateRange(0, total * wide);
    else buffer.addUpdateRange(first * wide, (last - first + 1) * wide);
    buffer.needsUpdate = true;
  }

  // Discard just the old score on interruption (switch, a new beat or motion preference).
  function clearMove() {
    for (const [ids, data, wide, buffer] of [
      [namedSprites, table, WIDE, rows],
      [namedPieces, heap, DEEP, stack],
    ]) {
      if (!ids.length) continue;
      let lo = Infinity,
        hi = -1;
      for (const i of ids) {
        data[i * wide + 7] = 0;
        lo = Math.min(lo, i);
        hi = Math.max(hi, i);
      }
      buffer.addUpdateRange(lo * wide, (hi - lo + 1) * wide);
      buffer.needsUpdate = true;
      ids.length = 0;
    }
    movingScore = false;
  }
  /**
   * Starts an effect. Returns the visual delay (seconds) from an escaping lid's first movement
   * to the body's appearance; zero for every other play. Never delays a rule or combat beat.
   * o: { from, to, size, duration }.
   *   from, to   Vector3: the middle of the user's body and of the target's
   *   size       the target's height in metres (0.5 to 2.8)
   *   duration   how long the game shows it, in seconds (0.39 for a move)
   * Optional: fromSize, the user's height (taken as the target's when left out); ground, the
   * height of the ground under the target (else 0.55 × size below its middle). For 'catch':
   * shakes, how many times the ball rocks (0 to 3, else 3), and held: false when the Pokémon
   * breaks out after them, so the ball bursts open instead of clicking shut.
   */
  function play(kind, o = {}) {
    if (kind === 'catch') releaseRows.length = 0;
    const named = kind === 'move-score' || kind === 'move-condition',
      recipe = recipes[kind],
      D = Math.max(0.12, o.duration ?? 0.39),
      size = clamp(o.size ?? 1, 0.3, 3.2),
      B = o.to ? [o.to.x, o.to.y, o.to.z] : [0, 0.5, 0],
      A = o.from ? [o.from.x, o.from.y, o.from.z] : add(B, [-3, 0, 0]),
      gap = sub(B, A),
      dist = len(gap) || 1,
      f = mul(gap, 1 / dist),
      flat = Math.hypot(f[0], f[2]),
      s = flat > 0.05 ? unit(cross(f, UP)) : [1, 0, 0],
      rnd = dice(++plays * 7919 + effectKinds.indexOf(kind) * 131 + 17),
      R = (a, b) => a + (b - a) * rnd(),
      within = () => {
        // a point in a ball of radius 1, even all through
        for (;;) {
          const p = [R(-1, 1), R(-1, 1), R(-1, 1)];
          if (len(p) <= 1) return p;
        }
      },
      e = {
        A,
        B,
        D,
        f,
        s,
        u: cross(s, f),
        dist,
        size,
        fromSize: clamp(o.fromSize ?? size, 0.3, 3.2),
        // the moment the move lands, and how large a thing it is on this target
        hit: 0.5 * D,
        k: 0.75 + 0.25 * Math.min(size, 2.2),
        Rb: 0.3 + 0.22 * Math.min(size, 2.2),
        floor: o.ground ?? B[1] - 0.55 * size,
        shakes: Math.round(clamp(o.shakes ?? 3, 0, 3)),
        held: o.held !== false,
        enhanced: kind === 'catch' && o.held === false && enhancedEvents(),
        low: o.low ?? getSurfaceQuality().low,
        still: kind === 'catch' && (o.skipDetail || stillEvents(calm || getSurfaceQuality().reducedMotion)),
        calm: o.reduced ?? calm,
        rnd,
        R,
        near: (c, r) => add(c, within(), r),
        // any way out from a point; with `lift`, more up than down
        out: (lift = 0) => {
          const d = unit(within());
          d[1] = Math.abs(d[1]) * lift + d[1] * (1 - lift);
          return unit(d);
        },
        // fewer of everything under reduced motion
        n: (count) => Math.max(1, Math.round(count * (calm ? 0.5 : 1))),
        sprite,
        releaseSprite: (o) => {
          releaseRows.push(next);
          sprite(o);
        },
        piece,
        jolt: (t, strength) => jolts.push([clock + t, strength]),
        // a flight from p to q in T seconds that rises h above the straight line on the way
        throwTo: (p, q, T, h = 0) => ({
          v: add(mul(sub(q, p), 1 / T), UP, (4 * h) / T),
          a: [0, (-8 * h) / (T * T), 0],
        }),
        // a flight from p to q in T seconds that bends through a point `bend` off the middle
        bendTo: (p, q, T, bend) => {
          const c = add(mid(p, q, 0.5), bend);
          return {
            v: mul(sub(c, p), 2 / T),
            a: mul(add(add(p, q), c, -2), 2 / (T * T)),
          };
        },
      };
    e.floorFrom = o.fromGround ?? A[1] - 0.55 * e.fromSize;
    if (kind === 'ball' || kind === 'catch') {
      act = {
        kind,
        t0: clock,
        D,
        A,
        B,
        floor: e.floor,
        size,
        calm,
        shakes: e.shakes,
        held: e.held,
        drawRelease: e.enhanced && !e.still,
      };
      pokeball.visible = true;
    }
    if (named) {
      clearMove();
      wantsMarks = true;
      movingScore = !e.calm;
      const offset = o.offset || 0,
        cap = e.calm ? MOVE_BUDGET.reduced : o.low ? MOVE_BUDGET.low : MOVE_BUDGET.normal;
      e.sprite = (row) => {
        if (namedSprites.length < cap) {
          namedSprites.push(next);
          sprite({ ...row, t: (row.t || 0) + offset });
        }
      };
      e.piece = (row) => {
        if (!e.calm && namedPieces.length < MOVE_BUDGET.solids) {
          namedPieces.push(nextPiece);
          piece({ ...row, t: (row.t || 0) + offset });
        }
      };
      if (kind === 'move-condition') drawCondition(e, o.beat);
      else drawMove(e, o.beat, !!o.low);
    } else if (recipe) recipe(e);
    else return;
    send(rows, dirty0, dirty1, SPRITES, WIDE);
    send(stack, pdirty0, pdirty1, PIECES, DEEP);
    dirty0 = pdirty0 = Infinity;
    dirty1 = pdirty1 = -1;
    sprites.visible = marks.visible = clock < until;
    pieces.visible = clock < piecesUntil;
    return e.enhanced && !e.still ? EGRESS_LEAD : 0;
  }

  // The Poké Ball is the one thing moved by hand, frame by frame.
  function moveBall() {
    const a = act,
      t = clock - a.t0,
      D = a.D,
      p = pokeball.position,
      rot = pokeball.rotation;
    if (a.kind === 'ball') {
      // thrown: an arc from the hand to the target, turning over and over
      const u = clamp(t / D);
      p.set(...mid(a.A, a.B, u));
      p.y += 4 * u * (1 - u) * ballRise(len(sub(a.B, a.A)));
      rot.set(-u * 15, 0, 0);
      uniforms.uOpen.value = 0;
      if (t > D + 0.1) act = null;
      return;
    }
    // caught: it springs up off the target and opens, shuts, falls, bounces, rocks, lies still
    const u = t / D,
      rest = a.floor + BALL,
      hover = a.B[1] + hoverAbove(a.size);
    let y = hover,
      roll = 0,
      open = 0;
    if (u < 0.2) {
      y = a.B[1] + (hover - a.B[1]) * (1 - (1 - clamp(u / 0.06)) ** 2);
      open = clamp(u / 0.05) * (1 - ease(clamp((u - 0.15) / 0.05)));
    } else if (u < 0.4) y = hover + (rest - hover) * ((u - 0.2) / 0.2) ** 2;
    else if (u < 0.52) y = rest + 0.28 * Math.sin(((u - 0.4) / 0.12) * Math.PI);
    else if (u < 0.6) y = rest + 0.08 * Math.sin(((u - 0.52) / 0.08) * Math.PI);
    else {
      y = rest;
      // three rocks, each a lean to one side and back, with a breath between
      const r = (u - ROCK_FROM) / ROCK_EACH;
      if (r >= 0 && r < a.shakes && r % 1 < 0.78)
        roll =
          Math.sin(((r % 1) / 0.78) * TAU) * (a.calm ? 0.2 : 0.46) * (1 - 0.12 * Math.floor(r));
    }
    p.set(a.B[0] + roll * BALL, y, a.B[2]);
    rot.set(0, 0, -roll);
    uniforms.uOpen.value = open * 1.15;
    // It lies shut a moment longer; or, when the Pokémon breaks out, it is gone in the burst.
    const afterRelease = t - D * (ROCK_FROM + ROCK_EACH * a.shakes);
    if (a.drawRelease && afterRelease >= 0) {
      uniforms.uOpen.value = escapeLid(afterRelease);
      // The empty shell tips clear of the emerging feet, not the camera.
      const slip = ease(clamp((afterRelease - 0.055) / 0.17));
      p.x += 1.8 * BALL * slip;
      p.z += 0.65 * BALL * slip;
      rot.z -= 0.28 * slip;
    }
    if (a.held ? t > D + 0.3 : afterRelease > (a.drawRelease ? LID_TIME : 0)) act = null;
  }

  // Empties the tables and starts the clock again. What is in the tables was timed by the old
  // clock, so none of it may stay: it would come to life a second time.
  function rest() {
    clock = until = piecesUntil = next = nextPiece = 0;
    quad.instanceCount = forms.instanceCount = namedSprites.length = namedPieces.length = 0;
    movingScore = false;
    uniforms.uTime.value = 0;
    table.fill(0);
    releaseRows.length = 0;
    heap.fill(0);
    rows.clearUpdateRanges();
    stack.clearUpdateRanges();
    rows.needsUpdate = stack.needsUpdate = true;
    act = null;
    jolts.length = 0;
    sprites.visible = marks.visible = pieces.visible = pokeball.visible = false;
  }
  /** Call every frame with the time that has passed. Under `reduced` there are no flashes and
   * nothing shakes. (`seconds` is not used: the effects count time themselves from `dt`, so
   * that they stand still while the game does.) */
  function update(seconds, dt = 0, reduced = false, scoreDelta = null) {
    if (reduced && movingScore) clearMove();
    calm = !!reduced;
    clock += scoreDelta === null ? Math.min(Math.max(dt, 0), 0.1) : Math.max(0, scoreDelta);
    uniforms.uTime.value = clock;
    if (act) moveBall();
    pokeball.visible = !!act;
    const live = clock < until;
    sprites.visible = marks.visible = live;
    pieces.visible = clock < piecesUntil;
    if (!live && !act) {
      jolts.length = namedSprites.length = namedPieces.length = 0;
      next = nextPiece = quad.instanceCount = forms.instanceCount = 0;
      movingScore = false;
      // Small numbers keep their fractions: after ten minutes of fights the clock starts again.
      if (clock > 600) rest();
    }
    if (live || act) {
      // lit by the scene the stage stands in
      let root = parent;
      while (root.parent) root = root.parent;
      const level = root.userData?.look?.level;
      if (level) uniforms.uLight.value.copy(level);
      else uniforms.uLight.value.setScalar(1);
    }
  }

  const api = {
    play,
    update,
    clearMove,
    skipRelease() {
      if (act?.drawRelease) {
        act.drawRelease = false;
        moveBall();
        pokeball.visible = !!act;
      }
      for (const row of releaseRows) {
        const life = row * WIDE + 7;
        table[life] = 0;
        rows.addUpdateRange(life, 1);
      }
      if (releaseRows.length) rows.needsUpdate = true;
      releaseRows.length = 0;
    },
    get busy() {
      return clock < until || !!act;
    },
    /** How hard the last hits still shake the picture, 0 to 1: the camera may add it. */
    get shake() {
      if (calm) return 0;
      let s = 0;
      for (const [t, k] of jolts) if (clock >= t) s += k * Math.max(0, 1 - (clock - t) / 0.22);
      return Math.min(1, s);
    },
    /** Takes everything off the screen at once, as when a fight is left. */
    clear: rest,
    dispose() {
      if (uniforms.uGlyph.value) {
        releaseMarks();
        uniforms.uGlyph.value = null;
      }
      parent.remove(sprites, marks, pieces, pokeball);
      marks.material.dispose();
      for (const m of [sprites, pieces, pokeball]) {
        m.geometry.dispose();
        m.material.dispose();
        m.customDepthMaterial?.dispose();
      }
    },
  };
  return api;
}
