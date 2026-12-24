"""Area scientists: every area has one, all notes found there are signed and about its animals, and three pages come from fights, caches and the boss."""

JS = r"""()=>{const bad=[],ok=(c,m)=>{if(!c)bad.push(m)},info={};noSave=true;const dna0=GS.dna;
const names=new Set(),all=[1,2,3].flatMap(n=>TERS[n].map(T=>[n,T]));
for(const[n,T]of all){const X=SCI[T.id];if(!X){bad.push('no scientist: '+T.id);continue}names.add(X.n);ok(X.s&&X.p.length===3,T.id+': pages');
  X.p.forEach(([sp,t,tl],i)=>{ok(tl&&tl.length>14&&tl.length<90&&tl.length<t.length,`${T.id}: letter ${i+1} has no short version`);ok(BY[sp],T.id+': unknown '+sp);ok(i===2?sp===T.boss:T.nat.includes(sp),`${T.id}: page ${i+1} is about ${sp}, not from there`);ok(t.length>60&&t.length<230,`${T.id}: page ${i+1} length ${t.length}`)});
  // scraps, with little DNA and with nearly all of it
  const kinds={};for(const full of [0,1]){GS.wset=n;GS.terr=T.id;GS.bossW={1:{savanna:1}};GS.scr=[];GS.synk={};GS.fzn={};GS.fzd={};GS.dna=full?Object.fromEntries(AN.map((a,i)=>[a.id,i%4?1:0]).filter(x=>x[1])):{...dna0};
    for(let i=0;i<60;i++){GS.scr=GS.scr.slice(0,6);const h=findScrap();if(!h)continue;const x=GS.scr[0],F=x.t==='tip'||x.t==='syn'?[x.n]:[x.a,x.b];kinds[x.t]=1;if(!F.some(q=>T.nat.includes(q)))bad.push(`${T.id}: a ${x.t} note about ${F}`);
      const el=document.createElement('div');el.innerHTML=h;if(!el.querySelector('.scrap .sg,.hnote .sg')||!el.textContent.includes(X.s))bad.push(T.id+': unsigned');if(/undefined|NaN|null/.test(el.textContent))bad.push('text: '+el.textContent)}
    if(!GS.scr.length)bad.push(T.id+': no scraps at all')}
  info[T.id]=Object.keys(kinds).join(' ')}
ok(names.size===24,'repeated scientist');
// good notes come in halves: the first find shows one side only, the other half turns up in the same area, and nowhere else
GS.wset=1;GS.bossW={1:{savanna:1}};GS.dna=Object.fromEntries(AN.map(a=>[a.id,1]));for(const T of TER){GS.terr=T.id;GS.scr=[];GS.fzn={};GS.fzd={};let x,g=0;while(!openHalf(T.id)&&g++<200){GS.scr=[];findScrap()}x=openHalf(T.id);if(!x){bad.push(T.id+': no half notes');continue}
  const el=document.createElement('div');el.innerHTML=scrapHTML(x);const other=x.h==='L'?scNm(x.b):scNm(x.a);if(el.textContent.includes(other)&&!scNm(x.h==='L'?x.a:x.b).includes(other))bad.push(`${T.id}: half a note gives away ${other}`);ok(el.querySelector('.hno'),'missing half not drawn');
  GS.scr=[...Array.from({length:60},(_,i)=>({t:'tip',a:i%5,w:T.id})),x];const w0=GS.terr;GS.terr=T.id==='reef'?'cliffs':'reef';for(let i=0;i<30;i++)findScrap();ok(x.h&&GS.scr.includes(x),T.id+': finished elsewhere or thrown away');GS.terr=w0;g=0;while(x.h&&g++<60)findScrap();ok(x.j&&GS.scr.includes(x),T.id+': never completed');
  g=0;while(!openHalf(T.id,1)&&g++<50)findNote();const f=openHalf(T.id,1);ok(f&&!fzKnown(f.f),T.id+': half a recipe already counts');if(f){const h=findNote();ok(fzKnown(f.f)&&h.includes('other half')&&!/undefined|NaN/.test(h),T.id+': recipe not learnt')}}
// pages: first win, then a cache with DNA, the third only from the boss
GS.dna={lion:1,wolf:1};GS.pg={};GS.bossW={};GS.wset=1;GS.terr='savanna';EXP={set:1,dna:[],node:0};const box=document.createElement('div');document.body.append(box);let h=findPage('win');ok(h.includes(SCI.savanna.n),'who wrote it');ok(!h.includes('Kevin'),'a letter should arrive sealed');box.innerHTML=h;box.querySelector('[data-lskip]').click();ok(box.textContent.includes('Kevin')&&$('stm').hidden,'skipping should leave the short version');box.querySelector('[data-lread]').click();ok(!$('stm').hidden&&$('stm').textContent.includes('Kevin')&&$('stm').querySelector('.fpage'),'reading after a skip');storyClose();ok(1&&pgN('savanna')===1,'page 1');h=findPage('cache');ok(pgN('savanna')===2&&GS.dna.scorpion&&h.includes('unlocked'),'page 2 and its DNA');
ok(!findPage('secret')&&pgN('savanna')===2,'page 3 without the boss');h=findPage('boss');box.innerHTML=h;box.querySelector('[data-lread]').click();ok($('stm').querySelector('.env'),'the letter should open from its envelope');envOpen();envOpen();ok($('stm').textContent.includes('Sabre'),'a second tap should finish the opening');storyClose();ok(!box.querySelector('.lmini')&&pgN('savanna')===3&&!findPage('boss'),'page 3');GS.terr='reef';h=findPage('boss');box.innerHTML=h;box.querySelector('[data-lread]').click();envOpen();envOpen();ok($('stm').querySelectorAll('.fpage').length===3,'three letters at once');storyClose();box.remove();ok(GS.dna.mantisshrimp,'boss gives every page left');
// rivals belong to the area
for(let i=0;i<20;i++){const r=rivalOf([mkC({a:'lion',b:'wolf',p:randPicks()},1)]);ok(r.rival===sciNm('reef')&&TERR().nat.includes(r.a),'rival from elsewhere: '+r.rival+' '+r.a)}
// Journal and Hunt tab show them; old saves get the pages of bosses they've beaten, and no pile of cards
JTAB='files';GS.labUp=GS.labUp||{};renderJournal();ok($('jbody').querySelectorAll('.fpage').length===6,'pages in the Journal');EXP=null;GS.tsel='savanna';fillArena();ok($('terr').textContent.includes('3 of 3 letters'),'Hunt tab');
delete GS.pg;GS.seen={};GS.bossW={1:Object.fromEntries(TER.map(T=>[T.id,1]))};progInit();ok(pgFull(1)===8&&GS.seen.names&&GS.seen.left&&!GS.seen.team,'old save');delete GS.pg;GS.bossW={};GS.seen={};progInit();ok(GS.pg&&!Object.keys(GS.pg).length&&!GS.seen.names,'new save');
return{bad:[...new Set(bad)],info}}"""


async def run(browser, url):
    errs = []
    pg = await browser.new_page(viewport={"width": 360, "height": 780})
    pg.on("pageerror", lambda e: errs.append("page error: " + str(e)[:200]))
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded")
    await pg.wait_for_timeout(1500)
    import wbtest
    await pg.evaluate(wbtest.QUIET)
    r = await pg.evaluate(JS)
    for k, v in r["info"].items(): print(f"  {k}: {v}")
    await pg.close()
    return r["bad"] + errs
