"""Build the card game's pictures: cards/art/<id>.webp and cards/cuts.js.

    python3 tools/build_card_art.py              draw all 72 (about 15 seconds; needs playwright and pillow)
    python3 tools/build_card_art.py --cuts       only work out the cuts again, from the saved pictures
    python3 tools/build_card_art.py --sheet a.png    also save a sheet of every animal, and a-mix.png with sample hybrids
    python3 tools/build_card_art.py --check      say whether the pictures are older than the main game's sprites (needs nothing installed)

The main game draws every animal as a 3D shape seen from an angle. Cards need a flat side view facing left, so this opens index.html with its
camera (KV) turned straight to the side and mirrors the result. index.html itself is not changed.
Each picture is then cut across the middle of the body, and cuts.js records how to scale it so that stretch of body has the same width in the same
place on every card. That's what lets the top half of any card meet the bottom half of any other.
"""
import asyncio, base64, functools, hashlib, http.server, io, json, re, sys, threading
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
OUT, CUTS = ROOT / "cards/art", ROOT / "cards/cuts.js"
IDS = re.findall(r"^(\w+)\|[^|]+\|[SML]\|", (ROOT / "cards/data.js").read_text(encoding="utf-8"), re.M)
CAMERA, SIDE = "const KV=(()=>{const a=.5,b=.27,", "const KV=(()=>{const a=0,b=.03,"
W, H, BODY = 200, 140, 124   # the box a picture is drawn in; the cut runs across its middle and the body is BODY wide there

def stamp():  # changes whenever one of these animals' finished sprites does
    h = hashlib.sha256()
    for i in IDS: h.update((ROOT / f"art/full/{i}.webp").read_bytes())
    return h.hexdigest()[:12]

async def render():
    from PIL import Image, ImageOps
    from playwright.async_api import async_playwright
    src = (ROOT / "index.html").read_text(encoding="utf-8"); assert src.count(CAMERA) == 1, "the camera (KV) in index.html changed: update CAMERA in this script"
    page_html = src.replace(CAMERA, SIDE)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_address[1]}/index.html"; OUT.mkdir(exist_ok=True)
    async with async_playwright() as p:
        try: br = await p.chromium.launch()
        except Exception: br = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium")
        async def work(ids):
            g = await br.new_page()
            async def serve(r): await r.fulfill(body=page_html, content_type="text/html; charset=utf-8")
            await g.route(re.compile(r"/index\.html$"), serve); await g.goto(url, wait_until="domcontentloaded")
            await g.wait_for_function("window.WB_ART && WB_ART.ids().length > 0")
            for i in ids:
                r = await g.evaluate("id => WB_ART.make(id)", i)
                im = ImageOps.mirror(Image.open(io.BytesIO(base64.b64decode(r["full"].split(",", 1)[1]))).convert("RGBA"))
                im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()); im.thumbnail((420, 420), Image.LANCZOS); im.save(OUT / f"{i}.webp", quality=86, method=6)
        await asyncio.gather(*[work(IDS[k::3]) for k in range(3)]); await br.close()
    srv.shutdown()
    for f in OUT.glob("*.webp"):
        if f.stem not in IDS: f.unlink()

def runs(row, gap):
    out, start, last = [], None, None
    for x, on in enumerate(row):
        if on:
            if start is None: start = x
            elif x - last > gap: out.append((start, last)); start = x
            last = x
    if start is not None: out.append((start, last))
    return out

def cut(im):  # -> [left, top, width, height] of the picture in the box
    px = im.getchannel("A").load(); w, h = im.size; best = None
    for y in range(int(h * .3), int(h * .74)):
        R = runs([px[x, y] > 100 for x in range(w)], w * .02)
        if not R: continue
        l, r = max(R, key=lambda q: q[1] - q[0]); score = (r - l) * (1 - 1.1 * abs(y / h - .52))
        if best is None or score > best[0]: best = (score, y, l, r)
    _, y, l, r = best; c = (l + r) / 2; reach = max(c, w - c)
    sx = min(BODY / (r - l), W / 2 * 1.12 / reach) if BODY / (r - l) * reach > W / 2 * 1.12 else BODY / (r - l)
    # nearly the same scale both ways: thin animals are drawn taller, up to a point, and nothing leaves the box
    sy = min(max(sx, .8 * H / 2 / max(y, h - y), 30 / min(y, h - y)), H / 2 / max(y, h - y), sx * 1.8); sx = min(sx, sy * 1.6)
    return [round(v, 1) for v in (W / 2 - c * sx, H / 2 - y * sy, w * sx, h * sy)]

def main():
    old = CUTS.read_text(encoding="utf-8") if CUTS.exists() else ""
    if "--check" in sys.argv:
        sys.exit(0 if f"sprites {stamp()}" in old and all((OUT / f"{i}.webp").exists() for i in IDS) else "The card game's pictures are older than art/full/: run python3 tools/build_card_art.py and commit cards/art and cards/cuts.js")
    from PIL import Image, ImageDraw
    if "--cuts" not in sys.argv: asyncio.run(render())
    P = {i: Image.open(OUT / f"{i}.webp").convert("RGBA") for i in IDS}; C = {i: cut(P[i]) for i in IDS}
    CUTS.write_text(f"// Generated by tools/build_card_art.py. Do not edit. sprites {stamp()}\n// id: [left, top, width, height] of the picture in a {W}x{H} box whose middle row is the cut.\nwindow.WBCUT={json.dumps(C, separators=(',', ':'))};\n", encoding="utf-8")
    print(len(C), "pictures,", sum(f.stat().st_size for f in OUT.glob("*.webp")) // 1024, "KB")
    if "--sheet" not in sys.argv: return
    import random
    def box(i):
        x, y, w, h = C[i]; c = Image.new("RGBA", (W, H)); p = P[i].resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS); c.paste(p, (round(x), round(y)), p); return c
    B = {i: box(i) for i in IDS}; o = Path(sys.argv[sys.argv.index("--sheet") + 1])
    def sheet(cells, cols, path):
        s = Image.new("RGB", (cols * W, -(-len(cells) // cols) * (H + 14)), "#f3ead4"); d = ImageDraw.Draw(s)
        for k, (t, b) in enumerate(cells):
            x, y = k % cols * W, k // cols * (H + 14)
            for im, r in ((B[b], (0, H // 2, W, H)), (B[t], (0, 0, W, H // 2))): q = im.crop(r); s.paste(q, (x, y + r[1]), q)
            d.text((x + 4, y + H), t if t == b else f"{t} + {b}", fill="black")
        s.save(path)
    sheet([(i, i) for i in IDS], 9, o); R = random.Random(4); a, b = IDS[:], IDS[:]; R.shuffle(a); R.shuffle(b); sheet(list(zip(a, b))[:48], 8, o.with_name(o.stem + "-mix.png"))

if __name__ == "__main__": main()
