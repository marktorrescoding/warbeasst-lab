"""Expeditions on the route map: the world map picks a biome, stops resolve, fights can't all be dodged, no Stalker."""
from wbtest import QUIET

WIN = """()=>{if(!BT||BT.over)return true;const f=BT.team?BT.team[1]:[BT.f[1]];for(const x of f)x.hp=Math.min(x.hp,1);
  const m=document.querySelector('#ctl .dice button:not([disabled])');if(m&&BT.turn===0&&!BT.busy)m.click();return false}"""

RESET = """(party)=>{try{closeBT()}catch(e){};routeClose();EXP=null;const L=[['gorilla','tiger'],['orca','eagle'],['wolf','croc']].map(([a,b])=>{const c=mkC({a,b,p:randPicks()},GS.nid++);c.lvl=12;c.meals=3;return c});
  GS.roster=L;GS.money=5000;GS.tsel='jungle';GS.pmode=party?'party':'solo';fillArena();$('s1').value='c'+L[0].id;if(party){$('s1b').value='c'+L[1].id;$('s1c').value='c'+L[2].id}startExp();
  const cc=()=>({hp:150,ctrl:60,broken:[]});if(party)EXP.carryMap=Object.fromEntries(L.map(c=>[c.id,cc()]));else EXP.carry=cc();
  EXP.nem=EXP.rivalAt=EXP.cbAt=EXP.turnAt=EXP.looseAt=-1;EXP.rt.cur=[0,0];EXP.rt.path=[[0,0]];EXP.node=1}"""

async def trails(pg):
    """Trail icons: about a quarter of the lines to a fight have one (this biome or general, no repeats, at most one ?), and it plays before the fight. Mutant and rival stops send the right foe."""
    fails = []
    await pg.evaluate(RESET, False)
    bad = await pg.evaluate("""()=>{let bad=0,tot=0,lines=0;const T=TERR().id;for(let i=0;i<300;i++){const R=genRoute();for(let l=0;l<4;l++)for(const a of R.L[l]){const ks=Object.values(a.ev).filter(k=>k!=='?');if(new Set(ks).size!==ks.length)bad++;
      for(const k of ks){const E=TRAIL.find(x=>x.k===k);if(!E||E.bio&&E.bio!==T)bad++}
      for(const k of a.nx){const fb=['fight','mutant','rival','boss'].includes(R.L[l+1][k].t);if(fb)lines++;if(rtLeg(a,R.L[l+1][k])&&!fb)bad++;if(a.ev[k])tot++}}const n=R.L.flatMap(r=>r.flatMap(a=>Object.values(a.ev||{})));if(n.filter(k=>k==='?').length>1)bad++}
      if(tot/lines<.12||tot/lines>.4)bad+=1000;return bad}""")
    if bad: fails.append(f"{bad} problems with trail events (wrong place, repeated, wrong biome, or far too many/few)")
    got = await pg.evaluate("""()=>{const seen=new Set();for(let i=0;i<40;i++){EXP.trail={};EXP.trSeen=[];EXP.trailDone={};const R=EXP.rt;R.leg=0;R.hd=3;R.cur=[0,0];R.path=[[0,0]];EXP.node=1;
      R.L[0][0].nx=[0];R.L[0][0].ev={0:'?'};R.L[1][0].t='fight';routeOpen();routeGo(1,0);if(!TRAIL.some(x=>x.k===EXP.trail[1])||!document.querySelector('#rstop .trev'))return 0;seen.add(EXP.trail[1])}return seen.size}""")
    if got < 4: fails.append(f"mystery trails should roll random events (saw {got} kinds in 40)")
    for party in (False, True):
        for kind in ("mutant", "rival", "boss"):
            await pg.evaluate(RESET, party)
            r = await pg.evaluate("""(kind)=>{const R=EXP.rt,boss=kind==='boss',a=boss?R.L[3][0]:R.L[0][0];if(boss){R.cur=[3,0];R.path=[[3,0]];EXP.node=4}
              R.hd=boss?3:1;a.nx=[0];a.ev={0:'pond'};R.L[a.l+1][0].t=kind;routeOpen();const pip=!!document.querySelector('#route .rpip.reach');
              routeGo(a.l+1,0);const ev=document.querySelector('#rstop .trev');return{pip,ev:ev&&ev.textContent.includes('A still pond'),fight:!!BT&&!BT.over}}""", kind)
            if not r["pip"] or not r["ev"] or r["fight"]: fails.append(f"trail event before the {kind} didn't show: {r}")
            await pg.evaluate("()=>document.querySelector('#rstop [data-trail=\"skip\"]').click()"); await pg.wait_for_timeout(400)
            await pg.evaluate("()=>document.querySelector('#rstop [data-rcont]').click()"); await pg.wait_for_timeout(300); await pg.evaluate("()=>{const f=document.querySelector('#rstop [data-rfight]');if(f)f.click()}"); await pg.wait_for_timeout(300)
            foe = await pg.evaluate("""()=>{const L=BT.team?BT.team[1]:[BT.f[1]];return{name:L.map(x=>x.name).join(', '),mutant:L.filter(x=>x.c.mutant&&x.c.bm.length>=2&&x.graft.some(m=>String(m.id).startsWith('mut_'))).length,rival:L.filter(x=>x.c.rival).length,boss:L.filter(x=>x.c.boss).length,press:BT.pressBonus||1}}""")
            want = {"mutant": kind == "mutant", "rival": kind == "rival", "boss": kind == "boss"}
            if any(foe[k] != int(v) for k, v in want.items()) or (foe["press"] > 1) != (kind == "mutant"): fails.append(f"wrong foe at a {kind} stop (party={party}): {foe}")
            print(f"  {'party' if party else 'solo'} {kind}: event, then {foe['name']}")
    await pg.evaluate("()=>{GS.pmode='solo';fillArena()}")
    return fails

async def run(b, url):
    fails = []; errs = []
    pg = await b.new_page(viewport={"width": 1280, "height": 860}); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded"); await pg.wait_for_timeout(1200); await pg.evaluate(QUIET)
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
    for _ in range(120):   # each stop takes two taps: look, then Go
        st = await pg.evaluate("""()=>({exp:!!EXP,route:!!$('route')&&!$('route').hidden,bt:!!BT&&!BT.over,over:!!BT&&BT.over})""")
        if not st["exp"]: break
        if st["route"]:
            a = await pg.evaluate("""()=>{const r=$('route');const c=r.querySelector('[data-rfight]')||r.querySelector('[data-rcont]')||r.querySelector('#rstop [data-trail]')||r.querySelector('[data-rcamp]')||r.querySelector('[data-rgo]')||r.querySelector('[data-rn]');
              if(!c)return null;c.dispatchEvent(new MouseEvent('click',{bubbles:true}));return c.dataset.rn?'pick '+c.getAttribute('class'):Object.keys(c.dataset)[0]}""")
            steps.append(a); await pg.wait_for_timeout(900); continue
        if st["bt"]: await pg.evaluate(WIN); await pg.wait_for_timeout(1300); continue
        if st["over"]:
            await pg.evaluate("()=>{const b=document.querySelector('[data-camp=\"rest\"]')||document.getElementById('again');if(b)b.click()}"); await pg.wait_for_timeout(900); continue
        await pg.wait_for_timeout(400)
    print(f"  played a run: {len(steps)} map actions, ended={'yes' if not await pg.evaluate('!!EXP') else 'no'}")
    fails += await trails(pg)
    # no Stalker any more; the route still forces fights (steps 1 and 3 are fights only)
    chk = await pg.evaluate("""()=>{try{closeBT()}catch(e){};routeClose();EXP=null;const c=GS.roster[0]||mkC({a:'gorilla',b:'tiger',p:randPicks()},GS.nid++);GS.roster=[c];c.meals=3;
      GS.tsel='jungle';fillArena();$('s1').value='c'+c.id;startExp();routeOpen();const R=EXP.rt,ft=['fight','mutant','rival'];
      return{stalk:!!document.querySelector('#route .rstk,#route [data-rstalk],#route .rcaught'),hd:R.hd,forced:[0,2].every(l=>R.L[l].every(n=>ft.includes(n.t)))}}""")
    if chk["stalk"] or chk["hd"] is not None: fails.append(f"Stalker still shows on the route: {chk}")
    if not chk["forced"]: fails.append("steps 1 and 3 should be fights only")
    print(f"  no Stalker on the route; steps 1 and 3 are fights only: {chk['forced']}")
    # switching world set by clicking redraws the map with that set's picture and biomes
    sw = await pg.evaluate("""async()=>{const W=t=>new Promise(r=>setTimeout(r,t));GS.bossW={1:Object.fromEntries(TER.map(T=>[T.id,1])),2:Object.fromEntries(TER2.map(T=>[T.id,1]))};try{closeBT()}catch(e){};routeClose();EXP=null;
      showTab('arena',true);fillArena();await W(200);const out=[];for(const n of [2,3,1]){document.querySelector(`#wsets [data-wset="${n}"]`).click();await W(200);out.push([n,document.querySelector('#tg image').getAttribute('href'),document.querySelector('#tg .wn').textContent,TERS[n][0].n])}return out}""")
    for n, href, first, want in sw:
        if (n > 1 and f"-{n}" not in href) or first != want: fails.append(f"set {n} click didn't redraw the map: {href}, {first} (want {want})")
    print(f"  world set switch redraws the map: {[x[2] for x in sw]}")
    fails += [f"page error: {e}" for e in errs]
    await pg.close()
    return fails
