"""Draw the world map graphic as a physical elevation map: art/world-map.jpg

    pip install numpy scipy numba pillow
    python tools/generate_map.py [--draft]

How it works: land is pushed up along mountain ranges (`uplift`) while rivers carve it down (stream power erosion),
which is what gives real terrain its branching ridges and valleys. The result is coloured by height (green lowland,
yellow, brown, white peaks; deeper blues for deeper sea) and lit from the north-west.
There are no names, borders or markers in the picture. Saves the heights to _world-height.npy with --heights.
"""
import sys, pathlib
import numpy as np
from numba import njit
from scipy import ndimage as nd
from PIL import Image

W, H = 400, 250                       # map units
DRAFT = "--draft" in sys.argv
ROOT = pathlib.Path(__file__).resolve().parent.parent


def grid(k): return np.mgrid[0:H * k, 0:W * k] / k


def noise(yy, xx, scale, octaves=5, seed=0, ridged=False, gain=.5):
    r = np.random.default_rng(seed); tot = 0; amp, norm = 1.0, 0.0; px = xx[0, 1] - xx[0, 0]
    for _ in range(octaves):
        g = r.random((int(H / scale) + 5, int(W / scale) + 5))
        n = nd.map_coordinates(g, [yy / scale + 1.5, xx / scale + 1.5], order=3, mode="reflect")
        if ridged: n = (1 - np.abs(2 * n - 1)) ** 2
        tot = tot + amp * n; norm += amp; amp *= gain; scale /= 2
        if scale < px * 2: break
    return np.clip(tot / norm, 0, 1)


def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)


def ridge(yy, xx, pts, width):
    """1 on a range's crest line, falling away on both sides. pts are (x, y, height)."""
    out = np.zeros(xx.shape)
    for (a, b, u), (c, d, v) in zip(pts, pts[1:]):
        dx, dy = c - a, d - b; t = np.clip(((xx - a) * dx + (yy - b) * dy) / (dx * dx + dy * dy), 0, 1)
        q = np.hypot(xx - a - t * dx, yy - b - t * dy)
        out = np.maximum(out, (u + (v - u) * t) * np.exp(-(q / width) ** 1.5))
    return out


def world(k):
    """Coast (positive on land, in map units) and how fast each place is pushed up."""
    yy, xx = grid(k)
    x = xx + (noise(yy, xx, 60, 5, 1) - .5) * 62 + (noise(yy, xx, 14, 4, 2) - .5) * 11
    y = yy + (noise(yy, xx, 60, 5, 3) - .5) * 62 + (noise(yy, xx, 14, 4, 4) - .5) * 11
    e = lambda cx, cy, a, b, r=0: 1 - np.hypot(((x - cx) * np.cos(r) + (y - cy) * np.sin(r)) / a, (-(x - cx) * np.sin(r) + (y - cy) * np.cos(r)) / b)
    parts = [e(92, 62, 84, 50, .1) * 60, e(82, 126, 74, 52) * 56, e(216, 62, 92, 50) * 60, e(318, 66, 66, 52, .15) * 56,
             e(196, 146, 104, 76) * 76, e(318, 138, 72, 48, .1) * 52, e(302, 212, 10, 6) * 9, e(338, 218, 15, 8, -.4) * 11, e(366, 200, 8, 6) * 8, e(352, 236, 7, 4) * 6, e(30, 218, 12, 7, -.5) * 9]
    m = parts[0]
    for p in parts[1:]: g = 7.0; m = np.logaddexp(m / g, p / g) * g
    coast = m - 6 - 34 * np.exp(-(((x - 318) / 46) ** 2 + ((y - 214) / 26) ** 2)) * (1 - smooth(np.maximum.reduce(parts[6:10]), 0, 3))
    edge = np.minimum.reduce([xx, W - xx, yy, H - yy]); coast = np.minimum(coast, (edge - 8 - 9 * noise(yy, xx, 30, 4, 9)) * 1.3)
    rg = [ridge(y, x, [(30, 58, .5), (62, 38, .95), (100, 44, 1.0), (134, 40, .7)], 17),              # the north-west range
          ridge(y, x, [(150, 52, .75), (184, 34, 1.15), (220, 46, 1.2), (250, 36, .85), (272, 58, .5)], 16),     # the high cliffs
          ridge(y, x, [(206, 50, .8), (200, 82, .8), (170, 104, .75), (140, 108, .5)], 15),            # a spur down to the central highlands
          ridge(y, x, [(222, 90, .6), (240, 118, .5)], 13),
          ridge(y, x, [(352, 92, .45), (358, 124, .55), (340, 150, .4)], 13),                              # hills in the east
          ridge(y, x, [(150, 196, .2), (190, 206, .28), (226, 196, .2)], 12), ridge(y, x, [(296, 60, .5), (344, 52, .45)], 20)]
    up = np.maximum.reduce(rg) + .25 * (sum(rg) - np.maximum.reduce(rg))
    up = up * (.55 + .9 * noise(yy, xx, 26, 4, 5)) + .035 + .06 * noise(yy, xx, 50, 4, 6)
    up *= 1 - .8 * np.exp(-(((x - 60) / 34) ** 2 + ((y - 128) / 26) ** 2))          # the western wetland stays low
    return coast, up * (.12 + .88 * smooth(coast, 0, 17))


# ---------- erosion: route the water, then cut each stream bed (implicit, so big steps are safe) ----------
@njit(cache=True)
def route(z, sea, rec, order):
    """Priority flood from the sea: every cell gets the neighbour it drains to, in an order from the sea upwards."""
    h, w = z.shape; n = h * w; done = np.zeros(n, np.uint8); heap = np.empty(n, np.int64); key = np.empty(n, np.float64); m = 0; fz = z.copy().ravel()
    def_push = 0
    for i in range(n):
        r, c = i // w, i % w
        if sea[r, c] or r == 0 or c == 0 or r == h - 1 or c == w - 1:
            done[i] = 1; rec[i] = i
            j = m; m += 1; key_i = fz[i]
            while j > 0:
                p = (j - 1) >> 1
                if key[p] <= key_i: break
                key[j] = key[p]; heap[j] = heap[p]; j = p
            key[j] = key_i; heap[j] = i
    k = 0
    while m > 0:
        i = heap[0]; m -= 1; lk = key[m]; li = heap[m]; j = 0
        while True:
            a = 2 * j + 1
            if a >= m: break
            if a + 1 < m and key[a + 1] < key[a]: a += 1
            if key[a] >= lk: break
            key[j] = key[a]; heap[j] = heap[a]; j = a
        key[j] = lk; heap[j] = li
        order[k] = i; k += 1; r, c = i // w, i % w
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                a, b = r + dr, c + dc
                if (dr or dc) and 0 <= a < h and 0 <= b < w:
                    q = a * w + b
                    if not done[q]:
                        done[q] = 1; rec[q] = i
                        if fz[q] <= fz[i]: fz[q] = fz[i] + 1e-7
                        j = m; m += 1; key_i = fz[q]
                        while j > 0:
                            p = (j - 1) >> 1
                            if key[p] <= key_i: break
                            key[j] = key[p]; heap[j] = heap[p]; j = p
                        key[j] = key_i; heap[j] = q
    # steepest way down where there is one; the flood's own path only through hollows
    for i in range(n):
        if rec[i] == i: continue
        r, c = i // w, i % w; best = 0.0; bi = rec[i]
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                a, b = r + dr, c + dc
                if (dr or dc) and 0 <= a < h and 0 <= b < w:
                    s = (fz[i] - fz[a * w + b]) / (1.41421356 if dr and dc else 1.0)
                    if s > best: best = s; bi = a * w + b
        rec[i] = bi
    return fz


@njit(cache=True)
def carve(z, fz, rec, order, up, K, dt, dx, area):
    h, w = z.shape; n = h * w; f = z.ravel(); u = up.ravel(); o = np.argsort(fz)
    for i in range(n): area[i] = dx * dx
    for k in range(n - 1, -1, -1):
        i = o[k]
        if rec[i] != i: area[rec[i]] += area[i]
    for k in range(n):
        i = o[k]; j = rec[i]
        if j == i: continue
        d = dx * (1.41421356 if (i // w != j // w and i % w != j % w) else 1.0)
        q = K * dt * area[i] ** .45 / d; f[i] = (f[i] + u[i] * dt + q * f[j]) / (1 + q)


def simulate():
    z = None; levels = [(1, 220), (2, 90)] if DRAFT else [(1, 260), (2, 120), (4, 45)]
    for k, steps in levels:
        coast, up = world(k); sea = coast <= 0; yy, xx = grid(k)
        z = noise(yy, xx, 12, 5, 7) * .4 if z is None else nd.zoom(z, 2, order=1) + (noise(yy, xx, 3, 3, 8 + k) - .5) * .25
        z[sea] = 0; n = z.size; rec, order, area = np.empty(n, np.int64), np.empty(n, np.int64), np.empty(n)
        for _ in range(steps):
            fz = route(z, sea, rec, order); carve(z, fz, rec, order, up, .16, 2.0, 1 / k, area)
            z = z + .045 * k * nd.laplace(z) * (.5 if k > 1 else .4) ; z[sea] = 0
    route(z, sea, rec, order)
    return k, coast, z, area.reshape(z.shape)


def main():
    k, coast, z, area = simulate(); yy, xx = grid(k)
    z = np.maximum(z, 0) / np.percentile(z, 99.7)
    vol = (322, 66); r = np.hypot(xx - vol[0], (yy - vol[1]) * 1.05) + (noise(yy, xx, 9, 4, 20) - .5) * 3; a = np.arctan2(yy - vol[1], xx - vol[0])
    cone = np.clip(1 - r / 27, 0, 1) ** 1.7 * .98 * (1 - .14 * (np.sin(a * 17 + noise(yy, xx, 10, 4, 21) * 14) * .5 + .5) * smooth(r, 3, 12) * smooth(r, 27, 16)) - .3 * smooth(r, 4.2, 1.8)
    land = smooth(coast, -.18, .18); z = np.where(coast > 0, np.maximum(z, 0) + np.maximum(cone, 0) * (1 - .55 * np.clip(z, 0, 1)), 0)
    detail = (noise(yy, xx, 5, 4, 22, True) - .4) * smooth(z, .12, .6)
    if "--heights" in sys.argv: np.save(ROOT / "_world-height.npy", z.astype("float32"))

    # the sea floor: a shelf round the coast, a shallow bank in the south-east bay, then deep basins
    off = nd.distance_transform_edt(coast <= 0) / k; bank = np.exp(-(((xx - 330) / 52) ** 2 + ((yy - 214) / 30) ** 2))
    deep = (1 - np.exp(-off / 17)) * (1 - .72 * bank) + (noise(yy, xx, 40, 6, 23) - .5) * .3 * smooth(off, 1, 16)
    deep = np.clip(deep + (noise(yy, xx, 14, 5, 24, True) - .4) * .12 * smooth(off, 3, 16), 0, 1)

    # light: north-west main light plus two soft side lights, steeper than life so the relief reads at small size
    hh = np.where(coast > 0, z * 17 + detail * 1.5, -deep * 7); hh = nd.gaussian_filter(hh, .55 * k / 4)
    gy, gx = np.gradient(hh, 1 / k); nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
    def lit(az, alt):
        q, e = np.radians(az), np.radians(alt); return np.clip((-gx * np.sin(q) * np.cos(e) + gy * np.cos(q) * np.cos(e) + np.sin(e)) * nz, 0, 1)
    flat = np.sin(np.radians(45)); s = (.7 * lit(315, 45) + .15 * lit(265, 45) + .15 * lit(5, 45)) / flat
    big = nd.gaussian_filter(hh, 2.2 * k); by, bx = np.gradient(big, 1 / k); s = s + np.clip((-bx * -.7071 - by * .7071) * -1, -1, 1) * 0
    hollow = np.clip((nd.gaussian_filter(hh, 1.6 * k) - hh) * .09, -.14, .24)
    s = np.clip(1 + (s - 1) * np.where(coast > 0, 1.0, .55) - hollow * (coast > 0), .25, 1.5)

    C = lambda q: np.array([int(q[i:i + 2], 16) for i in (0, 2, 4)], float) / 255
    def ramp(v, stops): return np.stack([np.interp(v, [p for p, _ in stops], [C(q)[j] for _, q in stops]) for j in range(3)], -1)
    v = np.clip(z + detail * .05 + (noise(yy, xx, 18, 5, 25) - .5) * .05, 0, 1.3)
    rgb = ramp(v, [(0, "4f8f5b"), (.035, "6aa566"), (.09, "93bd73"), (.16, "c3d186"), (.25, "e9dc9a"), (.36, "e2bf7b"), (.48, "cb9759"), (.62, "a87145"), (.76, "8d6450"), (.87, "b3a39b"), (.97, "eceae8"), (1.1, "ffffff")])
    sea = ramp(deep, [(0, "b9e3e6"), (.1, "93d0dd"), (.24, "68b4cf"), (.42, "4594ba"), (.62, "2f75a2"), (.82, "215a88"), (1, "17446e")])
    warm, cool = np.array([1.04, 1.01, .94]), np.array([.86, .92, 1.1])       # sunlit slopes warm, shaded slopes cool
    t = smooth(s, .55, 1.15)[..., None]; rgb = rgb * s[..., None] * (cool + (warm - cool) * t); sea = sea * s[..., None]

    # rivers, from the water the erosion gathered: wider the more land drains into them
    q = np.where(coast > 0, area, 0); wd = np.clip((np.log10(q + 1) - 2.05) / 1.6, 0, 1); riv = np.zeros(z.shape)
    for lo, rad in ((.02, .0), (.3, .24), (.55, .42), (.8, .62)):
        m = wd > lo
        if m.any(): riv = np.maximum(riv, np.clip(1.25 - (nd.distance_transform_edt(~m) / k - rad) * k / 1.1, 0, 1) * (.55 + .45 * min(1, lo * 2)))
    riv = nd.gaussian_filter(riv, .5) * smooth(z, .62, .3); rgb = rgb + (C("3f86b4") - rgb) * np.clip(riv, 0, 1)[..., None]

    sea = sea + (1 - sea) * (.45 * smooth(off, .9, .1))[..., None]                     # a pale line where sea meets land
    rgb = np.clip(sea + (rgb - sea) * land[..., None], 0, 1)
    line = np.clip(1 - np.abs(coast) / .32, 0, 1) * .45; rgb = rgb * (1 - line[..., None]) + C("2c4a5a") * line[..., None]
    im = Image.fromarray((rgb * 255).astype("uint8")).resize((1200, 750), Image.LANCZOS)
    im.save(ROOT / "art" / "world-map.jpg", quality=87, optimize=True, progressive=True); print("land", round(float((coast > 0).mean()), 2), "size", (ROOT / "art/world-map.jpg").stat().st_size // 1024, "KB")


main()
