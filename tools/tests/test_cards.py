"""The card game (cards/): the rules engine, a full game on a phone screen, and an online game between two separate browsers.

The online part needs a local meeting point: `npm i peer aedes ws` somewhere and set WB_PEER to that folder, or it is skipped.
"""
import asyncio, os, pathlib, socket, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]
FAST = "const _st=window.setTimeout;window.setTimeout=(f,ms,...a)=>_st(f,ms>300&&ms<2000?5:ms,...a);"
AUTO = "()=>{const S=WBT.S;if(!S||!S.v)return;if(S.v.over)return 'over';if(WBT.busy){document.querySelector('.sheet [data-x]')?.click();return}if(S.v.ask.p===S.me&&!S.wait&&!document.querySelector('.sheet [data-x]')){document.querySelector('.veil')?.remove();WBT.send(WBT.E.bot(S.v,2))}}"

async def run(browser, url):
    bad = []
    r = subprocess.run(["node", str(ROOT / "cards/sim.js"), "40"], capture_output=True, text=True)
    if r.returncode: bad.append("simulated games failed: " + r.stderr[-400:])
    r = subprocess.run([sys.executable, str(ROOT / "tools/build_card_art.py"), "--check"], capture_output=True, text=True)
    if "No module named 'PIL'" in r.stderr: print("   (card pictures not checked: pip install pillow)")
    elif r.returncode: bad.append(r.stderr.strip()[-300:])
    leak = subprocess.run(["node", "-e", """
      require('./cards/data.js');require('./cards/engine.js');const E=WBE,C=E.C,ok=(x,t)=>{if(!x)throw Error(t)};
      const D=Object.values(WBD.CARDS);ok(D.filter(c=>c.weak).length===36&&D.length===72,'not half weak, half strong');
      for(const c of D)ok(c.atk>=(c.weak?1:5)&&c.atk<=(c.weak?4:9)&&c.hp>=(c.weak?1:5)&&c.hp<=(c.weak?4:9)&&[c.top,c.low].every(h=>WBD.KW[h.k]&&h.f&&h.f.length<=60),'bad card '+c.id);
      for(const c of D){const t=[c.top.k,c.low.k],n=c.atk+c.hp;ok(t.includes('slow')===(c.weak&&n>5)&&!(c.weak&&n>5&&t.includes('camo'))&&[c.top,c.low].every(h=>!['bite','dodge'].includes(h.k)||h.n<=3),'terms do not balance the numbers: '+c.id)}
      // a table set up by hand: player 0 to move
      const X=(id,w,g,o={})=>({id,w,g,t:w&&g?w:null,dmg:0,psn:0,rest:0,fresh:false,hid:false,...o});
      const T=(a,b,hand=[])=>{const s=E.newGame(['a','b'],{seed:1});Object.assign(s,{packs:[],uid:50,first:0,turn:0,round:1,did:{},ask:{p:0,do:'turn'}});s.players[0].field=a;s.players[1].field=b;s.players[0].hand=hand;s.players[1].hand=['lion'];s.players.forEach(p=>p.food=20);return s};
      const go=(s,...m)=>m.reduce((s,m)=>{const r=E.tryMove(s,m);ok(r,'refused '+JSON.stringify(m));return r},s),end={do:'end'},back=s=>{do s=go(s,end);while(s.ask.p!==0);return s},hit={do:'attack',by:1,at:3},N=(c,h)=>C(c)[h].n;
      let s=T([X(1,'cobra',null),X(2,null,'wolf')],[X(3,null,'horse')],['rabbit','lion']);
      ok(!E.tryMove(s,{do:'merge',a:1,b:2}),'merged without choosing a top');
      let m=go(s,{do:'merge',a:1,b:2,top:1}),h=m.players[0].field[0];
      ok(E.atk(h)===C('cobra').atk*10+C('wolf').atk&&E.max(h)===C('cobra').hp*10+C('wolf').hp,'merge numbers wrong');
      ok(E.halves(h)[0]===C('cobra').top&&E.halves(h)[1]===C('wolf').low,'weak on top: wrong halves');
      h=go(s,{do:'merge',a:1,b:2,top:2}).players[0].field[0];ok(E.halves(h)[0]===C('wolf').top&&E.halves(h)[1]===C('cobra').low&&h.rest===2,'strong on top: wrong halves');
      // merging clears damage and poison, whichever of the two is named first
      for(const [a,b] of [[1,2],[2,1]]){h=go(T([X(1,'bat',null,{psn:2}),X(2,null,'wolf',{dmg:3,psn:1})],[X(3,null,'horse')]),{do:'merge',a,b,top:1}).players[0].field[0];ok(!h.dmg&&!h.psn&&h.w==='bat'&&h.g==='wolf'&&E.halves(h)[0]===C('bat').top,'merge did not clear damage and poison')}
      // two of the same kind only add up; they can hunt, and are worth both animals as food
      h=go(T([X(1,null,'wolf',{dmg:2}),X(2,null,'lion')],[X(3,null,'horse')]),{do:'merge',a:1,b:2,top:2}).players[0].field[0];ok(E.atk(h)===C('wolf').atk+C('lion').atk&&E.max(h)===C('wolf').hp+C('lion').hp&&E.hp(h)===E.max(h)&&E.halves(h)[0]===C('lion').top&&E.halves(h)[1]===C('wolf').low,'two strong ones merged wrong');
      ok(E.meat({rule:E.RULE},h)===9&&E.meat({rule:E.RULE},X(1,'crab','orca'))===9,'food for a merged creature');
      h=go(T([X(1,'bat',null),X(2,'rabbit',null)],[X(3,null,'horse')]),{do:'merge',a:1,b:2,top:1}).players[0].field[0];ok(E.atk(h)===C('bat').atk+C('rabbit').atk&&!E.forager(h)&&E.merged(h),'two weak ones merged wrong');
      ok(!E.tryMove(T([X(1,'crab','horse'),X(2,null,'lion')],[]),{do:'merge',a:1,b:2,top:1}),'merged a merged creature');
      ok(go(T([X(1,'rabbit',null),X(2,null,'wolf')],[X(3,null,'horse')]),{do:'merge',a:1,b:2,top:1}).players[0].field[0].hid,'camouflage lost in the merge');
      {const a=X(1,'crab','horse',{dmg:20}),d=X(3,'rabbit',null),r=E.fight(a,d),t=go(T([a],[d]),{do:'attack',by:1,at:3});ok(r.dh===0&&E.max(a)-r.ah===20+r.toA,'healed from a kill');ok(t.players[0].food===23,'a weak kill is worth 3 food')}
      ok(go(T([X(1,'crab','orca')],[X(3,null,'goat')]),{do:'attack',by:1,at:3}).players[0].food===26,'a strong kill is worth 6 food');
      s=T([X(1,'crab',null)],[X(3,null,'horse')],['orca','goat','rabbit']);ok(E.tryMove(s,{do:'attack',by:1,at:3}),'a weak creature could not hunt');
      m=go(s,{do:'forage',by:1});ok(m.players[0].food===24&&m.players[0].field[0].rest,'forage gives 4 food and tires');ok(!E.tryMove(m,{do:'forage',by:1}),'foraged twice');ok(!E.tryMove(T([X(1,null,'orca')],[]),{do:'forage',by:1}),'a strong creature foraged');
      s.players[0].food=6;ok(!E.tryMove(s,{do:'play',card:'orca'}),'played without enough food');ok(go(s,{do:'play',card:'goat'}).players[0].food===2&&go(s,{do:'play',card:'rabbit'}).players[0].food===6,'wrong food cost');
      // the same order from the first turn to the last, and earlier players start with more food
      for(const n of [2,3,4,5]){let g=E.newGame(Array.from({length:n},(_,i)=>'p'+i),{seed:n}),P=[],b=0;const st=E.RULE.step[n-2];ok(E.ord(g).map(p=>g.players[p].food).every((f,k)=>f===E.RULE.food+st*(n-1-k)),'starting food');
        let was=null;while(!g.over){const k=g.n,a=g.ask;if(a.do==='turn'&&(was!==a.p||n===1)){P.push(a.p);was=a.p}g=go(g,E.bot(E.view(g,a.p)));for(const e of g.ev)if(e.i>k&&e.e==='skip')P.push(e.p)}
        ok(P.length<=8*n&&P.every((p,i)=>!i||p===(P[i-1]+1)%n),'turn order changed: '+P.join())}
      ok(!E.tryMove(m,hit),'merged and attacked in one turn');
      m=go(m,{do:'play',card:'rabbit'});ok(m.ask.p===1,'turn should be over after two actions');ok(!E.tryMove({...m,ask:{p:0,do:'turn'},turn:0,did:{play:1}},{do:'play',card:'lion'}),'two card plays in a turn');
      m=go(T([],[X(3,null,'horse')],['lion']),{do:'play',card:'lion'});ok(m.ask.p===1,'nothing left to do, but the turn went on');
      m=go(T([X(1,null,'horse'),X(2,null,'orca')],[X(3,null,'horse')],['rabbit']),{do:'play',card:'rabbit'});ok(m.ask.p===0&&m.players[0].field[2].fresh,'not in the just played area');ok(!E.tryMove(m,{do:'merge',a:m.players[0].field[2].id,b:1,top:1}),'merged from the just played area');m=go(m,end);ok(!m.players[0].field[2].fresh,"didn't join the main area");
      // a hybrid that attacks can't attack on its next turn, and can on the one after
      s=T([X(1,'crab','horse')],[X(3,'crab','horse'),X(4,null,'orca')]);s=go(s,{do:'attack',by:1,at:4});ok(s.players[1].field.length===1,'should have killed it');
      const upto=r=>{while(s.ask.p===1||s.round<r&&E.moves(s).length===1)s=go(s,end)};upto(2);ok(s.round>=3||!E.moves(s).some(x=>x.do==='attack'),'hybrid attacked two turns running');
      while(s.round<3)s=go(s,end);ok(s.round===3&&E.moves(s).some(x=>x.do==='attack')||s.ask.p===1,'hybrid never recovered');
      // the glossary: each term does what its number says
      const F=(a,b)=>E.fight(X(1,null,a),X(3,null,b));
      ok(F('horse','giraffe').toA===C('giraffe').atk+N('giraffe','low')-N('horse','top'),'spines or dodge wrong');
      // food only for a hunter that survives, never for defending; armor does nothing for a hunter
      {const a=go(T([X(1,'rabbit',null)],[X(3,null,'lion')]),{do:'attack',by:1,at:3}).players;ok(a[0].field.length===0&&a[1].food===20&&a[1].kills===1,'defending earned food');
       const b=go(T([X(1,null,'goat',{dmg:4})],[X(3,'crab',null)]),{do:'attack',by:1,at:3}).players;ok(!b[0].field.length&&!b[1].field.length&&b[0].food===20,'a dead hunter ate')}
      ok(F('ankylosaurus','lion').toA===C('lion').atk,'armor helped a hunter');
      ok(F('hippo','dunkleosteus').toD===C('hippo').atk+N('hippo','top')-N('dunkleosteus','top'),'bite or armor wrong');
      s=T([X(1,'crab','horse')],[X(3,'cobra','orca')]);const v=go(s,hit).players[0].field[0];ok(!v||v.psn===N('cobra','top')||v.dmg>0,'venom did nothing');
      s=T([X(1,null,'horse')],[X(3,null,'horse'),X(4,null,'gorilla')]);ok(!E.tryMove(s,hit)&&E.tryMove(s,{do:'attack',by:1,at:4}),'guard ignored');
      s=T([X(1,null,'horse')],[X(3,null,'horse',{hid:true})]);ok(!E.tryMove(s,hit),'camouflage ignored');
      s=back(go(T([X(1,null,'horse')],[X(3,null,'horse')],['crab','rabbit']),{do:'play',card:'crab'}));const cr=s.players[0].field.find(x=>x.w).id;ok(!E.tryMove(s,{do:'merge',a:cr,b:1,top:cr})&&!E.tryMove(s,{do:'attack',by:cr,at:3}),'slow creature acted too soon');s=back(s);ok(E.tryMove(s,{do:'merge',a:cr,b:1,top:cr}),'slow creature never woke up');
      s=go(T([X(1,null,'horse')],[X(3,null,'horse')],['rabbit']),{do:'play',card:'rabbit'},end);ok(!E.moves(s).some(m=>m.do==='attack'&&m.at!==1),'camouflage does not protect a new creature');while(s.ask.p!==0)s=go(s,end);ok(E.moves(s).some(m=>m.do==='merge'),'camouflaged creature could not merge');
      s=T([X(1,null,'horse',{fresh:true})],[X(3,null,'horse')]);ok(!E.tryMove(s,hit),'attacked on the turn it was played');
      for(let g=0;g<60;g++){let s=E.newGame(['a','b','c'],{seed:g}),k=0;
        while(!s.over&&k++<3000){for(let i=0;i<3;i++){const v=E.view(s,i);
            for(let j=0;j<3;j++)if(j!==i&&(v.players[j].hand.some(Boolean)||(v.packs[j]||[]).some(Boolean)))throw Error('hand or pack leaked');
            if(s.ask.do==='draft'&&i<s.ask.p&&v.packs[i].some(Boolean))throw Error('still sees the pack after picking');
            if('seed'in v)throw Error('seed leaked')}
          for(const m of [null,{},{keep:['lion']},{keep:['lion','lion']},{do:'play',card:'nope'},{do:'attack',by:99,at:98},{do:'merge',a:1,b:1,top:1},{do:'wait'}])if(E.tryMove(s,m))throw Error('illegal move allowed: '+JSON.stringify([s.ask,m]));
          const all=[...s.packs.flat(),...s.players.flatMap(p=>[...p.hand,...p.field.flatMap(x=>[x.w,x.g,x.u])])].filter(Boolean);ok(new Set(all).size===all.length,'a card is in two places');
          for(const p of s.players)for(const x of p.field)ok(E.hp(x)>0&&E.hp(x)<=E.max(x),'health out of range');
          s=E.tryMove(s,E.bot(E.view(s,s.ask.p),2));if(!s)throw Error('computer made an illegal move')}
        if(!s.over)throw Error('game never ended')}"""], cwd=ROOT, capture_output=True, text=True)
    if leak.returncode: bad.append("engine: " + leak.stderr.strip()[-500:])

    async def page(init=""):
        c = await browser.new_context(viewport={"width": 360, "height": 740})
        await c.add_init_script(FAST + init); p = await c.new_page()
        p.on("pageerror", lambda e: bad.append(f"page error: {e}")); return p
    p = await page(); await p.goto(url + "/cards/", wait_until="domcontentloaded"); await p.click("#solo")
    # the boxes on a card show its full, undamaged numbers, whatever was merged
    shows = await p.evaluate('''()=>[{w:'bat',g:'wolf',t:'bat'},{g:'lion',u:'gorilla',t:'lion'},{w:'bat',u:'rabbit',t:'bat'},{g:'lion'}].every(o=>{const E=WBT.E,x={id:1,w:null,g:null,dmg:2,...o},d=document.createElement('div');d.innerHTML=WBT.card(x);const n=q=>[...d.querySelectorAll(q+' i')].map(i=>i.textContent).join('');return n('.nb:not(.low)')===''+E.atk(x)&&n('.nb.low')===''+E.max(x)&&d.querySelector('.dm').textContent==='−2'})''')
    icons = await p.evaluate('''()=>['bat','lion'].map(c=>{const E=WBT.E,d=document.createElement('div');d.innerHTML=WBT.card({id:c,w:E.C(c).weak?c:null,g:E.C(c).weak?null:c,t:null,dmg:0});return d.querySelector('.eat').textContent+'|'+(d.querySelector('.fee')?.textContent||'')}).join()''')
    if icons != "3|,6|Cost 9": bad.append("food icons wrong: " + icons)
    if not shows: bad.append("a card's boxes don't show its real numbers")
    for _ in range(4000):
        if await p.evaluate(AUTO) == "over": break
        if await p.evaluate("document.documentElement.scrollWidth") > 360: bad.append("scrolls sideways at 360px"); break
        await p.wait_for_timeout(8)
    else: bad.append("solo game didn't finish")
    await p.context.close()

    p = await page(); await p.goto(url + "/cards/", wait_until="domcontentloaded"); await p.click("#pass")
    for _ in range(4000):
        if await p.evaluate(AUTO.replace("if(WBT.busy)", "const c=document.querySelector('.sheet .go[data-x]');if(c){c.click();return}if(WBT.busy)")) == "over": break
        await p.wait_for_timeout(8)
    else: bad.append("pass-the-phone game didn't finish")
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
        f = "WBT.S.v.players.map(WBT.E.best).join()"
        if await a.evaluate(f) != await b.evaluate(f): bad.append("the two browsers disagree on the score")
        if dropped < 2: print("   (game ended before the host reload was tried)")
    return [f"online ({way}): {x}" for x in bad]
