// The game's own shadows, in place of the soft shadows three.js ships (PCFSoftShadowMap).
//  · The same sixteen samples, but each is compared with the depth the lit surface itself has
//    at that sample, taken from the surface's slope. A wall or roof that the sun only grazes
//    then does not shade itself in stripes, and little constant bias is needed, so shadows stay
//    attached to the feet that cast them.
//  · Shadows end softly at the edge of the area a map covers, not at a line across the ground.
//  · Two maps for one sun: a sharp one round the camera and a wide one beyond it. A second
//    directional light that casts shadows, gives no light and has shadow.radius < 0 is taken as
//    the wide map of the first; where the sharp map ends the wide one carries on.
import * as T from 'three';

const head =
  'float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {';
const call =
  'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
const stockPars = T.ShaderChunk.shadowmap_pars_fragment,
  stockLights = T.ShaderChunk.lights_fragment_begin;
const mine = /* glsl */ `
	float stockShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord );

	#if defined( SHADOWMAP_TYPE_PCF_SOFT ) && ! defined( USE_REVERSED_DEPTH_BUFFER )

	// How the depth of a surface changes across the shadow map, per texel of the map.
	// A surface nearly edge-on to the light is not followed further than \`most\`.
	vec2 kantoSlope( vec3 coord, vec2 texel, float most ) {

		vec3 ax = dFdx( coord ), ay = dFdy( coord );
		float det = ax.x * ay.y - ax.y * ay.x;
		vec2 slope = abs( det ) > 1e-14 ? vec2( ay.y * ax.z - ax.y * ay.z, ax.x * ay.z - ay.x * ax.z ) / det : vec2( 0.0 );
		return clamp( slope * texel, - most, most );

	}

	// How far inside a map a point is: 1 well inside, 0 at its edge and beyond.
	float kantoInside( vec3 coord ) {

		vec2 rim = abs( coord.xy - 0.5 );
		return coord.z > 1.0 ? 0.0 : 1.0 - smoothstep( 0.42, 0.495, max( rim.x, rim.y ) );

	}

	// Four symmetric blocker taps estimate caster-to-receiver separation in orthographic
	// light depth. The calibrated angular light width converts it to filter texels. At
	// contact use ordinary smooth bilinear coverage; only detached shadows spread.
	// A surface is followed along its own slope only as far as \`most\` allows towards the light:
	// a cheek that the sun grazes is not a plane, and carried on for four texels as one it
	// rises above the brim that shades it and is lit in patches the shape of its own faces.
	float kantoSoft( sampler2D shadowMap, vec2 size, vec3 coord, vec2 slope, float width, float most ) {
		vec2 texel=1.0/size, at=coord.xy*size-.5, cell=floor(at), f=at-cell;
		float gap=0.,count=0.,rise=-1.5*most;
		if(width>1.){for(int k=0;k<4;k++){
			vec2 o=vec2((k&1)==0?-2.:2.,(k&2)==0?-2.:2.);
			float dz=coord.z+max(rise,dot(slope,o-f))-unpackRGBAToDepth(texture2D(shadowMap,(cell+o+.5)*texel));
			if(dz>.00008){gap+=dz;count+=1.;}
		}}
		float radius=clamp(.36+width*gap/max(count,1.),.36,3.7);
		float lit = 0.0;
		for ( int j = - 1; j <= 2; j ++ ) {

			float wy = j == - 1 ? 1.0 - f.y : j == 2 ? f.y : 1.0;
			for ( int i = - 1; i <= 2; i ++ ) {

				float wx = i == - 1 ? 1.0 - f.x : i == 2 ? f.x : 1.0;
				vec2 o = vec2(i,j);
				// Smooth sub-texel translation even when the penumbra changes width.
				vec2 axis = sign(o-.5)*floor(max(0.,radius-.5))*step(vec2(.6),abs(o-.5));
				o += axis;
				lit += wx * wy * texture2DCompare(shadowMap,(cell+o+.5)*texel,coord.z+max(rise,dot(slope,o-f)));

			}

		}
		return lit / 9.0;

	}

	// Four samples: for the wide map, whose shadows are seen from far away.
	float kantoWide( sampler2D shadowMap, vec2 size, vec3 coord, vec2 slope ) {

		vec2 texel = 1.0 / size, at = coord.xy * size - 0.5, cell = floor( at ), f = at - cell;
		float a = texture2DCompare( shadowMap, ( cell + 0.5 ) * texel, coord.z - dot( slope, f ) ),
			b = texture2DCompare( shadowMap, ( cell + vec2( 1.5, 0.5 ) ) * texel, coord.z + dot( slope, vec2( 1.0, 0.0 ) - f ) ),
			c = texture2DCompare( shadowMap, ( cell + vec2( 0.5, 1.5 ) ) * texel, coord.z + dot( slope, vec2( 0.0, 1.0 ) - f ) ),
			d = texture2DCompare( shadowMap, ( cell + 1.5 ) * texel, coord.z + dot( slope, vec2( 1.0 ) - f ) );
		return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y );

	}

	// One sun, two maps: the sharp one where it reaches, the wide one beyond.
	float kantoCascade( sampler2D nearMap, vec2 nearSize, float intensity, float nearBias, float width, vec4 nearCoord, sampler2D wideMap, vec2 wideSize, float wideBias, vec4 wideCoord ) {

		vec3 nc = nearCoord.xyz / nearCoord.w, wc = wideCoord.xyz / wideCoord.w;
		// (the bias of the sharp map shrinks with the ground it covers, light.js: the steepest
		// slope followed is the same angle for a portrait's map as for the field's)
		float most = min( 0.0012, - 14.1 * nearBias );
		vec2 nearSlope = kantoSlope( nc, 1.0 / nearSize, most ), wideSlope = kantoSlope( wc, 1.0 / wideSize, 0.002 );
		nc.z += nearBias;
		wc.z += wideBias;
		float inside = kantoInside( nc ), lit = 1.0;
		if ( inside > 0.001 ) lit = kantoSoft( nearMap, nearSize, nc, nearSlope, width, most );
		if ( inside < 0.999 ) {

			float beyond = kantoInside( wc );
			if ( beyond > 0.001 ) lit = mix( mix( 1.0, kantoWide( wideMap, wideSize, wc, wideSlope ), beyond ), lit, inside );
			else lit = mix( 1.0, lit, inside );

		}
		return mix( 1.0, lit, intensity );

	}

	#endif

	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {

	#if defined( SHADOWMAP_TYPE_PCF_SOFT ) && ! defined( USE_REVERSED_DEPTH_BUFFER )

		vec3 coord = shadowCoord.xyz / shadowCoord.w;
		float most = min( 0.0012, - 14.1 * shadowBias );
		vec2 slope = kantoSlope( coord, 1.0 / shadowMapSize, most );
		coord.z += shadowBias;
		float inside = kantoInside( coord );
		if ( inside <= 0.001 ) return 1.0;
		return mix( 1.0, kantoSoft( shadowMap, shadowMapSize, coord, slope, shadowRadius, most ), inside * shadowIntensity );

	#else

		return stockShadow( shadowMap, shadowMapSize, shadowIntensity, shadowBias, shadowRadius, shadowCoord );

	#endif

	}

	float stockShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {`;
// In the loop over the directional lights: the first takes the second as its wide map when the
// second says so, and the second then casts no shadow of its own.
const wide = (index) => `directionalLightShadows[ ${index} ]`;
const lights = /* glsl */ `
		#if defined( SHADOWMAP_TYPE_PCF_SOFT ) && ! defined( USE_REVERSED_DEPTH_BUFFER ) && NUM_DIR_LIGHT_SHADOWS > 1 && UNROLLED_LOOP_INDEX < 2
			#if UNROLLED_LOOP_INDEX == 0
			if ( ${wide(1)}.shadowRadius < 0.0 ) {
				if ( directLight.visible && receiveShadow ) directLight.color *= kantoCascade( directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ], directionalShadowMap[ 1 ], ${wide(1)}.shadowMapSize, ${wide(1)}.shadowBias, vDirectionalShadowCoord[ 1 ] );
			} else {
				${call}
			}
			#else
			if ( directionalLightShadow.shadowRadius >= 0.0 ) {
				${call}
			}
			#endif
		#else
		${call}
		#endif`;
/** True when the filter and the two-map sun are installed. */
export let shadowsReady = false;
/** Installs them for every material compiled from now on. If this three.js is built
 * differently it does nothing, and three's own soft shadows are used as they are. */
export function installShadows() {
  if (!stockPars.includes(head) || !stockLights.includes(call)) return false;
  T.ShaderChunk.shadowmap_pars_fragment = stockPars.replace(head, mine);
  T.ShaderChunk.lights_fragment_begin = stockLights.replace(call, lights);
  return (shadowsReady = true);
}
installShadows();
/** GLSL for a shader of one's own that takes the sun's shadow: an expression that is 1 in the
 * light and 0 in shadow. The shader must include three's light and shadow chunks. */
export const sunShadowGLSL = () =>
  shadowsReady
    ? /* glsl */ `
	float sunShadow() {
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
			if ( ! receiveShadow ) return 1.0;
			#if defined( SHADOWMAP_TYPE_PCF_SOFT ) && ! defined( USE_REVERSED_DEPTH_BUFFER ) && NUM_DIR_LIGHT_SHADOWS > 1
			if ( ${wide(1)}.shadowRadius < 0.0 ) return kantoCascade( directionalShadowMap[ 0 ], ${wide(0)}.shadowMapSize, ${wide(0)}.shadowIntensity, ${wide(0)}.shadowBias, ${wide(0)}.shadowRadius, vDirectionalShadowCoord[ 0 ], directionalShadowMap[ 1 ], ${wide(1)}.shadowMapSize, ${wide(1)}.shadowBias, vDirectionalShadowCoord[ 1 ] );
			#endif
			return getShadow( directionalShadowMap[ 0 ], ${wide(0)}.shadowMapSize, ${wide(0)}.shadowIntensity, ${wide(0)}.shadowBias, ${wide(0)}.shadowRadius, vDirectionalShadowCoord[ 0 ] );
		#else
			return 1.0;
		#endif
	}`
    : /* glsl */ `
	float sunShadow() { return getShadowMask(); }`;
