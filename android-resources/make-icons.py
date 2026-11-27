"""Generates launcher icons + splash images from resources/icon-art.png (transparent artwork)."""
from pathlib import Path
from PIL import Image, ImageDraw
ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / 'android/app/src/main/res'
art = Image.open(ROOT / 'resources/icon-art.png').convert('RGBA')

def fit(img, box):
    w, h = img.size; s = min(box / w, box / h)
    return img.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)

def centered(size, content, bg=(0, 0, 0, 0)):
    c = Image.new('RGBA', (size, size), bg)
    c.alpha_composite(content, ((size - content.width) // 2, (size - content.height) // 2))
    return c

DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for d, k in DENS.items():
    out = RES / f'mipmap-{d}'; out.mkdir(parents=True, exist_ok=True)
    fg = round(108 * k)  # adaptive canvas 108dp; artwork kept inside the 66dp safe zone
    centered(fg, fit(art, round(62 * k))).save(out / 'ic_launcher_foreground.png')
    n = round(48 * k)
    sq = Image.new('RGBA', (n, n), (0, 0, 0, 0)); m = Image.new('L', (n, n), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, n - 1, n - 1), radius=round(n * 0.22), fill=255)
    sq.paste(Image.new('RGBA', (n, n), (255, 255, 255, 255)), (0, 0), m)
    sq.alpha_composite(fit(art, round(n * 0.78)), ((n - fit(art, round(n * 0.78)).width) // 2, (n - fit(art, round(n * 0.78)).height) // 2))
    sq.save(out / 'ic_launcher.png')
    rd = Image.new('RGBA', (n, n), (0, 0, 0, 0)); m2 = Image.new('L', (n, n), 0)
    ImageDraw.Draw(m2).ellipse((0, 0, n - 1, n - 1), fill=255)
    rd.paste(Image.new('RGBA', (n, n), (255, 255, 255, 255)), (0, 0), m2)
    a2 = fit(art, round(n * 0.66)); rd.alpha_composite(a2, ((n - a2.width) // 2, (n - a2.height) // 2))
    rd.save(out / 'ic_launcher_round.png')

BG = (253, 252, 247, 255)  # --bg light
for f in RES.glob('drawable*/splash.png'):
    w, h = Image.open(f).size
    c = Image.new('RGBA', (w, h), BG); a = fit(art, round(min(w, h) * 0.42))
    c.alpha_composite(a, ((w - a.width) // 2, (h - a.height) // 2))
    c.convert('RGB').save(f)
print('icons + splash generated')
