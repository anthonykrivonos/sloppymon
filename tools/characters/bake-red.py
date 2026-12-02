"""Offline artist tool: turn the CC0 HM08 facial cage, targets and maps into Red's head.
Pass a local source directory and a scratch directory; never downloads or runs at game time.
Inputs/provenance in docs/characters/RED.md. Requires Python, NumPy and Pillow.
"""
import base64, io, json, math, sys
from pathlib import Path
from collections import defaultdict
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from fitted import proxy, triangles, eyebrows
from fringe import add_fringe

src, dst = map(Path, sys.argv[1:3]); dst.mkdir(exist_ok=True, parents=True)
def obj(file):
    verts, tex, groups = [], [], defaultdict(list); group = ''
    for l in (src/file).read_text().splitlines():
        w=l.strip().split()
        if not w: continue
        if w[0]=='v': verts.append(list(map(float,w[1:4])))
        if w[0]=='vt': tex.append(list(map(float,w[1:3])))
        if w[0]=='g': group=w[1]
        if w[0]=='f': groups[group].append([tuple(int(q)-1 for q in x.split('/')[:2]) for x in w[1:]])
    return np.array(verts),np.array(tex),groups
base, uv, groups = obj('mh-base.obj'); p=base.copy()
def target(name):
    a=np.loadtxt(src/(name+'.target')); xyz=np.zeros_like(base);xyz[a[:,0].astype(int)]=a[:,1:4];return xyz
for name,w in [('asian-male-child',.57),('asian-male-young',.18),('caucasian-male-child',.18),('caucasian-male-young',.07)]:p+=w*target(name)
# A resting mouth is closed, not permanently mid-syllable. Slight asymmetry on the cheeks.
p+=.20*target('mouth-compression')-.13*target('mouth-open')+.06*target('mouth-corner-puller')
# Fit to the existing moving neck and cap, not an adult head uniformly shrunk onto a child.
# The face keeps the individual mouth, nasal base, cheek pads and real orbital openings.
center=np.array([0,4.943,.456]); scale=np.array([1.38,.953,1.04]);
P=(p-center)*scale
# Let the neck disappear *inside* the shirt instead of rotating shoulder plates with the head.
# Only the jaw and neck above the existing collar belong to the head joint.
body=[f for f in groups['body'] if min(p[[v for v,_ in f],1])>3.39]
# Fit the neck cross section into the game's neck. A fitted beginning below the jaw, never a planar cut across the jaw.
x,y,z=P.T.copy();under=np.clip((-.84-y)/.28,0,1)**2;P[:,0]*=1-.10*under;P[:,2]-=.032*under
# Close lids around the corneal bulge, not through a straight chord. Expression targets follow
# the source face; reduce travel from adult to the local eye aperture of this casting.
blink=(target('eye-left-closure')+target('eye-right-closure'))*scale*np.array([.85,.89,.74]);
arc=np.zeros_like(P);arc[:,2]=np.abs(blink[:,1])*.17
speech=target('mouth-open')*scale*np.array([.72,.53,.53]); smile=target('mouth-corner-puller')*scale*.60
# Stretch / migrate the smallest boundary underneath the existing neck rather than ending a
# horizontal cut in view behind an ear. It stays *inside* the independently animated torso.
y=P[:,1].copy();k=np.clip((-.98-y)/.36,0,1);k=k*k*(3-2*k)
P[:,0]*=1-.22*k;P[:,2]=P[:,2]*(1-.22*k)-.015*k
# Keep the shoulder-cut rim inside the shirt's collar, with no untextured torso neck poking out.
r=np.sqrt((P[:,0]/.57)**2+((P[:,2]+.14)/.50)**2);shrink=1-k*np.maximum(0,1-1/np.maximum(r,.01));P[:,0]*=shrink;P[:,2]=-.14+(P[:,2]+.14)*shrink
P[:,1]=np.where(y<-.96,-.96+(y+.96)*.57,y)
A=np.column_stack((P,blink,arc,speech,smile))
# Only the face and ear islands go in the game. The source skin sheet itself is never bundled.
sm=Image.open(src/'skin-source.png').convert('RGB');sw,sh=sm.size;mask=Image.new('L',sm.size,0);draw=ImageDraw.Draw(mask)
for f in body: draw.polygon([(round(uv[q][0]*(sw-1)),round((1-uv[q][1])*(sh-1))) for _,q in f],fill=255)
mask=mask.filter(ImageFilter.MaxFilter(11));atlas=Image.new('RGB',sm.size,(196,153,128));atlas.paste(sm,mask=mask)
# Retain the broad tonal zones and lip detail while taking adult beard-grain off a young face.
atlas=Image.blend(atlas,atlas.filter(ImageFilter.GaussianBlur(1.35)),.46)
atlas=eyebrows(atlas,src,obj,body,p,uv)
# Find an unused square of the same sheet for eye colour; leave an 8px gutter before mips.
eye_img=Image.open(src/'eyes.png').convert('RGBA'); es=384
place=next(( (x,y) for y in range(16,sh-es-16,64) for x in range(16,sw-es-16,64) if mask.crop((x-8,y-8,x+es+8,y+es+8)).getbbox() is None),None);assert place
ex,ey=place;eye_bg=Image.new('RGB',eye_img.size,(176,163,151));eye_bg.paste(eye_img,mask=eye_img.getchannel('A'));atlas.paste(eye_bg.resize((es,es),Image.Resampling.LANCZOS),(ex,ey))
# A neutral tile multiplies per-vertex colours of oral tissue and individual brow hairs.
white_xy=next(( (x,y) for y in range(10,sh-16,32) for x in range(10,sw-16,32) if mask.crop((x-8,y-8,x+8,y+8)).getbbox() is None and not ex-10<x<ex+es+10),None);wx,wy=white_xy;ImageDraw.Draw(atlas).rectangle((wx-8,wy-8,wx+8,wy+8),fill=(255,255,255));wu=np.array([(wx+.5)/sw,1-(wy+.5)/sh]);
# Fitted inner eye geometry; discard the original alpha-zero transparent proxy. The game's
# dieletric eye response makes a moving glint, it isn't baked in the colour photograph.
ef,eu,eye_faces=proxy(src,obj,'high-poly',p);ef=(ef-center)*scale
allp=list(A);alluv=list(uv);quads=[];kinds=[]
def append(f,k):quads.append(f);kinds.append(k)
for f in body: append(f,2)
ew,eh=eye_img.size;alpha=np.asarray(eye_img.getchannel('A'));ip=len(allp);iu=len(alluv);allp.extend(np.column_stack([ef,np.zeros((len(ef),12))]));alluv.extend(np.stack(((ex+eu[:,0]*es)/sw,1-(ey+(1-eu[:,1])*es)/sh),axis=1));
for f in eye_faces:
    m=eu[[v for _,v in f]].mean(0)
    if alpha[int((1-m[1])*(eh-1)),int(m[0]*(ew-1))]>200:append([(v+ip,u+iu) for v,u in f],6)
# Shape the oral helper arches into tooth crowns with an enamel tint; teeth remain behind the lips.
# A distinct dark inner mouth and tongue avoid seeing straight through Red when speaking.
wui=len(alluv);alluv.append(wu)
for g,t in [('helper-upper-teeth',5),('helper-lower-teeth',5),('helper-tongue',9)]:
    for f in groups[g]:append([(v,wui) for v,_ in f],t)
# One Catmull-Clark step on welded topology; seam-split UVs only AFTER limit-surface positions
# and normals. Blink, smile and speech use exactly the same subdivision stencil as the skin.
a=np.array(allp); uv=np.array(alluv); faces=[[v for v,_ in f] for f in quads]; unique=sorted(set(v for f in faces for v in f)); ids={v:i for i,v in enumerate(unique)};a=a[unique];faces=[[ids[v] for v in f] for f in faces];fp=np.array([a[f].mean(0) for f in faces]);edges=defaultdict(list);vfaces=defaultdict(list);vedges=defaultdict(set)
for j,f in enumerate(faces):
    for k,v in enumerate(f):
        e=tuple(sorted((v,f[(k+1)%len(f)])));edges[e].append(j);vedges[v].add(e);vedges[f[(k+1)%len(f)]].add(e);vfaces[v].append(j)
keys=list(edges);ei={e:i+len(a) for i,e in enumerate(keys)}
V=[]
for v in range(len(a)):
    adj=vfaces[v]; es0=vedges[v]; bnd=[a[e[0] if e[1]==v else e[1]] for e in es0 if len(edges[e])==1];n=len(adj)
    if bnd:V.append(.75*a[v]+.25*np.mean(bnd,axis=0));continue
    mids=np.mean([a[list(e)].mean(0) for e in es0],axis=0);V.append((fp[adj].mean(0)+2*mids+(n-3)*a[v])/n)
V.extend([(a[x]+a[y]+fp[ff].sum(0))/(2+len(ff)) if len(ff)>1 else .5*(a[x]+a[y]) for (x,y),ff in edges.items()]);offset=len(V);V.extend(fp);V=np.array(V)
idx=[]; expanded=[];tex=[];zone=[];seen={};normal=np.zeros((len(V),3));
for j, (f,orig,t) in enumerate(zip(faces,quads,kinds)):
    u=uv[[i for _,i in orig]];cu=u.mean(0);k=len(f)
    for i,v in enumerate(f):
        i1=(i+1)%k;im=(i-1)%k;poly=[v,ei[tuple(sorted((v,f[i1])))],offset+j,ei[tuple(sorted((v,f[im])))]]; chart=[u[i],(u[i]+u[i1])*.5,cu,(u[i]+u[im])*.5];ii=[]
        for a0,b in zip(poly,chart):
            key=(a0,t,tuple(np.round(b,6)))
            if key not in seen:seen[key]=len(expanded);expanded.append(a0);tex.append(b);zone.append(t)
            ii.append(seen[key])
        for x0,y0,z0 in [(0,1,2),(0,2,3)]:
            idx.extend([ii[x0],ii[y0],ii[z0]]);s,v0,r=[poly[z] for z in (x0,y0,z0)];no=np.cross(V[v0,:3]-V[s,:3],V[r,:3]-V[s,:3]);normal[[s,v0,r]]+=no
N=normal/np.maximum(1e-12,np.linalg.norm(normal,axis=1,keepdims=True));arr=V[expanded];uv=np.array(tex);kinds=np.array(zone)
def rawfile(file,data,fmt):np.asarray(data,dtype=fmt).tofile(dst/file)
rawfile('p.bin',arr[:,:3],'<f4');rawfile('n.bin',N[expanded],'<f4');rawfile('uv.bin',uv,'<f4');rawfile('m.bin',arr[:,3:],'<f4');rawfile('k.bin',kinds,'u1');rawfile('i.bin',idx,'<u4');atlas.save(dst/'face-atlas.jpg',quality=91,optimize=True,subsampling=0)
print('Welded limit head:',len(arr),'vertices;',len(idx)//3,'triangles before distance meshes;', (dst/'face-atlas.jpg').stat().st_size,'atlas bytes')
# Layered short hair, fitted on the same sculpt, compressed under the cap. Card edges follow the
# strand alpha rather than an opaque wedge. The root remains dark behind the clipped tips.
hp,hu,hfaces=proxy(src,obj,'short02',p);hp=(hp-center)*scale
lift=np.clip((hp[:,1]-.05)/.5,0,1);hp[:,1]-=.25*lift;hp[:,0]*=1-.12*lift;hp[:,2]*=1-.14*lift
hp[:,1]+=.09*np.clip((-.12-hp[:,1])/.62,0,1);hp[:,2]-=.025
hseen={};hv=[];huv=[];hi=[];hn=np.zeros_like(hp)
for tri in triangles(hfaces):
    vi=np.array([v for v,_ in tri]);a,b,c=hp[vi];nn=np.cross(b-a,c-a);hn[vi]+=nn
    for v,u in tri:
        if (v,u) not in hseen:hseen[v,u]=len(hv);hv.append(v);huv.append(hu[u])
        hi.append(hseen[v,u])
hn/=np.maximum(1e-12,np.linalg.norm(hn,axis=1,keepdims=True));
def encoded(a,fmt,scale=1):return base64.b64encode(np.asarray(np.round(np.asarray(a)*scale),dtype=fmt).tobytes()).decode('ascii')
def img64(im,fmt,**opts):
    out=io.BytesIO();im.save(out,format=fmt,**opts);return base64.b64encode(out.getvalue()).decode('ascii')
hair=Image.open(src/'short02_diffuse.png').convert('RGBA').resize((1024,1024),Image.Resampling.LANCZOS);hair0=np.array(hair,dtype=float);lum=hair0[:,:,:3]@np.array([.26,.63,.11]);hair0[:,:,:3]=np.stack((lum*.54+8,lum*.44+6,lum*.38+6),axis=2);hair=Image.fromarray(np.uint8(np.clip(hair0,0,255)));nm=Image.open(src/'short02_normal.png').convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
hair,nm,huv,hpx,hnx,hi=add_fringe(hair,nm,huv,hp[hv],hn[hv],hi,P,body)
(dst/'hair.json').write_text(json.dumps(dict(position=encoded(hpx,'<i2',16000),normal=encoded(hnx,'i1',127),uv=encoded(huv,'<u2',65535),index=encoded(hi,'<u2'),map=img64(hair,'WEBP',quality=88,method=5),normalMap=img64(nm,'WEBP',quality=82,method=5)),separators=(',',':'))+'\n')
print('Cutout groom:',len(hv),'vertices;',len(hi)//3,'triangles.',hp.min(0),hp.max(0))
