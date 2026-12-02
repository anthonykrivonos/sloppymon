"""Pack *elevation residuals* at their measured 18.09m spacing, not lit imagery.
Usage: python tools/bake-lodge-detail.py <R2-512-float-tiff> <nested-608x448-float-tiff> <new-js>
Only the authoring step needs Pillow. The renderer needs neither Python nor the network.
"""
import base64, hashlib, math, sys, textwrap
from pathlib import Path
from PIL import Image
coarse, fine, out = map(Path, sys.argv[1:4])
a, b = Image.open(coarse), Image.open(fine)
assert a.mode == b.mode == 'F' and a.size == (512, 512) and b.size == (608, 448)
sx, sy, _ = a.tag_v2[33550]; _, _, _, x0, y0, _ = a.tag_v2[33922]
fsx, fsy, _ = b.tag_v2[33550]; _, _, _, fx, fy, _ = b.tag_v2[33922]
assert abs(sx / fsx - 4) < 1e-5 and abs(sy / fsy - 4) < 1e-5
assert abs((fx - x0) / sx - 298) < 1e-5 and abs((y0 - fy) / sy - 294) < 1e-5
assert min(b.getextrema()) > 0
A, B = a.load(), b.load(); w,h=b.size
buf=bytearray(); acc=bits=0
def put(v,n):
    global bits,acc
    acc |= v << bits; bits += n
    while bits>=8:
        buf.append(acc & 255); acc >>= 8; bits-=8
prev=[0]*w
for j in range(h):
    row=[0]*w; z=294+(j+.5)/4-.5; iz=math.floor(z); v=z-iz
    for i in range(w):
        x=298+(i+.5)/4-.5; ix=math.floor(x); u=x-ix
        lo=round(A[ix,iz])*(1-u)+round(A[ix+1,iz])*u
        hi=round(A[ix,iz+1])*(1-u)+round(A[ix+1,iz+1])*u
        delta=round(B[i,j]-(lo*(1-v)+hi*v));row[i]=delta
        left=row[i-1] if i else 0; up=prev[i]; ul=prev[i-1] if i else 0
        pred=max(min(left,up),min(max(left,up),left+up-ul));d=delta-pred
        sym=2*d if d>=0 else -2*d-1
        # Rice-2, low-order bit first, zero run followed by a one and two remainder bits.
        put(0,sym>>2);put(1,1);put(sym&3,2)
    prev=row
if bits: buf.append(acc&255)
enc=base64.b64encode(buf).decode();head='// Generated from nested USGS 3DEP float elevations; never a photograph or hillshade.\n'
head+='// Coarse SHA-256: '+hashlib.sha256(coarse.read_bytes()).hexdigest()+'\n// Detail SHA-256: '+hashlib.sha256(fine.read_bytes()).hexdigest()+'\n'
out.write_text(head+'export const encoded =\n  '+" +\n  ".join(repr(s) for s in textwrap.wrap(enc,512))+';\n');print(w*h,'residuals;',len(buf),'bytes before base64')
