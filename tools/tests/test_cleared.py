"""A beaten boss never comes back: the area stays open, has more mutants, and its route ends at a mutant nest. Solo and party."""

JS = r"""async()=>{const bad=[],ok=(c,m)=>{if(!c)bad.push(m)},zz=ms=>new Promise(r=>setTimeout(r,ms));noSave=true;const info={};
const team=()=>['lion','tiger','wolf'].map((a,i)=>{const c=mkC({a,b:'gorilla',p:randPicks()},GS.nid++);c.lvl=6;c.meals=3;delete c.abo;return c});
const share=c=>{EXP={clr:c};let m=0,f=0;for(let i=0;i<300;i++){const R=genRoute();const L=R.L.flat();m+=L.filter(n=>n.t==='mutant').length;f+=L.filter(n=>isRF(n)).length;const e=R.L[4][0].t;if(e!==(c?'nest':'boss'))bad.push('route ends at '+e);if(L.some(n=>n.t==='boss')===c)bad.push('boss on the wrong map')}return m/f};
GS.terr='savanna';info.before=share(false);info.after=share(true);ok(info.after>info.before*1.8,`mutants ${info.before} -> ${info.after}`);
for(const party of [false,true])for(const beat of [false,true]){const n=(party?'party':'solo')+(beat?' cleared':'');try{closeBT()}catch(e){}EXP=null;GS.wset=1;GS.tsel='jungle';GS.bossW=beat?{1:{jungle:1}}:{};GS.pmode=party?'party':'solo';GS.money=5000;GS.haz={};GS.turned=[];GS.nemesis=GS.counter=null;GS.noto=0;GS.loose=[];GS.roster=team();refresh();
  startExp();if(!EXP){bad.push(n+': no expedition');continue}ok(!!EXP.clr===beat,n+': cleared flag');EXP.node=4;EXP.rt.cur=[4,0];EXP.bossHurt=.5;ok(rtLeg||1,'');rtFight(EXP.rt.L[4][0]);await zz(700);
  const F=BT.team?BT.team[1]:[BT.f[1],...(BT.squad||[])],boss=F.filter(f=>f.c.boss).length,mut=F.filter(f=>f.c.mutant).length;ok(beat?!boss&&mut>=(party?2:1):boss===1,`${n}: ${boss} bosses, ${mut} mutants of ${F.length}`);ok(F.some(f=>f.hp<=f.max*.51),n+': weakened last fight');
  if(beat){const q=bmStock().n||0,b0=P_.bosses();if(BT.team){BT.team[1].forEach(f=>f.hp=0);fieldCheck()}else endFight(0);await zz(2600);const t=$('ctl').textContent;ok(/Expedition complete/.test(t),n+': does not finish: '+t.slice(0,120));ok(P_.bosses()===b0,n+': counted as a boss');ok((bmStock().n||0)!==q,n+': no delivery progress')}}
// the Deep earth stays beaten; an old looping save keeps it so
try{closeBT()}catch(e){}EXP=null;GS.endless=2;GS.bossW={1:{},2:{},3:{trench:1}};progInit();ok(bossW(3)===8&&P_.bosses()===8,'old endless save');
GS.pmode='solo';GS.wset=1;GS.tsel='savanna';GS.bossW={1:{savanna:1}};fillArena();ok($('terr').textContent.includes('gone for good')&&$('exb').textContent.includes('mutants')&&!$('threat').textContent.includes('Boss')&&$('exup'),'Hunt tab');GS.tsel='jungle';fillArena();ok($('exb').textContent.includes('then the boss')&&$('threat').textContent.includes('Boss'),'uncleared Hunt tab');
return{bad:[...new Set(bad)],info}}"""


async def run(browser, url):
    errs = []
    pg = await browser.new_page(viewport={"width": 390, "height": 844})
    pg.on("pageerror", lambda e: errs.append("page error: " + str(e)[:200]))
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded")
    await pg.wait_for_timeout(1500)
    import wbtest
    await pg.evaluate(wbtest.QUIET)
    r = await pg.evaluate(JS)
    print(f"  share of fights that are mutants: {r['info']['before']:.0%} before the boss falls, {r['info']['after']:.0%} after")
    await pg.close()
    return r["bad"] + errs
