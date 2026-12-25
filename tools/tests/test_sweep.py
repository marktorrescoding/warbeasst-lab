"""The long sweep (about 10-20 minutes): every tab, a solo expedition in each biome, party runs, breeding and
share codes, PvP, 30 random lab creations, every dossier tab, and a save/reload round trip. Any page error fails it."""
import json
from wbtest import FAST

PLAY="""async(n)=>{const res=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let g=0;g<n;g++){window.__setup(g);let k=0;
  while((BT||(EXP&&$('route')&&!$('route').hidden))&&k<40000){k++;{const ro=$('route');if(ro&&!ro.hidden){const c=ro.querySelector('[data-rfight]')||ro.querySelector('[data-rcont]')||ro.querySelector('#rstop [data-trail]')||ro.querySelector('[data-rcamp]')||ro.querySelector('[data-rgo]')||ro.querySelector('[data-rn]');if(c){c.dispatchEvent(new MouseEvent('click',{bubbles:true}));await wait(1);continue}}}if(!BT){await wait(5);continue}if(BT.over){const r=document.querySelector('[data-rec^=harv]')||document.querySelector('[data-rec]');if(r){r.click();await wait(1);continue}const c=document.querySelector('[data-camp=rest]')||document.querySelector('[data-camp=press]');if(c&&EXP){c.click();await wait(1);continue}if(!document.querySelector('#ctl .result')){await wait(5);continue}break}
   {const zk=document.querySelector('#ctl [data-zk=let]');if(zk&&!BT.over){zk.click();await wait(1);continue}} // berserk prompt: let it go
   if(!BT.busy&&!BT.f[BT.turn].cpu&&document.querySelector('[data-loose]')){const me=BT.f[BT.turn];
     // sensible player: obey instinct (in sync) most of the time, otherwise strongest preview
     const w=me.want;const dies=[...document.querySelectorAll('#ctl .die:not([disabled])')];
     if(Math.random()<.6){document.querySelector('[data-loose]').click()}else{let best=null,bv=-1;for(const d of dies){const t=d.querySelector('.pw2')?.textContent||'';const v=+((t.match(/\\d+-(\\d+)/)||[])[1]||0);if(v>bv){bv=v;best=d}}(best||document.querySelector('[data-loose]')).click()}}
   await wait(1)}
  res.push(window.__result(g));if(BT)closeBT()}
 return res}"""

async def run_games(pg,setup,result,n):
    await pg.evaluate(f"()=>{{window.__setup={setup};window.__result={result}}}")
    return await pg.evaluate(PLAY,n)

async def run(b, url):
    ctx=await b.new_context(viewport={'width':1280,'height':800})
    pg=await ctx.new_page();errs=[];cons=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    pg.on('console',lambda m:cons.append(m.text[:200]) if m.type=='error' else None)
    await pg.add_init_script(FAST)
    await pg.goto(url+'/_test_game.html', wait_until="domcontentloaded");await pg.wait_for_timeout(1500)
    # 1. every tab on a fresh save
    tabs=await pg.evaluate("[...document.querySelectorAll('nav a[href^=\"#\"]')].map(a=>a.getAttribute('href'))")
    for t in tabs:
      await pg.evaluate(f"()=>{{location.hash='{t}'}}");await pg.wait_for_timeout(250)
    print('tabs',tabs,'errs',len(errs))
    await pg.evaluate("()=>{noSave=true;GS.nfx=Math.max(1,GS.nfx||0);GS.nex=9;GS.tt=9;GS.pty=2;GS.bench=1;GS.rx=9;fillArena()}")
    mk="(a,b,l)=>{const c=mkC({a,b,p:randPicks()},GS.nid++);c.lvl=l;c.temp='aggressive';c.cost=300;GS.roster.push(c);return c}"
    await pg.evaluate(f"()=>{{window.__mk={mk}}}")
    pairs=[['hippo','gorilla'],['slimemold','kelp'],['tardigrade','orca'],['axolotl','cobra'],['honeybee','rose'],['anglerfish','tarantula'],['ostrich','armadillo'],['glowcap','mantisshrimp']]
    # 2. solo expeditions in every biome with new species
    terrs=await pg.evaluate("TER.map(t=>t.id)")
    out=[]
    for i,t in enumerate(terrs):
      a,bb=pairs[i%len(pairs)]
      r=await run_games(pg,f"(g)=>{{GS.roster=[];GS.money=1000;GS.noto=0;GS.haz={{}};GS.tier=1;const c=__mk('{a}','{bb}',6);GS.pmode='solo';GS.tsel='{t}';fillArena();$('s1').value='c'+c.id;startExp()}}",
        "(g)=>({alive:GS.roster.length,node:EXP?EXP.node:'done',ice:(GS.ice||[]).length})",1)
      out.append((t,r[0]))
    print('solo exps',out,'errs',len(errs))
    # 3. party expedition + party skirmish
    r=await run_games(pg,"(g)=>{GS.roster=[];GS.money=1000;GS.tier=1;for(const[a,b] of [['hippo','sheep'],['orca','hare'],['gorilla','cobra']])__mk(a,b,6);GS.pmode='party';GS.tsel='rand';fillArena();$('s1').value='c'+GS.roster[0].id;$('s1b').value='c'+GS.roster[1].id;$('s1c').value='c'+GS.roster[2].id;startExp()}",
      "(g)=>({alive:GS.roster.length,node:EXP?EXP.node:'done'})",2)
    print('party exps',r,'errs',len(errs))
    # 4. elite creature fights + code + pvp
    r=await pg.evaluate("""()=>{GS.roster=[];GS.money=1e5;const x=__mk('croc','rabbit',5),y=__mk('eagle','wolf',5);let e=null;for(let i=0;i<20&&!e;i++){brdA=x.id;brdB=y.id;brdS=3;x.kids=y.kids=0;const n=GS.roster.length;breed();if(GS.roster.length>n)e=GS.roster[0]}
      const code=codeOf(e),g=fromCode(code);return [e.gen,g.gen,pw(cStats(e)),pw(cStats(g))]}""")
    print('elite code',r)
    r=await run_games(pg,"(g)=>{const e=GS.roster[0];GS.pmode='solo';GS.tsel='jungle';fillArena();$('s1').value='c'+e.id;startSkirmish()}","(g)=>({alive:GS.roster.length})",2)
    print('elite fights',r,'errs',len(errs))
    # 5. pvp slots
    r=await pg.evaluate("""async()=>{location.hash='#pvp';await new Promise(r=>setTimeout(r,200));const btns=[...document.querySelectorAll('#pvp button')].map(b=>b.textContent.trim()).slice(0,8);return btns}""")
    print('pvp buttons',r)
    # 6. lab: create every new species pair quickly through create()
    r=await pg.evaluate("""()=>{GS.money=1e6;GS.dna=Object.fromEntries(AN.map(a=>[a.id,1]));const ids=AN.filter(a=>!a.ext).map(a=>a.id);let made=0,bad=[];for(let i=0;i<30;i++){S.a=pick(ids);S.b=pick(ids.filter(x=>x!==S.a));S.p=randPicks();S.nick='T'+i;try{const n=GS.roster.length;refresh();create();if(GS.roster.length>n)made++}catch(e){bad.push(S.a+'/'+S.b+':'+e.message)}}return [made,bad.slice(0,3)]}""")
    print('lab creates',r,'errs',len(errs))
    # 7. dossier tabs for each roster creature
    r=await pg.evaluate("""()=>{let n=0;for(const c of GS.roster.slice(0,12)){SEL=c.id;for(const t of ['limbs','surg','cust','info']){DT=t;renderDossier();n++}}return n}""")
    print('dossier renders',r,'errs',len(errs))
    # 8. save & reload round trip
    r=await pg.evaluate("()=>{noSave=false;save();return JSON.stringify(GS).length}")
    await pg.reload(wait_until="domcontentloaded");await pg.wait_for_timeout(1500)
    print('reloaded roster',await pg.evaluate("GS.roster.length"),'save bytes',r,'errs',len(errs))
    await ctx.close()
    return [f"page error: {e}" for e in errs]+[f"console error: {c}" for c in cons if '404' not in c]
