"""Story: every card, case file and radio line has its text, choices stick, names are escaped, and old saves aren't flooded with cards."""

JS = r"""async()=>{const bad=[],zz=ms=>new Promise(r=>setTimeout(r,ms)),vis=()=>!$('stm').hidden,junk=/undefined|\[object|=>|NaN/;noSave=true;
for(const s of STORY){const t=stText(s);if(!t||junk.test(t))bad.push('card '+s.id+': '+String(t).slice(0,80));if(!CHAPTERS[s.ch])bad.push('no chapter for '+s.id)}
for(const T of TALL){if(!bossFile(T,T.boss))bad.push('no case file: '+T.id);if(!radioLine(T.id))bad.push('no radio line: '+T.id)}
if(bossFile(TB.tundra,'mammoth')===bossFile(TB.steppe,'mammoth'))bad.push('the two mammoths share a file');
const show=async id=>{for(const s of STORY)GS.seen[s.id]=1;delete GS.seen[id];stQ=null;$('stm').hidden=true;storyTick()};
// names: used, escaped, and kept as they were
GS.seen={};GS.roster=[mkC({a:'wolf',b:'hare',p:randPicks(),name:'<i id=x9>Bo'},1)];await show('first');
if(!vis()||document.getElementById('x9')||!$('stm').textContent.includes('Bo'))bad.push('name missing or not escaped: '+$('stm').textContent.slice(0,90));storyClose();
GS.roster[0].name='Zed';if(!stText(STORY.find(s=>s.id==='first')).includes('Bo'))bad.push('an old card changed its name');
// choices, through the buttons
GS.vexBeat=1;await show('vexwin');let b=$('stm').querySelectorAll('[data-stpick]');if(b.length!==2||$('stok'))bad.push('choice card buttons');
b[1].click();if((GS.stc||{}).vexwin!=='jail'||!$('stok'))bad.push('choice not kept');stPick('vexwin:ally');if(GS.stc.vexwin!=='jail')bad.push('a choice was made twice');storyClose();await zz(300);
JTAB='story';GS.labUp=GS.labUp||{};GS.seen.root=1;renderJournal();if(!$('jbody').querySelector('[data-stpick^="root"]'))bad.push('a skipped choice is missing from the Journal');if(junk.test($('jbody').textContent))bad.push('journal text');
// goals, all the way through
const W=(n,k)=>{GS.bossW=GS.bossW||{};GS.bossW[n]=Object.fromEntries(TERS[n].slice(0,k).map(T=>[T.id,1]))},O=[];GS.vexBeat=0;GS.stc={};GS.roster[0].wins=1;
for(const f of [()=>W(1,0),()=>W(1,1),()=>W(1,8),()=>W(2,8),()=>GS.vexBeat=1,()=>GS.endless=1,()=>{for(const a of AN)GS.dna[a.id]=1},()=>GS.stc.root='cure']){f();O.push(objective())}
if(new Set(O).size!==O.length||O.some(x=>junk.test(x)))bad.push('goals: '+O.join(' | '));
// Vex speaks in the Endless, in the way the player chose
for(const T of TER3){GS.stc={vexwin:'ally'};const a=radioLine(T.id);GS.stc={vexwin:'jail'};const b=radioLine(T.id);if(!a.includes('📻 Vex')||!b.includes('notebook')||junk.test(a+b))bad.push('Vex silent in '+T.id)}
// radio: once per boss
GS.rad={};if(!radioNew('savanna')||radioNew('savanna'))bad.push('radio line should play exactly once');
// a save from before this story: passed cards go to the Journal quietly
GS.story2=0;GS.rad=null;GS.seen=Object.fromEntries(STORY.filter(s=>!s.nw).map(s=>[s.id,1]));progInit();const pop=STORY.filter(s=>!GS.seen[s.id]&&s.w()).map(s=>s.id);if(pop.length)bad.push('old save would pop up: '+pop);if(!GS.rad.savanna)bad.push('old boss wins should not replay the radio');
for(let i=0;i<30;i++){GS.vexBeat=1;EXP={trail:{},trSeen:[],node:0};if(trPick()==='vex'){bad.push('Vex on the trail after the Chimera');break}}EXP=null;
return bad}"""


async def run(browser, url):
    errs = []
    pg = await browser.new_page(viewport={"width": 390, "height": 844})
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded")
    await pg.wait_for_timeout(1500)
    bad = await pg.evaluate(JS)
    print(f"  story cards, case files, choices, goals and old saves: {'ok' if not bad else bad}")
    await pg.close()
    return bad + errs
