"""Offline-only HM08 fitting, and projection of eyebrow fibres into the *face's* UV map.
No floating eyebrow decals; each hair follows the same eyelid expression and the same mip chain.
"""
import numpy as np
from PIL import Image

def proxy(src, obj, key, p):
    ep,eu,eg=obj(key+'.obj');lines=(src/(key+'.mhclo')).read_text().splitlines();v0=lines.index('verts 0')+1;scale=np.ones(3)
    for l in lines[:v0]:
        w=l.split()
        if w and w[0].endswith('_scale'):
            ax='xyz'.index(w[0][0]);scale[ax]=abs(p[int(w[1]),ax]-p[int(w[2]),ax])/float(w[3]);
    points=[]
    for l in lines[v0:v0+len(ep)]:
        w=l.split()
        if len(w)==1:points.append(p[int(w[0])]);continue
        points.append(np.array(w[3:6],float)@p[np.array(w[:3],int)]+np.array(w[6:9],float)*scale)
    return np.array(points),eu,[f for fs in eg.values() for f in fs]

def triangles(faces):
    for face in faces:
        for i in range(1,len(face)-1):yield (face[0],face[i],face[i+1])

def eyebrows(atlas, src, obj, body, p, uv):
    bp,bu,bf=proxy(src,obj,'eyebrow001',p);im=np.array(atlas);H,W=im.shape[:2]
    tex=np.array(Image.open(src/'eyebrow001.png').convert('RGBA'))/255.;th,tw=tex.shape[:2]
    B=[]; amin=bp.min(0)-.038;amax=bp.max(0)+.038
    for tri in triangles(bf):
        ii,ui=np.array(tri).T;q=bp[ii];xy=q[:,:2];a=(xy[1:]-xy[0]).T
        if abs(np.linalg.det(a))>1e-8:B.append((q,bu[ui],np.linalg.inv(a),xy.min(0),xy.max(0)))
    for tri in triangles(body):
        ii,ui=np.array(tri).T;f=p[ii];fmax=f.max(0);fmin=f.min(0)
        if np.any(fmax<amin) or np.any(fmin>amax):continue
        pix=uv[ui]*[W,-H]+[0,H];lo=np.floor(pix.min(0)).astype(int);hi=np.ceil(pix.max(0)).astype(int)
        i,j=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1));q=(np.c_[i.ravel(),j.ravel()]+.5)-pix[0];a=(pix[1:]-pix[0]).T
        if abs(np.linalg.det(a))<1e-5:continue
        v=q@np.linalg.inv(a).T;ok=(v.min(1)>=-.012)&(v.sum(1)<=1.012);i=i.ravel()[ok];j=j.ravel()[ok];xyz=f[0]+v[ok]@(f[1:]-f[0]);
        for q,u,inv,bmin,bmax in B:
            if np.any(fmax[:2]<bmin) or np.any(fmin[:2]>bmax):continue
            bc=(xyz[:,:2]-q[0,:2])@inv.T;inside=(bc.min(1)>=0)&(bc.sum(1)<=1)&(abs(q[0,2]+bc@(q[1:,2]-q[0,2])-xyz[:,2])<.10)
            if not np.any(inside):continue
            uvb=u[0]+bc[inside]@(u[1:]-u[0]);xy=(uvb*[tw-1,1-th]+[0,th-1]).round().astype(int);s=tex[np.clip(xy[:,1],0,th-1),np.clip(xy[:,0],0,tw-1)];
            alpha=s[:,3:4]*.94;yy=j[inside];xx=i[inside];color=np.array([36,26,22])+s[:,:3]*np.array([61,49,43]);im[yy,xx]=np.clip(im[yy,xx]*(1-alpha)+color*alpha,0,255)
    return Image.fromarray(im)
