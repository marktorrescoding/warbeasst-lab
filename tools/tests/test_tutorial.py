"""A brand-new save, played by clicking: tabs open in order, a rabbit first, control second, potions when needed, aiming at the barn; then the note, grants and the shop, the first boss (parties) and the workbench."""
import asyncio, os
SHOTS = os.environ.get("WB_SHOTS")
FIGHT = """async win=>{const zz=ms=>new Promise(r=>setTimeout(r,ms));if(!BT)return 'no fight';BT.busy=false;const i=win?1:0;if(!win)BT.fled=true;BT.f[i].hp=0;
  if(BT.team){for(const x of BT.team[i])x.hp=0;fieldCheck()}else endFight(win?0:1);for(let k=0;k<60&&!document.querySelector('#ctl .result');k++)await zz(100);return ''}"""

async def play(browser, url, w, h, bad, errs, lose=False):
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
    async def settle():   # the results slide up: measure once they've stopped
        await pg.wait_for_timeout(400)
        await ev("Promise.race([Promise.all($('ctl').getAnimations().map(a=>a.finished.catch(()=>0))),new Promise(r=>setTimeout(r,4000))]).then(()=>1)")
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
    want = lambda q: ok(f"(()=>{{guideTick();return gdAim&&gdAim.matches({q!r})&&gdEl===($('gdn').hidden||$('gdbar').classList.contains('gdaway')?gdAim:$('gdn'))}})()", f"the pink ring should be on what to press for {q}")
    wantp = lambda q: ok(f"(()=>{{guideTick();return gdEl&&gdEl===gdAim&&gdEl.matches({q!r})&&gdEl.classList.contains('gdpu')}})()", f"{q} should have the purple ring")
    seen = lambda q: f"[...document.querySelectorAll({q!r})].filter(vis).every(e=>{{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.top>=0&&r.bottom<=innerHeight&&h&&e.contains(h)}})&&vis(document.querySelector({q!r}))"
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded"); await pg.wait_for_timeout(1500)
    # the first letter: whichever way it's shown, its button is on the screen, even on a short phone
    await pg.set_viewport_size({"width": w, "height": min(h, 600)})
    await ok(seen("#stm .go"), "the letter's Open button should be on screen"); await click("#stm .go"); await pg.wait_for_timeout(2200)
    await ok("!!$('stok')&&" + seen("#stok") + "&&gdEl===$('stok')", "Continue should be on screen, with the ring"); await shot("letter")
    await pg.set_viewport_size({"width": w, "height": h}); await closecards()
    await ok("GS.tt===0&&NVX()===0&&TUT()", "a new save should start the tutorial"); await want("#mk"); await shot("lab")
    await ok("innerWidth>1000||['pA','pB'].every(k=>$(k).getBoundingClientRect().bottom<=$('stg').getBoundingClientRect().top)", "on a phone both parents should come before the animal")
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
    await click('header nav a[href="#arena"]'); await lesson("hunt1", "hunt"); await want("#exb"); await shot("hunt")
    await ev("document.querySelector('.wreg[data-t=reef]').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    await ok("GS.tsel==='savanna'&&!vis(document.querySelector('.wyard'))", "the first trip should be locked to the savanna")
    await click("#exb"); await pg.wait_for_timeout(400)
    await ok("GS.terr==='savanna'&&EXP&&EXP.rt.L[0].every(n=>n.t==='fight')&&!EXP.rt.L.flat().some(n=>n.t==='secret'||n.t==='event')", "first route should be plain"); await lesson("rt1", "route"); await want("#route [data-rn]"); await ok("gdEl===$('gdn')", "Next should look at the first stop"); await shot("route")
    # tapping only looks; the Go button picks
    await click("#gdn"); await pg.wait_for_timeout(300)
    await ok("!BT&&!EXP.rt.cur&&vis($('rpk'))&&$('rpk').textContent.includes('wild hybrid')", "a tap on a stop should only describe it"); await want("#rpk [data-rgo]"); await shot("peek")
    await ok("(()=>{const q=k=>document.querySelector(`#route [data-pk=\"${k}\"]`);q('4:0').dispatchEvent(new MouseEvent('click',{bubbles:true}));const far=vis($('rpk'))&&!document.querySelector('#rpk [data-rgo]');document.querySelector('[data-pkt=camp]').click();const li=$('rpk').textContent.includes('Camp');q('0:0').dispatchEvent(new MouseEvent('click',{bubbles:true}));return far&&li&&!!document.querySelector('#rpk [data-rgo=\"0:0\"]')&&!EXP.rt.cur&&document.documentElement.scrollWidth<=innerWidth})()", "far stops and the list should be readable without picking")
    await ok(seen("#rpk [data-rgo]"), "the Go button should be on screen")
    # the bar goes away after a tap, stays away, and the ? on the map brings it back
    await ev("document.querySelector('#rpk h4').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));gdLast=null;guideTick()"); await ok("!vis($('gdbar'))&&!gdEl", "a tip already shown should not come back by itself")
    await click(".rgq"); await ok("vis($('gdbar'))", "? on the trail map should bring the tip back")
    await click("#rpk [data-rgo]"); await pg.wait_for_timeout(300)
    await ok("BT&&BT.f[1].c.tutb&&BT.f[1].c.a==='rabbit'&&BT.f[1].c.b==='rabbit'", "fight 1 should be the rabbit")
    await ev(f"async()=>{{{myturn}}}"); await lesson("bt1", "fight1")
    await ok("![...document.querySelectorAll('#ctl .wnt')].some(vis)&&![...document.querySelectorAll('#ctl .die')].some(e=>getComputedStyle(e).animationName==='wnt')", "no move should be marked before control is explained")
    hid = lambda q: f"![...document.querySelectorAll({q!r})].some(vis)"
    await ok(hid("#bt .ctl2") + "&&" + hid("#f1 .limbs") + "&&" + hid("#ctl .pt"), "fight 1 should only have moves")
    await ok("!vis($('logw'))", "the fight log should start closed"); await click("#logb"); await pg.wait_for_timeout(300)
    await ok("vis($('logw'))&&$('log').children.length>0&&$('logw').getBoundingClientRect().bottom<=$('ctl').getBoundingClientRect().top&&$('logw').getBoundingClientRect().left>=0", "the open log should not cover the moves"); await shot("log")
    await click("#logx"); await ok("!vis($('logw'))", "the log should close")
    await ev(FIGHT, True); await settle()
    await ok(seen("#campbox .cbar.hp") + "&&!document.querySelector('#campbox .cbar.ctrl')&&!$('campbox').textContent.includes('control')", "camp should show health, but not control yet")
    await ok(seen('[data-camp]') + "&&document.querySelectorAll('[data-camp]').length>=4", "every camp choice should be on screen"); await shot("camp")
    await ok("!(GS.scr||[]).length&&!tourOn", "no note before the end of the trip")
    await click('#ctl [data-camp="press"]'); await pg.wait_for_timeout(300)
    await ev("EXP.rt.L[1].forEach(n=>n.t='fight');routeOpen();document.querySelector('#route [data-rn]').dispatchEvent(new MouseEvent('click',{bubbles:true}));document.querySelector('[data-rgo]').click()"); await pg.wait_for_timeout(300)
    await ok("BT&&!BT.f[1].c.tutb&&BT.nv===1", "fight 2 should be a real one")
    await ok("BT.f[1].lvl===BT.f[0].lvl&&BT.f[1].c.injured&&BT.f[1].hp<BT.f[1].max&&$('f1').textContent.includes('Injured')", "the second animal should be the player's level and hurt")
    await ev(f"async()=>{{{myturn}}}"); await lesson("bt2", "fight2")
    # the move it wants is the one that's marked and glows, whatever the charges are, and it's in sight; a full charge alone never glows
    await ok("""(()=>{const f=BT.f[0],w0=f.want,out=[];for(const d of f.dice)d.v=6;f.dice.forEach((d,j)=>{f.want={...w0,di:j,mode:d.k==='core'?'brace':''};if(d.k!=='core')d.v=1;controls();
      const L=[...document.querySelectorAll('#ctl .die')],G=L.filter(e=>getComputedStyle(e).animationName==='wnt'||getComputedStyle(e).boxShadow!=='none'),M=L.filter(e=>vis(e.querySelector('.wnt'))),e=M[0],r=e&&e.getBoundingClientRect(),b=document.querySelector('#ctl .dice').getBoundingClientRect();
      if(G.length!==1||M.length!==1||G[0]!==e||+e.dataset.di!==j||r.left<b.left-1||r.right>b.right+1||[...document.querySelectorAll('#ctl .chg i')].some(x=>getComputedStyle(x).boxShadow!=='none'))out.push(j)});f.want=w0;controls();return !out.length})()""", "only the move it wants should be marked and glow, in sight")
    await ok("vis(document.querySelector('#bt .ctl2'))&&vis(document.querySelector('#ctl .ls'))", "fight 2 should show control")
    await ok(hid("#f1 .limbs") + "&&" + hid("#ctl .pt"), "no aiming or potions before they are needed")
    # the easy trips only hold C and D animals, whatever gives the DNA, and no parts without the freezer
    await ok("(()=>{for(let k=0;k<150;k++)for(const T of [TB.savanna,YARD]){const c=yardFoe(1,GS.roster[0],T);if(!LOWG.has(c.a)||!LOWG.has(c.b)||c.flora)return false}return natE(TB.savanna).length>3&&!natE(TB.savanna).some(x=>['lion','elephant','cactus'].includes(x))})()", "tutorial animals should be grade C or lower")
    await ok("(()=>{const D={...GS.dna},m=GS.money;delete GS.dna.pitbull;const l=[];dropDNA({a:'pitbull',b:'lion'},l);const ok=!GS.dna.pitbull&&!GS.dna.lion&&!l.length;GS.dna=D;GS.money=m;return ok})()", "the tutorial should never give better DNA")
    await ok("(()=>{const f=BT.f[1],n=(GS.ice||[]).length,i=JSON.stringify([GS.augInv,GS.cyInv]),E=EXP,l=[];if(hasUp('ice'))return false;const b=f.c.boss;f.c.boss=1;EXP=null;for(let k=0;k<60;k++)dropPart(f,l);const none=(GS.ice||[]).length===n&&i===JSON.stringify([GS.augInv,GS.cyInv])&&l.length===3&&l[0].includes('Cryo freezer');GS.labUp.ice=1;for(let k=0;k<60;k++)dropPart(f,l);const some=GS.ice.length>n;delete GS.labUp.ice;GS.ice.length=n;GS.icn=0;GS.augInv={};GS.cyInv={};f.c.boss=b;EXP=E;return none&&some})()", "parts should need the Cryo freezer")
    # every attack goes for the body, whoever makes it
    await ok("(()=>{for(let k=0;k<60;k++)if(pickDie(BT.f[0],BT.f[1]).tgt!=='body'||pickDie(BT.f[1],BT.f[0]).tgt!=='body')return false;return true})()", "attacks should only go for the body")
    # potions: healing at half health, calming spray when control runs out, and only then the word about fleeing
    await ev("BT.f[0].hp=Math.round(BT.f[0].max*.45);upd();controls()"); await lesson("btT", "tonic")
    await ev("gdLast=null;guideTick()"); await ok("!vis($('gdbar'))&&!gdEl", "the bar should stay out of fights"); await ok(hid('#ctl [data-p="spray"]'), "the spray should wait until control is low")
    await ev("BT.f[0].ctrl=30;upd();controls()"); await lesson("btS", "spray")
    await ev("BT.f[0].ctrl=20;upd();controls();gdLast=null;guideTick()"); await pg.wait_for_timeout(900); await ok("!tourOn&&!vis($('gdbar'))&&!gdEl", "the Calming spray tip should show once only")
    await ev("BT.f[0].hp=Math.round(BT.f[0].max*.2);BT.kt=GS.inv.tonic;GS.inv.tonic=0;upd();controls()"); await lesson("btF", "flee"); await ev("GS.inv.tonic=BT.kt")
    # in a fight, ? says what to do now
    await ev("BT.f[0].hp=BT.f[0].max;BT.f[0].ctrl=90;upd();controls();for(let k=0;k<5;k++)guideTick()"); await ok("!vis($('gdbar'))&&!tourOn", "nothing should pop up again")
    await click("#hlp"); await ok("vis($('hnow'))&&$('hnow').textContent.includes('Your turn')", "? should say what to do now"); await shot("help"); await click("#hlpx")
    await ev(FIGHT, not lose)
    if not lose:
        await settle(); await ok(seen("#campbox .cbar.ctrl"), "camp should show control now"); await shot("camp2")
        await ok("!(GS.scr||[]).length", "still no note after fight 2")
        await ev("EXP.node=4;EXP.rt.cur=[3,0];EXP.rt.L[3][0].nx=[0];routeOpen()"); await shot("route-end")
        await ok("EXP.rt.L[4][0].t==='chief'&&$('route').textContent.includes('Something is living in it')", "the trip should end at the barn")
        await ev("routeGo(4,0)"); await pg.wait_for_timeout(300); await shot("prep"); await ok(seen("#rstop [data-cpot]") + "&&" + seen("#rstop [data-rfight]"), "the potions and the Fight button should be on screen before a fight"); await ev("(()=>{const b=document.querySelector('[data-rfight]');if(b)b.click()})()"); await pg.wait_for_timeout(300)
        await ok("BT&&!BT.team&&BT.f[1].c.chief&&!BT.f[1].c.boss&&BT.f[1].c.a!==BT.f[1].c.b&&BT.f[1].lvl===BT.f[0].lvl", "the last fight should be one ordinary hybrid of the player's level")
        await ev(f"async()=>{{{myturn}}}"); await lesson("bt3", "barn")
        await ok("vis(document.querySelector('#f1 .limbs'))", "aiming should arrive with the last fight")
        await ev(FIGHT, True); await ok("$('stm').hidden", "a story card covers the first note"); await lesson("note1", "note")
        await ok("GS.scr.length===1&&!GS.scr[0].h", "the first note should be a whole one")
        await ok("GS.den===2&&GS.bench===0&&GS.tsel==='savanna'&&P_.bosses()===0", "winning should give the farm, and count as no boss")
        await ok("!(GS.roster[0].bm||[]).includes('at_sav')", "the winner should not adapt")
        await ok("(()=>{let n=0;for(let k=0;k<900;k++){const c=mkC({a:'goat',b:'deer',p:{}},0);c.bm=[];if(baseRoll(c,BASE.born))n++}return n>240&&n<360})()", "one in three new animals should be born adapted")
        await ok("(()=>{const m=worldMap('savanna'),h=GS.base;GS.base='swamp';const n=worldMap('savanna');GS.base=h;return m.includes('wfarm')&&!m.includes('wyard')&&!n.includes('wfarm')&&!inYard()})()", "the farm should be on the map as a picture only, until the base moves")
        await ok("!repOn()&&addRep(-6)===0&&!$('repb').innerHTML&&!$('bmk').innerHTML&&!$('shp').textContent.includes('reputation')", "reputation should be hidden before the first boss")
    await ok("GS.nex===1", "that should end the first expedition")
    if lose:
        await click("#again"); await closecards(); await ev("guideTick()")
        await ok("GS.tt===4&&inYard()&&GS.den===0", "after fleeing: no note, and the farm is still there to be won"); await pg.close(); return
    # coming home from the farm: one card about the farm, and nothing about bounties or the wild adapting yet
    await ok("!GS.rw&&!(GS.noto>0)&&!GS.counter", "easy tutorial wins should not count against the player")
    await click("#again"); await closecards(); await ev("guideTick()")
    await ok("GS.seen.den&&!GS.seen.win1&&!GS.seen.noto", "only the farm card should show after the farm")
    await ok("tCost(TB.savanna)===0&&tCost(TB.reef)>0&&(GS.base='reef',tCost(TB.reef)===0&&tCost(TB.savanna)>0)&&(delete GS.base,true)", "travel should be free where your base is")
    await ok("GS.tt===3", "should be sent to the Journal"); await wantp('a[href="#journal"]'); await shot("back")
    await click('header nav a[href="#shop"]'); await ok("document.body.dataset.tab!=='shop'", "the Shop should wait its turn")
    await click('header nav a[href="#journal"]'); await pg.wait_for_timeout(200); await wantp('[data-jt="grants"]'); await shot("journal")
    await ev("document.querySelector('[data-jt=files]').click()"); await ok("JTAB==='story'", "other Journal pages should wait")
    await click('[data-jt="scraps"]'); await ok("JTAB==='story'", "the notes should wait until Grants is done")
    await click('[data-jt="grants"]'); await ev("guideTick()"); await pg.wait_for_timeout(200)
    await ok("!$('stm').hidden&&$('stm').textContent.includes('Institute')", "no Institute intro"); await shot("institute")
    await closecards(); await want("[data-claim]"); await shot("grants")
    await ev("GS.dna=Object.fromEntries(Object.keys(GS.dna).slice(0,7).map(k=>[k,1]))")
    await click("[data-claim]"); await ev("guideTick()"); await lesson("notes1", "notes"); await ok("JTAB==='grants'&&!document.querySelector('#jtabs .nvg')", "the notes should be pointed out, not forced"); await want('a[href="#shop"]')
    await click('header nav a[href="#shop"]'); await pg.wait_for_timeout(200)
    await ok("[...document.querySelectorAll('#shp [data-buy]')].map(b=>b.dataset.buy).sort().join()==='splint,spray,tonic'", "the shop should sell health, control and splints"); await want('[data-buy="tonic"]'); await shot("shop")
    await click('[data-buy="tonic"]'); await want('[data-buy="splint"]'); await ok("GS.tt===6", "the shop step should wait for the splint"); await shot("shop2")
    await click('[data-buy="splint"]'); await ok("GS.tt===7&&GS.inv.splint>0", "both potions bought should end the shop step")
    # then the base: the workbench has to be built, and it's free if you can't pay
    await want('[data-sht="ups"]'); await click('[data-sht="ups"]'); await want("[data-bench]"); await shot("bench"); await click('header nav a[href="#arena"]'); await ok("document.body.dataset.tab==='shop'&&upCap()===0", "Hunt should wait for the workbench")
    await ok("(()=>{const m=GS.money;GS.money=5;const z=benchP();GS.money=m;return z===0&&benchP()>0})()", "the workbench should be free in the tutorial if you're short")
    await ev("GS.money=500;refresh()"); await click("[data-bench]"); await ok("GS.bench===1&&upCap()===1&&GS.money===500-deal(BENCH)", "the workbench should allow Mk I")
    await ok("['seq','ice','pen','surg'].every(k=>hasUp(k)||vis(document.querySelector(`#shup [data-lup=${k}]`)))&&!document.querySelector('[data-jt=lab]')&&!vis($('shp'))&&document.documentElement.scrollWidth<=innerWidth", "the lab upgrades should be in the Shop, apart from the potions"); await shot("built")
    await ev("GS.roster[0].injured=true;refresh()"); await want('a[href="#roster"]')
    await click('header nav a[href="#roster"]'); await pg.wait_for_timeout(200); await shot("heal")
    await ev("guideTick();gdEl.click()"); await pg.wait_for_timeout(300); await ev("GS.roster[0].injured=false;refresh()")
    await want('a[href="#arena"]'); await click('header nav a[href="#arena"]'); await ev("guideTick()")
    await ok("GS.tt===9&&!document.querySelector('.nvg')", "the tutorial should end with every tab open"); await lesson("hunt2", "done")
    await ok("document.documentElement.scrollWidth<=innerWidth", "sideways scroll")
    await ok("!inYard()&&!document.querySelector('.wyard')", "the farm is won, so the Savanna is next")
    await ok("!GS.pty&&!vis($('pm'))&&!vis($('ptip'))&&!benchDue()", "parties should wait"); await shot("hunt2")
    # the first real expedition: the boss brings in parties
    await ev("GS.tsel='savanna';GS.guide=true;GS.rep=0;GS.nemesis=null;GS.roster[0].meals=3;GS.money=500;fillArena();startExp()")
    await ok("EXP&&!EXP.tut&&EXP.rt.L[4][0].t==='boss'", "the next trip should be a real one"); await lesson("rt2", "route2")
    await ev("const m=GS.roster[0];EXP.carry={hp:cStats(m).hp,ctrl:80,broken:[]};EXP.node=4;EXP.rt.cur=[3,0];EXP.rt.L[3][0].nx=[0];EXP.rt.L[3][0].ev={};EXP.rt.L[4][0].ev={};routeOpen();routeGo(4,0)"); await pg.wait_for_timeout(300)
    for _ in range(4):   # an encounter on the way may come first
        if await ev("!!document.querySelector('[data-scout]')"): break
        await ev("rtPrep(rnodeAt(4,0))"); await pg.wait_for_timeout(200)
    await ok("GS.pty===1&&$('rstop').textContent.includes('better retreat')", "the first boss should bring in parties"); await shot("boss")
    await click('[data-scout="home"]'); await pg.wait_for_timeout(200)
    await ok("!EXP&&!GS.rep&&GS.rx===1", f"slipping away should be free"); await click("#again"); await closecards()
    await ok("!benchDue()&&!GS.seen.bench&&!GS.seen.win1&&!GS.seen.noto", "no card about a workbench that's already built, or about wins that haven't happened"); await ev("GS.roster[0].injured=false;GS.money=500;GS.tup=1;refresh();showTab('roster')")
    # the two cards that wait for the real thing
    await ev("GS.rw=1;GS.ek=1"); await ok("STORY.find(x=>x.id==='win1').w()||!P_.wins()", "the bounty card should follow a real win"); await ev("delete GS.rw;delete GS.ek")
    await ev("guideTick()"); await want("#roster [data-upg]"); await shot("upgrade")
    await ev("showTab('arena')"); await ok("vis($('pm'))", "party buttons should show now"); await shot("party")
    await want('a[href="#lab"]')
    await ev("showTab('lab')"); await shot("lab-notes")
    await ok("(()=>{const P=document.querySelector('#cost .pwr'),L=[...P.children].filter(vis),R=L.map(e=>e.getBoundingClientRect()),b=P.getBoundingClientRect();return L.length>=4&&L.every(e=>e.scrollWidth<=e.clientWidth+1||getComputedStyle(e).display==='inline')&&R.every((p,i)=>p.right<=b.right+1&&R.every((q,j)=>i===j||p.right<=q.left+1||q.right<=p.left+1||p.bottom<=q.top+1||q.bottom<=p.top+1))})()", "the chances next to Power should not overlap")
    await ev("document.querySelector('#cost .pwr').scrollIntoView({block:'center'})"); await shot("power")
    await ok("!document.querySelector('#lscr .scrap')&&vis(document.querySelector('#lscr [data-scall]'))", "the lab should have a Review notes button, not notes")
    await ev("GS.scr=[{t:'want',a:'goat',b:'lion',w:'savanna',v:0,c:'rip'},{t:'body',a:'lion',w:'savanna',v:1,c:'blood'},{t:'pair',a:'goat',b:'deer',k:'head',w:'savanna',v:0,h:'L'},{t:'tip',a:1,w:'savanna',v:2,c:'claw'}];delete GS.dna.lion;renderScraps();document.querySelector('[data-scall]').click()"); await pg.wait_for_timeout(300)
    await ok("document.body.dataset.tab==='lab'&&vis($('lspop'))&&document.querySelectorAll('#lspop .scw').length===2&&!document.querySelector('#lspop [data-scuse]')&&document.querySelectorAll('#lspop .scw.off').length===2", "Review notes should drop down in the Lab, with only notes about owned DNA, greyed out if they can't be used"); await shot("notes-off")
    await ev("document.body.click()"); await ok("!$('lspop')", "a tap outside should close the notes")
    await ev("GS.dna.lion=1;GS.scr.unshift({t:'pair',a:'goat',b:'deer',k:'head',w:'savanna',v:0,j:1});renderScraps();document.querySelector('[data-scall]').click()"); await pg.wait_for_timeout(200)
    await ok("document.querySelectorAll('#lspop [data-scuse]').length===2&&document.querySelector('#lspop .scw').matches('[data-scuse]')&&document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#lspop [data-scuse]')].every(b=>b.getBoundingClientRect().height>=44)", "whole notes about two owned animals should come first and be pressable"); await shot("notes-on")
    await click("#lspop [data-scuse]"); await ok("S.a==='deer'&&S.b==='goat'&&!$('lspop')&&document.body.dataset.tab==='lab'&&$('cost').textContent.includes('from the note')", "pressing a note should pick its parents"); await shot("notes-used")
    await ev("delete GS.dna.lion;GS.scr.shift();JTAB='scraps';showTab('journal')")
    await ok("document.querySelectorAll('#jbody .scw.own').length===2&&document.querySelector('#jbody .scw').classList.contains('own')", "notes about owned DNA should be highlighted first in the Journal")
    await ok("document.documentElement.scrollWidth<=innerWidth", "sideways scroll in the notes")
    await ev("GS.bossW={1:{savanna:1}};refresh()"); await ok("repOn()&&$('repb').textContent.includes('Reputation')&&addRep(12)===12", "reputation should start with the first boss"); await ev("GS.bossW={};GS.rep=0;refresh()")
    # searching the parent lists
    await ev("showTab('lab');GS.dna.eagle=1;GS.dna.lion=1;buildPickers()")
    find = lambda k, q: ev("([k,q])=>{const e=$('q'+k);e.value=q;e.dispatchEvent(new Event('input'));return [...$('p'+k).children].filter(b=>!b.hidden).map(b=>b.dataset.id).join()}", [k, q])
    if await find("A", "LIO") != "lion": bad.append(f"{w}px: search by name")
    birds = (await find("B", "birds")).split(",")
    if "eagle" not in birds or await ev("L=>L.some(id=>!BY[id].tax.includes('Aves'))", birds): bad.append(f"{w}px: search by group")
    await ev("$('qA').scrollIntoView({block:'center'})"); await shot("search")
    await ev("$('qA').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))"); await ok("S.a==='lion'", "Enter should pick the first match")
    if await find("B", "zzz") != "" or not await ev("vis($('noB'))"): bad.append(f"{w}px: no-match message")
    if len(await find("B", "")) < 9: bad.append(f"{w}px: clearing the search")
    await ok("document.documentElement.scrollWidth<=innerWidth", "sideways scroll in the lab")
    # skipping, more DNA, and an old save
    await ev("AN.slice(0,20).forEach(a=>GS.dna[a.id]=1);refresh()"); await ok("document.querySelectorAll('#shp [data-buy]').length===POT.length", "20 species should unlock every potion")
    await ev("GS.tt=2;GS.nex=0;GS.nfx=0;tutSkip()"); await ok("!TUT()&&NVX()===1&&!document.querySelector('.nvg')", "skip should open every tab")
    await ev("delete GS.nfx;delete GS.nex;delete GS.tt;delete GS.nmk;GS.dna={goat:1};refresh();guideTick()"); await ok("!TUT()&&NVX()===99&&potOK('muta')&&!document.querySelector('.nvg')", "an old save should be untouched")
    await pg.close()

async def run(browser, url):
    bad, errs = [], []
    await asyncio.gather(*(play(browser, url, w, h, bad, errs, lose) for w, h, lose in ((390, 844, False), (1280, 800, False), (360, 740, True))))
    print(f"  the first hour, step by step: {'ok' if not bad else bad}")
    return bad + errs
