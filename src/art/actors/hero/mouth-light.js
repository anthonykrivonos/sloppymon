// Only mouth tissue uses these branches of Red's portrait material. The closed cheek/palate bag
// casts very small shadows that a room-scale shadow map and a global sky probe cannot resolve.
// Admit real lights through the lip opening in the actual deformed head's coordinates.
export const oralPosition = /* glsl */ `
 if(redLens.w < -2.5){
   lensP.xyz=transformed/redLens.xyz;float jaw=0.;
   #ifdef USE_MORPHTARGETS
    jaw=morphTargetInfluences[2]; // existing 'speech' target, same index at all three distances
   #endif
   lensP.w=-3.-jaw;
 }`;
export const oralLights = /* glsl */ `
 float redLipZ(float x){return .949-.98*x*x;}
 vec2 redLipSlit(float x,float jaw){float e=sqrt(max(0.,1.-pow(min(1.,abs(x)/.292),2.)));
   float hi=-.616+.036*pow(min(1.,abs(x)/.31),1.57)+.013*jaw*e;
   return vec2(hi-(.002+.152*jaw)*e,hi);}
 float redRim(){return sfKind==S_skin ? 1.-smoothstep(.004,.075,redLipZ(lensP.x)-lensP.z) : 0.;}
 // A ray must pass both commissures and the two lip margins. Iterate once for the curved lip.
 float redSeesLight(vec3 dir,float jaw){vec3 x=redUnpack(lensBasis.xy),y=redUnpack(lensBasis.zw),z=cross(x,y);
   vec3 local=vec3(dot(dir,x)*1.1111,dot(dir,y)*.88496,dot(dir,z));if(local.z<=.035)return 0.;
   vec2 xy=lensP.xy;for(int i=0;i<2;i++){float d=max(.007,redLipZ(xy.x)-lensP.z);xy=lensP.xy+local.xy/local.z*d;}
   vec2 slit=redLipSlit(xy.x,jaw);return (1.-smoothstep(.264,.305,abs(xy.x)))*smoothstep(slit.x-.015,slit.x+.012,xy.y)*(1.-smoothstep(slit.y-.012,slit.y+.014,xy.y));}
 void redInsideLight(const in IncidentLight li,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cc,const in PhysicalMaterial m,inout ReflectedLight l){
   float q=-3.-lensP.w,seen=mix(redSeesLight(li.direction,q),1.,.73*redRim());IncidentLight admitted=li;admitted.color*=seen;sfDirect(admitted,p,n,v,cc,m,l);
   // Diffuse bounce from the lit rim and neighbouring crowns. An off/shadowed lamp contributes
   // nothing; don't fabricate a wet highlight from blocked direct light.
   float dep=max(.007,redLipZ(lensP.x)-lensP.z),rim=(.025+.085*q)/(dep+.044+.085*q);
   rim*=1.-.72*smoothstep(.19,.39,abs(lensP.x));
   l.directDiffuse+=li.color*m.diffuseColor*RECIPROCAL_PI*vec3(.36,.27,.23)*rim*(1.-seen)*(.43+.57*max(0.,dot(n,li.direction)));
 }`;
export const oralAmbient = /* glsl */ `
 if(lensP.w< -2.5){float jaw=-3.-lensP.w;vec2 slit=redLipSlit(lensP.x,jaw);
   // A finite slot subtends less solid angle at the back of the palate. Keep the turn of the
   // moist inner lip continuous with its outward surface instead of drawing a sharp dark border.
   float h=.5*max(.001,slit.y-slit.x),depth=max(.012,redLipZ(lensP.x)-lensP.z);
   float lateral=max(0.,abs(lensP.x)-.19),vertical=abs(lensP.y-.5*(slit.x+slit.y));
   float d=sqrt(depth*depth+1.8*lateral*lateral+vertical*vertical);
   float sky=h/sqrt(d*d+h*h)*(.25/sqrt(.0625+d*d));sky*=1.-.86*smoothstep(.19,.35,abs(lensP.x));
   float vis=mix(.039+.91*pow(sky,.72),.96,redRim());reflectedLight.indirectDiffuse*=vec3(vis+.044,vis+.014,vis);
   reflectedLight.indirectSpecular*=vis*.78;
 }`;
