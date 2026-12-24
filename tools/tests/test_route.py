"""Expeditions on the route map: the world map picks a biome, stops resolve, the Stalker catches and can be beaten."""
from wbtest import QUIET

WIN = """()=>{if(!BT||BT.over)return true;const f=BT.team?BT.team[1]:[BT.f[1]];for(const x of f)x.hp=Math.min(x.hp,1);
  const m=document.querySelector('#ctl .dice button:not([disabled])');if(m&&BT.turn===0&&!BT.busy)m.click();return false}"""

RESET = """(party)=>{try{closeBT()}catch(e){};routeClose();EXP=null;const L=[['gorilla','tiger'],['orca','eagle'],['wolf','croc']].map(([a,b])=>{const c=mkC({a,b,p:randPicks()},GS.nid++);c.lvl=12;c.meals=3;return c});
  GS.roster=L;GS.money=5000;GS.tsel='jungle';GS.pmode=party?'party':'solo';fillArena();$('s1').value='c'+L[0].id;if(party){$('s1b').value='c'+L[1].id;$('s1c').value='c'+L[2].id}startExp();
  const cc=()=>({hp:150,ctrl:60,broken:[]});if(party)EXP.carryMap=Object.fromEntries(L.map(c=>[c.id,cc()]));else EXP.carry=cc();
  EXP.nem=EXP.rivalAt=EXP.cbAt=EXP.turnAt=EXP.looseAt=-1;EXP.rt.cur=[0,0];EXP.rt.path=[[0,0]];EXP.node=1}"""

async def trails(pg):
    """Trail icons: every line to a fight has one, and it plays before the fight. Mutant and rival stops send the right foe."""
    fails = []
    await pg.evaluate(RESET, False)
    bad = await pg.evaluate("""()=>{let bad=0;for(let i=0;i<300;i++){const R=genRoute();for(let l=0;l<4;l++)for(const a of R.L[l]){const ks=Object.values(a.ev).filter(k=>k!=='?');if(new Set(ks).size!==ks.length)bad++;
      for(const k of a.nx)if(!!rtLeg(a,R.L[l+1][k])!==['fight','mutant','rival','boss'].includes(R.L[l+1][k].t))bad++}const n=R.L.flatMap(r=>r.flatMap(a=>Object.values(a.ev||{})));if(n.filter(k=>k==='?').length!==Math.round(n.length/3))bad++}return bad}""")
    if bad: fails.append(f"{bad} lines with a missing, extra or repeated trail event")
    got = await pg.evaluate("""()=>{const seen=new Set();for(let i=0;i<40;i++){EXP.trail={};EXP.trSeen=[];EXP.trailDone={};const R=EXP.rt;R.leg=0;R.hd=3;R.cur=[0,0];R.path=[[0,0]];EXP.node=1;
      R.L[0][0].nx=[0];R.L[0][0].ev={0:'?'};R.L[1][0].t='fight';routeOpen();routeGo(1,0);if(!TRAIL.some(x=>x.k===EXP.trail[1])||!document.querySelector('#rstop .trev'))return 0;seen.add(EXP.trail[1])}return seen.size}""")
    if got < 4: fails.append(f"mystery trails should roll random events (saw {got} kinds in 40)")
    for party in (False, True):
        for kind in ("mutant", "rival", "boss"):
            await pg.evaluate(RESET, party)
            r = await pg.evaluate("""(kind)=>{const R=EXP.rt,boss=kind==='boss',a=boss?R.L[3][0]:R.L[0][0];if(boss){R.cur=[3,0];R.path=[[3,0]];EXP.node=4}
              R.hd=boss?3:1;a.nx=[0];a.ev={0:'pond'};R.L[a.l+1][0].t=kind;routeOpen();const pip=!!document.querySelector('#route .rpip.reach');
              routeGo(a.l+1,0);const ev=document.querySelector('#rstop .trev');return{pip,ev:ev&&ev.textContent.includes('A still pond'),fight:!!BT&&!BT.over||!!document.querySelector('#route [data-rstalk]')}}""", kind)
            if not r["pip"] or not r["ev"] or r["fight"]: fails.append(f"trail event before the {kind} didn't show: {r}")
            await pg.evaluate("()=>document.querySelector('#rstop [data-trail=\"skip\"]').click()"); await pg.wait_for_timeout(400)
            await pg.evaluate("()=>document.querySelector('#rstop [data-rcont]').click()"); await pg.wait_for_timeout(300)
            foe = await pg.evaluate("""()=>{const L=BT.team?BT.team[1]:[BT.f[1]];return{name:L.map(x=>x.name).join(', '),mutant:L.filter(x=>x.c.mutant&&x.c.bm.length>=2&&x.graft.some(m=>String(m.id).startsWith('mut_'))).length,rival:L.filter(x=>x.c.rival).length,boss:L.filter(x=>x.c.boss).length,press:BT.pressBonus||1}}""")
            want = {"mutant": kind == "mutant", "rival": kind == "rival", "boss": kind == "boss"}
            if any(foe[k] != int(v) for k, v in want.items()) or (foe["press"] > 1) != (kind == "mutant"): fails.append(f"wrong foe at a {kind} stop (party={party}): {foe}")
            print(f"  {'party' if party else 'solo'} {kind}: event, then {foe['name']}")
    await pg.evaluate("()=>{GS.pmode='solo';fillArena()}")
    return fails

async def run(b, url):
    fails = []; errs = []
    pg = await b.new_page(viewport={"width": 1280, "height": 860}); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(url + "/_test_game.html"); await pg.wait_for_timeout(1200); await pg.evaluate(QUIET)
    await pg.evaluate("""()=>{GS.money=5000;const c=mkC({a:'orca',b:'eagle',p:randPicks()},GS.nid++);c.lvl=12;GS.roster=[c];showTab('arena');GS.pmode='solo';fillArena();$('s1').value='c'+c.id}""")
    await pg.click('#tg .wreg[data-t="reef"]'); await pg.wait_for_timeout(200)
    if await pg.evaluate("GS.tsel") != "reef": fails.append("world map click didn't select the reef")
    await pg.evaluate("()=>startExp()"); await pg.wait_for_timeout(600)
    L = await pg.evaluate("EXP.rt.L.map(r=>r.map(n=>n.t))")
    if not all(t in ("fight", "mutant", "rival") for t in L[0]) or not all(t in ("fight", "mutant", "rival") for t in L[2]):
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
    fails += await trails(pg)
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
    # the camp appears once the knockout animation is over, which takes longer on a busy machine
    try: await pg.wait_for_function("()=>BT&&BT.over&&document.querySelector('#ctl [data-camp=\"rest\"]')", timeout=15000)
    except Exception: fails.append("no camp after beating the Stalker")
    await pg.evaluate("()=>{const b=document.querySelector('[data-camp=\"rest\"]');if(b)b.click()}"); await pg.wait_for_timeout(500)
    after = await pg.evaluate("({hd:EXP&&EXP.rt.hd,node:EXP&&EXP.node,msg:EXP&&EXP.rt.stalkMsg})")
    if after["hd"] is not None or after["node"] != before: fails.append(f"after beating the Stalker the run should resume at step {before + 1}: {after}")
    print(f"  Stalker: caught, fought ({foe}), beaten -> {after['msg'] or after}")
    fails += [f"page error: {e}" for e in errs]
    await pg.close()
    return fails
