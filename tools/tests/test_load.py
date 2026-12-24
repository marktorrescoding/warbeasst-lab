"""The real index.html loads like a player gets it: tabs work, no errors, even with odd or old saves."""
import json, random
from wbtest import QUIET

TABS = ["roster", "arena", "breed", "cem", "journal", "shop", "inv", "lab"]
STRIP_C = ["traits", "mut", "lost", "graft", "cyb", "bm", "up", "fz", "ped", "meals", "kids", "temp", "nick", "sp", "xp"]
STRIP_G = ["status", "lf", "lost", "graft", "fz", "cyb", "bm", "p", "by", "move", "terr", "sp"]
STRIP_S = ["tut", "inv", "rep", "labUp", "grants", "story", "bossW", "sold", "lr", "rushes", "cyInv", "grave", "nemesis", "counter", "guide"]

async def load_with(pg, url, save):
    errs = []; h = lambda e: errs.append(str(e)[:200]); pg.on("pageerror", h)
    await pg.evaluate("(s)=>localStorage.setItem('warbeast.v1',s)", json.dumps(save))
    await pg.goto(url + "/index.html#shop", wait_until="domcontentloaded"); await pg.wait_for_timeout(1500)
    tab = await pg.evaluate("document.body.dataset.tab||''")
    for t in TABS:
        await pg.evaluate(f"location.hash='#{t}'"); await pg.wait_for_timeout(120)
    banner = await pg.evaluate("(document.getElementById('booterr')||{}).innerText||''")
    pg.remove_listener("pageerror", h)
    return tab, banner, errs

async def run(b, url):
    fails = []
    pg = await b.new_page(viewport={"width": 1280, "height": 800})
    # a played-in save, built through the test copy where the game's functions are reachable
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded"); await pg.wait_for_timeout(1200)
    await pg.evaluate(QUIET)
    vet = json.loads(await pg.evaluate("""()=>{noSave=false;GS.money=3000;for(const[a,b] of [['lion','eagle'],['gorilla','cobra'],['orca','hare'],['pitbull','cockroach']]){
        const c=mkC({a,b,p:randPicks()},GS.nid++);c.lvl=4;c.wins=3;c.losses=1;c.lost={tail:2};c.injured=true;GS.roster.push(c)}
      GS.roster[1].capt={sci:'Dr. Vex',guard:{a:'lion',b:'wolf',p:{},name:'G',lvl:3},at:0,dl:3};
      GS.grave=[{gid:1,name:'Old',a:'lion',b:'eagle',lvl:3,wins:2,losses:1}];GS.gid=1;save();return localStorage.getItem('warbeast.v1')}"""))
    tab, banner, errs = await load_with(pg, url, vet)
    print(f"  played-in save: opens on #{tab}, banner={'yes' if banner else 'no'}, errors={len(errs)}")
    if tab != "shop" or banner or errs: fails.append(f"played-in save: tab={tab} banner={banner[:120]} errs={errs[:2]}")
    # older saves: random fields missing, the way earlier versions stored them
    random.seed(7); bad = 0
    for trial in range(12):
        s = json.loads(json.dumps(vet))
        for k in random.sample(STRIP_S, 3): s.pop(k, None)
        for c in s.get("roster", []):
            for k in random.sample(STRIP_C, 4): c.pop(k, None)
        for g in s.get("grave", []):
            for k in random.sample(STRIP_G, 4): g.pop(k, None)
        tab, banner, errs = await load_with(pg, url, s)
        if tab != "shop" or banner or errs:
            bad += 1; fails.append(f"messy save {trial}: tab={tab} banner={banner[:120]} errs={errs[:2]}")
    print(f"  12 older-style saves: {12 - bad} loaded cleanly")
    # phone width: no sideways scroll on the main tabs
    await pg.set_viewport_size({"width": 360, "height": 740})
    for t in ["lab", "roster", "arena", "shop"]:
        await pg.evaluate(f"location.hash='#{t}'"); await pg.wait_for_timeout(200)
        w = await pg.evaluate("document.scrollingElement.scrollWidth")
        if w > 362: fails.append(f"#{t} scrolls sideways at 360px (width {w})")
    print("  360px phone width checked on lab, beasts, hunt, shop")
    await pg.close()
    return fails
