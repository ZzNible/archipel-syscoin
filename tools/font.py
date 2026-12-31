# The letters of the small games: Latin letters with French accents, weights 400 to 700 only.   python font.py <in.woff2> <out.woff2>
import sys, os
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
src, out = sys.argv[1:3]
chars = ''.join(chr(c) for c in range(0x20, 0x7f)) + '\u00a0«»·×%°–’‘“”…‹›−ÀÂÇÉÈÊËÎÏÔŒÙÛÜàâäçéèêëîïôöœùûüÿ'
f = TTFont(src); o = subset.Options(); o.layout_features = ['kern', 'tnum', 'calt', 'ccmp', 'locl']; o.hinting = False; o.notdef_outline = True; o.name_IDs = [1, 2]
s = subset.Subsetter(o); s.populate(text=chars); s.subset(f); f.save('/tmp/p.ttf') if 0 else None
f.flavor = None; f.save('tmp.ttf'); f = TTFont('tmp.ttf'); f = instancer.instantiateVariableFont(f, {'wght': (400, 400, 700)}); f.flavor = 'woff2'; f.save(out); os.remove('tmp.ttf'); print(os.path.getsize(out))
