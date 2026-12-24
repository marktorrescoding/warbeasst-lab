"""Balance check: automated players run whole careers from a fresh save, plus fixed match-ups.

  python3 tools/balance/run.py [careers per player] [outings per career] [probe runs per row]

"normal" picks at random and spends loosely; "reader" is the same but follows the scribbled scraps it finds; "informed" follows the 22 December balance report. See player.js.
"""
import asyncio, collections, json, pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tests"))
import wbtest
from playwright.async_api import async_playwright

ONLY = [a for a in sys.argv[1:] if a.startswith("--")]
sys.argv = [a for a in sys.argv if not a.startswith("--")]
N, OUT, PN = (list(map(int, sys.argv[1:4])) + [60, 20, 60][len(sys.argv) - 1:])[:3]
WORK = 3 if len(ONLY) == 0 else 2
PROBES = [("normal", 1, 3, 0), ("normal", 3, 3, 0), ("normal", 3, 6, 1), ("normal", 3, 10, 1),
          ("informed", 1, 3, 1), ("informed", 3, 3, 1), ("informed", 3, 6, 1), ("informed", 3, 10, 2)]
# --why: what makes the informed player strong? The same trip with one thing changed at a time
WHY = [("normal", 3, 5, 1, "{}"), ("normal", 3, 5, 1, '{"best":true}'), ("normal", 3, 5, 1, '{"pots":true}'),
       ("informed", 3, 5, 1, '{"best":false,"pots":false}'), ("informed", 3, 5, 0, '{"best":false,"pots":false}'),
       ("informed", 3, 5, 0, '{"pots":false}'), ("informed", 3, 5, 1, '{"pots":false}'), ("informed", 3, 5, 1, '{"best":false}'), ("informed", 3, 5, 1, "{}")]
if "--why" in ONLY: PROBES = WHY; N = 0

# --first: the first boss, as in the report's table (savanna, levels 1-3, average parents, no potions)
if "--first" in ONLY:
    T = '{"terr":"savanna","best":false,"pots":false}'
    PROBES = [("informed", n, l, u, T) for n in (1, 3) for l in (1, 3) for u in (0, 1, 2)]; N = 0

# --weak: a party of three made only from the report's weakest animals
if "--weak" in ONLY: PROBES = [("normal", 3, 3, 1, '{"weak":true}'), ("normal", 3, 6, 1, '{"weak":true}'), ("informed", 3, 5, 1, '{"weak":true}')]; N = 0

# --farm: the Old farm with one fresh creature, made from starter animals or from any
if "--farm" in ONLY:
    PROBES = [("normal", 1, 1, 0, '{"terr":"yard","starter":true}'), ("normal", 1, 1, 0, '{"terr":"yard"}'), ("informed", 1, 1, 0, '{"terr":"yard","starter":true,"best":false,"pots":false}')]; N = 0

# --tutorial: the first expedition with one fresh creature: starter animals, any, and the weakest there are. It should nearly always be cleared
if "--tutorial" in ONLY:
    PROBES = [("normal", 1, 1, 0, '{"tut":1,"starter":true}'), ("normal", 1, 1, 0, '{"tut":1}'), ("normal", 1, 1, 0, '{"tut":1,"weak":true}'), ("informed", 1, 1, 0, '{"tut":1,"starter":true,"pots":false}')]; N = 0

async def page(b, url):
    for t in range(5):
        pg = await b.new_page()
        await pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
        try:
            await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded", timeout=20000)
            await pg.wait_for_function("typeof GS!=='undefined'&&typeof act==='function'", timeout=10000)
            await pg.wait_for_timeout(1200)
            await pg.evaluate(wbtest.QUIET)
            await pg.add_script_tag(content=(HERE / "player.js").read_text(encoding="utf-8"))
            await pg.wait_for_function("typeof career==='function'", timeout=3000)
            return pg
        except Exception as e:
            err = e; await pg.close()
    raise err

async def main():
    wbtest.make_test_copy()
    jobs = [("c", w, OUT) for w in ("normal", "reader", "informed") for _ in range(N)] + [("p", *p) for p in PROBES for _ in range(PN)]
    res = collections.defaultdict(list); errs = []
    with wbtest.Server() as s:
        async with async_playwright() as p:
            async def worker(k):
                b = await wbtest.launch(p); pg = await page(b, s.url)
                for j in jobs[k::WORK]:
                    if j[0] == "c": r = await pg.evaluate("([w,o])=>career(w,o)", [j[1], j[2]])
                    else: r = await pg.evaluate("([w,n,l,u,o])=>probe(w,n,l,u,JSON.parse(o||'{}'))", list(j[1:]) + [None] * (5 - len(j[1:])))
                    res[j].append(r)
                errs.extend(await pg.evaluate("simErrs()")); await b.close()
            await asyncio.gather(*[worker(k) for k in range(WORK)])
    wbtest.TEST_PAGE.unlink(missing_ok=True)
    pc = lambda a, b: f"{100*a/b:.0f}%" if b else "-"
    avg = lambda L: sum(L) / max(1, len(L))
    for j, L in res.items():
        F = [f for r in L for f in r["f"]]
        by = lambda k: [f[1] > 0 for f in F if f[0] == k]
        fights = " ".join(f"{k} {pc(sum(by(k)), len(by(k)))}({len(by(k))})" for k in ("wild", "mutant", "rival", "nemesis", "boss"))
        if j[0] == "c":
            o = [x for r in L for x in r["out"]]; c = collections.Counter(o)
            print(f"\n== {j[1]} career x{len(L)}, {j[2]} outings")
            print(f"  first fight won {pc(sum(r['f'][0][1] > 0 for r in L if r['f']), len(L))} | ever beats a boss {pc(sum(r['bosses']>0 for r in L), len(L))} | bosses beaten {avg([r['bosses'] for r in L]):.1f}/8")
            print(f"  outings: {dict(c)}")
            print(f"  fights won: {fights}")
            print(f"  per career: deaths {avg([r['deaths'] for r in L]):.1f}, beasts made {avg([r['made'] for r in L]):.1f}, upgrades {avg([r['ups'] for r in L]):.1f}, emergency grants {avg([r['broke'] for r in L]):.1f}, $1 rabbits {avg([r['rab'] for r in L]):.1f}, end money ${avg([r['money'] for r in L]):.0f}, top level {avg([r['lvl'] for r in L]):.1f}, species {avg([r['dna'] for r in L]):.0f}, scraps {avg([r['scr'] for r in L]):.1f}, fusion notes {avg([r['fzn'] for r in L]):.1f}")
            print(f"  hit a $200 emergency grant: {pc(sum(r['broke']>0 for r in L), len(L))}")
            for a, z in ((0, 5), (5, 10), (10, 20)):
                t = [x for r in L for x in r["out"][a:z]]
                if t: print(f"  outings {a+1}-{z}: cleared {pc(t.count('clear'), len(t))}, fled {pc(t.count('fled'), len(t))}, wiped out {pc(t.count('dead'), len(t))}")
        else:
            print(f"probe {j[1]:8} x{j[2]} lvl {j[3]:2} Mk{j[4]} {j[5] if len(j) > 5 else ''}: cleared {pc(sum(r['r']=='clear' for r in L), len(L)):>4} home {pc(sum(r['r']=='home' for r in L), len(L)):>4} | {fights} | pay ${avg([r['pay'] for r in L]):.0f} deaths {avg([r['deaths'] for r in L]):.1f}")
    print("\nstuck", sum(r["stuck"] for L in res.values() for r in L), "errors", len(errs), *dict.fromkeys(e[:260] for e in errs[:6]), sep="\n  ")
    (pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else pathlib.Path("/dev/null")).write_text(json.dumps({"|".join(map(str, k)): v for k, v in res.items()}))
asyncio.run(main())
