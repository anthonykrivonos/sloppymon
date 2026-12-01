// Directional, tileable relief for things made by hand. Linear RGBA values (not pigment):
// relative face colour, height, mortar/fissure/knot mask, and secondary grain. Quantised and
// mip-filtered with the living samples. u runs across the lay, v down a timber or roof slope.
export function joinerySamples({ noise, seed, ease, sat, frac, wrap }) {
  const tau = 2 * Math.PI,
    sq = (x) => x * x;
  function timber(u, v) {
    const ix = Math.floor(u * 4),
      x = frac(u * 4) - 0.5,
      id = seed(ix, 3, 21),
      t = v + id;
    const macro = noise(u, v, 7, 3, 15),
      fine = noise(u, v, 79, 8, 6);
    const dx = x - (seed(ix, 7, 17) - 0.5) * 0.65,
      dy = (frac(t + 0.5) - 0.5) * 8;
    const radius = Math.sqrt(dx * dx * 1.9 + dy * dy);
    const knot = Math.exp(-radius * radius * 23);
    // Long cathedral grain splits and flows round an occasional knot, joining on its far side.
    const cut =
      x +
      (0.18 + 0.11 * id) * Math.sin(tau * t) +
      0.077 * Math.sin(tau * (t * 2 + 0.32 * x)) +
      0.035 * (macro - 0.5);
    const annual =
      13 * (Math.sqrt(sq(cut + 0.72 * (id - 0.5)) + 0.034) + 0.043 * Math.sin(tau * t * 2));
    const late = Math.pow(0.5 + 0.5 * Math.cos(tau * (annual + 0.11 * fine + knot * 1.3)), 5);
    const rings = knot * (0.5 + 0.5 * Math.cos(53 * radius));
    const seam = 1 - ease((0.5 - Math.abs(x)) / 0.024);
    return [
      0.65 + 0.15 * (id - 0.5) - 0.26 * late - 0.24 * rings - 0.21 * seam + 0.13 * (fine - 0.5),
      0.52 + 0.15 * late - 0.18 * rings - 0.26 * seam + 0.06 * fine,
      knot,
      seam,
    ];
  }
  function rind(u, v) {
    const wr = noise(u, v, 5, 3, 2) - 0.5,
      x = u * 11 + wr * 0.81 + 0.24 * Math.sin(tau * (v * 2 + u)),
      y = v * 4 + wr * 0.39;
    let a = 10,
      b = 10,
      which = 0;
    for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++)
      for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
        const X = wrap(i, 11),
          Y = wrap(j, 4),
          dx = i + 0.13 + 0.74 * seed(X, Y, 19) - x,
          dy = j + 0.14 + 0.72 * seed(X, Y, 23) - y,
          d = dx * dx + dy * dy;
        if (d < a) {
          b = a;
          a = d;
          which = seed(X, Y, 25);
        } else if (d < b) b = d;
      }
    const ridge = ease((Math.sqrt(b) - Math.sqrt(a)) / 0.37),
      torn = noise(u, v, 38, 10, 31),
      splinter = Math.pow(0.5 + 0.5 * Math.cos(tau * (u * 42 + wr * 2.43 + torn * 0.8)), 5) * ridge;
    return [
      0.23 + 0.25 * ridge + 0.19 * which + 0.17 * torn + 0.13 * splinter,
      0.13 + 0.51 * ridge + 0.14 * torn + 0.13 * splinter,
      1 - ridge,
      torn,
    ];
  }
  function masonry(u, v, type) {
    const floor = type === 'paving',
      roof = type === 'roof',
      brick = !roof && !floor;
    let x = u * 4,
      y = v * 4,
      band = Math.floor(y),
      clay = noise(u, v, 21, 15, 35);
    // Mortar in brickwork wanders slightly. Fired tiles have crisp, dressed edges.
    if (brick) y += (noise(u, v, 12, 7, 18) - 0.5) * 0.085;
    band = Math.floor(y);
    x += floor ? 0 : (band & 1) * 0.5;
    const col = Math.floor(x),
      id = seed(wrap(col, 4), wrap(band, 4), 56);
    if (brick) x += (noise(u, v, 12, 11, 19) - 0.5) * 0.07;
    const a = frac(x),
      b = frac(y),
      left = Math.min(a, 1 - a),
      end = Math.min(b, 1 - b);
    const edge = Math.min(
      left / (brick ? 0.033 : 0.016),
      end / (brick ? 0.083 : roof ? 0.059 : 0.017),
    );
    const face = ease(edge),
      chip = brick ? ease((0.51 - clay) * 8) * Math.exp(-edge * 0.55) : 0;
    const seam = 1 - face,
      pit = face * chip;
    if (roof) {
      // Glazed lip, the nib of the next course, then the broad shallow water channel.
      const crown = 0.5 + 0.5 * Math.cos(tau * (a - 0.11)),
        lap = ease((1 - b) * 13) * ease(b * 13);
      return [
        0.49 + 0.21 * id + 0.11 * crown - 0.24 * seam - 0.08 * ease((0.16 - b) * 6),
        0.21 + 0.31 * crown + 0.28 * lap + 0.12 * b,
        seam,
        id,
      ];
    }
    return [
      0.48 + 0.28 * id + 0.13 * (clay - 0.5) - 0.1 * pit,
      0.16 + (0.56 + 0.1 * clay - 0.18 * pit) * face,
      seam,
      clay,
    ];
  }
  return {
    wood: timber,
    bark: rind,
    brick: (u, v) => masonry(u, v, 'brick'),
    roof: (u, v) => masonry(u, v, 'roof'),
    paving: (u, v) => masonry(u, v, 'paving'),
  };
}

// Only broad boards/blocks need a dominant projection. Flat faces meet with clean corners;
// the small solid noise stays continuous around them. A flat tile has grout; a pitched roof
// has a raised toe and offset courses. Actual lights hit the perturbed normal on both.
export const built = /* glsl */ `
   else if(sfKind==S_wood){
     float width=sfSize(.145);vec2 uv=sfBoard(p);
     vec4 board=texture(sfAtlas,vec3(uv/width*vec2(.25,.086),L_wood));
     vec3 transverse=p-sfFlow*dot(sfFlow,p);
     float end=smoothstep(.69,.93,abs(dot(normalize(sfFacing),sfFlow)));
     vec4 grain=sfGrain(p,width*.16);float phase=length(transverse+vec3(.27,.061,.14))*110./width+grain.r*1.7;
     float ring=.5+.5*cos(phase)*(1.-smoothstep(.7,3.,fwidth(phase)));
     float tone=mix(board.r,.47+.22*ring+.13*grain.r,end);
     albedo*=vec3(.55,.50,.46)+tone*vec3(.78,.84,.86);
     sfH=width*(.035*mix(board.g,.45+.15*ring,end)+.004*grain.a);
     rough=.84-.36*finish+.045*board.b+.04*end;spec=.030;sfReflect=.14*finish;
   }else if(sfKind==S_bark){
     float width=sfSize(.040);vec4 plates=sfSwatch(p,vec2(.092,.055)/width,L_bark);
     vec4 grit=sfGrain(p,width*.18);
     albedo*=(.41+.91*plates.r+.12*grit.r);sfH=width*(.14*plates.g+.019*grit.a);
     rough=.96-.20*finish+.033*plates.b;spec=.022;
   }else if(sfKind==S_plaster || sfKind==S_paint){
     bool paint=sfKind==S_paint;float w=sfSize(paint?.0027:.007);
     vec4 bed=sfGrain(p,w*5.4), grit=sfGrain(p+vec3(.03,.07,.04),w*.63);
     float pit=1.-smoothstep(.19,.42,grit.g);
     albedo*=paint?(.971+.050*bed.r):(.934+.075*bed.r+.052*grit.a-.027*pit);
     sfH=w*(paint?.036*grit.r:.18*bed.r+.074*grit.a-.063*pit);
     rough=paint?.77-.47*finish:.96-.20*finish;spec=paint?.039:.027;sfReflect=paint?.36*finish:0.;
   }else if(sfKind==S_brick||sfKind==S_stone||sfKind==S_tile){
     bool brick=sfKind==S_brick,stone=sfKind==S_stone;
     float slope=abs(normalize(sfFacing).y);bool roof=sfKind==S_tile && slope>.27 && slope<.955;
     float w=sfSize(brick?.226:stone?.49:roof?.265:.29), row=brick?.327:stone?.51:roof?1.12:1.;
     vec2 uv=sfBoard(p)/(w*4.*vec2(1.,row));
     vec4 bed=texture(sfAtlas,vec3(uv,brick||stone?L_brick:roof?L_roof:L_paving));
     vec4 grit=sfGrain(p,w*(stone?.065:.031));float gap=bed.b;
     vec3 body=albedo*(.68+.46*bed.r+.10*(grit.a-.5));
     float value=dot(albedo,vec3(.27,.57,.16));
     vec3 grout=brick?vec3(.63,.59,.53)*(.17+.56*value):stone?albedo*.56:roof?albedo*.45:mix(albedo,vec3(value),.66)*.60;
     albedo=mix(body,grout*(.85+.24*grit.a),gap);
     sfH=w*(bed.g*(brick?.032:stone?.040:roof?.118:.019)+grit.a*(brick?.004:stone?.007:.0012));
     rough=mix(brick?.91-.19*finish:stone?.88-.33*finish:.71-.38*finish,.96,gap);
     spec=brick||stone?.027:.043;sfReflect=brick||stone?0.:.43*finish*(1.-gap);
   }else if(sfKind==S_glass){
     // Opaque pigmented glazing by default, so a fused building remains one depth-writing draw.
     // Thin glass can let the actual scenery show through between Fresnel reflections; HDR alpha
     // still describes only the surface that really won the depth test.
     float fres=pow(1.-nv,4.),clear=(1.-sfData.z)*(.76-.58*fres)*(1.-sfPlace.w*.85);
     if(clear>.005 && fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<clear)discard;
     albedo*=.37+.13*(1.-finish);sfReflect=1.;spec=.051;rough=.198-.12*finish;
   }else if(sfKind==S_soil){
     float w=sfSize(.036);vec4 dirt=sfGrain(p,w),silt=sfGrain(p,w*.16),bed=sfGrain(p,w*3.1);
     float pebble=(1.-smoothstep(.20,.60,dirt.g))*smoothstep(.36,.69,bed.r);
     float sand=smoothstep(.54,.86,silt.a)*(.35+.65*dirt.r);
     albedo*=vec3(.72,.69,.64)+vec3(.32,.36,.40)*bed.r+.27*(silt.a-.5)+.13*(dirt.a-.5);
     albedo=mix(albedo,albedo*.71+vec3(.069,.060,.052),pebble);albedo+=.042*sand;
     sfH=w*(.12*bed.r+.19*pebble+.065*silt.a+.021*sand);rough=.98-.29*finish-.12*pebble;spec=.023+.01*finish;
   }
`;
