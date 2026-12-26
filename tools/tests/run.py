"""Run the Warbeast Lab tests.

    python tools/tests/run.py            quick checks (about 2 minutes): syntax, loading, share codes, route maps, overkills, fusions, story, warbeasts, field notes, cleared areas, journal tabs, the first base, tutorial
    python tools/tests/run.py --full     adds the long sweep (10-20 minutes)
    python tools/tests/run.py --only codes route   run just those
    python tools/tests/run.py --update-code-lists  accept the current share-code list order as the new snapshot

Needs: Python 3.10+, Node (for the syntax check) and Playwright (pip install playwright && playwright install chromium).
Exit code is 0 when everything passed.
"""
import argparse, asyncio, sys, time
sys.path.insert(0, __import__("os").path.dirname(__file__))
from playwright.async_api import async_playwright
import wbtest, test_load, test_codes, test_route, test_overkill, test_dodge, test_fusion, test_story, test_warbeast, test_notes, test_cleared, test_journal, test_firstbase, test_tutorial, test_cards, test_sweep

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--full", action="store_true"); ap.add_argument("--only", nargs="*")
    ap.add_argument("--update-code-lists", action="store_true"); a = ap.parse_args()
    suites = [("load", test_load.run), ("codes", lambda b, u: test_codes.run(b, u, a.update_code_lists)), ("route", test_route.run), ("overkill", test_overkill.run), ("dodge", test_dodge.run), ("fusion", test_fusion.run), ("story", test_story.run), ("warbeast", test_warbeast.run), ("notes", test_notes.run), ("cleared", test_cleared.run), ("journal", test_journal.run), ("firstbase", test_firstbase.run), ("tutorial", test_tutorial.run), ("cards", test_cards.run)]
    if a.full: suites.append(("sweep", test_sweep.run))
    if a.only: suites = [s for s in suites + [("sweep", test_sweep.run)] if s[0] in a.only]
    fails = {}
    ok, err = wbtest.syntax_check()
    print(f"syntax: {'ok' if ok else 'FAILED'}"); 
    if not ok: print(err); return 1
    wbtest.make_test_copy()
    try:
        with wbtest.Server() as srv:
            async with async_playwright() as p:
                b = await wbtest.launch(p)
                for name, fn in dict(suites).items():
                    t = time.time(); print(f"{name}:")
                    try: f = await fn(b, srv.url)
                    except Exception as e: f = [f"crashed: {e}"]
                    fails[name] = f; print(f"  -> {'ok' if not f else str(len(f)) + ' problem(s)'} ({time.time() - t:.0f}s)")
                await b.close()
    finally:
        wbtest.TEST_PAGE.unlink(missing_ok=True)
    bad = {k: v for k, v in fails.items() if v}
    print("\nALL PASSED" if not bad else "\nFAILURES:")
    for k, v in bad.items():
        for x in v[:10]: print(f"  [{k}] {x}")
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
