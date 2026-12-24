"""Fusions: who can form them, what stays valid, odds, the Synergy potion and the scraps about them."""
import wbtest

JS = r"""()=>{const bad=[],near=(a,b,t)=>Math.abs(a-b)<=t;const keep=GS.bossW;
for(const f in FUSE){const F=FUSE[f];if(F.blk)continue;const A=fzSide(f,0),B=fzSide(f,1);
  if(!A.length||!B.length||A.length>3||B.length>3)bad.push(f+': wants 1-3 animals a side');
  if(F.ch&&(A.length>1||B.length>1))bad.push(f+': an odd couple is one animal a side');
  for(const a of A)for(const b of B){if(!BY[a]||!BY[b]){bad.push(f+': unknown '+a+'/'+b);continue}
    if(a===b||!fzOk(F.k,a,{f,o:b})){bad.push(`${f}: ${a}+${b} can't hold it`);continue}
    if(!fusionsFor(()=>[a],()=>[b]).some(h=>h.f===f))bad.push(`${f}: ${a}+${b} doesn't match`);
    if(partGrade({k:F.k,sp:a,fz:{f,o:b}})!=='S')bad.push(f+': not S')}}
if(!fzOk('snout','frog',{f:'maneater',o:'croc'}))bad.push('a fusion made under the old wide lists stopped working');
if(fusionsFor(()=>['jellyfish'],()=>['croc']).length)bad.push('jellyfish+croc still fuses');
for(const a of AN){if(isFlo(a.id)||a.ext)continue;if(!LIMB_KEYS.some(k=>donorOK(k,a.id)&&'AB'.includes(partGrade({k,sp:a.id})))&&!(SIG[a.id]))bad.push(a.id+' has no part of B grade')}
const rate=syn=>{let n=0;for(let i=0;i<4000;i++){GS.fzm=0;const c=mkC({a:'jellyfish',b:'anemone',p:randPicks(),sp:'x'},0);if(tryFuse(c,fusionsFor(()=>['jellyfish'],()=>['anemone']),.1,syn))n++}return n/4000};
const r0=rate(false),r1=rate(true);if(!near(r0,.3,.04)||!near(r1,.6,.04))bad.push(`odds ${r0} and ${r1}, wanted .3 and .6`);
GS.fzm=0;GS.money=1e5;GS.synk={};GS.inv.syn=2;const go=(a,b)=>{S.a=a;S.b=b;S.p=randPicks();synOn=true;renderLab();create()};
if(/fuse/i.test(synD())||!synD().includes('???'))bad.push('the potion explains itself too early: '+synD());
if($('shp')){renderShop();if(!$('shp').innerHTML.includes('???'))bad.push('shop shows no ???')}
go('goat','sheep');if(GS.inv.syn!==2)bad.push('potion used up with nothing to fuse');
GS.dna.jellyfish=GS.dna.anemone=1;go('jellyfish','anemone');if(GS.inv.syn!==1)bad.push('potion not used');if(synOn)bad.push('potion still switched on');
GS.terr='reef';GS.dna.starfish=1;GS.bossW={};GS.scr=[];GS.fzn={};for(let i=0;i<300;i++){findScrap();findNote()}
if(Object.keys(GS.fzn).length||GS.scr.some(x=>x.t==='odd')||synK(2))bad.push('fusion hints before the first boss');
GS.bossW={1:{savanna:1}};GS.scr=[];const T={};for(let i=0;i<300;i++){GS.scr=GS.scr.slice(0,5);findScrap();T[GS.scr[0].t]=1;const h=scrapHTML(GS.scr[0]);if(/undefined|NaN/.test(h))bad.push('scrap text: '+h)}
if(!T.odd)bad.push('no odd-couple scraps after the boss');if(!synAll()||synD().includes('???'))bad.push('the potion never gets explained: '+synD());
GS.bossW=keep;return{bad:[...new Set(bad)],r0,r1,kinds:Object.keys(T)}}"""


async def run(browser, url):
    pg = await browser.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded")
    await pg.wait_for_function("typeof GS!=='undefined'&&typeof tryFuse==='function'")
    await pg.wait_for_timeout(800)
    await pg.evaluate(wbtest.QUIET)
    r = await pg.evaluate(JS)
    # a timing challenge that outlives its outing must not touch the next one
    await pg.evaluate("""()=>{EXP={node:1,trail:{1:'x'}};TQ={ex:EXP,nd:1,v:'0',x:0,z0:10,w:10,pz:12,pw2:2,stopped:0};trBusy=1;trStop();EXP={node:1}}""")
    await pg.wait_for_timeout(900)
    if await pg.evaluate("!!TQ||!!trBusy"): errs.append("timing challenge never let go")
    print(f"  odd couple odds {r['r0']:.2f}, with the potion {r['r1']:.2f}; scraps seen: {', '.join(r['kinds'])}")
    await pg.close()
    return r["bad"] + errs
