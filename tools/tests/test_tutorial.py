"""A brand-new save, played by clicking: tabs open in order, a rabbit first, control second, aiming and potions after the first expedition, then notes, grants and the shop."""
import os
SHOTS = os.environ.get("WB_SHOTS")
FIGHT = """async win=>{const zz=ms=>new Promise(r=>setTimeout(r,ms));if(!BT)return 'no fight';BT.busy=false;const i=win?1:0;if(!win)BT.fled=true;BT.f[i].hp=0;
  if(BT.team){for(const x of BT.team[i])x.hp=0;fieldCheck()}else endFight(win?0:1);for(let k=0;k<60&&!document.querySelector('#ctl .result');k++)await zz(100);return ''}"""

async def play(browser, url, w, h, bad, errs):
    pg = await browser.new_page(viewport={"width": w, "height": h})
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    n = [0]
    async def shot(name):
        if SHOTS: n[0] += 1; await pg.wait_for_timeout(500); await pg.screenshot(path=f"{SHOTS}/{w}-{n[0]:02d}-{name}.png")
    ev = pg.evaluate
    async def ok(js, why):
        if not await ev(js): bad.append(f"{w}px: {why}")
    async def closecards():
        for _ in range(6):
            await pg.wait_for_timeout(450)
            if await ev("$('stm').hidden"): return
            await ev("$('stm').querySelector('button').click()")
    async def lesson(key, name):
        for _ in range(40):
            if await ev("!!tourOn"): break
            await pg.wait_for_timeout(150)
        await pg.wait_for_timeout(400)
        await ok(f"tourOn&&tourOn.key==='{key}'", f"no {key} lesson")
        i = 0
        while await ev("!!tourOn") and i < 6:
            i += 1; await shot(f"{name}-{i}"); await ev("document.querySelector('[data-tour=next]').click()"); await pg.wait_for_timeout(300)
    myturn = "for(let k=0;k<80&&!(BT&&!BT.busy&&!BT.f[BT.turn].cpu&&document.querySelector('#ctl .dice'));k++)await new Promise(r=>setTimeout(r,150))"
    click = lambda q: ev("q=>{const e=[...document.querySelectorAll(q)].find(vis);if(!e)return false;e.click();return true}", q)
    want = lambda q: ok(f"(()=>{{guideTick();return gdEl&&gdEl.matches({q!r})}})()", f"the marker should be on {q}")
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded"); await pg.wait_for_timeout(1500)
    await closecards()
    await ok("GS.tt===0&&NVX()===0&&TUT()", "a new save should start the tutorial"); await want("#mk"); await shot("lab")
    await ev("doCreate()" if await ev("typeof doCreate==='function'") else "$('mk').click()")
    await pg.wait_for_timeout(800)
    for _ in range(12):   # the gene questions and the birth animation
        if await ev("GS.roster.length&&$('dish').hidden"): break
        await ev("(()=>{const b=[...document.querySelectorAll('#dish button')].filter(vis);if(b.length)b[b.length-1].click()})()"); await pg.wait_for_timeout(900)
    await closecards()
    await ok("GS.roster.length===1", "couldn't create the first creature")
    await ev("guideTick()"); await ok("GS.tt===1", "step 1 after creating"); await want('a[href="#roster"]')
    await ok("document.querySelector('a[href=\"#arena\"]').classList.contains('nvg')", "Hunt should be grey before the Corral")
    await click('header nav a[href="#arena"]'); await ok("document.body.dataset.tab==='lab'", "a grey tab should not open"); await shot("grey")
    await click('header nav a[href="#roster"]'); await want('a[href="#arena"]'); await shot("corral")
    await click('header nav a[href="#arena"]'); await want("#exb"); await shot("hunt")
    await ev("document.querySelector('.wreg[data-t=reef]').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    await ok("GS.tsel==='savanna'&&!vis(document.querySelector('.wyard'))", "the first trip should be locked to the savanna")
    await click("#exb"); await pg.wait_for_timeout(400)
    await ok("GS.terr==='savanna'&&EXP&&EXP.rt.L[0].every(n=>n.t==='fight')&&!EXP.rt.L.flat().some(n=>n.t==='secret'||n.t==='event')", "first route should be plain"); await shot("route")
    await ev("document.querySelector('#route [data-rn]').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await pg.wait_for_timeout(300)
    await ok("BT&&BT.f[1].c.tutb&&BT.f[1].c.a==='rabbit'&&BT.f[1].c.b==='rabbit'", "fight 1 should be the rabbit")
    await ev(f"async()=>{{{myturn}}}"); await lesson("bt1", "fight1")
    hid = lambda q: f"![...document.querySelectorAll({q!r})].some(vis)"
    await ok(hid("#bt .ctl2") + "&&" + hid("#f1 .limbs") + "&&" + hid("#ctl .pt"), "fight 1 should only have moves")
    await ev(FIGHT, True); await lesson("note1", "note")
    await ok("GS.scr.length===1&&!GS.scr[0].h", "the first note should be a whole one")
    await click('#ctl [data-camp="press"]'); await pg.wait_for_timeout(300)
    await ev("EXP.rt.L[1].forEach(n=>n.t='fight');routeOpen();document.querySelector('#route [data-rn]').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await pg.wait_for_timeout(300)
    await ok("BT&&!BT.f[1].c.tutb&&BT.nv===1", "fight 2 should be a real one")
    await ev(f"async()=>{{{myturn}}}"); await lesson("bt2", "fight2")
    await ok("vis(document.querySelector('#bt .ctl2'))&&vis(document.querySelector('#ctl .ls'))", "fight 2 should show control")
    await ok(hid("#f1 .limbs") + "&&" + hid("#ctl .pt"), "no aiming or potions before the first expedition is over")
    await ev(FIGHT, False)
    await ok("GS.nex===1", "fleeing should end the first expedition")
    await click("#again"); await closecards(); await ev("guideTick()")
    await ok("GS.tt===3", "should be sent to the note"); await want('a[href="#journal"]'); await shot("back")
    await click('header nav a[href="#shop"]'); await ok("document.body.dataset.tab!=='shop'", "the Shop should wait its turn")
    await click('header nav a[href="#journal"]'); await pg.wait_for_timeout(200); await want('[data-jt="scraps"]'); await shot("journal")
    await ev("document.querySelector('[data-jt=files]').click()"); await ok("JTAB==='story'", "other Journal pages should wait")
    await click('[data-jt="scraps"]'); await want('[data-jt="grants"]'); await shot("scraps")
    await click('[data-jt="grants"]'); await ev("guideTick()"); await pg.wait_for_timeout(200)
    await ok("!$('stm').hidden&&$('stm').textContent.includes('Institute')", "no Institute intro"); await shot("institute")
    await closecards(); await want("[data-claim]"); await shot("grants")
    await click("[data-claim]"); await want('a[href="#shop"]')
    await click('header nav a[href="#shop"]'); await pg.wait_for_timeout(200)
    await ok("[...document.querySelectorAll('#shp [data-buy]')].map(b=>b.dataset.buy).sort().join()==='spray,tonic'", "the shop should only sell health and control potions"); await shot("shop")
    await ev("GS.roster[0].injured=true;refresh()"); await want('a[href="#roster"]')
    await click('header nav a[href="#roster"]'); await pg.wait_for_timeout(200); await shot("heal")
    await ev("guideTick();gdEl.click()"); await pg.wait_for_timeout(300); await ev("GS.roster[0].injured=false;refresh()")
    await want('a[href="#arena"]'); await click('header nav a[href="#arena"]'); await ev("guideTick()")
    await ok("GS.tt===9&&!document.querySelector('.nvg')", "the tutorial should end with every tab open"); await shot("done")
    await ok("document.documentElement.scrollWidth<=innerWidth", "sideways scroll")
    await ok("inYard()&&vis(document.querySelector('.wyard'))", "the Old farm should come after the first trip")
    await ev("GS.tsel=GS.terr='savanna';GS.roster[0].meals=3;startBattle(GS.roster[0],genWild(1,TERR(),false),{mode:'sk',cpu2:true,tier:TIERS[0],enc:'normal'})")
    await ev(f"async()=>{{{myturn}}}"); await ok("vis(document.querySelector('#f1 .limbs'))&&vis(document.querySelector('#ctl .pt'))", "aiming and potions should be on now"); await lesson("bt3", "fight3")
    await ev("closeBT();showTab('lab')"); await shot("lab-notes")
    await ok("!document.querySelector('#lscr .scrap')&&vis(document.querySelector('#lscr [data-scall]'))", "the lab should have a Review notes button, not notes")
    await ev("GS.scr=[{t:'want',a:'goat',b:'lion',w:'savanna',v:0,c:'rip'},{t:'body',a:'lion',w:'savanna',v:1,c:'blood'},{t:'pair',a:'goat',b:'deer',k:'head',w:'savanna',v:0,h:'L'},{t:'tip',a:1,w:'savanna',v:2,c:'claw'}];delete GS.dna.lion;renderScraps();document.querySelector('[data-scall]').click()"); await pg.wait_for_timeout(300)
    await ok("JTAB==='scraps'&&document.querySelectorAll('.scw.own').length===2&&document.querySelector('.scw').classList.contains('own')", "notes about owned DNA should be highlighted first"); await shot("notes-all")
    await ok("document.documentElement.scrollWidth<=innerWidth", "sideways scroll in the notes")
    # skipping, more DNA, and an old save
    await ev("AN.slice(0,20).forEach(a=>GS.dna[a.id]=1);refresh()"); await ok("document.querySelectorAll('#shp [data-buy]').length===POT.length", "20 species should unlock every potion")
    await ev("GS.tt=2;GS.nex=0;GS.nfx=0;tutSkip()"); await ok("!TUT()&&NVX()===1&&!document.querySelector('.nvg')", "skip should open every tab")
    await ev("delete GS.nfx;delete GS.nex;delete GS.tt;delete GS.nmk;GS.dna={goat:1};refresh();guideTick()"); await ok("!TUT()&&NVX()===99&&potOK('muta')&&!document.querySelector('.nvg')", "an old save should be untouched")
    await pg.close()

async def run(browser, url):
    bad, errs = [], []
    for w, h in ((390, 844), (1280, 800)): await play(browser, url, w, h, bad, errs)
    print(f"  the first hour, step by step: {'ok' if not bad else bad}")
    return bad + errs
