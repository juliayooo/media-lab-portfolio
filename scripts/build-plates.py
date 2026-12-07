"""Cuts the two plate designs out of ../PLATETEX.ai: public/scene/tex/plate-flower.webp and plate-teal.webp.

    python scripts/build-plates.py     (needs: pymupdf numpy scipy pillow)
"""
from pathlib import Path

import fitz
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT.parent / "PLATETEX.ai"  # .ai files saved with PDF compatibility open as PDFs
SIZE = 768
SPLIT_X = 550  # the flower is left of this point on the artboard, the teal plate right of it

page = fitz.open(stream=SOURCE.read_bytes(), filetype="pdf")[0]
for name, clip in (("flower", fitz.Rect(0, 0, SPLIT_X, page.rect.height)), ("teal", fitz.Rect(SPLIT_X, 0, page.rect.width, page.rect.height))):
    shot = page.get_pixmap(matrix=fitz.Matrix(3, 3), clip=clip, alpha=True)
    rgba = np.frombuffer(shot.samples, np.uint8).reshape(shot.height, shot.width, 4).copy()
    art = (rgba[..., 3] > 128) & (rgba[..., :3].min(axis=2) < 235)

    # The gaps in the artwork are the plate's white glaze, so fill them in within the outline.
    outline = ndimage.binary_fill_holes(ndimage.binary_closing(art, iterations=9))
    labels, count = ndimage.label(outline)
    outline = labels == (np.argmax(ndimage.sum(outline, labels, range(1, count + 1))) + 1)
    color = np.where(art[..., None], rgba[..., :3], 250)

    ys, xs = np.where(outline)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    side = max(x1 - x0, y1 - y0)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    box = (cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side)
    alpha = Image.fromarray((outline * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))
    out = Image.fromarray(color.astype(np.uint8)).convert("RGBA")
    out.putalpha(alpha)
    out = out.crop(box).resize((SIZE, SIZE), Image.LANCZOS)
    path = ROOT / f"public/scene/tex/plate-{name}.webp"
    out.save(path, "WEBP", quality=88, method=6)
    print(name, f"{path.stat().st_size / 1e3:.0f} KB")
