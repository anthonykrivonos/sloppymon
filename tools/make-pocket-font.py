"""Build the game's original small 5×7 display typeface; no cartridge or commercial font data."""
from pathlib import Path
import base64,tempfile
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
root=Path(__file__).resolve().parents[1]
letters='A:0e11111f111111 B:1e11111e11111e C:0f10101010100f D:1e11111111111e E:1f10101e10101f F:1f10101e101010 G:0f10101711110f H:1111111f111111 I:0e04040404040e J:0702020212120c K:11121418141211 L:1010101010101f M:111b1515111111 N:11191513111111 O:0e11111111110e P:1e11111e101010 Q:0e11111115120d R:1e11111e141211 S:0f10100e01011e T:1f040404040404 U:1111111111110e V:11111111110a04 W:1111111515150a X:11110a040a1111 Y:11110a04040404 Z:1f01020408101f'
small='a:00000e010f110f b:10101e1111111e c:00000f1010100f d:01010f1111110f e:00000e111f100f f:0609091c080808 g:00000f11110f01 h:10101e11111111 i:04000c0404040e j:02000602020212 k:10101214181412 l:0c04040404040e m:00001a15151515 n:00001e11111111 o:00000e1111110e p:00001e11111e10 q:00000f11110f01 r:00001619101010 s:00000f100e011e t:08081c08080906 u:0000111111110f v:00001111110a04 w:0000111115150a x:0000110a040a11 y:00001111110f01 z:00001f0204081f'
nums='0:0e11131519110e 1:040c040404040e 2:0e11010204081f 3:1e01010e01011e 4:02060a121f0202 5:1f10101e01011e 6:0e10101e11110e 7:1f010204080808 8:0e11110e11110e 9:0e11110f01010e'
glyphs={k:[int(v[i:i+2],16) for i in range(0,len(v),2)] for pair in (letters+' '+small+' '+nums).split() for k,v in [pair.split(':')]}
glyphs.update({' ':[],'.':[0,0,0,0,0,0,4],',':[0,0,0,0,0,4,4,8],':':[0,0,4,0,0,4,0],';':[0,0,4,0,0,4,8],'-':[0,0,0,31,0,0,0],'/':[1,2,2,4,8,8,16],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],'+':[0,4,4,31,4,4,0],"' ".strip():[4,4,0,0,0,0,0],'’':[4,4,8,0,0,0,0],'(': [2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8], 'é':[2,4,14,17,31,16,15],'É':[2,4,31,16,30,16,31],'×':[0,0,17,10,4,10,17],'▼':[0,0,31,14,4,0,0],'▶':[0,16,24,28,24,16,0], '→':[0,4,2,31,2,4,0]})
name=lambda c:'uni%04X'%ord(c);order=['.notdef']+[name(c) for c in glyphs];out={};metrics={}
for c,rows in [('',[]),*glyphs.items()]:
 p=TTGlyphPen(None)
 for y,row in enumerate(rows):
  for x in range(5):
   if row & (16>>x):
    a=x*100;b=(6-y)*100;p.moveTo((a,b));p.lineTo((a,b+100));p.lineTo((a+100,b+100));p.lineTo((a+100,b));p.closePath()
 n=name(c) if c else '.notdef';out[n]=p.glyph();metrics[n]=(600,0)
fb=FontBuilder(800,isTTF=True);fb.setupGlyphOrder(order);fb.setupCharacterMap({ord(c):name(c) for c in glyphs});fb.setupGlyf(out);fb.setupHorizontalMetrics(metrics);fb.setupHorizontalHeader(ascent=750,descent=-100);fb.setupNameTable({'familyName':'SloppyMon Pocket','styleName':'Regular','uniqueFontIdentifier':'SloppyMonPocket-1','fullName':'SloppyMon Pocket','psName':'SloppyMon-Pocket'});fb.setupOS2(sTypoAscender=750,sTypoDescender=-100,usWinAscent=750,usWinDescent=100);fb.setupPost();fb.setupMaxp();fb.font.recalcTimestamp=False;fb.font['head'].created=fb.font['head'].modified=3800000000;fb.font.flavor='woff'
from io import BytesIO
b=BytesIO();fb.save(b);encoded=base64.b64encode(b.getvalue()).decode();(root/'src/ui/pocket-font.css').write_text("@font-face{font-family:PocketInk;src:url(data:font/woff;base64,"+encoded+") format('woff');font-weight:400 900;font-display:swap;}\n");print(len(b.getvalue()),'font bytes')
