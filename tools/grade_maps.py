"""Make the Set II and Set III world-map pictures from art/world-map.jpg by colour grading.

    python tools/grade_maps.py

Set II (Primordial): lush, steamy prehistoric greens and a warm turquoise sea.
Set III (Deep earth): the same ground as a dark underworld: deep navy rock, glowing cyan ridges, a black abyss and magma in the east.
"""
import pathlib
import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = Image.open(ROOT / "art" / "world-map.jpg").convert("RGB")
a = np.asarray(src).astype(np.float32) / 255
H, W, _ = a.shape
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = .3 * r + .59 * g + .11 * b
sea = (b > r + .06) & (b > g - .02)                       # the blue water
sea = np.asarray(Image.fromarray((sea * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32) / 255
yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W]).reshape(2, 1, 1) * np.array([250, 400]).reshape(2, 1, 1)

def save(arr, name):
    Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8)).save(ROOT / "art" / name, quality=87, optimize=True, progressive=True)

# ---- Set II: Primordial ----
land = (1 - sea)[..., None]
emer = np.stack([.10 + lum * .55, .22 + lum * .62, .08 + lum * .32], -1)              # deep fern green, shaded by the old relief
p = a * .45 + emer * .55
p = p * (1 - land) + land * p                                                        # (land only; sea below)
p = p * (1 - .6 * sea[..., None]) + .6 * sea[..., None] * np.stack([.05 + lum * .25, .35 + lum * .45, .36 + lum * .4], -1)   # warm teal shallows
haze = np.exp(-((xx - 320) ** 2 / 1600 + (yy - 66) ** 2 / 1000))[..., None]
p = p * (1 - .35 * haze) + haze * np.array([.85, .35, .1]) * .35                        # volcanic glow in the north-east
steam = np.asarray(Image.fromarray((np.random.default_rng(4).random((H // 24, W // 24)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
p = p + (steam[..., None] - .5) * .06 + .02                                          # steamy, uneven light
save(p, "world-map-2.jpg")

# ---- Set III: Deep earth ----
edge = np.asarray(src.convert("L").filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
rock = np.stack([.05 + lum * .22, .07 + lum * .25, .14 + lum * .38], -1)               # dark blue-grey rock, shaded by the old relief
glow = np.clip(edge * 4, 0, 1)[..., None] * np.array([.15, .85, .9]) * .55               # cyan glow along ridges and coasts
abyss = np.stack([.0 + lum * .05, .02 + lum * .08, .06 + lum * .2], -1)                 # near-black water, a little relief left
q = rock * (1 - sea[..., None]) + abyss * sea[..., None] + glow
mag = np.exp(-((xx - 322) ** 2 / 900 + (yy - 66) ** 2 / 700))[..., None]                 # magma sea where the volcano was
q = q + mag * np.array([1.0, .35, .05]) * .9
vent = np.exp(-((xx - 200) ** 2 / 2600 + (yy - 190) ** 2 / 900))[..., None]              # warm vent field in the south
q = q + vent * np.array([.25, .12, .04])
save(q, "world-map-3.jpg")
print("wrote art/world-map-2.jpg and art/world-map-3.jpg")
