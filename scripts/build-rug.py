"""Cuts the rug out of its white product-photo background: public/scene/tex/rug.webp.

    python scripts/build-rug.py     (needs: numpy scipy pillow)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT.parent / "products-6x8-Vintage-Egyptian-Serapi-Rug-71940-rotated.webp"
OUT = ROOT / "public/scene/tex/rug.webp"

image = Image.open(SOURCE).convert("RGB")
pixels = np.asarray(image)
near_white = pixels.min(axis=2) > 236

# Only white connected to the photo's edge is background, so pale wool inside the rug stays.
labels, _ = ndimage.label(near_white)
edge = np.unique(np.r_[labels[0], labels[-1], labels[:, 0], labels[:, -1]])
background = np.isin(labels, edge[edge > 0])
rug = ndimage.binary_fill_holes(ndimage.binary_opening(~background, iterations=2))
rug = ndimage.binary_erosion(rug, iterations=1)

alpha = Image.fromarray((rug * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
cutout = image.copy()
cutout.putalpha(alpha)
ys, xs = np.where(rug)
cutout = cutout.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
cutout.thumbnail((1400, 1400), Image.LANCZOS)
cutout.save(OUT, "WEBP", quality=84, method=6)
print(f"{cutout.width}x{cutout.height}, {OUT.stat().st_size / 1e3:.0f} KB")
