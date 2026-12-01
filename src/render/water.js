// The water: one level surface for the sea, the rivers and the lakes. Its depth comes from the
// survey of the land, so the shallows are clear and turquoise over the sand and the deep water
// blue; it reflects the sky more the flatter one looks across it, glitters towards the sun,
// takes the shadows of the piers and ships, and breaks into soft foam where it laps the shore.
import * as T from 'three';
import { field } from './ground.js';
import { skyGLSL, skyUniforms, setSky } from './sky.js';
import { sunShadowGLSL } from './shadows.js';

// The level the sea rests at, and how far it rises and falls as it laps the shore.
const LEVEL = 0.055,
  SWELL = 0.03;
const vertexShader = /* glsl */ `
varying vec3 vSea;
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <beginnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
	vSea = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
}`;
const fragmentShader = (grid) => /* glsl */ `
varying vec3 vSea;
uniform sampler2D heights, detail;
uniform float clock, lapping;
uniform vec3 glintAt, keyTone, levelLight;
${skyGLSL}
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${sunShadowGLSL()}
// The height of the land under a point of the sea; deep beyond the surveyed square.
float landUnder( vec2 p ) {
	vec2 uv = ( p - vec2( ${field.left.toFixed(1)}, ${field.top.toFixed(1)} ) ) / vec2( ${field.width.toFixed(1)}, ${field.depth.toFixed(1)} );
	if ( uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 ) return -3.4;
	return texture2D( heights, uv * ${((grid - 1) / grid).toFixed(6)} + ${(0.5 / grid).toFixed(6)} ).r;
}
void main() {
	vec2 p = vSea.xz;
	float t = clock;
	// The level breathes slowly, so the sea runs a little way up the beach and back.
	float swell = 0.6 * sin( t * 0.9 + p.x * 0.11 + p.y * 0.07 ) + 0.4 * sin( t * 0.53 - p.x * 0.05 + p.y * 0.13 );
	float depth = ${LEVEL.toFixed(3)} + ${SWELL.toFixed(3)} * swell * lapping - landUnder( p );
	if ( depth <= 0.0 ) discard;
	vec3 view = cameraPosition - vSea;
	float away = length( view );
	view /= away;
	// Gentle waves: a few trains of ripples from different sides, calmer with distance.
	vec2 slope = vec2( 0.0 );
	#define RIPPLE( dir, freq, speed, height ) slope += dir * ( cos( dot( dir, p ) * freq + t * speed ) * height * freq );
	RIPPLE( vec2( 0.8, 0.6 ), 0.9, 1.3, 0.034 )
	RIPPLE( vec2( -0.5, 0.866 ), 1.7, 1.7, 0.02 )
	RIPPLE( vec2( 0.2, -0.98 ), 2.9, 2.2, 0.012 )
	RIPPLE( vec2( -0.93, -0.37 ), 4.7, 2.9, 0.007 )
	vec4 drift = texture2D( detail, p * 0.045 + vec2( t * 0.012, t * 0.008 ) );
	vec4 other = texture2D( detail, p * 0.061 - vec2( t * 0.01, -t * 0.006 ) + 0.37 );
	slope += ( drift.rg + other.gr - 1.0 ) * 0.1;
	slope /= 1.0 + away * 0.02;
	vec3 n = normalize( vec3( -slope.x, 1.0, -slope.y ) );
	float lit = sunShadow();
	// The body of the water: clear over the shallows, turquoise, then deep blue. The side of a
	// ripple that faces the light is a little brighter.
	float thick = depth * ( 1.0 + 1.3 * ( 1.0 - view.y ) );
	vec3 body = mix( vec3( 0.016, 0.25, 0.56 ), vec3( 0.08, 0.74, 0.7 ), exp( -0.42 * thick ) );
	body *= levelLight * mix( 0.62, 1.0, lit ) * ( 1.0 - 1.1 * dot( slope, glintAt.xz ) );
	float cover = ( 1.0 - 0.94 * exp( -1.25 * thick ) ) * smoothstep( 0.0, 0.05, depth );
	// Soft bright lines that drift and merge, as light plays on water; clearest in the shallows.
	vec4 finer = texture2D( detail, p * 0.13 + vec2( -t * 0.02, t * 0.013 ) );
	float lines = 1.0 - smoothstep( 0.0, 0.04, abs( finer.g - other.g ) );
	body += lines * levelLight * ( 0.03 + 0.13 * exp( -0.8 * depth ) ) * lit / ( 1.0 + away * 0.03 );
	// The sky in the water: more of it the flatter the view.
	float facing = max( dot( n, view ), 0.0 );
	float mirror = 0.02 + 0.98 * pow( 1.0 - facing, 5.0 );
	vec3 up = reflect( -view, n );
	up.y = abs( up.y ) + 0.02;
	vec3 colour = mix( body, skyTint( normalize( up ) ), mirror );
	float alpha = mix( cover, 1.0, mirror );
	// Glitter towards the sun: a soft path of light, broken up by smaller ripples into points
	// that come and go.
	vec4 chop = texture2D( detail, p * 0.37 + vec2( t * 0.05, -t * 0.035 ) );
	vec3 fineN = normalize( n + vec3( chop.r - 0.5, 0.0, chop.g - 0.5 ) * 0.5 );
	float shine = pow( max( dot( fineN, normalize( view + glintAt ) ), 0.0 ), 180.0 );
	float points = smoothstep( 0.56, 0.84, texture2D( detail, p * 0.36 + chop.rg * 0.12 + vec2( t * 0.03, -t * 0.02 ) ).a );
	colour += keyTone * shine * ( 0.3 + 5.0 * points ) * lit;
	// Foam: a soft white edge at the waterline, and bands that roll in over the shallows.
	float rolling = sin( depth * 24.0 - t * 1.5 + drift.r * 5.0 );
	float foam = ( 1.0 - smoothstep( 0.0, 0.11, depth ) ) * 0.85 + smoothstep( 0.45, 0.92, rolling ) * ( 1.0 - smoothstep( 0.1, 0.7, depth ) ) * ( 0.4 + other.g );
	foam = clamp( foam, 0.0, 1.0 ) * smoothstep( 0.0, 0.03, depth );
	colour = mix( colour, vec3( 0.98, 1.0, 0.98 ) * levelLight * mix( 0.7, 1.0, lit ), foam * 0.9 );
	alpha = max( alpha, foam * 0.9 );
	gl_FragColor = vec4( colour, alpha );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`;
/** The water for a surveyed land. Returns { mesh, update(clock, look, haze, still) }. */
export function makeWater(survey) {
  const uniforms = {
    ...T.UniformsUtils.merge([T.UniformsLib.lights, T.UniformsLib.fog]),
    ...skyUniforms(),
    heights: { value: survey.heights },
    detail: { value: survey.detail },
    clock: { value: 0 },
    lapping: { value: 1 },
    glintAt: { value: new T.Vector3(0, 1, 0) },
    keyTone: { value: new T.Color(1, 1, 1) },
    levelLight: { value: new T.Color(1, 1, 1) },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: fragmentShader(survey.heights.image.width),
    lights: true,
    fog: true,
    transparent: true,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1900, 1900, 1, 1).rotateX(-Math.PI / 2), material);
  // As high as the swell reaches; the shader leaves out what is dry at the moment.
  mesh.position.set(50, LEVEL + SWELL, 40);
  mesh.receiveShadow = true;
  // Before the other see-through things (blob shadows, lamp glow, dust), which lie over it.
  mesh.renderOrder = -1;
  return {
    mesh,
    /** `look` is the light of the scene (light.js), `haze` the fog colour, `still` true for
     * reduced motion: the clock then stands and the sea does not lap. */
    update(clock, look, haze, still = false) {
      uniforms.clock.value = still ? 40 : clock;
      uniforms.lapping.value = still ? 0 : 1;
      setSky(uniforms, look, haze);
      uniforms.glintAt.value.copy(look.glowAt);
      uniforms.keyTone.value.copy(look.key);
      uniforms.levelLight.value.copy(look.level);
    },
  };
}
