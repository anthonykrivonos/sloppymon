// Sea-level single scattering. Distances are kilometres; wavelength-selective Rayleigh air
// (8 km scale height), neutral forward-scattering aerosols (1.2 km), curved Earth shadow.
// Eight strata resolve the dense air near the eye. The expensive part runs in the small sky
// photograph, NOT across the full-resolution picture. The CPU version measures its cross-sun
// horizon, the colour of distant fog. Sun disc is omitted: a directional light supplies it.
const beta = [0.0058, 0.0135, 0.0331],
  R = 6371,
  M = 0.006;
export function horizonLight(out, look) {
  const y = 0.028,
    mu = look.sunAt.y * y,
    sy = look.sunAt.y,
    len = Math.sqrt((R * y) ** 2 + 2 * R * 64 + 4096) - R * y;
  let prev = 0,
    od = 0,
    om = 0;
  const rgb = [0, 0, 0],
    ray = 0.05968 * (1 + mu * mu),
    mie = 0.03832 / (1.5184 - 1.44 * mu) ** 1.5;
  for (let i = 0; i < 8; i++) {
    const end = len * ((i + 1) / 8) ** 2,
      s = (end + prev) * 0.5,
      ds = end - prev;
    prev = end;
    const h = 0.085 + y * s + ((1 - y * y) * s * s) / (2 * R),
      dr = ds * Math.exp(-h / 8),
      dm = ds * Math.exp(-h / 1.2),
      e = sy + ((mu - y * sy) * s) / R,
      up = Math.max(e, 0),
      vis = Math.min(1, Math.max(0, (e + Math.sqrt((2 * h) / R) + 0.004) / 0.008));
    const sl = (8 * Math.exp(-h / 8)) / (up + 0.03 * Math.exp(-up * 16)),
      sm = (1.2 * Math.exp(-h / 1.2)) / (up + 0.015 * Math.exp(-up * 28));
    for (let c = 0; c < 3; c++)
      rgb[c] +=
        18 *
        (beta[c] * dr * ray + M * dm * mie) *
        vis *
        Math.exp(-beta[c] * (od + 0.5 * dr + sl) - M * (om + 0.5 * dm + sm));
    od += dr;
    om += dm;
  }
  const lift = 0.25,
    tw = Math.min(1, Math.max(0, (sy + 0.05) / 0.4));
  out.setRGB(
    rgb[0] * 0.96 + look.zenith.r * lift,
    rgb[1] * (0.77 + 0.17 * tw) + look.zenith.g * lift,
    rgb[2] * 1.07 + look.zenith.b * lift,
  );
  // Multiple scattering and a little scattered moonlight remain after the sun has set.
  const night = look.dark;
  out.r += 0.014 * night;
  out.g += 0.021 * night;
  out.b += 0.036 * night;
  return out;
}
export const scatterGLSL = `
vec3 airLight(vec3 dir){
 float y=clamp(dir.y,.008,1.),mu=clamp(dot(dir,skySolar),-1.,1.),sy=skySolar.y;
 vec3 sum=vec3(0.);float tw=clamp((sy+.05)/.4,0.,1.);
 if(sy>-.19){const float R=6371.,M=.006;const vec3 b=vec3(.0058,.0135,.0331);
 float len=sqrt((R*y)*(R*y)+2.*R*64.+4096.)-R*y,ray=.05968*(1.+mu*mu),mie=.03832/pow(max(.07,1.5184-1.44*mu),1.5);
 float prev=0.,od=0.,om=0.;
 for(int i=0;i<8;i++){float f=float(i+1)*.125,end=len*f*f,s=(end+prev)*.5,ds=end-prev;prev=end;
 float h=.085+y*s+(1.-y*y)*s*s/(2.*R),dr=ds*exp(-h/8.),dm=ds*exp(-h/1.2),e=sy+(mu-y*sy)*s/R,up=max(e,0.);
 float vis=clamp((e+sqrt(2.*h/R)+.004)/.008,0.,1.),sl=8.*exp(-h/8.)/(up+.03*exp(-up*16.)),sm=1.2*exp(-h/1.2)/(up+.015*exp(-up*28.));
 sum+=18.*(b*dr*ray+M*dm*mie)*vis*exp(-b*(od+.5*dr+sl)-M*(om+.5*dm+sm));od+=dr;om+=dm;}}
 vec3 multiple=skyZenith*mix(.25,.32,y);
 vec3 night=mix(vec3(.014,.021,.036),skyZenith,.81*y)*skyNight;
 night+=skyGlow*.12*pow(max(dot(dir,skyLamp),0.),28.)*skyNight;
 return sum*vec3(.96,.77+.17*tw,1.07)+multiple+night;
}`;
