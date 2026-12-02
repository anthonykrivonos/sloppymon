"""Offline: extract a small scalar relief tile, not a photograph or a normal with baked light.
Source: Amal Kumar, Marble Cliff 05, Poly Haven, CC0. See docs/RANGE-SURVEY.md.
Usage: python tools/bake-cliff-joints.py <original 1k 16-bit displacement PNG> <new js>.
"""
import base64,hashlib,sys,textwrap
from pathlib import Path
from PIL import Image
src,dst=map(Path,sys.argv[1:3]); b=src.read_bytes(); digest=hashlib.sha256(b).hexdigest();assert digest=='ff42aabd9538c79e6b433b4669c855f4101a7661faf2c2905cb011a1fd3c59ef'
im=Image.open(src).convert('F').resize((128,128),Image.Resampling.LANCZOS)
data=bytes(max(0,min(255,round((v-40000)*255/21000))) for v in im.getdata());s=base64.b64encode(data).decode()
dst.write_text('// Adapted scalar displacement only: Amal Kumar, Marble Cliff 05 (Poly Haven, CC0).\n// SHA-256 of source: '+digest+'\nexport const jointHeight=\n  '+" +\n  ".join(repr(x) for x in textwrap.wrap(s,512))+';\n')
