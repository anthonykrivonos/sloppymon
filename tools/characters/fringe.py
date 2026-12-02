"""Groom loose locks across Red's hairline. Project their roots to his actual fitted forehead.
Each of eight alpha cards contains a layered, parted group of tapered fibres, not a solid triangle.
"""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter

def add_fringe(hair,nm,huv,hpos,hn,hi,P,body):
    rng=np.random.default_rng(25); hh=1024;dst=Image.new('RGBA',(1280,hh));dst.paste(hair);norm=Image.new('RGB',(640,512),(129,127,249));norm.paste(nm)
    # Strand atlas. Black transparent gutters keep lower mip levels from carrying a bright halo.
    for slot in range(8):
        im=Image.new('RGBA',(128*2,256*2),(34,29,27,0));dr=ImageDraw.Draw(im)
        for strand in range(165):
            root=rng.normal(0,.42);root=np.clip(root,-.94,.94);clump=round(root*4)/4
            tip=np.clip(root*.36+clump*.40+rng.normal(0,.11),-.89,.89);reach=np.clip(1-.30*abs(root)**1.25+rng.normal(0,.047),.57,.985)
            bend=rng.uniform(-.13,.13);phase=rng.uniform(0,6.28);tone=rng.uniform(.63,1.4);co=tuple(int(tone*x) for x in (53,42,36));last=None
            for j in range(29):
                t=j/28; x=mix(root,tip,t)+bend*np.sin(t*np.pi)+.028*np.sin(t*6.28+phase)*np.sin(t*np.pi); y=(.012+t*reach)*511
                pt=(128+x*126,y);al=int(np.clip(1.3-t,.24,1)*rng.uniform(.82,1)*255)
                if last:dr.line([last,pt],fill=(*co,al),width=1+int(3*(1-.86*t)))
                last=pt
        tile=im.resize((128,256),Image.Resampling.LANCZOS);dst.paste(tile,(1024+(slot%2)*128,(slot//2)*256))
    face_tri=np.array([[f[0][0],f[i][0],f[i+1][0]] for f in body for i in range(1,len(f)-1)]);T=P[face_tri];A=T[:,0];E=T[:,1]-A;F=T[:,2]-A
    def ray(y,a):
        O=np.array([0,y,-.04]);D=np.array([np.sin(a),0,np.cos(a)]);Q=np.cross(D,F);det=(E*Q).sum(1);inv=np.zeros_like(det);np.divide(1,det,out=inv,where=abs(det)>1e-8);rel=O-A;u=(rel*Q).sum(1)*inv;R=np.cross(rel,E);v=(R*D).sum(1)*inv;t=(R*F).sum(1)*inv;ts=t[(u>=0)&(v>=0)&(u+v<=1)&(t>0)];return float(ts.max()) if len(ts) else .88
    hp=hpos.tolist();normals=hn.tolist();uv=(np.asarray(huv)*[.8,1]).tolist();indices=list(hi)
    ends=list(np.linspace(-1.13,1.17,25))+list(np.linspace(2.12,4.16,20));
    for i,a1 in enumerate(ends):
        front=i<25;var=rng.random();start=.43 if front else .23;end=(.18+.07*np.sin(4*a1+.3)-.055*(1-abs(a1))-.08*var-.09*max(0.,abs(a1)-.68)) if front else -.33-.30*max(0.,-np.cos(a1))-.13*var
        a0=a1-.16-.16*var if front else a1+.10*np.sin(a1);wide=(.050+.042*var) if front else .066;slot=i%8;base=len(hp);steps=7
        for j in range(steps+1):
            t=j/steps;y=mix(start,end,t);a=mix(a0,a1,t*t*(3-2*t))+.047*np.sin(t*np.pi)*np.sin(i*1.31);r=ray(y,a)+.012+(.018 if front else .030)*np.sin(t*np.pi)+(.010 if front else .024)*t-.095*np.clip((y-.22)/.16,0,1)
            for side in range(3):
                f=side-1;az=a+f*wide*(1-.22*t);rr=r+.009*(1-f*f);hp.append([np.sin(az)*rr,y+f*.008*t,-.04+np.cos(az)*rr]);normals.append([np.sin(az),.13,np.cos(az)]);uv.append([(1024+(slot%2)*128+1+126*side/2)/1280,1-((slot//2)*256+1+t*254)/1024]);
                if j and side:
                    d=base+j*3+side;indices.extend((d-4,d,d-3,d-4,d-1,d))
    return dst,norm,np.array(uv),np.array(hp),np.array(normals),indices

def mix(a,b,t):return a+(b-a)*t
