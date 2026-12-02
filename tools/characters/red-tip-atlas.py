"""Bake the small Red-specific end packets. No photos, source pack or runtime generator needed.
Usage: python3 tools/characters/red-tip-atlas.py src/art/actors/hero/red-tips.json (Pillow only).
"""
from pathlib import Path
import base64, io, json, math, random, sys
from PIL import Image, ImageDraw

rng = random.Random(73914)
canvas = Image.new('RGBA', (256,1024), (58,44,36,0))
for slot in range(8):
    # One packet is a few related locks. A geometry ribbon bends the whole packet; fibres
    # first gather, then fan out to separate ends. No rectangular chop at one common length.
    im=Image.new('RGBA',(384,768),(59,45,36,0)); dr=ImageDraw.Draw(im)
    groups=[(-.62,.16,.68),(-.29,.20,.87),(.12,.18,.97),(.47,.20,.73),(.70,.11,.60)]
    phases=[rng.uniform(-1.2,1.2) for _ in groups]
    for layer, density in [(0,330),(1,210)]:
        for j in range(density):
            k=rng.randrange(len(groups)); centre,spread,end=groups[k]; shift=phases[k]
            root=max(-.997,min(.997,rng.gauss(centre,spread*1.4)));at_end=max(-.95,min(.95,centre+.12*shift+rng.gauss(0,.08)))
            length=min(.989,max(.43,end+rng.uniform(-.16,.06)-.19*abs(root-centre)))
            phase=rng.random()*math.tau; mel=max(0.,min(1.,rng.gauss(.43,.28))); warm=rng.uniform(-2,3)
            co=(round(34+48*mel+warm),round(27+37*mel),round(25+30*mel-warm*.3));alpha=rng.randint(181,254) if layer else rng.randint(153,232)
            basewidth=rng.uniform(2.1,4.9) if layer else rng.uniform(4.1,6.6);prev=None
            for l in range(32):
                t=l/31; smooth=t*t*(3-2*t);y=length*t
                x=root*(1-smooth)+at_end*smooth+ (.12*shift+.045*math.sin(3*t+phase))*math.sin(math.pi*t)+.015*math.sin(8*t+phase)*t
                pt=((x*.48+.5)*383,y*767); tip=min(1.,(1.-t)*6.5);width=max(1,round(basewidth*(.97-.43*t)*tip))
                if prev:dr.line([prev,pt],fill=(*co,round(alpha*(.86+.14*tip))),width=width)
                prev=pt
    canvas.paste(im.resize((128,256),Image.Resampling.LANCZOS),((slot%2)*128,(slot//2)*256))
# A lock is only a few pixels across even at talking distance; keep its coverage mip-stable.
canvas=canvas.resize((112,448),Image.Resampling.LANCZOS)
canvas.putalpha(canvas.getchannel('A').point(lambda v:round(v/17)*17))
out=io.BytesIO();canvas.save(out,'WEBP',quality=63,alpha_quality=62,method=6)
Path(sys.argv[1]).write_text(json.dumps(base64.b64encode(out.getvalue()).decode('ascii'))+'\n')
