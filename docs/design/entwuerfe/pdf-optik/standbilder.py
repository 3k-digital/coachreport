"""Erzeugt Platzhalter-Standbilder ohne Personen für das Muster-PDF.

Wegwerf-Code. Die Bilder zeigen einen gezeichneten Hang mit Spur, damit das PDF
mit JPEG-Dateien in realistischer Größe arbeitet (960 px an der langen Kante,
Rauschen wie bei einem echten Videobild).

Aufruf: python standbilder.py  (schreibt nach ./standbilder/)
"""

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).parent / "standbilder"
OUT.mkdir(exist_ok=True)


def bild(w: int, h: int, seed: int, zeit: str) -> Image.Image:
    rnd = random.Random(seed)
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    horizont = int(h * rnd.uniform(0.18, 0.32))
    # Himmel
    for y in range(horizont):
        t = y / max(horizont, 1)
        d.line([(0, y), (w, y)], fill=(int(120 + 60 * t), int(160 + 50 * t), int(205 + 30 * t)))
    # Bergkante
    pts = [(0, horizont)]
    x = 0
    while x < w:
        x += rnd.randint(40, 120)
        pts.append((x, horizont - rnd.randint(0, int(h * 0.12))))
    pts += [(w, horizont), (w, h), (0, h)]
    d.polygon(pts, fill=(150, 160, 175))
    # Hang
    for y in range(horizont, h):
        t = (y - horizont) / max(h - horizont, 1)
        g = int(232 + 18 * t)
        d.line([(0, y), (w, y)], fill=(g - 6, g - 2, g))
    # Spur in Kurven
    phase = rnd.uniform(0, math.pi)
    spur = []
    for i in range(200):
        t = i / 199
        y = horizont + 10 + t * (h - horizont - 10)
        x = w / 2 + math.sin(t * 7 + phase) * w * (0.08 + 0.25 * t)
        spur.append((x, y))
    d.line(spur, fill=(196, 204, 214), width=max(3, w // 160))
    # Markierungsstangen
    for _ in range(4):
        sx = rnd.randint(int(w * 0.1), int(w * 0.9))
        sy = rnd.randint(horizont + 20, h - 40)
        d.line([(sx, sy), (sx, sy - h // 14)], fill=(208, 40, 28), width=max(2, w // 240))
    img = img.filter(ImageFilter.GaussianBlur(1.2))
    # Sensorrauschen, damit JPEG so groß wird wie bei echten Videobildern
    rausch = Image.effect_noise((w, h), 40).convert("RGB")
    img = Image.blend(img, rausch, 0.16)
    d = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("arial.ttf", max(16, w // 36))
    except OSError:
        font = ImageFont.load_default()
    d.text((w * 0.04, h * 0.94), f"Platzhalter · {zeit}", fill=(40, 48, 56), font=font, anchor="ls")
    return img


ZEITEN = ["0:03,12", "0:04,28", "0:06,04", "0:07,16", "0:09,20", "0:11,08"]
for i, zeit in enumerate(ZEITEN):
    bild(960, 540, i, zeit).save(OUT / f"quer-{i + 1}.jpg", quality=85)
    bild(540, 960, 100 + i, zeit).save(OUT / f"hoch-{i + 1}.jpg", quality=85)

for p in sorted(OUT.glob("*.jpg")):
    print(p.name, p.stat().st_size // 1024, "KB")
