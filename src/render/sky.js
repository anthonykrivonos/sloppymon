// The sky as light: its colour in any direction. The dome shows it with the sun, clouds, the
// moon and the stars; the water reflects it.
import * as T from 'three';

/** GLSL: `vec3 skyTint(vec3 direction)`, the sky without sun disc, clouds or stars: the haze of
 * the horizon rising to the colour overhead, and the glow around the sun or the moon.
 * `skyAbove` is the same without the haze, and `skyHazed` how much haze lies over a direction. */
export const skyGLSL = /* glsl */ `
uniform vec3 skyZenith, skyHaze, skyGlow, skyLamp;
float skyHazed( vec3 d ) {
	return exp( -3.4 * max( d.y, 0.0 ) );
}
vec3 skyAbove( vec3 d ) {
	float near = max( dot( d, skyLamp ), 0.0 );
	return skyZenith + skyGlow * ( 0.2 * pow( near, 6.0 ) + 0.5 * pow( near, 40.0 ) );
}
vec3 skyTint( vec3 d ) {
	float near = max( dot( d, skyLamp ), 0.0 );
	return mix( skyZenith, skyHaze, skyHazed( d ) ) + skyGlow * ( 0.2 * pow( near, 6.0 ) + 0.5 * pow( near, 40.0 ) );
}`;
/** The uniforms `skyGLSL` needs. */
export const skyUniforms = () => ({
  skyZenith: { value: new T.Color() },
  skyHaze: { value: new T.Color() },
  skyGlow: { value: new T.Color() },
  skyLamp: { value: new T.Vector3(0, 1, 0) },
});
/** Sets them from a scene's light (`look` of light.js) and the colour of its haze. */
export function setSky(uniforms, look, haze) {
  uniforms.skyZenith.value.copy(look.zenith);
  uniforms.skyHaze.value.copy(haze);
  uniforms.skyGlow.value.copy(look.glow);
  uniforms.skyLamp.value.copy(look.glowAt);
}
const noiseGLSL = /* glsl */ `
float hash2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float hash3( vec3 p ) { p = fract( p * 0.1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float soft( vec2 p ) { vec2 k = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( hash2( k ), hash2( k + vec2( 1, 0 ) ), f.x ), mix( hash2( k + vec2( 0, 1 ) ), hash2( k + vec2( 1, 1 ) ), f.x ), f.y ); }
float billow( vec2 p ) { return soft( p ) * 0.55 + soft( p * 2.06 + 6.2 ) * 0.27 + soft( p * 4.17 + 13.0 ) * 0.13 + soft( p * 8.31 ) * 0.05; }`;
const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
	vDir = position;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
	gl_Position.z = gl_Position.w;
}`;
const fragmentShader = /* glsl */ `
varying vec3 vDir;
uniform float clock, twinkle, dark;
uniform vec3 sunAt, moonAt, sunDisc, cloudLight, fogColor;
${skyGLSL}
${noiseGLSL}
void main() {
	vec3 d = normalize( vDir );
	vec3 c = skyAbove( d );
	// Stars: one in a few cells of a grid on the sphere, small round points; some twinkle.
	if ( dark > 0.01 ) {
		vec3 q = d * 85.0, cell = floor( q );
		float pick = hash3( cell );
		if ( pick > 0.94 ) {
			vec3 at = vec3( hash3( cell + 7.1 ), hash3( cell + 13.7 ), hash3( cell + 29.3 ) ) * 0.6 + 0.2;
			float size = 0.045 + 0.07 * hash3( cell + 3.3 ), glint = 1.0 - smoothstep( 0.0, size, length( q - cell - at ) );
			float beat = 0.75 + 0.25 * sin( clock * ( 1.5 + 4.0 * pick ) + pick * 90.0 ) * twinkle;
			c += mix( vec3( 0.75, 0.85, 1.0 ), vec3( 1.0, 0.92, 0.78 ), hash3( cell + 5.9 ) ) * glint * beat * dark * ( 0.6 + 2.6 * ( pick - 0.94 ) / 0.06 );
		}
		// The moon: a pale disc with a few grey seas, a little brighter towards its lit side.
		float m = dot( d, moonAt );
		if ( m > 0.999 ) {
			vec3 side = normalize( cross( moonAt, vec3( 0.0, 1.0, 0.0 ) ) ), top = cross( side, moonAt );
			vec2 face = vec2( dot( d, side ), dot( d, top ) ) / 0.0447;
			float seas = smoothstep( 0.42, 0.66, billow( face * 1.7 + 3.0 ) );
			vec3 moon = vec3( 0.86, 0.92, 1.0 ) * ( 1.3 - 0.5 * seas ) * ( 0.85 + 0.2 * face.x - 0.1 * face.y );
			c = mix( c, moon, ( 1.0 - smoothstep( 0.93, 1.0, length( face ) ) ) * dark );
		}
	}
	// The sun: a small bright disc; the bloom gives it its rays.
	float s = dot( d, sunAt );
	c += sunDisc * smoothstep( 0.99935, 0.99965, s ) * smoothstep( -0.05, 0.0, d.y );
	// Clouds: soft heaps drifting on the wind, lit on the side that faces the sun.
	vec2 cp = d.xz / max( 0.07, d.y + 0.16 ) * 2.5 + vec2( clock * 0.0042, -clock * 0.0017 );
	float heap = billow( cp ) + 0.11 * soft( cp * 0.42 );
	float cloud = smoothstep( 0.5, 0.68, heap ) * smoothstep( -0.01, 0.14, d.y );
	if ( cloud > 0.001 ) {
		float lit = clamp( ( heap - billow( cp + skyLamp.xz * 0.14 ) ) * 1.1 + 0.6, 0.0, 1.0 );
		vec3 shade = mix( skyZenith, skyHaze, 0.55 ) * 0.9 + cloudLight * 0.16;
		c = mix( c, mix( shade, cloudLight, lit ), cloud * 0.95 );
	}
	gl_FragColor = vec4( c, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	// The horizon is the same haze that lies over the far land, and is added the same way.
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, skyHazed( d ) );
}`;
/** The sky dome. Returns { mesh, update(camera, clock, look, haze, still) }. */
export function makeSky() {
  const uniforms = {
    ...T.UniformsUtils.merge([T.UniformsLib.fog]),
    ...skyUniforms(),
    clock: { value: 0 },
    twinkle: { value: 1 },
    dark: { value: 0 },
    sunAt: { value: new T.Vector3(0, 1, 0) },
    moonAt: { value: new T.Vector3(0, 1, 0) },
    sunDisc: { value: new T.Color() },
    cloudLight: { value: new T.Color() },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: T.BackSide,
    depthWrite: false,
    fog: true,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(820, 26, 14), material);
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  return {
    mesh,
    /** `look` is the light of the scene (light.js), `haze` the fog colour, `still` true for
     * reduced motion: the stars then do not twinkle. */
    update(camera, clock, look, haze, still = false) {
      mesh.position.copy(camera.position);
      uniforms.clock.value = clock;
      uniforms.twinkle.value = still ? 0 : 1;
      uniforms.dark.value = look.dark;
      setSky(uniforms, look, haze);
      uniforms.sunAt.value.copy(look.sunAt);
      uniforms.moonAt.value.copy(look.moonAt);
      // The disc takes the colour of the glow round it, far brighter; clouds the light of the hour.
      uniforms.sunDisc.value.copy(look.glow).multiplyScalar(look.dark > 0.98 ? 0 : 7);
      uniforms.cloudLight.value.copy(look.level).multiplyScalar(1.12);
    },
  };
}
