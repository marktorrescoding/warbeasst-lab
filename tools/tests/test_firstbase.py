"""The Old farm (first base), upgrades that wait for a base, max control by generation and inbreeding, and cloning."""

JS = r"""async()=>{const bad=[],ok=(c,m)=>{if(!c)bad.push(m)},zz=ms=>new Promise(r=>setTimeout(r,ms));noSave=true;const $h=x=>$(x).textContent;
const mk=(a,b,o)=>Object.assign(mkC({a,b,p:randPicks()},GS.nid++),{meals:3},o);
// a new save starts at the farm; saves without the field are treated as having it already
ok(GS.den===0&&GS.tsel==='yard','new save: den '+GS.den+' tsel '+GS.tsel);
GS.roster=[mk('hare','goat'),mk('lion','goat'),mk('deer','goat')];GS.pmode='party';GS.nfx=GS.nmk=9;GS.money=5000;GS.bossW={};refresh();fillArena();
ok(!PARTY()&&inYard(),'party allowed at the farm');ok(getComputedStyle($('pm')).display==='none','party buttons show at the farm');ok($('ptip').hidden,'party tip at the farm');ok(document.querySelector('.wyard.on'),'farm button');ok($h('terr').includes('Old farm'),'farm card');
document.querySelector('#tg [data-t="savanna"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));ok(GS.tsel==='savanna'&&PARTY(),'other areas stay open');GS.tsel='yard';fillArena();
// upgrades: none, Mk I, Mk II
const c=GS.roster[1],k=limbsOf(resolveC(c))[0],up=()=>{SEL=c.id;c.up={};renderDossier();const m0=GS.money;upgrade(k);const one=upLv(c.up[k]);upgrade(k);return one+':'+upLv(c.up[k])+(GS.money===m0?' free':'')},card=()=>{SEL=c.id;c.up={};GS.roster[1].graft=c.graft;return limbCard(c,k,resolveC(c),cStats(c))};
ok(up()==='0:0 free','no base: '+up());ok(card().includes('needs a base')&&!card().includes('data-upg'),'no base card: '+card().slice(0,900));
GS.den=1;ok(up()==='1:1','farm: '+up());ok(/Jerry-rigged/.test(card()),'farm jr card: '+card().slice(0,300));c.up={[k]:1};ok(limbCard(c,k,resolveC(c),cStats(c)).includes('needs a proper base'),'Mk II lock');
GS.base='savanna';ok(up()==='1:2','proper base: '+up());ok(!/erry-rigged/.test(card()),'proper card');delete GS.base;
// combining spare parts follows the same rule; parts already better stay better
const two=u=>{const x={k:'legs',sp:'lion',up:u};return combineOf({n:2,k:'legs',x,all:[{x:{...x}},{x:{...x}}]})};GS.den=0;ok(!two(0),'combine with no base');GS.den=1;ok(two(0)&&!two(1),'combine at the farm');GS.base='savanna';ok(two(1),'combine at a base');delete GS.base;GS.den=0;c.up={};
// the farm run: fixed route, one creature, the boss counts for nothing
for(const win of [false,true]){try{closeBT()}catch(e){}EXP=null;GS.den=0;GS.tsel='yard';GS.wset=1;GS.nemesis=null;GS.noto=9;GS.scr=[];GS.nfx=9;$('s1').value='c'+c.id;refresh();const m0=GS.money;startExp();
  if(!EXP||!EXP.yard){bad.push('farm trip did not start');break}ok(GS.money<=m0&&GS.money>=m0-1,'farm costs money: '+(m0-GS.money));ok(!EXP.party&&EXP.ids.length===1,'solo');ok(EXP.rt.L.map(r=>r.map(n=>n.t).join('/')).join()==='fight,camp/cache,fight,camp/event,chief','route');ok(document.querySelector('#route .yardt'),'step text');ok(!/undefined|NaN/.test($h('route')),'route text');
  for(let i=0;i<40;i++){const w=yardFoe(0);ok(YARD.nat.includes(w.a)&&YARD.nat.includes(w.b)&&w.lvl===1&&!w.adapt.length&&!w.aff.length,'wild '+w.name+' '+w.lvl)}
  EXP.node=4;EXP.rt.cur=[3,0];const g0=GS.grant,q0=JSON.stringify(GS.bossW),n0=(GS.fzn||[]).length;routeGo(4,0);await zz(100);const go=document.querySelector('[data-rfight]');if(go)go.click();await zz(700);
  if(!BT){bad.push('guard dog fight did not start');break}const f=BT.f[1];ok(f.c.chief&&!f.c.boss&&!(BT.squad||[]).length&&!BT.team,'guard dog alone, not a boss');
  if(win)endFight(0);else{BT.fled=true;endFight(1)}await zz(2600);ok(JSON.stringify(GS.bossW)===q0&&P_.bosses()===0&&(GS.fzn||[]).length===n0,'counted as a boss');
  ok(GS.den===(win?2:0),`den ${GS.den} after ${win?'winning':'fleeing'}`);if(win){ok(/farm is yours/.test($h('ctl')),'win text: '+$h('ctl').slice(0,160));ok(GS.tsel==='savanna','moves on')}}
try{closeBT()}catch(e){}EXP=null;fillArena();ok(!document.querySelector('.wyard'),'farm closes');GS.tsel='yard';tselFix();ok(GS.tsel!=='yard','farm cannot be picked again');GS.pmode='solo';
// max control
const cap=o=>capOf(mk('lion','goat',o));ok(cap({})===100&&cap({gen:1})===100&&cap({gen:2})===97&&cap({gen:4})===91&&cap({gen:30})===85,'generation caps');ok(cap({gen:2,inb:.25})===77&&cap({gen:2,inb:.5})===57,'inbreeding caps '+cap({gen:2,inb:.25}));ok(cap({gen:30,inb:.5,dis:60})===CTL.min,'floor');ok(disTag(mk('lion','goat',{gen:3,inb:.25})).includes('Max control 74')&&!disTag(mk('lion','goat',{})),'chip');
{const x=mk('lion','goat',{gen:2,inb:.25});ok(mkF(x,{mine:true}).cap===77,'cap used in fights')}
// cloning
const src=mk('lion','eagle',{gen:3,inb:.125,lvl:7,gear:'collar',kids:1,dye:'gold',bm:['venom','revenant'],fz:{},scars:4,cost:400});src.name='<b>Biscuit';GS.roster.unshift(src);
GS.bossW={1:{savanna:1,jungle:1}};SEL=src.id;renderDossier();const n0=GS.roster.length;clone(src.id);clone(src.id);ok(GS.roster.length===n0,'cloned before the third boss');ok(/beat 3 bosses \(2\/3\)/.test(cloneBtn(src)),'locked text');
GS.bossW[1].tundra=1;const pr=clonePrice(src),lab=costOf(src).total;ok(pr===Math.round(lab*1.5/5)*5,`price ${pr} for ${lab}`);GS.money=pr-1;clone(src.id);clone(src.id);ok(GS.roster.length===n0,'cloned without the money');
GS.money=pr;clone(src.id);ok(GS.roster.length===n0,'one tap is enough');clone(src.id);ok(GS.roster.length===n0+1&&GS.money===0,'clone made');$('dish').hidden=true;const z=GS.roster[0];
ok(z.lvl===1&&!(z.aug||[]).length&&!z.gear&&!Object.keys(z.up||{}).length&&!z.scars&&z.gen===3&&z.inb===.125&&z.bm.join()==='venom'&&z.cl===src.id&&z.a==='lion'&&JSON.stringify(z.p)===JSON.stringify(src.p),'clone contents '+JSON.stringify(z).slice(0,300));ok(capOf(z)===capOf(src),'clone control');
ok(inbF(z,src)>=.5,'clone × original '+inbF(z,src));ok(/clone/.test(relName(z,src)),'relation '+relName(z,src));ok(inbF(src,mk('wolf','goat'))===0,'strangers');
ok(z.kids===1&&z.dye==='gold','kids or dye');{const w=mk('wolf','goat'),u=mk('bat','goat');GS.roster.push(w,u);GS.money=9999;brdA=z.id;brdB=w.id;const k0=GS.roster.length;for(let i=0;i<30&&GS.roster.length===k0;i++){GS.money=9999;breed()}$('dish').hidden=true;ok(z.kids===src.kids&&z.kids>1,'breeding history not shared: '+z.kids+' '+src.kids);const y=GS.roster[0];ok(inbF(y,src)===inbF(y,z)&&inbF(y,src)>=.25,'young of a clone');ok(famPanel(src).includes(esc(y.name)),'offspring on the original');
 const y2=mk('lion','bat');y2.ped=[pedSnap(src,2),pedSnap(u,2)];ok(inbF(y,y2)>=.125&&/half/.test(relName(y,y2)),'half siblings through a clone: '+relName(y,y2))}
// only an untouched creature can be cloned
for(const [n,o] of Object.entries({up:{up:{legs:1}},aug:{aug:['plates']},cyb:{cyb:{legs:1}},plant:{flora:'cactus'},dose:{muts:1},serum:{roid:1},cut:{ext:{legs:1}}})){const q=mk('lion','goat',o);ok(/untouched/.test(cloneNo(q)),n+' can still be cloned')}
{const q=mk('lion','goat');ok(!cloneNo(q),'plain: '+cloneNo(q));applyPart(q,{k:'ears',sp:'wolf'});ok(cloneNo(q),'fitted ears');const e=mk('lion','goat',{gen:3,graft:{legs:'wolf'},up:{legs:false},gear:'collar',lvl:9});ok(!cloneNo(e),'bred parts, gear and levels are fine')}
const z2=cloneOf(z,GS.nid++);ok(z2.cl===src.id&&z2.name!==z.name,'clone of a clone: '+z2.name);{const p1=mk('wolf','goat'),y1=mk('lion','wolf',{gen:4,ped:null});y1.ped=pedSnap(y1,0);ok(true,'')}
for(const p of AN.filter(a=>!isFlo(a.id)).map(a=>mk(a.id,a.id)))if(!(clonePrice(p)>0))bad.push('price of a pure '+p.a);
ok(cloneNo({abo:1})&&cloneNo(mk('lion','goat',{capt:{}})),'who can be cloned');ok(!$h('dos').includes('undefined'),'dossier');ok(!document.querySelector('#dos b b'),'name escaped');
return{bad:[...new Set(bad)]}}"""


async def run(browser, url):
    errs = []
    pg = await browser.new_page(viewport={"width": 360, "height": 780})
    pg.on("pageerror", lambda e: errs.append("page error: " + (e.stack or str(e))[:600]))
    resp = await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded")
    try: await pg.wait_for_function("typeof GS!=='undefined'", timeout=20000)
    except Exception: return errs + [f"the game never started: HTTP {resp.status}, page of {len(await pg.content())} characters, {pg.url}"]
    await pg.wait_for_timeout(1500)
    import wbtest
    await pg.evaluate(wbtest.QUIET)
    r = await pg.evaluate(JS)
    # nothing sticks out on a phone, on the Hunt tab with the farm and in the dossier
    for tab in ("arena", "roster", "journal"):
        w = await pg.evaluate("t=>{GS.den=0;GS.tsel='yard';showTab(t);refresh();return document.documentElement.scrollWidth}", tab)
        if w > 360: r["bad"].append(f"{tab} scrolls sideways ({w}px)")
    await pg.close()
    return r["bad"] + errs
