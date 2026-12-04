// Keep three's physical BRDF, real lights, shadows, environment, fog, output alpha and colour
// management. Add pigment/relief BEFORE lighting, and fibre and transmission lobes INSIDE the
// light loop, after its shadow/attenuation. No world-aligned texture that swims over a moving joint.
import * as T from 'three';
import { atlas, volume, LAYER } from './patterns.js';
import { fadeNearCamera } from '../../dissolve.js';
import { built } from './joinery.js';
import { device, narrowDevice, noCoats } from './quality.js';
import { pictureTags } from '../optics.js';

const vary = /* glsl */ `
 varying vec4 sfPlace; // object-space metres, glow
 varying vec4 sfData;  // feature length, finish, solidity, depth in the coat
 varying vec3 sfFacing, sfFlow, sfViewFlow;
 flat varying int sfKind;
 #ifdef SF_DYE
 varying vec4 sfDye; // what a second pigment adds here, and its share (see marking in the actor kit)
 #endif
`;
const vertex = /* glsl */ `
 sfKind=int(floor(surf.x+0.5));
 mat3 sfModel=mat3(modelViewMatrix); // view rotation preserves all three physical axis lengths
 #ifdef USE_INSTANCING
   sfModel=sfModel*mat3(instanceMatrix);
 #endif
 vec3 sfScale=max(vec3(length(sfModel[0]),length(sfModel[1]),length(sfModel[2])),vec3(.00001));
 #ifdef SF_STRAND
   vec3 sfAt=sfRoot;
 #else
   vec3 sfAt=position;
 #endif
 sfPlace=vec4(sfAt*sfScale,glow);
 sfFacing=normalize(normal/sfScale);
 vec3 sfDir=flow*sfScale;
 if(dot(sfDir,sfDir)<1e-10){
   // A scalp without a hand-painted comb splits off centre and falls behind the ears.
   float split=2.*smoothstep(-.018,.018,sfPlace.x-.009-.11*sfPlace.z)-1.;
   sfDir=sfKind==S_hair?vec3(.79*split,-.76,-.49):vec3(.07,-1.,-.29);
   if(sfKind==S_tile || sfKind==S_brick || sfKind==S_stone)sfDir=abs(sfFacing.y)>.995?vec3(0.,0.,1.):vec3(0.,-1.,0.)-sfFacing*dot(sfFacing,vec3(0.,-1.,0.));
   if(sfKind==S_wood)sfDir=vec3(1.,0.,0.);
   if(sfKind==S_bark)sfDir=vec3(0.,1.,0.);
 }
 sfFlow=normalize(sfDir);
 sfViewFlow=vec3(0.);
 if(sfKind==S_fur || sfKind==S_hair || sfKind==S_feathers || sfKind==S_cloth)sfViewFlow=sfModel*(sfFlow/sfScale);
 sfData=vec4(surf.yzw,0.);
 #ifdef SF_DYE
   sfDye=dye;
 #endif
 #ifdef SF_MIST_ACTOR
   if(sfKind==S_mist){
     sfData.w=sfMistRadius.x*dot(sfScale,vec3(.33333333));
     sfFacing.x=sfMistRadius.y; // unused projection normal for gas: relative, rest-space radius
   }
 #endif
 #ifdef SF_STRAND
   // One hair: up out of the skin and over with the lay, each at its own angle to its
   // neighbours, so that hairs cross; none is quite as long as the next.
   float sfR1=fract(sfSeed*7.13+.31), sfR2=fract(sfSeed*17.71+.13), sfR3=fract(sfSeed*31.97+.57);
   float len=sfData.x>0.?sfData.x:.018;
   // (a strand leans any way and is longer than the pile: none lies across an eye)
   len*=smoothstep(2.6*len,4.2*len,sfClear*min(sfScale.x,min(sfScale.y,sfScale.z)));
   vec3 along=sfFlow-sfFacing*dot(sfFacing,sfFlow);
   along*=inversesqrt(max(1e-6,dot(along,along)));
   vec3 aside=cross(sfFacing,along);
   float turn=(sfR1-.5)*1.5, t=position.y, stand=.30+.75*sfR2;
   vec3 lie=along*cos(turn)+aside*sin(turn);
   vec3 at=sfFacing*(stand*t*(1.-.32*t))+lie*(t*(.55+.45*t));
   vec3 heading=sfFacing*(stand*(1.-.64*t))+lie*(.55+.9*t);
   transformed=sfRoot+len*(.8+.75*sfR3)*at/sfScale;
   sfViewFlow=sfModel*(heading/sfScale);
   sfData.w=t;
   sfPlace.w=sfSeed;
 #elif defined(SF_COAT)
   // Any prefix of this low-discrepancy sequence samples the whole depth of the coat. Reducing
   // instance count therefore thins it, without a sudden haircut or a per-mesh uniform upload.
   float h=fract(.53+.61803399*float(gl_InstanceID));
   float len=sfData.x>0.?sfData.x:(sfKind==S_hair?.065:(sfKind==S_feathers?.042:.018));
   sfPlace.w=smoothstep(.42*len,1.8*len,sfClear*min(sfScale.x,min(sfScale.y,sfScale.z)));
   len*=sfPlace.w;
   vec3 along=sfFlow-sfFacing*dot(sfFacing,sfFlow);
   float orient=1./max(.55,length(along));
   float erect=sfKind==S_feathers?.106:sfKind==S_hair?.26:.57;
   float slide=sfKind==S_feathers?.24:1.;
   if(sfKind==S_hair)len*=1.-.70*(1.-smoothstep(.001,.012,abs(sfPlace.x-.009-.11*sfPlace.z)))*smoothstep(.48,.92,sfFacing.y);
   transformed+=len*(sfFacing*(erect*h*(1.-.23*h))+along*orient*(slide*h*(.41+.49*h)))/sfScale;
   sfData.w=h;
 #endif
`;
// A hair is far thinner than a pixel: its ribbon is turned to the camera and is never drawn
// narrower than the multisampling can still resolve, so it is a line and not a row of dots.
const ribbon = /* glsl */ `
 #ifdef SF_STRAND
 {
   vec3 axis=sfViewFlow*inversesqrt(max(1e-10,dot(sfViewFlow,sfViewFlow)));
   vec3 across=cross(axis,isOrthographic?vec3(0.,0.,-1.):normalize(mvPosition.xyz));
   across*=inversesqrt(max(1e-8,dot(across,across)));
   float pixel=(isOrthographic?1.:-mvPosition.z)*sfPixel;
   mvPosition.xyz+=across*(position.x*max(.000035,.5*pixel)*(1.-.35*position.y));
   gl_Position=projectionMatrix*mvPosition;
 }
 #endif
`;
const strandLook = /* glsl */ `
   {
     // Deepest in the pile, where its neighbours stand in its light; palest at its end.
     float t=sfData.w, tone=fract(sfPlace.w*43.7);
     albedo*=(.80+.34*t)*(.92+.16*tone);
     albedo=mix(albedo,sqrt(max(albedo,vec3(0.))),t*t*.23);
     sfFibre=1.05; rough=mix(.94,.61,finish); spec=.021;
     sfThin=(1.-sfData.z)*.29; sfBlood=vec3(1.,.77,.59);
   }
`;
const fragment = /* glsl */ `
 uniform highp sampler3D sfSolid;
 uniform highp sampler2DArray sfAtlas;
 uniform float sfNight, sfLow;
 #ifdef SF_MIST_ACTOR
 uniform float sfMistCheap;
 #endif
 float sfDetail;
 // Local coordinates in real metres. An ellipsoid has no privileged UV meridian. Project the
 // comb into three charts and blend their readings, not their UVs; the back and crown have no seam.
 vec2 sfChart(vec2 p, vec2 lay){
   float d=dot(lay,lay);vec2 v=d>.0001?lay*inversesqrt(d):vec2(0.,1.);
   return vec2(dot(p,vec2(v.y,-v.x)),dot(p,v));
 }
 vec2 sfBoard(vec3 p){
   vec3 a=abs(sfFacing);return a.z>=max(a.x,a.y)?sfChart(p.xy,sfFlow.xy):a.x>=a.y?sfChart(p.zy,sfFlow.zy):sfChart(p.xz,sfFlow.xz);
 }
 vec4 sfSwatch(vec3 p,vec2 freq,float layer){
   // The last mip is the genuine area-averaged swatch; no far-away material changes colour.
   if(sfDetail<=0.)return textureLod(sfAtlas,vec3(0.,0.,layer),12.);
   vec3 a=abs(sfFacing);vec4 val;
   if(sfLow>.5 || max(a.x,max(a.y,a.z))>.995)val=texture(sfAtlas,vec3(sfBoard(p)*freq,layer));
   else{
     a*=a;a*=a; a/=max(.00001,a.x+a.y+a.z);
     val=a.x*texture(sfAtlas,vec3(sfChart(p.zy,sfFlow.zy)*freq,layer))+
         a.y*texture(sfAtlas,vec3(sfChart(p.xz,sfFlow.xz)*freq,layer))+
         a.z*texture(sfAtlas,vec3(sfChart(p.xy,sfFlow.xy)*freq,layer));
   }
   if(sfDetail<1.)val=mix(textureLod(sfAtlas,vec3(0.,0.,layer),12.),val,sfDetail);
   return val;
 }
 // 'period' is a feature width; there are eight independent cells across the volume.
 vec4 sfGrain(vec3 p,float period){
   // The crystal lattice shouldn't line up with an upright wall or a character's face.
   const mat3 turn=mat3(.8,-.36,.48, .6,.48,-.64, 0.,.80,.60);
   const vec4 meanGrain=vec4(.50,.57,.50,.50);
   if(sfDetail<=0.)return meanGrain;
   return mix(meanGrain,texture(sfSolid,(turn*p)/(8.*period)),sfDetail);
 }
 float sfSize(float usual){return sfData.x>0.?max(.0003,sfData.x):usual;}
 float sfFibre, sfWrap, sfThin, sfReflect, sfH;
 vec3 sfT, sfBlood;
 // Mikkelsen's surface-gradient bump, in metres and view coordinates. Bound its slope at a
 // material/chart boundary and on degenerate projected faces. No tangents or UV derivatives needed.
 vec3 sfBump(vec3 n,float h){
   vec3 x=-dFdx(vViewPosition),y=-dFdy(vViewPosition),r=cross(y,n),s=cross(n,x);
   float det=dot(x,r);
   vec3 grad=(r*dFdx(h)+s*dFdy(h))*sign(det)/max(abs(det),1.e-10);
   return normalize(n-grad*min(1.,.67*inversesqrt(max(dot(grad,grad),.00001))));
 }
 void sfDirect(const in IncidentLight li,const in vec3 pos,const in vec3 n,const in vec3 v,
               const in vec3 cc,const in PhysicalMaterial m,inout ReflectedLight l){
   if(max3(li.color)<=0.)return; // includes the zero-intensity light carrying the wide shadow map
   float nl=dot(n,li.direction);
   #ifdef SF_COAT
     // Guard hairs use their own broad axis lobe below. Don't pay for a second GGX surface and
     // its multiple-scattering LUT reads on every one of their cutout fragments.
     l.directDiffuse+=li.color*max(0.,nl)*m.diffuseColor*RECIPROCAL_PI;
   #else
     if(sfKind==S_metal || sfKind==S_clay)RE_Direct_Physical(li,pos,n,v,cc,m,l);
     else{
       // At a dielectric's 2–5% F0, inter-microfacet bounces contribute very little. Keep the
       // actual GGX lobe, Fresnel and shadowed irradiance, without two DFG lookups per light.
       vec3 E=li.color*max(0.,nl);
       l.directDiffuse+=E*m.diffuseColor*RECIPROCAL_PI;
       if(sfKind!=S_mist && sfKind!=S_ember)l.directSpecular+=E*BRDF_GGX(li.direction,v,n,m);
     }
   #endif
   if(sfWrap>0. || sfThin>0.){
     // A short-path wrap around the terminator, plus longer paths through thin ears and fins.
     float wrap=max(0.,(nl+.40)/1.40)-max(0.,nl);
     float back=max(0.,-nl)*(.46+.54*pow(max(0.,dot(-li.direction,v)),2.));
     l.directDiffuse+=li.color*m.diffuseColor*sfBlood*(max(0.,wrap)*sfWrap+back*sfThin)*RECIPROCAL_PI;
   }
   if(sfFibre>0.){
     // A broad reflection around the hair axis rather than an isotropic plastic highlight.
     vec3 hv=v+li.direction; hv*=inversesqrt(max(.0001,dot(hv,hv)));
     float ht=dot(sfT,hv)-.13, rim=1.-abs(dot(n,v));
     float sheen=exp2(-10.*ht*ht)*(.045+.37*rim*rim)*(.32+.68*max(0.,nl));
     l.directSpecular+=sfFibre*sheen*li.color*mix(sqrt(max(m.diffuseColor,vec3(0.))),vec3(1.),.14)*RECIPROCAL_PI;
   }
 }
 #undef RE_Direct
 #define RE_Direct sfDirect
`;
const fibres = /* glsl */ `
   if(sfKind==S_fur || sfKind==S_hair || sfKind==S_feathers){
     bool feather=sfKind==S_feathers, hair=sfKind==S_hair;
     float len=sfSize(feather?.042:hair?.065:.018);
     vec2 freq=(feather?vec2(.45,.45):hair?vec2(.67,.58):vec2(.50,.36))/len;
     vec4 strand=sfSwatch(p,freq,feather?L_feathers:hair?L_hair:L_fur);
     float cloud=sfGrain(p,len*1.07).r;
     // A pelt is not one even pile. Hairs gather into locks a few lengths long, drawn out along
     // the lay; between them the coat parts and the eye sees down towards the skin.
     float lock=.5, parting=0.;
     // (A detail of the full path: a thin device draws the even coat, at the cost it had.)
     if(!feather && !hair && sfDetail>0. && sfLow<.5){
       vec4 tuft=sfGrain(p-sfFlow*dot(p,sfFlow)*.74+len*vec3(.37,.11,.53),len*1.9);
       // Only while a lock is several pixels wide: smaller than that it is the even coat again,
       // not a speckle.
       float seen=sfDetail*smoothstep(5.,16.,len*1.9/max(1e-6,length(fwidth(p))));
       lock=mix(.5,tuft.r,seen);
       parting=seen*(1.-smoothstep(.0,.42,tuft.b));parting*=parting;
     }
     #ifdef SF_COAT
       // Solid surviving samples: do not sort an actor's joints or write a misleading alpha to AO.
       float column=feather?(.14+.70*strand.b+.16*cloud):(.08+.84*strand.b+.16*(cloud-.35));
       // Locks of unequal length, and no layer that ends along one line of the outline.
       column+=.26*(lock-.5)-.20*parting;
       float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
       // Seen edge-on, a coat of shells is a stack of sheets. There each sheet gives way to
       // its neighbours hair by hair, the more the flatter the view, and the stack is a pile.
       float edge=feather?0.:.085+.5*smoothstep(.5,.08,nv);
       if(sfPlace.w < .08 || column < .14+.74*(sfData.w+edge*jitter)) discard;
     #endif
     float h=sfData.w;
     albedo*=feather?(.51+.69*strand.r+.10*strand.a):(.47+.63*strand.r+.23*strand.a+.14*(cloud-.5));
     // Down a parting the eye sees more pigment and less scattered light: deeper and warmer,
     // not only darker. The ends of a lock are the palest part of it.
     albedo*=(vec3(1.)-parting*(1.-h)*vec3(.08,.14,.26))*(1.+(lock-.5)*vec3(.13,.15,.24));
     albedo*=1.+h*(feather?.12:(hair?.23:.36));
     // Weathered tips lose melanin: they become a little paler, not just brighter yellow.
     albedo=mix(albedo,sqrt(max(albedo,vec3(0.))),h*h*(hair?.11:.23));
     sfH=len*((strand.g-.5)*(feather?.079:hair?.019:.026)+(strand.a-.5)*(feather?.009:hair?.031:.023));
     sfH+=len*(.07*(lock-.5)-.036*parting);
     if(hair){
       float part=(1.-smoothstep(.0005,.008,abs(p.x-.009-.11*p.z)))*smoothstep(.52,.94,sfFacing.y);
       albedo*=1.-.22*part; sfH-=.0009*part;
     }
     sfFibre=feather?.56:hair?1.06:.93;
     rough=mix(hair?.65:feather?.78:.94,hair?.24:feather?.39:.61,finish);
     spec=hair?.033:.021;
     sfThin=(1.-sfData.z)*(feather?.63:.29); sfBlood=vec3(1.,.77,.59);
   }
`;
const living = /* glsl */ `
   else if(sfKind==S_skin){
     float len=sfSize(.0075);
     vec4 pore=sfGrain(p,len*.48), dermis=sfGrain(p+vec3(1.4,.2,0.),len*3.8);
     float pit=1.-smoothstep(.17,.54,pore.g), crease=1.-smoothstep(.045,.38,dermis.b);
     // Capillary patches warm the skin locally; the modeller's own pigmentation is retained.
     albedo*=vec3(.961+.085*dermis.r,1.008-.065*dermis.r,1.018-.109*dermis.r)*(1.-.091*pit-.042*crease);
     sfH=(-pit*.057-crease*.083+.014*dermis.a)*len;
     rough=clamp(.74-.34*finish+.056*(pore.g-.4),.27,.84);
     // (the light that comes back out of skin past the terminator is a warm tinge on it, not
     // a second, orange light: at .72 the edge of every shadow on a cheek was a sunburn)
     sfWrap=.46; sfThin=.83*(1.-sfData.z); sfBlood=vec3(1.0,.56,.40);
     spec=.032;
   }else if(sfKind==S_scales){
     float len=sfSize(.021);vec4 sc=sfSwatch(p,vec2(.25,.34)/len,L_scales);
     albedo*=.69+.50*sc.r;sfH=(sc.g-.5)*len*.115;
     rough=.71-.36*finish-.107*sc.b;spec=.042;
     sfThin=.6*(1.-sfData.z);sfBlood=vec3(1.,.76,.54);
   }else if(sfKind==S_horn){
     float len=sfSize(.029);vec4 grain=sfGrain(p,len*.46);
     vec4 stria=sfSwatch(p,vec2(.45,.18)/len,L_hair);
     float band=sin(dot(p,sfFlow)*55./len*.028+grain.r*4.);
     albedo*=.91+.11*stria.r+.032*band;sfH=len*(.012*stria.g+.005*band);
     rough=.58-.36*finish+.049*(grain.r-.5);sfReflect=.75;spec=.044;
   }else if(sfKind==S_eye){
     // Pigment belongs UNDER the cornea. No painted white glint: the lights and the reflected
     // sky make it move as the eye turns. Darkening the iris at an oblique angle gives it depth.
     albedo*=.46+.54*smoothstep(.05,.76,nv);
     rough=.215-.114*finish;sfReflect=1.;spec=.036;
   }else if(sfKind==S_leaf){
     #ifdef SF_CROWN_PRINT
     // This scenery-only print already supplied a blade's actual fold, midrib, lay and
     // pigment in the coverage lookup. Don't overlay a second unrelated leaf/volume.
     rough=.84-.22*finish;spec=.029;sfWrap=.39;sfThin=.90*(1.-sfData.z);sfBlood=vec3(.88,1.,.56);
     #else
     // The two sides of a lamina share one chart. No need for three full swatches per leaf.
     float len=sfSize(.11);vec4 vein=vec4(.458,.291,.078,.036);
     if(sfDetail>0.)vein=mix(vein,texture(sfAtlas,vec3(sfBoard(p)*vec2(.85,.63)/len,L_leaf)),sfDetail);
     float speck=sfGrain(p,len*.055).r;
     albedo*=vec3(.86,.89,.83)+vein.r*vec3(.25,.22,.25)+.043*(speck-.5);
     sfH=len*(vein.g*.019+.0018*speck);rough=.70-.31*finish;spec=.033;
     sfWrap=.45;sfThin=.20+.95*(1.-sfData.z);sfBlood=vec3(.84,1.,.44);
     #endif
   }else if(sfKind==S_slime){
     float len=sfSize(.038);vec4 gel=sfGrain(p,len),micro=sfGrain(p,len*.29);
     float cell=1.-smoothstep(.19,.43,micro.g);
     albedo*=.76+.40*gel.r+.12*cell;sfH=len*(.091*gel.r-.014*cell);
     rough=.28-.17*finish+.024*gel.r;sfReflect=1.;spec=.054;
     sfWrap=.92;sfThin=.22+.5*(1.-sfData.z);sfBlood=vec3(.94,.8,1.);
   }else if(sfKind==S_mist){
     float len=sfSize(.075);
     vec4 billow=sfGrain(p,len);float fine=sfGrain(p,len*.37).r;
     float density=smoothstep(.13,.87,billow.r*.66+fine*.34);
     #ifdef SF_MIST_ACTOR
     if(sfMistCheap<.5 && sfData.w>0.){
       // A broad rest-space core, or an authored solid lid, keeps its opaque surface
       // including the tangent edge: peripheral curls behind it must stay behind
       // under rotation. Everything else blends only its scattering colour over that depth.
       float radius=clamp(sfData.w/len,.60,32.);
       bool core=sfData.z>.98 || sfFacing.x>=.25;
       #ifdef SF_VAPOUR
         if(core)discard;
         float incidence=clamp(nv,0.,1.);
         // Integrated, tapered column density vanishes at the proxy's edge. No screen
         // coordinates, random per-frame offsets, clock or history buffer.
         float column=radius*(.06+.24*density)*incidence*(.31+.69*incidence)*smoothstep(.04,.85,incidence);
         diffuseColor.a=1.-exp(-column);
       #else
         if(!core)discard;
       #endif
     }else
     #endif
     {
       float cover=clamp((.16+.77*density)*smoothstep(.005,.70,nv),.0,.97);
       float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       if(dither>cover)discard;
     }
     albedo*=.61+.44*density;rough=1.;spec=0.;sfWrap=1.;sfThin=.78;sfBlood=vec3(1.);
   }else if(sfKind==S_ember){
     float len=sfSize(.041);vec4 gas=sfGrain(p*vec3(1.,.36,1.),len);
     float core=smoothstep(.16,.86,.63*gas.r+.37*nv);
     emission+=albedo*(1.45+3.4*core)+vec3(.55,.22,.028)*core*core;
     albedo*=.28;rough=.92;spec=.008;
   }else if(sfKind==S_rock){
     float len=sfSize(.085);vec4 ore=sfGrain(p,len),grit=sfGrain(p+ore.r*.009,len*.19);
     float crack=1.-smoothstep(.04,.34,ore.b);float fleck=smoothstep(.7,.96,grit.a);
     albedo*=.78+.34*ore.r+.16*(grit.a-.5)-.19*crack;albedo+=fleck*.046;
     sfH=len*(.053*ore.r-.057*crack+.017*grit.a);rough=.97-.27*finish-.11*fleck;spec=.029;
   }else if(sfKind==S_metal){
     float len=sfSize(.023);vec4 brush=sfSwatch(p,vec2(.44,.24)/len,L_hair);
     albedo*=.94+.11*brush.r;sfH=len*.0039*brush.g;
     rough=clamp(.57-.44*finish+.085*(brush.r-.50),.095,.68);metal=.91;sfReflect=1.;
   }
`;
const people = /* glsl */ `
   else if(sfKind==S_cloth){
     float pitch=sfSize(.0015);
     vec4 yarn=sfSwatch(p,vec2(.125/pitch),L_cloth);
     float dye=sfGrain(p,pitch*7.).r;
     albedo*=(.68+.46*yarn.r+.09*(dye-.5));
     sfH=pitch*(.24*yarn.g+.038*dye);sfFibre=.65;spec=.017;
     rough=.98-.18*finish;
   }else if(sfKind==S_leather){
     float len=sfSize(.0042);
     vec4 grain=sfGrain(p,len),fold=sfGrain(p+vec3(.7),len*5.8);
     float pore=1.-smoothstep(.18,.43,grain.g),line=1.-smoothstep(.055,.39,fold.b);
     // Grained hide: a pebbled surface with a few soft creases. (The creases were cut as deep
     // as the grain is wide, all over, and a new shoe looked like dried mud.)
     albedo*=.85+.22*fold.r-.071*pore-.03*line;
     sfH=len*(.064*grain.a+.081*grain.b-.08*pore-.055*line);
     rough=.77-.43*finish+.05*line+.048*pore;spec=.036;sfReflect=.30*finish;
   }else if(sfKind==S_plastic){
     float len=sfSize(.003);
     vec4 peel=sfGrain(p,len);albedo*=.986+.025*peel.r;
     sfH=len*.016*peel.r;rough=.80-.61*finish+.024*(peel.r-.5);
     spec=.039;sfReflect=.52*finish;
   }
`;
const apply = (shell, strand) => /* glsl */ `
 sfDetail=1.-smoothstep(mix(8.,3.5,sfLow),mix(15.,8.,sfLow),vViewPosition.z);
 vec3 p=sfPlace.xyz, albedo=diffuseColor.rgb, emission=vec3(0.);
 float finish=sfData.y, rough=roughnessFactor, metal=metalnessFactor, spec=.04;
 #ifdef SF_DYE
 if(sfDye.a>.004 && sfDye.a<.996){
   // The edge of a marking: every hair or scale is of one pigment or the other, so the line
   // between them is as fine as they are and frays as they lie, wherever the mesh put it.
   float fray=texture(sfSolid,p/.019).g-.5, wide=clamp(.75*fwidth(sfDye.a),.004,.25);
   float share=smoothstep(.5-wide,.5+wide,sfDye.a+.22*fray);
   albedo=max(vec3(0.),albedo+sfDye.rgb*(share-sfDye.a));
 }
 #endif
 float nv=abs(dot(normal,normalize(vViewPosition)));
 sfFibre=0.;sfWrap=0.;sfThin=0.;sfReflect=0.;sfH=0.;sfBlood=vec3(1.);
 sfT=sfViewFlow-normal*dot(normal,sfViewFlow);
 sfT*=inversesqrt(max(.0001,dot(sfT,sfT)));
 ${strand ? strandLook : fibres}
 ${shell ? '' : living + people + built}
 #ifndef SF_COAT
   float lamp=clamp(sfPlace.w,0.,1.)*sfNight;
   if(lamp>0.){
     vec3 pigment=diffuseColor.rgb;float peak=max(pigment.r,max(pigment.g,pigment.b));
     emission+=lamp*lamp*2.4*mix(pigment,vec3(peak),.10)/max(.27,peak);
   }
 #endif
 roughnessFactor=rough;metalnessFactor=metal;diffuseColor.rgb=max(vec3(0.),albedo);
 totalEmissiveRadiance+=emission;
 if(sfKind!=S_clay && sfDetail>0.)normal=sfBump(normal,sfH*sfDetail);
`;
const fallback = /* glsl */ `
 #if !defined(USE_ENVMAP) && NUM_HEMI_LIGHTS > 0
 // A scene without a reflection probe still has its real sky/ground pair (or ceiling/floor
 // indoors). Evaluate them along the mirror ray. Once the IBL arrives the normal PBR path
 // completely replaces this fallback; it is never added on top of a sky probe.
 if(sfReflect>0.){
   vec3 ray=reflect(-geometryViewDir,normal);
   float el=dot(ray,hemisphereLights[0].direction);
   #ifdef SF_ROOM
     // No outdoor horizon line floating across an indoor machine or tiled floor. The ceiling
     // and floor supply broad reflections; the actual lamps alone place the sharp highlights.
     vec3 sky=mix(hemisphereLights[0].groundColor*.59,hemisphereLights[0].skyColor,
                  smoothstep(-.93,.87,el));
   #else
     vec3 sky=mix(hemisphereLights[0].groundColor*.24,hemisphereLights[0].skyColor,
                  smoothstep(-.13-material.roughness*.32,.12+material.roughness*.32,el));
   #endif
   vec3 F=material.specularColor+(1.-material.specularColor)*pow(1.-saturate(dot(normal,geometryViewDir)),5.);
   reflectedLight.indirectSpecular+=sfReflect*sky*F*(.33-.12*material.roughness);
 }
 #endif
`;
export function fieldMaterial(
  label,
  kinds,
  {
    shell = false,
    strand = false,
    sight = false,
    double = false,
    room = false,
    actor = false,
    vapour = false,
  } = {},
) {
  const mat = new T.MeshStandardMaterial({
    name: 'Surfaces · ' + label,
    vertexColors: true,
    roughness: 0.9,
    metalness: 0,
    side: double ? T.DoubleSide : T.FrontSide,
    alphaToCoverage: sight,
  });
  if (vapour) {
    mat.transparent = true;
    mat.depthWrite = false;
    mat.blending = T.CustomBlending;
    mat.blendSrc = T.SrcAlphaFactor;
    mat.blendDst = T.OneMinusSrcAlphaFactor;
    mat.blendSrcAlpha = T.ZeroFactor;
    mat.blendDstAlpha = T.OneFactor;
  }
  mat.defaultAttributeValues = {
    color: [1, 1, 1],
    surf: [0, 0, 0.5, 1],
    flow: [0, 0, 0],
    glow: [0],
    sfClear: [1e4],
    dye: [0, 0, 0, 0],
    sfMistRadius: [0, 0],
  };
  const night = { value: 0 },
    low = { value: 0 },
    cheap = { value: 0 },
    pixel = { value: 0.001 };
  mat.onBeforeRender = (r, scene, camera) => {
    low.value = narrowDevice() || device(r).soft ? 1 : 0;
    if (actor) cheap.value = low.value || noCoats() ? 1 : 0;
    if (strand) {
      // the width of a pixel a metre away (or anywhere, for a camera without perspective)
      const h = r.getRenderTarget()?.height ?? r.domElement.height;
      pixel.value = 2 / (camera.projectionMatrix.elements[5] * h);
    }
    if (vapour) {
      // The HDR alpha is a material/focus tag, not opacity. The canvas used by the Sloppydex,
      // on the other hand, composites over a real DOM background and needs source-over alpha.
      mat.blendSrcAlpha = pictureTags.value ? T.ZeroFactor : T.OneFactor;
      mat.blendDstAlpha = pictureTags.value ? T.OneFactor : T.OneMinusSrcAlphaFactor;
    }
    const look = scene.userData.look;
    night.value = Math.min(
      1,
      Math.max(0, (room ? look?.lampLevel : undefined) ?? look?.night ?? look?.dark ?? 0),
    );
  };
  const defs =
    Object.entries(kinds)
      .map(([k, v]) => `#define S_${k} ${v}`)
      .concat(Object.entries(LAYER).map(([k, v]) => `#define L_${k} ${v}.0`))
      .join('\n') + '\n';
  // the crisp edge of a marking is a matter of creatures and their coats
  const dyed = (actor || shell) && !strand && !vapour;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      sfSolid: { value: volume() },
      sfAtlas: { value: atlas() },
      sfNight: night,
      sfLow: low,
      sfMistCheap: cheap,
      sfPixel: pixel,
    });
    s.vertexShader =
      (shell ? '#define SF_COAT\n#undef USE_INSTANCING\n' : '') +
      (strand ? '#define SF_STRAND\nattribute vec3 sfRoot; attribute float sfSeed; uniform float sfPixel;\n' : '') +
      (dyed ? '#define SF_DYE\nattribute vec4 dye;\n' : '') +
      (actor ? '#define SF_MIST_ACTOR\nattribute vec2 sfMistRadius;\n' : '') +
      defs +
      vary +
      'attribute vec4 surf; attribute vec3 flow; attribute float glow;\n' +
      (shell ? 'attribute float sfClear;\n' : '') +
      s.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex)
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + (strand ? ribbon : ''));
    s.fragmentShader =
      (shell ? '#define SF_COAT\n' : room ? '#define SF_ROOM\n' : '') +
      (strand ? '#define SF_STRAND\n' : '') +
      (dyed ? '#define SF_DYE\n' : '') +
      (actor ? '#define SF_MIST_ACTOR\n' : '') +
      (vapour ? '#define SF_VAPOUR\n' : '') +
      defs +
      vary +
      s.fragmentShader
        .replace(
          '#include <lights_physical_pars_fragment>',
          '#include <lights_physical_pars_fragment>\n' + fragment,
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n' + apply(shell, strand),
        )
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\nmaterial.specularColor=mix(vec3(spec),diffuseColor.rgb,metalnessFactor);',
        )
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + fallback);
    if (sight) fadeNearCamera(s, 1.4, 4.2, true);
  };
  mat.customProgramCacheKey = () =>
    `field-surfaces:${strand ? 'strands' : shell ? 'coat' : room ? 'room' : vapour ? 'vapour' : actor ? 'actor' : 'base'}:${sight ? 'sight' : 'solid'}`;
  return mat;
}
