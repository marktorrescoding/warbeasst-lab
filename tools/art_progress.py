"""Save a contact sheet of the fish and lizard-like animals, to compare rounds of art changes.

  python3 tools/art_progress.py NAME            draws art/full into docs/art-progress/NAME.webp
  python3 tools/art_progress.py --group OUT before=DIR,first=DIR id id ...   a few animals from saved copies of art/full, then as they are now
  python3 tools/art_progress.py --compare OUT NAME NAME ...   puts chosen animals from several sheets side by side

Needs Pillow. Run tools/generate_art.py first.
"""
import pathlib, sys
from PIL import Image, ImageDraw, ImageFont
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "art-progress"
IDS = ("axolotl olm firesal diplocaulus eryops frog chameleon megalania croc deinosuchus dimetrodon plesiosaurus mosasaurus icewyrm "
       "shark megalodon goblinshark frilledshark orca dunkleosteus piranha blindfish barreleye anglerfish gulper seahorse hagfish").split()
SHOW = ("axolotl firesal diplocaulus chameleon megalania mosasaurus plesiosaurus "
        "shark orca dunkleosteus piranha barreleye gulper seahorse").split()
W, H, C, PAD = 400, 300, 6, 26


def font(n):
    return ImageFont.load_default(n)


def sheet(name, src=ROOT / "art" / "full"):
    rows = -(-len(IDS) // C)
    im = Image.new("RGB", (W * C, H * rows), "#5d7f8c")
    d = ImageDraw.Draw(im)
    for i, k in enumerate(IDS):
        m = Image.open(pathlib.Path(src) / f"{k}.webp").convert("RGBA")
        s = min((W - 20) / m.width, (H - PAD - 12) / m.height)
        m = m.resize((round(m.width * s), round(m.height * s)), Image.LANCZOS)
        x, y = i % C * W, i // C * H
        im.paste(m, (x + (W - m.width) // 2, y + PAD + (H - PAD - m.height) // 2), m)
        d.text((x + 8, y + 5), k, fill="white", font=font(16))
    im.save(OUT / f"{name}.webp", quality=88)


def compare(out, names):
    """Two blocks side by side, one row per animal and one column per round."""
    half, gap = -(-len(SHOW) // 2), 24
    bw = W * len(names) + gap
    im = Image.new("RGB", (bw * 2 - gap, H * half + 40), "#5d7f8c")
    d = ImageDraw.Draw(im)
    for j, n in enumerate(names):
        s = Image.open(OUT / f"{n}.webp")
        for i, k in enumerate(SHOW):
            q, x, y = IDS.index(k), i // half * bw + j * W, 40 + i % half * H
            im.paste(s.crop((q % C * W, q // C * H, q % C * W + W, q // C * H + H)), (x, y))
        for b in (0, 1):
            d.text((b * bw + j * W + 12, 8), n, fill="white", font=font(24))
    d.rectangle((bw - gap, 0, bw - 1, im.height), fill="#2f444d")
    im.save(OUT / f"{out}.webp", quality=88)


def group(out, dirs, ids):
    """One row per animal, one column per saved copy of art/full, and the current art last."""
    cols = [(pathlib.Path(p).name if "=" not in p else p.split("=")[0], pathlib.Path(p.split("=")[-1])) for p in dirs]
    cols.append(("now", ROOT / "art" / "full"))
    w = W + 100
    im = Image.new("RGB", (w * len(cols), H * len(ids) + 40), "#5d7f8c")
    d = ImageDraw.Draw(im)
    for j, (n, src) in enumerate(cols):
        d.text((j * w + 12, 8), n, fill="white", font=font(24))
        for i, k in enumerate(ids):
            m = Image.open(src / f"{k}.webp").convert("RGBA")
            s = min((w - 20) / m.width, (H - PAD - 12) / m.height)
            m = m.resize((round(m.width * s), round(m.height * s)), Image.LANCZOS)
            im.paste(m, (j * w + (w - m.width) // 2, 40 + i * H + PAD + (H - PAD - m.height) // 2), m)
            d.text((j * w + 8, 45 + i * H), k, fill="white", font=font(16))
    im.save(OUT / f"{out}.webp", quality=88)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    if sys.argv[1] == "--compare":
        compare(sys.argv[2], sys.argv[3:])
    elif sys.argv[1] == "--group":
        group(sys.argv[2], sys.argv[3].split(","), sys.argv[4:])
    else:
        sheet(sys.argv[1], *sys.argv[2:3])
