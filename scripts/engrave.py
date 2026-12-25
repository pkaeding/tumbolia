"""Turns a picture into an engraving: black lines on clear, thicker where the picture is darker.
python3 -I scripts/engrave.py in.jpg out.png width lines [left,top,right,bottom as shares]"""
import sys
import numpy as np
from PIL import Image, ImageOps, ImageFilter
src, out, width, lines = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
im = Image.open(src).convert('L')
if len(sys.argv) > 5:
    a = [float(x) for x in sys.argv[5].split(',')]
    im = im.crop((int(a[0] * im.width), int(a[1] * im.height), int(a[2] * im.width), int(a[3] * im.height)))
s = 3; w = width * s; h = round(w * im.height / im.width)
im = ImageOps.autocontrast(im.resize((w, h), Image.LANCZOS), cutoff=2).filter(ImageFilter.UnsharpMask(6 * s, 120))
d = 1 - np.asarray(im, float) / 255
y, x = np.mgrid[0:h, 0:w]
def cut(c, cover): return np.abs((c % 1) - .5) * 2 > 1 - cover
bulge = np.asarray(im.filter(ImageFilter.GaussianBlur(14 * s)), float) / 255
c1 = y / h * lines + bulge * 2.4 + x / w * 3
c2 = (x * .75 + y * .66) / h * lines
ink = cut(c1, np.clip(d * 1.05, 0, .82)) | cut(c2, np.clip((d - .55) * 1.7, 0, .8))
ink[d < .06] = False
a = Image.fromarray((ink * 255).astype('uint8')).resize((width, h // s), Image.LANCZOS)
Image.merge('LA', (Image.new('L', a.size, 0), a.quantize(12).convert('L'))).save(out, optimize=True)
print(out, a.size)
