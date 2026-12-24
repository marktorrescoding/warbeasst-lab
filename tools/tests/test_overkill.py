"""Overkill: a killing blow well beyond what was needed bursts the loser. A narrow kill doesn't, and neither does an aimed hit whose half damage only just kills."""

# One real attack through act(). `need` is the foe's health as a share of the damage a body hit does; Math.random at .5 lands the hit without a critical.
STRIKE = """([need,limb])=>{noSave=true;GS.nex=9;try{closeBT()}catch(e){};EXP=null;const c=mkC({a:'lion',b:'lion',p:{}},GS.nid++);c.lvl=8;c.meals=3;delete c.abo;GS.roster=[c];SEL=c.id;GS.tsel='jungle';GS.pmode='solo';fillArena();$('s1').value='c'+c.id;
  const w=mkC({a:'wolf',b:'wolf',p:{}},-9);delete w.abo;w.lvl=3;w.wild=1;const R=Math.random;Math.random=()=>.5;
  try{startBattle(c,w,{mode:'sk',cpu2:true});const me=BT.f[0],foe=BT.f[1],di=me.dice.findIndex(d=>dieAct(d).p>0&&d.k!=='core');if(di<0)return 'no attack to use';
    BT.busy=false;BT.over=false;BT.turn=0;const tgt=limb?Object.keys(foe.limbs)[0]:'body',pv=preview(me,foe,dieAct(me.dice[di]),me.dice[di].v,'body',1),D=(pv.lo+pv.hi)/2;
    foe.max=Math.round(D*2);foe.hp=Math.max(1,Math.round(D*need));window.__foe=foe;act(0,{di,tgt},{cmd:1});return foe.hp>0?'the hit did not kill':''}finally{Math.random=R}}"""


async def run(b, url):
    fails = []
    pg = await b.new_page(viewport={"width": 390, "height": 844})
    pg.on("pageerror", lambda e: fails.append(f"page error: {str(e)[:200]}"))
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded"); await pg.wait_for_timeout(1200)
    for name, need, limb, burst in [("big overkill", .3, False, True), ("narrow kill", .9, False, False), ("aimed hit that just kills", .45, True, False)]:
        err = await pg.evaluate(STRIKE, [need, limb])
        if err: fails.append(f"{name}: {err}"); continue
        seen = False
        try:
            await pg.wait_for_function("document.querySelectorAll('#f1 .chunk').length>=6", timeout=1500 if not burst else 6000, polling=50); seen = True
        except Exception: pass
        got = await pg.evaluate("!!__foe.decimated")
        if got != burst or seen != burst: fails.append(f"{name}: burst should be {burst}, flag {got}, chunks on screen {seen}")
        try: await pg.wait_for_selector("#again", timeout=12000)
        except Exception: fails.append(f"{name}: the result never showed")
        left = await pg.evaluate("document.querySelectorAll('.chunk,.gib,.boomf,.boomr').length")
        if left: fails.append(f"{name}: {left} explosion pieces left behind")
        print(f"  {name}: {'bursts' if got else 'no burst'}")
    await pg.close()
    return fails
