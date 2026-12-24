"""The Institute's demands: one creature given up, never weaker when you meet it, posted somewhere that suits it, and brought back alive or as a body."""

JS = r"""async()=>{const bad=[],zz=ms=>new Promise(r=>setTimeout(r,ms)),ok=(c,m)=>{if(!c)bad.push(m)};noSave=true;const info={};
const beast=(a,b,lvl)=>{const c=mkC({a,b,p:randPicks()},GS.nid++);c.lvl=lvl;c.meals=3;delete c.abo;return c};
const reset=()=>{EXP=null;try{closeBT()}catch(e){};GS.turned=[];GS.dem=null;GS.demN=0;GS.outN=5;GS.nemesis=null;GS.counter=null;GS.noto=0;GS.loose=[];GS.grave=[];GS.money=5000;GS.haz={};GS.wset=1;GS.pmode='solo';GS.bossW={1:{savanna:1,jungle:1}};
  GS.roster=[beast('lion','wolf',6),beast('gorilla','croc',5),beast('tiger','horse',5),beast('wolf','hare',4)]};
// asking
reset();GS.bossW={};ok(!demOpen(),'asked before any boss');GS.bossW={1:{savanna:1,jungle:1}};GS.roster.length=1;ok(!demOpen(),'asked for the only creature');
reset();ok(demOpen(),'never asked');ok(!demLate(),'late at once');const L0=demOK(),strong=[...L0].sort((a,b)=>powC(b)-powC(a))[0];ok(powC(strong)>=demBar(L0),'nobody qualifies');
const weak=beast('snail','rabbit',1);GS.roster.push(weak);ok(!demGive(weak.id),'took a creature below the bar');GS.roster.pop();GS.outN+=3;ok(demLate(),'late has no effect');const half=tierPay();GS.dem.due=99;ok(Math.abs(half*2-tierPay())<1e-9,'late should halve pay');
// giving: gone from the roster, paid, stationed in the open world
strong.up={snout:2};const p0=powC(strong),m0=GS.money;ok(demGive(strong.id),'hand-over failed');ok(!GS.roster.includes(strong)&&GS.money>m0,'not taken or not paid');ok(TER.some(T=>T.id===strong.capt.area),'area outside the open world');
// never weaker, in any area, alone or in a pack
const f=wbFoe(strong);ok(f.lvl===strong.lvl+1,'should be one level up');ok(powC(f)>=p0,`weaker: ${powC(f)} < ${p0}`);ok(f.up.snout===2,'lost its upgrades');
for(const T of TER){GS.terr=T.id;for(const pk of [false,true]){const a=mkF(wbFoe(strong),{pack:pk}),s=cStats(strong);if(a.max<s.hp||a.st.atk<s.atk*.999||a.st.def<s.def*.999)bad.push(`weaker in ${T.id}${pk?' (pack)':''}`)}}
// posted where its body works
const post=(a,b)=>{const c=mkC({a,b,p:randPicks()},-3);c.lvl=5;const T=TB[wbArea(c)],m=envOf(resolveC(c),T).m;return[T.id,m]};info.posts={};GS.turned=[];
for(const [a,b] of [['shark','orca'],['eagle','owl'],['wolf','fox'],['croc','cobra'],['bat','owl']]){const[t,m]=post(a,b);info.posts[a+'+'+b]=t;if((m.drain||0)>0||m.spd<.9)bad.push(`${a}+${b} sent to ${t}, which hurts it`)}
// meeting it: only in its area, on a step that is always a fight
const meet=async party=>{reset();if(party)GS.pmode='party';demOpen();const x=[...demOK()].sort((a,b)=>powC(b)-powC(a))[0];demGive(x.id);while(GS.roster.length<3)GS.roster.push(beast('lion','bear'in BY?'bear':'tiger',6));
  GS.outN+=2;x.capt.due=0;const me=GS.roster.slice(0,3);GS.terr=x.capt.area;EXP={t0:Date.now(),cid:me[0].id,ids:party?me.map(c=>c.id):[me[0].id],party,tier:TIERS[0],node:2,loot:0,dna:[],carry:null,carryMap:{},nem:-1,encs:Array(5).fill('normal'),haz:{},set:1,trail:{},rivalAt:-1,cbAt:-1,looseAt:-1,turnAt:2,wbId:x.id,foe:'mutant'};
  nextEncounter();await zz(500);const wb=(BT.team?BT.team[1]:BT.f).find(q=>q.c.wb);if(!wb)bad.push((party?'party':'solo')+': not met');return[x,wb]};
const ready=async()=>{for(let i=0;i<80;i++){if(BT&&!BT.over&&!BT.busy&&BT.f[BT.turn].mine&&BT.f[BT.turn].want&&document.querySelector('#ctl .dice')&&!$('ctl').dataset.wait)return true;await zz(150)}return false};
for(const party of [false,true]){const n=party?'party':'solo';let[x,wb]=await meet(party);if(!wb)continue;for(const q of allF())if(q.mine){q.max=q.hp=9999}
  if(!await ready()){bad.push(n+': no turn');continue}wb.hp=wb.max;controls();ok(!document.querySelector('[data-wbback]'),n+': offered at full health');
  wb.hp=Math.floor(wb.max*.25);controls();const b=document.querySelector('[data-wbback]');if(!b){bad.push(n+': no way to bring it back');continue}b.click();await zz(1600);
  ok(GS.roster.includes(x)&&!x.capt&&!GS.turned.length,n+': not back home');ok(GS.wbHome===x.name&&!GS.grave.length,n+': counted as dead');ok(party||BT.over,n+': fight should be over');
  // killed instead
  [x,wb]=await meet(party);if(!wb)continue;await ready();if(party){wb.hp=0;fieldCheck()}else{wb.hp=0;endFight(0)}await zz(300);ok(!GS.turned.length&&!GS.roster.includes(x)&&GS.grave[0]&&GS.grave[0].name===x.name,n+': no body');
  if(!party){await zz(2200);const h=document.querySelector('[data-rec="bury"]');if(!h)bad.push('no choice about the body');else{h.click();ok(GS.grave[0].status==='buried','not buried')}}}
// it holds back on about one turn in five
{const[x,wb]=await meet(false);ok(WB.calm>=.2&&WB.calm<=.25,'hesitation rate')
  await ready();const R=Math.random;BT.turn=wb.side!=null?wb.side:1;BT.busy=false;Math.random=()=>.1;const hp=BT.f[0].hp,act0=act;let hit=0;act=(i,...a)=>{if(i===1)hit++;return act0(i,...a)};const n0=$('log').textContent.length;try{beginTurn()}finally{Math.random=R}await zz(200);ok($('log').textContent.includes('🐾'),'never hesitates');await zz(1300);act=act0;ok(!hit,'attacked while hesitating');info.hp=[hp,BT.f[0].hp,$('log').textContent.slice(0,260)]}
// losing to it leaves it out there, and doesn't also make it a nemesis
{const[x,wb]=await meet(false);await ready();BT.f[0].hp=0;endFight(1);await zz(300);ok(GS.turned.includes(x),'gone after you lost');ok(!GS.nemesis,'also became a nemesis')}
// the full route: startExp sets it up only in its area
reset();demOpen();const y=demOK().sort((a,b)=>powC(b)-powC(a))[0];demGive(y.id);y.capt.due=0;ok(wbAt(y.capt.area)===y,'not on the map');GS.tsel=y.capt.area;ok(demCard().includes(esc(y.name)),'not on the Hunt tab');showTab('arena');refresh();ok(document.documentElement.scrollWidth<=innerWidth+1,'sideways scroll');
EXP=null;return{bad,info}}"""


async def run(browser, url):
    errs = []
    pg = await browser.new_page(viewport={"width": 360, "height": 780})
    pg.on("pageerror", lambda e: errs.append("page error: " + str(e)[:200]))
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded")
    await pg.wait_for_timeout(1500)
    import wbtest
    await pg.evaluate(wbtest.QUIET)
    r = await pg.evaluate(JS)
    print(f"  posts: {r['info'].get('posts')}")
    print("  hesitating:", r["info"].get("hp"))
    await pg.close()
    return r["bad"] + errs
