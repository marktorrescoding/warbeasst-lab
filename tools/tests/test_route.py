"""Expeditions on the route map: the world map picks a biome, stops resolve, the Stalker catches and can be beaten."""
from wbtest import QUIET

WIN = """()=>{if(!BT||BT.over)return true;const f=BT.team?BT.team[1]:[BT.f[1]];for(const x of f)x.hp=Math.min(x.hp,1);
  const m=document.querySelector('#ctl .dice button:not([disabled])');if(m&&BT.turn===0&&!BT.busy)m.click();return false}"""

async def run(b, url):
    fails = []; errs = []
    pg = await b.new_page(viewport={"width": 1280, "height": 860}); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(url + "/_test_game.html"); await pg.wait_for_timeout(1200); await pg.evaluate(QUIET)
    await pg.evaluate("""()=>{GS.money=5000;const c=mkC({a:'orca',b:'eagle',p:randPicks()},GS.nid++);c.lvl=12;GS.roster=[c];showTab('arena');GS.pmode='solo';fillArena();$('s1').value='c'+c.id}""")
    await pg.click('#tg .wreg[data-t="reef"]'); await pg.wait_for_timeout(200)
    if await pg.evaluate("GS.tsel") != "reef": fails.append("world map click didn't select the reef")
    await pg.evaluate("()=>startExp()"); await pg.wait_for_timeout(600)
    L = await pg.evaluate("EXP.rt.L.map(r=>r.map(n=>n.t))")
    if not all(t in ("fight", "elite") for t in L[0]) or not all(t in ("fight", "elite") for t in L[2]):
        fails.append(f"steps 1 and 3 must be all fights: {L}")
    if sum(t == "secret" for row in L for t in row) != 1: fails.append(f"expected exactly one secret: {L}")
    print(f"  route generated: {L}")
    # walk a whole run through the map, taking whatever is in reach
    steps = []
    for _ in range(60):
        st = await pg.evaluate("""()=>({exp:!!EXP,route:!!$('route')&&!$('route').hidden,bt:!!BT&&!BT.over,over:!!BT&&BT.over})""")
        if not st["exp"]: break
        if st["route"]:
            a = await pg.evaluate("""()=>{const r=$('route');const c=r.querySelector('[data-rcont]')||r.querySelector('#rstop [data-trail]')||r.querySelector('[data-rcamp]')||r.querySelector('[data-rstalk]')||r.querySelector('[data-rn]');
              if(!c)return null;c.dispatchEvent(new MouseEvent('click',{bubbles:true}));return c.dataset.rn?'pick '+c.getAttribute('class'):Object.keys(c.dataset)[0]}""")
            steps.append(a); await pg.wait_for_timeout(900); continue
        if st["bt"]: await pg.evaluate(WIN); await pg.wait_for_timeout(1300); continue
        if st["over"]:
            await pg.evaluate("()=>{const b=document.querySelector('[data-camp=\"rest\"]')||document.getElementById('again');if(b)b.click()}"); await pg.wait_for_timeout(900); continue
        await pg.wait_for_timeout(400)
    print(f"  played a run: {len(steps)} map actions, ended={'yes' if not await pg.evaluate('!!EXP') else 'no'}")
    # the Stalker: catch the player after a camp, force the fight, then beat it
    await pg.evaluate("""()=>{try{closeBT()}catch(e){};routeClose();EXP=null;const c=GS.roster[0]||mkC({a:'gorilla',b:'tiger',p:randPicks()},GS.nid++);c.lvl=12;GS.roster=[c];GS.roster[0].meals=3;
      GS.tsel='jungle';fillArena();$('s1').value='c'+c.id;startExp();EXP.carry={hp:200,ctrl:60,broken:[]};const R=EXP.rt;R.cur=[0,0];R.path=[[0,0]];EXP.node=1;
      const s=R.L[1][0];s.t='camp';R.L[0][0].nx=[0];R.hd=2;routeOpen();document.querySelector('#route [data-rn]').dispatchEvent(new MouseEvent('click',{bubbles:true}))}""")
    await pg.evaluate("()=>document.querySelector('#rstop [data-rcamp]').click()"); await pg.wait_for_timeout(100)
    await pg.evaluate("()=>document.querySelector('#rstop [data-rcont]').click()"); await pg.wait_for_timeout(300)
    if not await pg.evaluate("!!document.querySelector('#route .rcaught')"): fails.append("Stalker didn't catch the player at 0 steps")
    before = await pg.evaluate("EXP.node")
    await pg.evaluate("()=>document.querySelector('[data-rstalk]').click()"); await pg.wait_for_timeout(800)
    foe = await pg.evaluate("BT&&(BT.team?BT.team[1][0]:BT.f[1]).name")
    if not foe or "Stalker" not in foe: fails.append(f"Stalker fight didn't start (foe={foe})")
    for _ in range(15):
        if await pg.evaluate(WIN): break
        await pg.wait_for_timeout(1300)
    await pg.wait_for_timeout(1500)
    await pg.evaluate("()=>{const b=document.querySelector('[data-camp=\"rest\"]');if(b)b.click()}"); await pg.wait_for_timeout(500)
    after = await pg.evaluate("({hd:EXP&&EXP.rt.hd,node:EXP&&EXP.node,msg:EXP&&EXP.rt.stalkMsg})")
    if after["hd"] is not None or after["node"] != before: fails.append(f"after beating the Stalker the run should resume at step {before + 1}: {after}")
    print(f"  Stalker: caught, fought ({foe}), beaten -> {after['msg'] or after}")
    fails += [f"page error: {e}" for e in errs]
    await pg.close()
    return fails
