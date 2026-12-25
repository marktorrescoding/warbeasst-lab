"""Story: every card, case file and boss thought has its text, choices stick, names are escaped, and old saves aren't flooded with cards."""

JS = r"""async()=>{const bad=[],zz=ms=>new Promise(r=>setTimeout(r,ms)),vis=()=>!$('stm').hidden,junk=/undefined|\[object|=>|NaN/;noSave=true;
for(const s of STORY){const t=stText(s);if(!t||junk.test(t))bad.push('card '+s.id+': '+String(t).slice(0,80));if(!CHAPTERS[s.ch])bad.push('no chapter for '+s.id)}
for(const T of TALL){if(!bossFile(T,T.boss))bad.push('no case file: '+T.id);if(!thinkLine(T.id)||junk.test(thinkLine(T.id)))bad.push('no boss thought: '+T.id);if(/📻|Vex:/.test(thinkLine(T.id)))bad.push('Vex on the radio: '+T.id)}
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
// the short versions: one for every card, on the card itself and always in the Journal's Case files, whether the card was read or skipped
for(const q of STORY){const t=stTl(q);if(!t||junk.test(t)||t.includes('{n}')||t.length>300||t.length>=stText(q).length)bad.push('short version of '+q.id+': '+t)}
GS.tldr=0;GS.stc={};GS.seen={};const open1=id=>{const q=STORY.find(x=>x.id===id);stQ=q;stShow(q,stText(q),q.pick&&!stPicked(q))};GS.stn={first:'<i id=x9>Bo'};for(const id of ['intro','clear2']){open1(id);const m=$('stm');if(!m.querySelector('.env')||m.textContent.includes('TL;DR'))bad.push(id+' should arrive sealed');
  m.querySelector('[data-sts=short]').click();if(m.querySelector('.env')||!m.textContent.includes('TL;DR')||m.querySelector('.lpap')||!$('stok'))bad.push(id+': skip');m.querySelector('[data-sts=full]').click();if(!m.querySelector('.lpap')||!$('stok'))bad.push(id+': changed your mind');storyClose()}
open1('intro');envOpen();if($('stm').querySelector('.lpap'))bad.push('the envelope should take a moment to open');await zz(1700);if(!$('stm').querySelector('.lpap'))bad.push('the envelope never opened');storyClose();
// a long letter keeps its place while you scroll it, and its paper stays put in the card
open1('intro');$('stm').querySelector('[data-sts=short]').click();$('stm').querySelector('[data-sts=full]').click();{const B=$('stm').querySelector('.stb'),st=$('stm').querySelector('.stc');st.style.maxHeight='420px';await zz(700);
  for(const y of [40,90]){B.scrollTop=y;B.dispatchEvent(new Event('scroll'));await zz(120);if(Math.abs(B.scrollTop-y)>2)bad.push('a letter jumped while scrolling: '+B.scrollTop+' not '+y);if(getComputedStyle(B.querySelector('.lpap')).position!=='static')bad.push('the letter paper left the card')}
  B.scrollTop=9999;await zz(120);if(B.scrollTop<100||B.classList.contains('stmore'))bad.push('cannot reach the end of a letter: '+B.scrollTop)}storyClose();
open1('intro');envOpen();storyClose();await zz(1700);if($('stm').querySelector('.unf')&&vis()&&stQ&&stQ.id==='intro')bad.push('a closed letter came back');
open1('gen2');if(!$('stm').querySelector('.tld'))bad.push('no TL;DR on an ordinary card');$('sttd').click();if(!GS.tldr)bad.push('short-first setting');storyClose();
open1('vexwin');if(!$('stm').querySelector('.tld')||$('stm').querySelectorAll('[data-stpick]').length!==2||$('stok'))bad.push('a skipped card must still ask its question');
$('stm').querySelector('[data-stpick$=ally]').click();if(!$('stm').textContent.includes('lab coat'))bad.push('what your choice led to is hidden');storyClose();await zz(300);$('stm').hidden=true;GS.tldr=0;
GS.seen={};for(const q of STORY)GS.seen[q.id]=1;JTAB='files';renderJournal();{const R=[...document.querySelectorAll('.jtl .jtr')];if(R.length!==STORY.length||document.getElementById('x9')||junk.test($('jbody').textContent))bad.push('story in short: '+R.length+' of '+STORY.length);
  for(const q of STORY){document.querySelector(`[data-stread="${q.id}"]`).click();if(!vis()||!$('stm').textContent.includes(q.t)||$('stm').querySelector('.env'))bad.push('read again: '+q.id);$('stm').hidden=true;stQ=null}}
GS.stc={vexwin:'jail'};
// goals, all the way through
const W=(n,k)=>{GS.bossW=GS.bossW||{};GS.bossW[n]=Object.fromEntries(TERS[n].slice(0,k).map(T=>[T.id,1]))},O=[];GS.vexBeat=0;GS.stc={};GS.roster[0].wins=1;
for(const f of [()=>W(1,0),()=>W(1,1),()=>W(1,8),()=>W(2,8),()=>GS.vexBeat=1,()=>GS.endless=1,()=>{for(const a of AN)GS.dna[a.id]=1},()=>GS.stc.root='cure']){f();O.push(objective())}
if(new Set(O).size!==O.length||O.some(x=>junk.test(x)))bad.push('goals: '+O.join(' | '));
// nobody talks to you over a radio any more, and what you did with Vex is remembered at the end
for(const s of STORY)if(/radio/i.test(s.t+stText(s)+(s.pick||[]).map(o=>o.r).join()))bad.push('radio in card '+s.id);
{const R=STORY.find(s=>s.id==='root'),T=['ally','jail',''].map(v=>{GS.stc={vexwin:v};return stText(R)});if(new Set(T).size!==3)bad.push('the ending forgot Vex')}GS.stc={};
GS.rad={};if(!thinkNew('savanna')||thinkNew('savanna'))bad.push('a boss thought should show exactly once');
// realisations after a loss: every line, one or several names, escaped, and the first loss is always the same one
{const f=(n,c)=>({c:{name:n},captured:c}),rn=Math.random;GS.grave=[{}];if(!thoughts('lost',[f('Bo')]).includes('leaving your beloved <b>Bo</b> behind'))bad.push('first loss: '+thoughts('lost',[f('Bo')]));
GS.grave=[{},{},{},{},{}];for(const [h,L,ran,n] of [['lost',[f('<i>A')],0,5],['won',[f('A')],0,3],['lost',[f('A',1)],0,2],['lost',[],f('A'),3]]){const got=new Set();for(let i=0;i<300;i++)got.add(thoughts(h,L,ran));if(got.size!==n)bad.push('thoughts '+h+': '+got.size);for(const t of got)if(junk.test(t)||t.includes('{n}')||t.includes('<i>'))bad.push('thought: '+t)}
if(!thoughts('lost',[f('A'),f('B'),f('C')]).includes('<b>A</b>, <b>B</b> and <b>C</b> behind')||thoughts('won',[],0))bad.push('several names, or a thought for no reason')}
// and in a real fight: flee, then lose
for(const how of ['flee','lose']){GS.grave=[];const me=mkC({a:'wolf',b:'hare',p:randPicks(),name:'Tuft'},GS.nid++);me.wins=9;me.losses=9;GS.roster=[me];const foe=mkC({a:'lion',b:'lion',p:randPicks(),name:'Foe'},0);foe.wild=1;startBattle(me,foe,{mode:'sk',cpu2:true,tier:TIERS[0],enc:'normal'});
  if(how==='flee')BT.fled=true;else BT.f[0].hp=0;endFight(1);await zz(2600);const m=document.querySelector('#ctl .mind');if(!m||!m.textContent.includes('💭')||junk.test(m.textContent)||(how==='lose'&&!m.textContent.includes('Tuft')))bad.push(how+': no realisation: '+(m&&m.textContent))}BT=null;
// a save from before this story: passed cards go to the Journal quietly
GS.story2=0;GS.rad=null;GS.seen=Object.fromEntries(STORY.filter(s=>!s.nw).map(s=>[s.id,1]));progInit();const pop=STORY.filter(s=>!GS.seen[s.id]&&s.w()).map(s=>s.id);if(pop.length)bad.push('old save would pop up: '+pop);if(!GS.rad.savanna)bad.push('old boss wins should not replay their thoughts');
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
