"""Draw the world map graphic as a physical elevation map: art/world-map.jpg

    pip install numpy scipy numba pillow
    python tools/generate_map.py [--draft]

How it works: land is pushed up along mountain ranges (`uplift`) while rivers carve it down (stream power erosion),
which is what gives real terrain its branching ridges and valleys. The result is coloured by height (green lowland,
yellow, brown, white peaks; deeper blues for deeper sea) and lit from the north-west.
There are no names, borders or markers in the picture. The game draws those on top, using one outline per biome.
This script traces them (SITES says roughly where each biome lies) and writes them into WREG in index.html.
"""
import sys, re, pathlib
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


SITES = {   # lines and points (map units) each biome gathers around; every spot goes to the nearest, with bent borders
    "tundra": [(26, 42, 126, 44)], "cliffs": [(168, 42, 268, 54)], "volcano": [(310, 56, 352, 66)],
    "swamp": [(34, 112, 88, 118), (50, 140, 92, 162)], "caves": [(158, 110, 230, 108)],
    "jungle": [(284, 118, 352, 124), (300, 152, 352, 158)], "savanna": [(140, 172, 236, 172), (164, 206, 220, 206)], "reef": []}


def biome_dist(yy, xx):
    """Distance to each land biome's SITES, on ground bent by noise so no border is straight."""
    x = xx + (noise(yy, xx, 34, 4, 60) - .5) * 40; y = yy + (noise(yy, xx, 34, 4, 61) - .5) * 40; D = []
    for L in list(SITES.values())[:-1]:
        d = np.full(x.shape, 1e9)
        for a, b, c, e in L:
            dx, dy = c - a, e - b; t = np.clip(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy), 0, 1); d = np.minimum(d, np.hypot(x - a - t * dx, y - b - t * dy))
        D.append(d)
    return np.stack(D)


def biomes(yy, xx, soft=7.0, rough=9.0):
    """How much of each biome is at every spot. They always add up to 1, so neighbours fade into each other with no gap between."""
    D = biome_dist(yy, xx)
    D = np.stack([d + (noise(yy, xx, 10, 6, 100 + i) - .5) * rough * 2 for i, d in enumerate(D)])
    w = np.exp(-(D - D.min(0)) / soft); return dict(zip(SITES, w / w.sum(0)))


def world(k):
    """Coast (positive on land, in map units) and how fast each place is pushed up."""
    yy, xx = grid(k)
    x = xx + (noise(yy, xx, 60, 5, 1) - .5) * 62 + (noise(yy, xx, 14, 4, 2) - .5) * 11
    y = yy + (noise(yy, xx, 60, 5, 3) - .5) * 62 + (noise(yy, xx, 14, 4, 4) - .5) * 11
    e = lambda cx, cy, a, b, r=0: 1 - np.hypot(((x - cx) * np.cos(r) + (y - cy) * np.sin(r)) / a, (-(x - cx) * np.sin(r) + (y - cy) * np.cos(r)) / b)
    parts = [e(92, 62, 84, 50, .1) * 60, e(82, 126, 74, 52) * 56, e(216, 62, 92, 50) * 60, e(318, 66, 66, 52, .15) * 56,
             e(196, 146, 104, 76) * 76, e(318, 138, 72, 48, .1) * 52, e(30, 218, 12, 7, -.5) * 9]
    m = parts[0]
    for p in parts[1:]: g = 7.0; m = np.logaddexp(m / g, p / g) * g
    coast = m - 7 - 34 * np.exp(-(((x - 318) / 46) ** 2 + ((y - 214) / 26) ** 2))
    edge = np.minimum.reduce([xx, W - xx, yy, H - yy]); coast = coast - 26 * (1 - smooth(edge, 4, 34)) + (noise(yy, xx, 24, 6, 9) - .5) * 24; coast = np.minimum(coast, (edge - 5) * 1.3)
    rg = [ridge(y, x, [(30, 58, .5), (62, 38, .95), (100, 44, 1.0), (134, 40, .7)], 17),              # the north-west range
          ridge(y, x, [(150, 52, .75), (184, 34, 1.15), (220, 46, 1.2), (250, 36, .85), (272, 58, .5)], 16),     # the high cliffs
          ridge(y, x, [(352, 92, .45), (358, 124, .55), (340, 150, .4)], 13),                              # hills in the east
          ridge(y, x, [(296, 60, .5), (344, 52, .45)], 20)]
    up = np.maximum.reduce(rg) + .25 * (sum(rg) - np.maximum.reduce(rg))
    up = up * (.55 + .9 * noise(yy, xx, 26, 4, 5)) + .02 + .075 * smooth(noise(yy, xx, 44, 5, 6), .4, .75)
    A = {n: smooth(w, .2, .8) for n, w in biomes(yy, xx, 8, 3).items()}
    up = up * (1 - .85 * A["caves"]) + .05 * A["caves"]               # rocky ground, not mountains
    up = up * (1 - A["savanna"]) + .19 * A["savanna"]                # a raised dry plateau
    up *= 1 - .93 * A["swamp"]                                                  # wetland, barely above the sea
    return coast, up * (.12 + .88 * smooth(coast, 0, 17))


# ---------- erosion: route the water, then cut each stream bed (implicit, so big steps are safe) ----------
@njit
def seed(n): np.random.seed(n)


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
                    s = (fz[i] - fz[a * w + b]) / (1.41421356 if dr and dc else 1.0) * (.55 + .9 * np.random.random())   # a little chance, so streams wander
                    if s > best: best = s; bi = a * w + b
        rec[i] = bi
    return fz


@njit(cache=True)
def carve(z, fz, rec, order, up, K, dt, dx, area):   # K: how easily the rock wears, cell by cell
    h, w = z.shape; n = h * w; f = z.ravel(); u = up.ravel(); kk = K.ravel(); o = np.argsort(fz)
    for i in range(n): area[i] = dx * dx
    for k in range(n - 1, -1, -1):
        i = o[k]
        if rec[i] != i: area[rec[i]] += area[i]
    for k in range(n):
        i = o[k]; j = rec[i]
        if j == i: continue
        d = dx * (1.41421356 if (i // w != j // w and i % w != j % w) else 1.0)
        q = kk[i] * dt * area[i] ** .45 / d; f[i] = (f[i] + u[i] * dt + q * f[j]) / (1 + q)


def simulate():
    seed(3)
    z = None; levels = [(1, 220), (2, 90)] if DRAFT else [(1, 260), (2, 120), (4, 45)]
    for k, steps in levels:
        coast, up = world(k); sea = coast <= 0; yy, xx = grid(k)
        z = noise(yy, xx, 12, 5, 7) * .4 if z is None else nd.zoom(z, 2, order=1) + (noise(yy, xx, 3, 3, 8 + k) - .5) * .25
        z[sea] = 0; n = z.size; rec, order, area = np.empty(n, np.int64), np.empty(n, np.int64), np.empty(n)
        rock = .16 * (.45 + 1.1 * noise(yy, xx, 16, 5, 31)); soft = 1 - .8 * smooth(up, .05, .3)     # hard and soft rock; low ground rounds off
        for _ in range(steps):
            fz = route(z, sea, rec, order); carve(z, fz, rec, order, up, rock, 2.0, 1 / k, area)
            z = z + np.minimum(.2, .02 * k * (1 + 9 * soft)) * nd.laplace(z); z[sea] = 0
    route(z, sea, rec, order)
    return k, coast, z, area.reshape(z.shape)


# ---------- outlines for the overlay ----------
def outlines(coast, k):
    yy, xx = grid(k); x, y = xx, yy; D = biome_dist(yy, xx)
    ownr = np.argmin(D, 0); out = {}; lab, _ = nd.label(coast > -.6); main_land = lab == np.bincount(lab[lab > 0]).argmax()
    for i, name in enumerate(SITES):
        m = main_land & (ownr == i) if name != "reef" else (np.hypot((x - 328) / 56, (y - 211) / 26) < 1) & ~nd.binary_dilation(main_land, iterations=2 * k)
        m = nd.gaussian_filter(m.astype(float), 1.2 * k) > .5; lb, n = nd.label(m); m = nd.binary_fill_holes(lb == np.bincount(lb[lb > 0]).argmax())
        m = np.pad(m, 1); p = start = tuple(np.argwhere(m)[0]); dirs = [(0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1)]; d = 0; path = []
        while len(path) < 40000:                                           # walk round the edge
            path.append(p)
            for t in range(8):
                q = (d + 6 + t) % 8; nx = (p[0] + dirs[q][0], p[1] + dirs[q][1])
                if m[nx]: p, d = nx, q; break
            if p == start: break
        P = nd.gaussian_filter1d(np.array(path, float)[:, ::-1] - 1, 1.1 * k, axis=0, mode="wrap") / k
        P = P[np.linspace(0, len(P), max(24, int(len(P) / k / 5)), endpoint=False).astype(int)]
        out[name] = "M" + "L".join(f"{a:.0f} {b:.0f}" for a, b in P) + "Z"
    return out


def main():
    k, coast, z, area = simulate(); yy, xx = grid(k)
    z = np.maximum(z, 0) / np.percentile(z, 99.75); q = np.where(coast > 0, area, 0); wd = np.clip((np.log10(q + 1) - 2.25) / 1.6, 0, 1); riv = np.zeros(z.shape)
    for lo, rad in ((.02, .0), (.3, .2), (.55, .36), (.8, .55)):
        m = wd > lo
        if m.any(): riv = np.maximum(riv, np.clip(1.25 - (nd.distance_transform_edt(~m) / k - rad) * k / 1.1, 0, 1) * (.5 + .5 * min(1, lo * 1.6)))
    bend = lambda s1, s2: (noise(yy, xx, 13, 3, s1) - .5) * 9 + (noise(yy, xx, 4.5, 2, s2) - .5) * 3.4
    at = [(yy + bend(41, 42)) * k, (xx + bend(43, 44)) * k]; z, coast, riv = (nd.map_coordinates(a, at, order=1, mode="nearest") for a in (z, coast, riv))
    vol = (322, 66); r = np.hypot(xx - vol[0], (yy - vol[1]) * 1.05) + (noise(yy, xx, 9, 4, 20) - .5) * 3; a = np.arctan2(yy - vol[1], xx - vol[0])
    cone = np.clip(1 - r / 27, 0, 1) ** 1.7 * .98 * (1 - .14 * (np.sin(a * 17 + noise(yy, xx, 10, 4, 21) * 14) * .5 + .5) * smooth(r, 3, 12) * smooth(r, 27, 16)) - .3 * smooth(r, 4.2, 1.8)
    B = biomes(yy, xx, 11, 13); wide = biomes(yy, xx, 15, 5); swamp, sav, cave = (smooth(wide[n], .14, .92) for n in ("swamp", "savanna", "caves"))
    mx, my = xx + (noise(yy, xx, 30, 4, 80) - .5) * 34, yy + (noise(yy, xx, 30, 4, 81) - .5) * 34
    z = np.where(coast > 0, z, 0); z = z * (1 - .9 * swamp) + .012 * swamp                                  # flat and wet
    z = z + (nd.gaussian_filter(z, 2.6 * k) - z) * .8 * sav                                                   # rolling, not craggy
    z = z * (1 - .5 * sav) + sav * (.17 + .08 * noise(yy, xx, 26, 5, 82)); riv = riv * (1 - smooth(sav, .1, .5))   # high, dry, no rivers
    knob = noise(yy, xx, 9, 5, 83, True); crag = smooth(knob, .34, .62) * smooth(noise(yy, xx, 24, 3, 84), .3, .55)
    z = z * (1 - .3 * cave) + cave * (.06 + .11 * crag + .05 * np.round(noise(yy, xx, 15, 5, 85) * 9) / 9)              # outcrops and ledges
    wet = np.maximum(smooth(noise(yy, xx, 11, 5, 86), .515, .55), smooth(np.abs(noise(yy, xx, 19, 4, 87) - .5), .022, .008))
    wet = wet * smooth(swamp + (noise(yy, xx, 9, 4, 97) - .5) * .5, .42, .72) * smooth(coast, -.5, .5)                                           # pools joined by channels
    reef = np.exp(-(np.hypot((mx - 330) / 44, (my - 213) / 22) ** 2) * 1.1)                                 # fades out into the open sea
    # jungle: treetops, as small bumps the light can catch
    g = np.random.default_rng(90); sz = 1.45; ty, tx = np.mgrid[0:int(H / sz), 0:int(W / sz)]; m = np.ones(z.shape, bool)
    m[((ty + g.uniform(.05, .95, ty.shape)) * sz * k).astype(int), ((tx + g.uniform(.05, .95, tx.shape)) * sz * k).astype(int)] = False
    tree = np.sqrt(np.clip(1 - (nd.distance_transform_edt(m) / k / 1.05) ** 2, 0, 1)); forest = smooth(B["jungle"] + (noise(yy, xx, 9, 7, 91, gain=.65) - .5) * 1.5, .3, .95) * (coast > .7) * (1 - .8 * riv)
    land = smooth(coast, -.18, .18); z = np.where(coast > 0, np.maximum(z, 0) + np.maximum(cone, 0) * (1 - .55 * np.clip(z, 0, 1)), 0)
    detail = (noise(yy, xx, 5, 4, 22, True) - .4) * smooth(z, .12, .6)

    # the sea floor: a shelf round the coast, a shallow bank in the south-east bay, then deep basins
    off = nd.distance_transform_edt(coast <= 0) / k; lb, _ = nd.label(coast <= 0); lake = (lb > 0) & (lb != lb[0, 0]); off = off + 14 * lake; bank = np.exp(-(((xx - 330) / 56) ** 2 + ((yy - 212) / 30) ** 2))
    deep = (1 - np.exp(-(off / 24) ** .8)) * (1 - .72 * bank) + (noise(yy, xx, 40, 6, 23) - .5) * .3 * smooth(off, 1, 16)
    head = smooth(noise(yy, xx, 7, 5, 92, True), .4, .62) * smooth(off, 1.5, 5)                             # coral heads, all under water
    deep = np.clip(deep * (1 - .55 * reef) + (noise(yy, xx, 14, 5, 24, True) - .4) * .12 * smooth(off, 3, 16), 0, 1)

    # light: north-west main light plus two soft side lights, steeper than life so the relief reads at small size
    hh = np.where(coast > 0, nd.gaussian_filter(z, .5 * k) * (1 - smooth(z, .05, .3)) * 13 + z * smooth(z, .05, .3) * 13 + detail * 1.1 + cave ** 1.5 * (knob - .4) * 1.7 - wet * .35 + forest * (tree * .3 + noise(yy, xx, 5, 3, 94) * .5), -deep * 7 + reef * (head - .5) * .6); hh = nd.gaussian_filter(hh, .55 * k / 4)
    gy, gx = np.gradient(hh, 1 / k); nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
    def lit(az, alt):
        q, e = np.radians(az), np.radians(alt); return np.clip((-gx * np.sin(q) * np.cos(e) + gy * np.cos(q) * np.cos(e) + np.sin(e)) * nz, 0, 1)
    flat = np.sin(np.radians(45)); s = (.7 * lit(315, 45) + .15 * lit(265, 45) + .15 * lit(5, 45)) / flat
    hollow = np.clip((nd.gaussian_filter(hh, 1.6 * k) - hh) * .06, -.12, .16)
    s = np.clip(1 + (s - 1) * np.where(coast > 0, 1.0, .55) - hollow * (coast > 0), .42, 1.38)

    C = lambda q: np.array([int(q[i:i + 2], 16) for i in (0, 2, 4)], float) / 255
    def ramp(v, stops): return np.stack([np.interp(v, [p for p, _ in stops], [C(q)[j] for _, q in stops]) for j in range(3)], -1)
    v = np.clip(z + detail * .05 + (noise(yy, xx, 18, 5, 25) - .5) * .05, 0, 1.3)
    T = {   # each biome has its own height colours; blending them by B is what makes the borders melt
        "tundra": [(0, "a3bba0"), (.07, "bccab4"), (.18, "d9ded0"), (.32, "d6cbb8"), (.48, "bfa68e"), (.62, "ab9184"), (.74, "dcd9d8"), (.88, "ffffff")],
        "cliffs": [(0, "86ab74"), (.08, "a9bd80"), (.18, "d0c991"), (.3, "dbbd84"), (.44, "c5976a"), (.58, "a97a5c"), (.7, "a18a80"), (.82, "dcd8d6"), (.95, "ffffff")],
        "volcano": [(0, "8c9d68"), (.08, "a39c6b"), (.2, "b08a60"), (.38, "9a6747"), (.6, "754a3a"), (1, "553530")],
        "swamp": [(0, "64905c"), (.06, "7f9f62"), (.2, "a3b070"), (.5, "b59a68")],
        "caves": [(0, "93a076"), (.08, "a8a681"), (.17, "b3a88b"), (.3, "a89a82"), (.6, "95816e")],
        "jungle": [(0, "4f8f50"), (.08, "639b52"), (.2, "86a75b"), (.4, "a59f62"), (.7, "927253")],
        "savanna": [(0, "a9b56e"), (.08, "cbbd76"), (.2, "e2c680"), (.34, "dcb272"), (.6, "bd8a58")]}
    rgb = sum(B[n][..., None] * ramp(v, q) for n, q in T.items())
    mixc = lambda a, q, t: a + (C(q) - a) * np.clip(t, 0, 1)[..., None]
    rgb = mixc(rgb, "8f897e", cave * crag * .4); rgb = mixc(rgb, "4f7f55", swamp * .45 * smooth(noise(yy, xx, 8, 4, 88), .4, .6))
    rgb = mixc(rgb, "2c6a3a", smooth(forest * (.55 + .9 * tree), .25, .8) * (.62 + .3 * noise(yy, xx, 20, 4, 98))); rgb = mixc(rgb, "4c9148", forest * tree ** 2 * .3 * smooth(noise(yy, xx, 9, 4, 95), .3, .7))
    sea = ramp(deep, [(0, "a5d6de"), (.12, "86c4d6"), (.28, "65abc8"), (.46, "4a90b6"), (.64, "3676a0"), (.82, "285f8a"), (1, "1d4a73")])
    cn = noise(yy, xx, 3.2, 3, 93); coral = np.where((cn > .56)[..., None], C("e79a94"), np.where((cn < .43)[..., None], C("e2c98a"), C("3f9c98")))
    sea = mixc(sea, "62c8cb", reef * .6); sea = sea + (coral - sea) * (head * smooth(reef, .25, .75) * .5)[..., None]
    warm, cool = np.array([1.04, 1.01, .94]), np.array([.86, .92, 1.1])       # sunlit slopes warm, shaded slopes cool
    t = smooth(s, .55, 1.15)[..., None]; rgb = rgb * s[..., None] * (cool + (warm - cool) * t); sea = sea * s[..., None]

    # rivers, from the water the erosion gathered: wider the more land drains into them
    riv = nd.gaussian_filter(riv, .5) * smooth(z, .62, .3); rgb = rgb + (C("3f86b4") - rgb) * np.clip(riv, 0, 1)[..., None]

    rgb = rgb + (C("4f97ae") - rgb) * (wet * .93)[..., None]
    sea = sea + (1 - sea) * (.3 * smooth(off, .8, .1))[..., None]                     # a pale line where sea meets land
    rgb = np.clip(sea + (rgb - sea) * land[..., None], 0, 1)
    line = np.clip(1 - np.abs(coast) / .32, 0, 1) * .45; rgb = rgb * (1 - line[..., None]) + C("2c4a5a") * line[..., None]
    im = Image.fromarray((rgb * 255).astype("uint8")).resize((1200, 750), Image.LANCZOS)
    if "--no-outlines" not in sys.argv:   # the overlay follows the picture
        f = ROOT / "index.html"; t = f.read_text(encoding="utf8")
        for name, d in outlines(coast, k).items():
            t, n = re.subn(r"(\b" + name + r":\{e:'[^']*',p:')[^']*", lambda q: q[1] + d, t, count=1); assert n, name
        f.write_text(t, encoding="utf8")
    im.save(ROOT / "art" / "world-map.jpg", quality=87, optimize=True, progressive=True); print("land", round(float((coast > 0).mean()), 2), "size", (ROOT / "art/world-map.jpg").stat().st_size // 1024, "KB")


main()
