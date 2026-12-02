"""Offline authoring tool only. Run with Pillow: python bake-range-survey.py <original F32 TIFF> <new JS path>.
Source: USGS 3DEP bare-earth export, bbox -119.83,37.63,-119.42,37.93 (EPSG:4326), EPSG:32611, 512×512, bilinear, no rendering function. No runtime requests. Not a map of Kanto.
"""
from pathlib import Path
from PIL import Image
import base64,hashlib,sys,textwrap
src,dst=map(Path,sys.argv[1:3]); im=Image.open(src)
assert im.mode=='F' and im.size==(512,512) and im.getextrema()[0]>0
# The optional east strip overlaps the original crop by two columns. Together the two
# rectangles contain every sample used by the metric northwest transect, without a full TIFF.
strip='--east-strip' in sys.argv[3:]; rect=(396,248,494,454) if strip else (102,202,398,498)
cropped=im.crop(rect); width,height=cropped.size; raw=bytearray(); total=0
for y in range(height):
    prev=0
    for x in range(width):
        v=round(cropped.getpixel((x,y))); assert 0<v<5000
        d=v-prev;prev=v; word=d*2 if d>=0 else -2*d-1
        while word>=128: raw.append(128|(word&127));word>>=7
        raw.append(word);total+=1
enc=textwrap.wrap(base64.b64encode(raw).decode(),512)
shape=('export const width='+str(width)+', height='+str(height)+';' if strip else 'export const size='+str(width)+';')
dst.write_text('// Generated from USGS 3DEP bare-earth elevations, not shaded imagery. See public/NOTICE.txt.\n// Source SHA-256: '+hashlib.sha256(src.read_bytes()).hexdigest()+'\n'+shape+'\nexport const encoded=\n  '+" +\n  ".join(repr(s) for s in enc)+';\n');print(total,'whole-metre samples;',len(raw),'delta bytes;',len(''.join(enc)),'base64 characters')
