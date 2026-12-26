"""The card game (cards/): the rules engine, a full game on a phone screen, and an online game between two separate browsers.

The online part needs a local meeting point: `npm i peer aedes ws` somewhere and set WB_PEER to that folder, or it is skipped.
"""
import asyncio, os, pathlib, socket, subprocess
ROOT = pathlib.Path(__file__).resolve().parents[2]
FAST = "const _st=window.setTimeout;window.setTimeout=(f,ms,...a)=>_st(f,ms>300&&ms<2000?5:ms,...a);"
AUTO = "()=>{const S=WBT.S;if(!S||!S.v)return;if(S.v.over)return 'over';if(WBT.busy){document.querySelector('.sheet [data-x]')?.click();return}if(S.v.ask.p===S.me&&!S.wait&&!document.querySelector('.sheet [data-x]')){document.querySelector('.veil')?.remove();WBT.send(WBT.E.bot(S.v,2))}}"

async def run(browser, url):
    bad = []
    r = subprocess.run(["node", str(ROOT / "cards/sim.js"), "150"], capture_output=True, text=True)
    if r.returncode: bad.append("simulated games failed: " + r.stderr[-400:])
    leak = subprocess.run(["node", "-e", """
      require('./cards/data.js');require('./cards/engine.js');const E=WBE;
      for(let g=0;g<60;g++){let s=E.newGame(['a','b','c'],{seed:g});let k=0;
        while(!s.over&&k++<5000){for(let i=0;i<3;i++){const v=E.view(s,i),t=JSON.stringify(v);
            for(let j=0;j<3;j++)if(j!==i){if(v.players[j].hand.some(Boolean))throw Error('hand leaked');if(s.ask.do==='build'&&s.players[j].beast.head&&t.includes('"'+s.players[j].beast.head+'"')&&!s.row.includes(s.players[j].beast.head))throw Error('beast leaked')}
            if(s.fight&&s.ask.do==='commit')for(const p in s.fight.c)if(+p!==i&&s.fight.open!==+p)for(const c of s.fight.c[p])if(JSON.stringify(v.fight).includes('"'+c+'"'))throw Error('burned card leaked');
            if('seed'in v||Array.isArray(v.deck))throw Error('deck leaked')}
          for(const m of [null,{},{from:99},{do:'fight',t:9},{do:'splice',card:'lion',slot:'x'},{cards:['nope']},{slot:'tail'}])if(E.tryMove(s,m)&&!(s.ask.do==='keep'))throw Error('illegal move allowed: '+JSON.stringify([s.ask,m]));
          const cards=x=>[...x.deck,...x.row,...x.pile,...x.players.flatMap(p=>[...p.hand,...Object.values(p.beast),...p.trophies]),...(x.fight?[...Object.values(x.fight.c).flat(),x.fight.part]:[])].filter(c=>c&&WBD.CARDS[c]);
          if(!s.fight){const c=cards(s);if(c.length!==72||new Set(c).size!==72)throw Error('cards lost or doubled: '+c.length)}
          s=E.tryMove(s,E.bot(E.view(s,s.ask.p),2));if(!s)throw Error('computer made an illegal move')}
        if(!s.over)throw Error('game never ended')}"""], cwd=ROOT, capture_output=True, text=True)
    if leak.returncode: bad.append("engine: " + leak.stderr.strip()[-500:])

    async def page(init=""):
        c = await browser.new_context(viewport={"width": 360, "height": 740})
        await c.add_init_script(FAST + init); p = await c.new_page()
        p.on("pageerror", lambda e: bad.append(f"page error: {e}")); return p
    p = await page(); await p.goto(url + "/cards/", wait_until="domcontentloaded"); await p.click("#solo")
    for _ in range(4000):
        if await p.evaluate(AUTO) == "over": break
        if await p.evaluate("document.documentElement.scrollWidth") > 360: bad.append("scrolls sideways at 360px"); break
        await p.wait_for_timeout(8)
    else: bad.append("solo game didn't finish")
    await p.context.close()

    d = os.environ.get("WB_PEER")
    if not d: print("   (online play skipped: set WB_PEER)"); return bad
    with socket.socket() as s: s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]
    with socket.socket() as s: s.bind(("127.0.0.1", 0)); rport = s.getsockname()[1]
    srv = subprocess.Popen(["node", d + "/node_modules/peer/dist/bin/peerjs.js", "--host", "127.0.0.1", "--port", str(port)], stdout=subprocess.DEVNULL)
    rel = subprocess.Popen(["node", "-e", f"const A=require('aedes'),W=require('ws');const mk=A.Aedes&&A.Aedes.createBroker?A.Aedes.createBroker():Promise.resolve(new (A.Aedes||A)());mk.then(b=>new W.WebSocketServer({{host:'127.0.0.1',port:{rport}}}).on('connection',(w,q)=>b.handle(W.createWebSocketStream(w),q)))"], cwd=d)
    try:
        await asyncio.sleep(2)
        for way in ('direct', 'relay'):
            bad += await online(page, url, way, port, rport)
    except Exception as e: bad.append("online: " + str(e)[:300])
    finally: srv.terminate(); rel.terminate()
    return bad

async def online(page, url, way, port, rport):
    bad = []
    init = f"localStorage.setItem('wbs.broker',JSON.stringify({{host:'127.0.0.1',port:{port if way == 'direct' else 9},path:'/',secure:false,config:{{iceServers:[]}}}}));localStorage.setItem('wbs.relay','[\"ws://127.0.0.1:{rport if way == 'relay' else 9}\"]');"
    a, b = await page(init), await page(init)
    await a.goto(url + "/cards/", wait_until="domcontentloaded"); await a.fill("#nme", "Ann"); await a.click("#mk")
    await a.wait_for_selector(".code", timeout=15000); code = await a.inner_text(".code")
    await b.goto(url + "/cards/#" + code, wait_until="domcontentloaded"); await b.fill("#jnme", "<b>Bo"); await b.click(".sheet [data-y]")
    await a.wait_for_selector(".sheet [data-g]:not([disabled])", timeout=45000); await a.click(".sheet [data-g]")
    dropped = 0
    for i in range(9000):
        x, y = await a.evaluate(AUTO), await b.evaluate(AUTO)
        if x == "over" and y == "over": break
        n = await a.evaluate("WBT.S&&WBT.S.v?WBT.S.v.round:0")
        if not dropped and n >= 2: dropped = 1; await b.reload(wait_until="domcontentloaded")          # the friend's browser reloads mid-game
        elif dropped == 1 and n >= 3: dropped = 2; await a.reload(wait_until="domcontentloaded"); await a.click("#rsm")  # then the host's
        await a.wait_for_timeout(15)
    else: bad.append("online game didn't finish: " + str(await a.evaluate("JSON.stringify(WBT.S&&WBT.S.v&&WBT.S.v.ask)")) + str(await b.evaluate("JSON.stringify(WBT.S&&WBT.S.v&&WBT.S.v.ask)")))
    if not bad:
        f = "WBT.S.v.players.map(WBT.E.fame).join()"
        if await a.evaluate(f) != await b.evaluate(f): bad.append("the two browsers disagree on the score")
        if dropped < 2: print("   (game ended before the host reload was tried)")
    return [f"online ({way}): {x}" for x in bad]
