"""Shared helpers for the Warbeast Lab browser tests.

The game's script lives inside a { ... } block, so its functions aren't reachable from a test. Each run writes
a test copy (`_test_game.html` in the repo root, git-ignored) with the block unwrapped, so tests can call
game functions like `GS`, `mkC`, `startExp` directly. The real `index.html` is also tested as players get it.
"""
import functools, http.server, os, pathlib, shutil, socket, threading

ROOT = pathlib.Path(__file__).resolve().parents[2]
TEST_PAGE = ROOT / "_test_game.html"
# setTimeout(0) everywhere: fights and animations run instantly in the long sweeps
FAST = "const _st=window.setTimeout;window.setTimeout=(f,ms,...a)=>_st(f,0,...a);"
# common setup for a quiet test session: past the tutorial with every potion on sale, and no story cards, tours, tips or guide mode
QUIET = """()=>{try{storyClose()}catch(e){};storyTick=()=>{};const m=document.getElementById('stm');if(m)m.hidden=true;noSave=true;stQ=null;
  GS.tut={main:1,battle:1};for(const h of HINTS)GS.tut['h_'+h.id]=1;GS.guide=false;
  GS.nfx=Math.max(1,GS.nfx||0);GS.nex=9;GS.tt=9;GS.pty=2;GS.bench=1;GS.rx=9;if(!GS.den)GS.tsel='yard';GS.rep=Math.max(12,GS.rep||0);novSync();tutGrey();fillArena()}"""

def make_test_copy():
    s = (ROOT / "index.html").read_text(encoding="utf-8")
    i = s.find("<script>\n{\n"); j = s.rfind("}\n\n</script>")
    assert i >= 0 and j > i, "couldn't find the game's script block"
    TEST_PAGE.write_text(s[:i] + "<script>\n" + s[i + 10:j] + "\n</script>" + s[j + 12:], encoding="utf-8")

def syntax_check():
    """Same check the deploy runs: the last inline script must parse."""
    import re, subprocess, tempfile
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    js = re.findall(r"<script>(.*?)</script>", page, re.S)[-1]
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(js)
    r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
    os.unlink(f.name)
    return r.returncode == 0, r.stderr.strip()

class Server:
    """Serves the repo root on a free local port for the duration of a test run."""
    def __enter__(self):
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        h = functools.partial(Quiet, directory=str(ROOT))
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]
        self.httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), h)
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()
        self.url = f"http://127.0.0.1:{port}"
        return self
    def __exit__(self, *a):
        self.httpd.shutdown()

async def launch(p):
    """Playwright's own Chromium if installed, otherwise a system Chrome/Chromium."""
    try:
        return await p.chromium.launch()
    except Exception:
        exe = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
        if not exe:
            raise SystemExit("No browser found. Run: pip install playwright && playwright install chromium")
        return await p.chromium.launch(executable_path=exe, args=["--no-sandbox"])
