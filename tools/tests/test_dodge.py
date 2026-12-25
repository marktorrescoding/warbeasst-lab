"""Ways past a dodge build: the flashbang (free action, price climbs with stock) and heavy legs on a large body, which shake the ground."""

JS = r"""async()=>{const bad=[],ok=(c,m)=>{if(!c)bad.push(m)},W=ms=>new Promise(r=>setTimeout(r,ms));noSave=true;GS.nfx=null;GS.nex=null;GS.allOn=1;GS.money=9999;for(const s of STORY)GS.seen={...GS.seen,[s.id]:1};
const mk=(a,b,p)=>{const c=mkC({a,b,p:p||{}},GS.nid++);delete c.abo;c.lvl=6;c.meals=3;c.temp='aggressive';return c},legs=c=>movesOf(resolveC(c)).find(m=>m.id==='legs');
// who shakes the ground
ok(hf(legs(mk('elephant','hippo')),'quake'),'heavy legs on a large body should shake the ground');ok(!hf(legs(mk('wolf','elephant',{legs:'B'})),'quake'),'heavy legs on a smaller body should not');ok(hf(legs(mk('elephant','wolf')),'stun'),'the stomp should keep its stun');
// the price climbs with what you carry
GS.inv={};const pr=[0,1,2,3,6].map(n=>{GS.inv.flash=n;return potPrice(PB.flash)});ok(pr.every((x,i)=>!i||x>pr[i-1])&&pr[0]*2>pr[1]&&pr[4]>pr[0]*8,'flashbang prices: '+pr);
GS.inv={};SHT='pots';showTab('shop');renderShop();const m0=GS.money;document.querySelector('[data-buy="flash"]').click();ok(GS.inv.flash===1&&GS.money===m0-pr[0],'buying one: paid '+(m0-GS.money));document.querySelector('[data-buy="flash"]').click();ok(GS.inv.flash===2&&GS.money===m0-pr[0]-pr[1],'the second one should cost more');
// throwing one
const c=mk('elephant','hippo'),e=mk('hare','bat',{wings:'B'});GS.roster=[c];SEL=c.id;GS.tsel='savanna';GS.pmode='solo';fillArena();startBattle(c,e,{mode:'sk',cpu2:true});BT.f[1].wild=1;
for(let i=0;i<80&&(BT.turn!==0||BT.busy||!document.querySelector('#ctl .dice'));i++)await W(150);
const me=BT.f[0],foe=BT.f[1];me.hp=me.max=9999;foe.offT=0;controls();const b=()=>document.querySelector('#ctl [data-p="flash"]');if(!b())return[...bad,'no flashbang button in a fight'];
const t0=BT.tn,x0=missOf(me,foe,'body');ok(!b().disabled&&b().textContent.includes('free action'),'the button should say it is free');b().click();const x1=missOf(me,foe,'body');
ok(BT.turn===0&&BT.tn===t0&&!BT.busy,'a flashbang should not use the turn');ok(x1<x0*.5,`it should cut dodge a lot: miss ${x0.toFixed(2)} to ${x1.toFixed(2)}`);ok(GS.inv.flash===1,'one used');ok(b().disabled,'a second one the same turn should do nothing');
ok(Math.abs(preview(me,foe,STRIKE,3,'body',1).miss-x1)<1e-9,'the accuracy shown must be the accuracy used');ok(document.querySelector('#f1').innerHTML.includes('Off balance'),'no status icon');
const w=window.innerWidth;ok(document.documentElement.scrollWidth<=w,'sideways scroll');
BT.turn=1;BT.busy=true;foe.offT&&(()=>{const s=setTimeout;beginTurn()})();ok(!foe.offT,'it should wear off when the foe\'s turn starts');
// shaking lasts through your next turn, and the strongest effect wins
offBal(foe,'quake',2);foe.offT--;const q=missOf(me,foe,'body');ok(q<x0&&q>x1,`a stomp should take half: ${q.toFixed(2)}`);offBal(foe,'flash',1);ok(foe.offK===OFF.flash,'a flashbang on top should win');
const slow=mk('elephant','elephant'),A=mkF(mk('hare','bat',{wings:'B'}),{mine:true}),B=mkF(slow,{});const y=missOf(A,B,'body');offBal(B,'flash',1);ok(missOf(A,B,'body')===y,'something that never dodged should not get harder to hit');
GS.inv={flash:1};ok(!CAMPD.flash,'not usable at camp');BT.over=true;return bad}"""


async def run(b, url):
    fails = []
    for w in (360, 1280):
        pg = await b.new_page(viewport={"width": w, "height": 800})
        pg.on("pageerror", lambda e: fails.append(f"page error: {str(e)[:200]}"))
        await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded"); await pg.wait_for_timeout(1500)
        fails += [f"{w}px: {x}" for x in await pg.evaluate(JS)]
        await pg.close()
    return fails
