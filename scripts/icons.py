#!/usr/bin/env python3
"""Draws the knight launcher icon and dark splash screens into android/app/src/main/res. Needs Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw

RES = Path(__file__).resolve().parent.parent / 'android/app/src/main/res'
BG, FG = (21, 25, 26, 255), (111, 191, 143, 255)
# Knight outline on a 100x100 grid, facing left.
KNIGHT = [(28,82),(31,70),(40,62),(47,52),(48,45),(38,50),(32,57),(24,56),(20,49),(27,40),(33,28),(42,21),
          (43,10),(51,18),(56,11),(59,20),(69,28),(74,40),(75,54),(71,66),(70,82)]
BASE = (24, 84, 76, 92)

def knight(size, scale, bg=(0, 0, 0, 0), shape=None):
    n = size * 4
    img = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if shape == 'circle': d.ellipse((0, 0, n - 1, n - 1), fill=bg)
    elif shape == 'square': d.rounded_rectangle((0, 0, n - 1, n - 1), radius=n // 5, fill=bg)
    k, o = n * scale / 100, n * (1 - scale) / 2
    d.polygon([(o + x * k, o + y * k) for x, y in KNIGHT], fill=FG)
    d.rounded_rectangle([o + BASE[0]*k, o + BASE[1]*k, o + BASE[2]*k, o + BASE[3]*k], radius=3*k, fill=FG)
    d.ellipse([o + 39*k, o + 29*k, o + 45*k, o + 35*k], fill=BG)
    return img.resize((size, size), Image.LANCZOS)

for name, f in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    d = RES / f'mipmap-{name}'
    knight(round(48 * f), .86, BG, 'square').save(d / 'ic_launcher.png', optimize=True)
    knight(round(48 * f), .74, BG, 'circle').save(d / 'ic_launcher_round.png', optimize=True)
    knight(round(108 * f), .56).save(d / 'ic_launcher_foreground.png', optimize=True)

for p in RES.glob('drawable*/splash.png'):
    w, h = Image.open(p).size
    img = Image.new('RGB', (w, h), BG[:3])
    k = knight(min(w, h) // 3, 1.0)
    img.paste(k, ((w - k.width) // 2, (h - k.height) // 2), k)
    img.save(p, optimize=True)

(RES / 'values/ic_launcher_background.xml').write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#15191A</color>\n</resources>\n')
