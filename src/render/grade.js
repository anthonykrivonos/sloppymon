// The colour grade of the game: one curve from scene light to the screen. Its brightness follows
// the film curve the scenes were lit for (lifted mid tones, a long shoulder), but it keeps hues
// as they were painted: mid tones and shade gain saturation, pale surfaces in full light stay
// clean, and bright light rolls off to white without clipping. three.js runs it as its custom
// tone mapping, so the post pass and the direct path of slow devices show the same colours.
import * as T from 'three';

const slot = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
const stock = T.ShaderChunk.tonemapping_pars_fragment;
const num = (v) => Number(v).toFixed(4);

export const gradeDefaults = {
  gain: 1.2, // exposure of the mid tones
  toe: 0.02, // deepens the darkest tones a little, for contrast
  saturation: 1.05, // of every colour
  vibrance: 0.2, // more for pale colours in the shade and the mid tones …
  wash: 0.5, // … and less for warm pale colours in full light, so a cream wall stays cream
  washFrom: 0.25, // where the turn from one to the other starts,
  washTo: 1.0, // and where it ends
  shoulder: 0.5, // light above this is rolled off
  whiten: 0.18, // how fast very bright colours go to white
};
/** The grade as GLSL: `vec3 KantoGrade(vec3 linearColour)`, in and out in linear sRGB. */
export function gradeGLSL(p = gradeDefaults) {
  return `
vec3 KantoGrade( vec3 c ) {
	c = max( c, 0.0 );
	c = ${num(p.gain)} * c * c / ( c + ${num(p.toe)} );
	float grey = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	float hi = max( c.r, max( c.g, c.b ) ), lo = min( c.r, min( c.g, c.b ) );
	// Pure colours (a character's paint) are left as they are; pale ones are tuned by brightness.
	// Only warm pale colours are washed in full light: sky, haze and water keep their blue.
	float purity = ( hi - lo ) / max( hi, 1e-4 );
	float bright = smoothstep( ${num(p.washFrom)}, ${num(p.washTo)}, hi );
	float warm = smoothstep( 0.0, 0.35, ( c.r - c.b ) / max( hi, 1e-4 ) );
	float chroma = ${num(p.saturation)} + ( 1.0 - purity * purity ) * mix( ${num(p.vibrance)}, ${num(-p.wash)} * warm, bright );
	c = max( grey + ( c - grey ) * chroma, 0.0 );
	float peak = max( c.r, max( c.g, c.b ) );
	if ( peak > ${num(p.shoulder)} ) {
		float room = 1.0 - ${num(p.shoulder)};
		float mapped = 1.0 - room * room / ( peak + room - ${num(p.shoulder)} );
		c *= mapped / peak;
		c = mix( c, vec3( mapped ), 1.0 - 1.0 / ( ${num(p.whiten)} * ( peak - mapped ) + 1.0 ) );
	}
	return c;
}`;
}
/** Makes the grade the custom tone mapping of every material compiled from now on. */
export function installGrade(p = gradeDefaults) {
  if (!stock.includes(slot)) throw new Error('This three.js has no custom tone mapping slot');
  T.ShaderChunk.tonemapping_pars_fragment = stock.replace(
    slot,
    gradeGLSL(p) +
      '\nvec3 CustomToneMapping( vec3 color ) { return KantoGrade( color * toneMappingExposure ); }',
  );
}
installGrade();
