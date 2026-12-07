"""Makes the small images used on the Professional Room's furniture: public/scene/tex/board-*, screen-*, slide-*, oled.webp.

    python scripts/build-pro-assets.py     (needs: pillow)
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / "public/media"
TEX = ROOT / "public/scene/tex"

BOARD = {
    "cart": "SHOPPINGCART-BLACK.png", "granny": "GRANNYCART-BLACK.png", "wics": "WICS_DESIGN_FRONT.png",
    "mirrors": "AACCATALOGUE-03.jpg", "shirts": "SHIRT_MOCKUP_FINAL.jpg", "sign": "Screenshot-2026-05-10-at-6.26.38PM.png",
    "tote": "Screenshot-2026-09-04-at-12.37.37PM.png", "instruments": "Screenshot-2026-11-10-at-2.46.59PM.png",
    "turnoff": "Screenshot-2026-09-19-at-2.02.38PM.png", "catalogue": "Screenshot-2026-05-10-at-6.28.55PM.png",
}
SCREENS = {
    "stockroom": "Screenshot-2026-10-27-at-11.16.24AM.png", "tonton": "Screenshot-2025-12-15-at-10.53.56AM.png",
    "fff": "ffflanding.webp", "tuner": "Screenshot-2026-09-24-at-3.29.04PM.png",
}
SLIDES = {"1": "IMG_2823.JPG", "2": "EBIENAIME_0K1A0176.jpg", "3": "TMMNGUYEN_055A5724.jpg", "4": "TMMNGUYEN_055A5728.jpg"}
# The little screens in the workshop photo: left, top, width, height.
OLEDS = [(585, 30, 90, 50), (1500, 40, 90, 55), (140, 280, 105, 60), (1505, 310, 110, 60), (372, 825, 105, 60),
         (1322, 810, 105, 72), (1885, 815, 100, 62), (385, 1165, 95, 62), (868, 1200, 95, 58), (1358, 1182, 95, 62)]


def flat(path):
    image = Image.open(path).convert("RGBA")
    paper = Image.new("RGBA", image.size, "#ffffff")
    return Image.alpha_composite(paper, image).convert("RGB")


def save(image, name, size, quality=82):
    image.thumbnail((size, size), Image.LANCZOS)
    image.save(TEX / name, "WEBP", quality=quality, method=6)


for name, src in BOARD.items():
    save(flat(MEDIA / src), f"board-{name}.webp", 640)
for name, src in SCREENS.items():
    save(flat(MEDIA / src), f"screen-{name}.webp", 1100)
for name, src in SLIDES.items():
    save(flat(MEDIA / src), f"slide-{name}.webp", 1400)

photo = Image.open(MEDIA / "EBIENAIME_0K1A0142.jpg").convert("RGB")
scale = photo.width / 2000
atlas = Image.new("RGB", (5 * 128, 2 * 80))
for i, (x, y, w, h) in enumerate(OLEDS):
    crop = photo.crop((round(x * scale), round(y * scale), round((x + w) * scale), round((y + h) * scale))).resize((128, 80), Image.LANCZOS)
    atlas.paste(crop, ((i % 5) * 128, (i // 5) * 80))
atlas.save(TEX / "oled.webp", "WEBP", quality=88, method=6)
