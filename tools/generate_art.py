"""Build the base pixel sprites in art/ from the game's own drawings.

Usage (from the repository root):
    pip install playwright && playwright install chromium
    python tools/generate_art.py

For every species the game draws its vector art, shrinks it onto a pixel grid,
picks that animal's own palette (up to 14 colours), redraws it in that palette
with a dark outline, and saves:

    art/base/<id>.png   the sprite
    art/full/<id>.webp  the finished picture: the sprite with its crisp outline, shown for pure species
    art/manifest.json   name, files, crop, palette, pixel size and real-life size scale

The game requests art/manifest.json at start-up. Pure species use these files
directly; hybrids are pixelated in the browser from their spliced body parts
using both parents' palettes from the manifest.
"""
import base64
import functools
import http.server
import json
import pathlib
import shutil
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
ART = ROOT / "art"


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    (ART / "base").mkdir(parents=True, exist_ok=True)
    (ART / "full").mkdir(exist_ok=True)
    httpd = serve()
    url = f"http://127.0.0.1:{httpd.server_address[1]}/index.html"
    species = {}
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch()
        except Exception:
            chrome = shutil.which('google-chrome') or shutil.which('chromium')
            browser = p.chromium.launch(executable_path=chrome)
        page = browser.new_page()
        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_function("window.WB_ART && window.WB_ART.ids().length > 0")
        for sid in page.evaluate("WB_ART.ids()"):
            r = page.evaluate("id => WB_ART.make(id)", sid)
            png = base64.b64decode(r["png"].split(",", 1)[1])
            (ART / "base" / f"{sid}.png").write_bytes(png)
            (ART / "full" / f"{sid}.webp").write_bytes(base64.b64decode(r["full"].split(",", 1)[1]))
            species[sid] = {
                "name": r["name"],
                "file": f"base/{sid}.png",
                "full": f"full/{sid}.webp",
                "crop": r["crop"],
                "palette": r["palette"],
                "pixels": [r["w"], r["h"]],
                "size": r["size"],
            }
            print(f"{sid:10s} {r['w']}x{r['h']}  {len(r['palette'])} colours")
        browser.close()
    httpd.shutdown()
    manifest = {
        "version": 1,
        "about": "Base pixel sprites for Warbeast Lab. Rebuild with tools/generate_art.py.",
        "species": species,
    }
    (ART / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n")
    print(f"Wrote {len(species)} sprites to {ART}")


if __name__ == "__main__":
    main()
